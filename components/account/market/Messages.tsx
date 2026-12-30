'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,Flag,Send,ShieldAlert} from 'lucide-react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from '../Shell';
import {CONTRACT_LABEL,PAYMENT_LABEL,day,mwk,needSession,time,type Contract} from './shared';

type ThreadRow={id:number;jobId:number;jobTitle:string;with:string;role:'client'|'creator';last:string;lastAt:string;unread:number};
type Msg={id:number;mine:boolean;kind:'text'|'proposal'|'event';body:string;masked:boolean;at:string};
type Thread={thread:{id:number;jobId:number;jobTitle:string;jobStatus:string;role:'client'|'creator';with:{name:string;handle:string|null;status:string}};messages:Msg[];proposal:{id:number;amount:number;days:number;status:string}|null;contract:Contract|null;paymentsEnabled:boolean};

/** Conversations about briefs, with the contract beside them. Everything about a deal stays here. */
export function Messages(){
 const [threads,setThreads]=useState<ThreadRow[]|null>(null),[active,setActive]=useState<number|null>(null),[data,setData]=useState<Thread|null>(null);
 const [body,setBody]=useState(''),[warning,setWarning]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const log=useRef<HTMLDivElement>(null);
 const loadList=useCallback(async()=>{const r=await accountApi<{threads:ThreadRow[]}>('/api/market/messages.php');setThreads(r.threads)},[]);
 const loadThread=useCallback(async(id:number)=>{const r=await accountApi<Thread>(`/api/market/messages.php?t=${id}`);setData(r)},[]);
 useEffect(()=>{(async()=>{const s=await needSession(location.pathname+location.search);if(!s)return;const q=new URLSearchParams(location.search);if(q.get('sent')==='1')setNotice('Proposal sent. The client sees it here, and we email them.');
  const ref=q.get('pay');if(ref){const r=await accountApi<{status:string}>(`/api/market/pay.php?ref=${encodeURIComponent(ref)}`).catch(()=>null);
   setNotice(r?.status==='held'?'Payment received. Pamsika holds it and pays the creator when you close the contract.':'We are still waiting for the payment provider to confirm. This page updates when it does.')}
  await loadList();const t=Number(q.get('t'));if(t){setActive(t);await loadThread(t)}})().catch(e=>setError(e instanceof AccountError?e.message:'Messages run on the Pamsika server and are not reachable from here.'))},[loadList,loadThread]);
 useEffect(()=>{if(!active)return;const i=setInterval(()=>{if(document.visibilityState==='visible')void loadThread(active).catch(()=>{})},15000);return()=>clearInterval(i)},[active,loadThread]);
 useEffect(()=>{const l=log.current;if(l)l.scrollTop=l.scrollHeight},[data?.messages.length,data?.thread.id]);
 const open=async(id:number)=>{setActive(id);setWarning('');setNotice('');history.replaceState(null,'',`?t=${id}`);await loadThread(id);void loadList()};
 async function send(e:React.FormEvent){e.preventDefault();if(!active||!body.trim())return;setBusy(true);setError('');setWarning('');
  try{const r=await accountApi<{warning:string|null}>('/api/market/messages.php',{threadId:active,body});setBody('');if(r.warning)setWarning(r.warning);await loadThread(active);void loadList()}
  catch(err){setError(err instanceof AccountError?err.message:'Could not send.')}finally{setBusy(false)}}
 async function report(m:Msg){const reason=prompt('What happened? For example: asked me to pay outside Pamsika, or shared a phone number.');if(reason===null)return;
  try{await accountApi('/api/market/messages.php',{action:'report',messageId:m.id,reason});setNotice('Thanks. A person at Pamsika will look at this conversation.')}catch(err){setError(err instanceof AccountError?err.message:'Could not send the report.')}}
 if(!threads)return <p className="acct-wait" role="status">{error||'Loading your messages…'}</p>;
 const t=data?.thread;
 return <div className={`ms${active?' has-active':''}`}>
  <aside className="ms-list" aria-label="Conversations">
   {threads.length===0?<p className="acct-muted">No conversations yet. They start when a creator sends a proposal.</p>:
   <ul>{threads.map(r=><li key={r.id}><button type="button" aria-current={r.id===active?'true':undefined} onClick={()=>void open(r.id)}>
    <span className="ms-row-top"><b>{r.with}</b><small>{time(r.lastAt)}</small></span>
    <span className="ms-row-job">{r.jobTitle}</span>
    <span className="ms-row-last">{r.last}</span>{r.unread>0&&<span className="ms-unread" aria-label={`${r.unread} unread`}>{r.unread}</span>}
   </button></li>)}</ul>}
  </aside>
  <section className="ms-main" aria-label="Conversation">
   {!data||!t?<p className="acct-muted ms-empty">Choose a conversation.</p>:<>
    <header className="ms-head">
     <button type="button" className="acct-icon ms-back" aria-label="Back to conversations" onClick={()=>{setActive(null);setData(null);history.replaceState(null,'',location.pathname)}}><ArrowLeft size={16} aria-hidden/></button>
     <div><span><b>{t.with.name}</b>{t.with.handle&&<> · <a href={`/creators/${t.with.handle}/`} target="_blank" rel="noopener">their work</a></>}</span><small>{t.jobTitle} · <a href={t.role==='client'?`/account/briefs/view/?id=${t.jobId}`:`/briefs/${t.jobId}/`}>brief</a></small></div>
    </header>
    {notice&&<Notice tone="ok">{notice}</Notice>}
    <ContractPanel data={data} reload={()=>loadThread(t.id)} onError={setError}/>
    <div className="ms-log" role="log" aria-live="polite" ref={log}>
     {data.messages.map(m=>m.kind==='event'?<p key={m.id} className="ms-event">{m.body}<small>{time(m.at)}</small></p>:
      <div key={m.id} className={`ms-msg${m.mine?' is-mine':''}${m.kind==='proposal'?' is-proposal':''}`}>
       <p>{m.body}</p>
       <small>{time(m.at)}{m.masked&&<> · <ShieldAlert size={12} aria-hidden/> contact details hidden</>}
        {!m.mine&&<button type="button" className="ms-report" onClick={()=>void report(m)}><Flag size={12} aria-hidden/>Report</button>}</small>
      </div>)}
    </div>
    {warning&&<Notice tone="error">{warning}</Notice>}
    {error&&<Notice tone="error">{error}</Notice>}
    {t.with.status!=='active'?<Notice tone="info">This account is not active, so it cannot receive messages.</Notice>:
    <form className="ms-compose" onSubmit={send}>
     <label className="sr-only" htmlFor="ms-body">Message</label>
     <textarea id="ms-body" rows={2} maxLength={5000} value={body} placeholder="Write a message. Keep contact details and payment on Pamsika." onChange={e=>setBody(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))void send(e)}}/>
     <button className="button button-primary" disabled={busy||!body.trim()} aria-label="Send"><Send size={16} aria-hidden/></button>
    </form>}
   </>}
  </section>
 </div>;
}

