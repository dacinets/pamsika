'use client';
import {useEffect,useState} from 'react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from '../Shell';
import {budget,needSession,type Job} from './shared';

/** A creator's proposal: approach, price and time. It opens a conversation with the client. */
export function ProposalForm(){
 const [brief,setJob]=useState<Job|null>(null),[state,setState]=useState<{canPropose:boolean;mine:{threadId:number|null;status:string}|null}|null>(null);
 const [f,setF]=useState({coverLetter:'',amount:'',days:''}),[errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{(async()=>{
  const s=await needSession(location.pathname+location.search);if(!s)return;
  const id=Number(new URLSearchParams(location.search).get('job'));
  const r=await accountApi<{job:Job;isOwner:boolean;canPropose?:boolean;myProposal?:{threadId:number|null;status:string}|null}>(`/api/market/jobs.php?id=${id}`);
  if(r.isOwner){location.assign(`/account/briefs/view/?id=${id}`);return}
  setJob(r.job);setState({canPropose:!!r.canPropose,mine:r.myProposal??null});
  if(r.job.budgetMax||r.job.budgetMin)setF(x=>({...x,amount:String(r.job.budgetMax??r.job.budgetMin)}));
 })().catch(e=>setError(e instanceof AccountError?e.message:'Could not load this brief.'))},[]);
 if(!brief||!state)return <p className="acct-wait" role="status">{error||'Loading…'}</p>;
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setErrors({});
  try{const r=await accountApi<{threadId:number}>('/api/market/proposals.php',{jobId:brief!.id,coverLetter:f.coverLetter,amount:Number(f.amount),days:Number(f.days)});location.assign(`/account/messages/?t=${r.threadId}&sent=1`)}
  catch(err){if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('Could not send it.')}finally{setBusy(false)}}
 return <div className="mk">
  <div className="mk-job"><p className="acct-step">{brief.discipline} · {budget(brief)}</p><h2 className="acct-h">{brief.title}</h2><p className="acct-muted">{brief.client} · <a href={`/briefs/${brief.id}/`}>Read the full brief</a></p></div>
  {state.mine&&state.mine.status!=='withdrawn'?<Notice tone="info">You already sent a proposal for this brief. <a href={state.mine.threadId?`/account/messages/?t=${state.mine.threadId}`:'/account/briefs/#proposals'}>See the conversation</a></Notice>
  :!state.canPropose?<Notice tone="info">Set up your <a href="/account/profile/">creator page</a> first. Clients look at it before they reply.</Notice>
  :brief.status!=='open'?<Notice tone="info">This brief is no longer taking proposals.</Notice>:
  <form className="acct-form" onSubmit={submit} noValidate>
   {error&&<Notice tone="error">{error}</Notice>}
   <div className="form-field"><label htmlFor="pf-letter">How you would do it</label><textarea id="pf-letter" rows={9} maxLength={5000} value={f.coverLetter} onChange={e=>setF({...f,coverLetter:e.target.value})} aria-invalid={!!errors.coverLetter} placeholder={'Your approach in a few lines.\nSimilar work you have done (it is on your page).\nWhat you need from the client to start.'}/><p className="helper">{f.coverLetter.length} / 5000. No phone numbers or emails: the client replies here.</p>{err('coverLetter')}</div>
   <div className="form-grid">
    <div className="form-field"><label htmlFor="pf-amount">Your price (MWK)</label><input id="pf-amount" inputMode="numeric" value={f.amount} onChange={e=>setF({...f,amount:e.target.value.replace(/\D/g,'')})} aria-invalid={!!errors.amount}/>{err('amount')}</div>
    <div className="form-field"><label htmlFor="pf-days">Days to deliver</label><input id="pf-days" inputMode="numeric" value={f.days} onChange={e=>setF({...f,days:e.target.value.replace(/\D/g,'')})} aria-invalid={!!errors.days}/>{err('days')}</div>
   </div>
   <p className="helper">Creative Market is free for creators right now, with no fee taken. If you are hired, the contract records the deal on Pamsika and the client pays you directly as it sets out.</p>
   <button className="button button-primary" disabled={busy}>{busy?'Sending…':'Send proposal'}</button>
  </form>}
 </div>;
}