/** What the deal looks like now, and the one or two things each side can do next. */
function ContractPanel({data,reload,onError}:{data:Thread;reload:()=>Promise<void>;onError:(s:string)=>void}){
 const {contract:c,thread:t,proposal:p}=data;
 const [form,setForm]=useState<''|'offer'|'accept'|'deliver'|'complete'|'cancel'>('');
 const [f,setF]=useState({title:t.jobTitle,scope:'',amount:p?String(p.amount):'',dueDate:'',payoutNote:'',note:'',rating:5,review:'',reason:''});
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false);
 const act=async(body:Record<string,unknown>)=>{setBusy(true);setErrors({});onError('');try{await accountApi('/api/market/contracts.php',body);setForm('');await reload()}catch(e){if(e instanceof AccountError){onError(e.message);setErrors(e.errors??{})}else onError('That did not work.')}finally{setBusy(false)}};
 const pay=async()=>{setBusy(true);onError('');try{const r=await accountApi<{url:string}>('/api/market/pay.php',{contractId:c!.id});location.href=r.url}catch(e){onError(e instanceof AccountError?e.message:'The payment page did not open.');setBusy(false)}};
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 const client=t.role==='client';
 const open=c&&['offered','active','delivered'].includes(c.status);
 if(!c||!open){
  if(client&&t.jobStatus!=='removed'&&(!c||c.status!=='completed'))return <div className="ms-contract">
   {c&&<p className="ms-c-line">Last contract: <b>{CONTRACT_LABEL[c.status]}</b></p>}
   {form!=='offer'?<button className="button button-primary" onClick={()=>setForm('offer')}>Offer a contract</button>:
   <form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'offer',threadId:t.id,title:f.title,scope:f.scope,amount:Number(f.amount),dueDate:f.dueDate||null})}}>
    <div className="form-field"><label htmlFor="co-title">Contract title</label><input id="co-title" maxLength={140} value={f.title} onChange={e=>setF({...f,title:e.target.value})}/></div>
    <div className="form-field"><label htmlFor="co-scope">What will be delivered</label><textarea id="co-scope" rows={4} value={f.scope} onChange={e=>setF({...f,scope:e.target.value})} placeholder="For example: 12 edited product photos, 3000 px, white background and lifestyle, delivered as JPG." aria-invalid={!!errors.scope}/>{err('scope')}</div>
    <div className="form-grid"><div className="form-field"><label htmlFor="co-amount">Price (MWK)</label><input id="co-amount" inputMode="numeric" value={f.amount} onChange={e=>setF({...f,amount:e.target.value.replace(/\D/g,'')})} aria-invalid={!!errors.amount}/>{err('amount')}</div>
    <div className="form-field"><label htmlFor="co-due">Due date</label><input id="co-due" type="date" value={f.dueDate} onChange={e=>setF({...f,dueDate:e.target.value})}/></div></div>
    <p className="helper">{data.paymentsEnabled?'Once the creator accepts, you pay Pamsika. We hold the money and pay the creator when you close the contract.':'Pamsika payments are not switched on yet, so you pay the creator directly once they accept, using the details they add. The contract is your record of the deal.'}</p>
    <div className="acct-row"><button className="button button-primary" disabled={busy}>Send the offer</button><button type="button" className="button button-secondary" onClick={()=>setForm('')}>Cancel</button></div>
   </form>}
  </div>;
  return c?<div className="ms-contract"><p className="ms-c-line"><b>{c.title}</b> · {mwk(c.amount)} · {CONTRACT_LABEL[c.status]}{c.rating?` · ${'★'.repeat(c.rating)}`:''}</p></div>:null;
 }
 return <div className="ms-contract is-open">
  <div className="ms-c-head"><b>{c.title}</b><span className={`mk-pill is-${c.status}`}>{CONTRACT_LABEL[c.status]}</span></div>
  <p className="ms-c-line">{mwk(c.amount)}{c.dueDate?` · due ${day(c.dueDate)}`:''} · {PAYMENT_LABEL[c.paymentStatus]??c.paymentStatus}{!client&&c.feePercent>0?` · you receive ${mwk(c.creatorReceives)} after the ${c.feePercent}% Pamsika fee`:''}</p>
  <details><summary>Scope</summary><p className="ms-scope">{c.scope}</p></details>
  {c.payoutNote&&client&&<p className="ms-c-line"><b>How to pay:</b> {c.payoutNote}</p>}
  {c.status==='offered'&&(client?<div className="acct-row"><span className="acct-muted">Waiting for {t.with.name} to accept.</span><button className="button button-secondary" disabled={busy} onClick={()=>void act({action:'cancel',id:c.id})}>Withdraw offer</button></div>
   :form==='accept'?<form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'accept',id:c.id,payoutNote:f.payoutNote})}}>
     <div className="form-field"><label htmlFor="co-payout">{data.paymentsEnabled?'Where should Pamsika pay you?':'How should the client pay you?'}</label><input id="co-payout" maxLength={300} value={f.payoutNote} placeholder="Airtel Money 099…, registered name Chikondi Banda" onChange={e=>setF({...f,payoutNote:e.target.value})} aria-invalid={!!errors.payoutNote}/><p className="helper">{data.paymentsEnabled?'Only you and Pamsika see this. The client pays Pamsika, and we pay you when the contract closes.':'Only the client sees this, inside the contract. Put payment details here, never in messages.'}</p>{err('payoutNote')}</div>
     <div className="acct-row"><button className="button button-primary" disabled={busy}>Accept and start</button><button type="button" className="button button-secondary" onClick={()=>setForm('')}>Back</button></div></form>
   :<div className="acct-row"><button className="button button-primary" onClick={()=>setForm('accept')}>Accept the contract</button><button className="button button-secondary" disabled={busy} onClick={()=>void act({action:'decline',id:c.id})}>Decline</button></div>)}
  {(c.status==='active'||c.status==='delivered')&&<div className="acct-row">
   {!client&&c.status==='active'&&(form==='deliver'?<form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'deliver',id:c.id,note:f.note})}}><textarea aria-label="Delivery note" rows={3} value={f.note} placeholder="Where the files are and anything the client should check." onChange={e=>setF({...f,note:e.target.value})}/><div className="acct-row"><button className="button button-primary" disabled={busy}>Mark delivered</button><button type="button" className="button button-secondary" onClick={()=>setForm('')}>Back</button></div></form>
    :<button className="button button-primary" onClick={()=>setForm('deliver')}>Mark work delivered</button>)}
   {client&&(form==='complete'?<form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'complete',id:c.id,rating:f.rating,review:f.review})}}>
     <fieldset className="ms-stars"><legend>How did it go?</legend>{[1,2,3,4,5].map(n=><label key={n}><input type="radio" name="rating" checked={f.rating===n} onChange={()=>setF({...f,rating:n})}/><span aria-hidden>{n<=f.rating?'★':'☆'}</span><span className="sr-only">{n} stars</span></label>)}</fieldset>
     <textarea aria-label="Review" rows={3} maxLength={600} value={f.review} placeholder="A sentence or two other clients can read." onChange={e=>setF({...f,review:e.target.value})}/>
     <div className="acct-row"><button className="button button-primary" disabled={busy}>Close as complete</button><button type="button" className="button button-secondary" onClick={()=>setForm('')}>Back</button></div></form>
    :<button className={`button ${c.status==='delivered'?'button-primary':'button-secondary'}`} onClick={()=>setForm('complete')}>Close as complete</button>)}
   {client&&c.paymentStatus==='not_collected'&&<button className="button button-secondary" disabled={busy} onClick={()=>void act({action:'mark_paid',id:c.id})}>I have paid {mwk(c.amount)}</button>}
   {client&&c.paymentStatus==='awaiting'&&<button className="button button-primary" disabled={busy} onClick={()=>void pay()}>Pay {mwk(c.amount)} through Pamsika</button>}
   {!client&&c.paymentStatus==='awaiting'&&<span className="acct-muted">Waiting for the client to pay. Start once it shows as paid.</span>}
   {form==='cancel'?<form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'cancel',id:c.id,reason:f.reason})}}><input aria-label="Reason" value={f.reason} placeholder="Why are you ending it?" onChange={e=>setF({...f,reason:e.target.value})}/><div className="acct-row"><button className="button button-secondary" disabled={busy}>End contract</button><button type="button" className="acct-link" onClick={()=>setForm('')}>Back</button></div></form>
    :<button type="button" className="acct-link" onClick={()=>setForm('cancel')}>End contract</button>}
  </div>}
 </div>;
}
