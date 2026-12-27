'use client';
import {useEffect,useState} from 'react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from '../Shell';
import {DISCIPLINES,needSession,type Job} from './shared';

/** Post a brief, or edit one (?id=). Contact details are refused: creators reply on Pamsika. */
export function JobForm(){
 const [id,setId]=useState<number|null>(null),[ready,setReady]=useState(false),[verified,setVerified]=useState(true),[fromBusiness,setFromBusiness]=useState(false);
 const [f,setF]=useState({title:'',description:'',discipline:DISCIPLINES[0],budgetType:'fixed',budgetMin:'',budgetMax:'',location:'',remote:true,deadline:'',orgName:''});
 const [errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{(async()=>{
  const s=await needSession(location.pathname+location.search);if(!s)return;setVerified(!!s.account?.emailVerified);
  const q=new URLSearchParams(location.search),jid=Number(q.get('id'));
  if(jid){const r=await accountApi<{job:Job}>(`/api/market/jobs.php?id=${jid}`);const j=r.job;setId(jid);setF({title:j.title,description:j.description,discipline:j.discipline,budgetType:j.budgetType,budgetMin:j.budgetMin?String(j.budgetMin):'',budgetMax:j.budgetMax?String(j.budgetMax):'',location:j.location,remote:j.remote,deadline:j.deadline??'',orgName:j.client})}
  else{const d=q.get('discipline');if(d&&DISCIPLINES.includes(d))setF(x=>({...x,discipline:d}))
   /* New briefs start with the name from the business details, if they've been filled in. */
   const b=await accountApi<{business:{saved:boolean;name:string}}>('/api/business/profile.php').catch(()=>null);
   if(b?.business.saved){setFromBusiness(true);setF(x=>x.orgName?x:{...x,orgName:b.business.name})}}
  setReady(true);
 })().catch(e=>setError(e instanceof AccountError?e.message:'Briefs run on the Pamsika server and are not reachable from here.'))},[]);
 if(!ready)return <p className="acct-wait" role="status">{error||'Loading…'}</p>;
 const set=(k:keyof typeof f)=>(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>setF({...f,[k]:e.target.type==='checkbox'?(e.target as HTMLInputElement).checked:e.target.value});
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setErrors({});
  try{const r=await accountApi<{job:Job}>('/api/market/jobs.php',{...f,action:id?'update':'create',id,budgetMin:Number(f.budgetMin)||null,budgetMax:Number(f.budgetMax)||null});location.assign(`/account/briefs/view/?id=${r.job.id}&${id?'saved':'posted'}=1`)}
  catch(err){if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('Could not save the brief.')}finally{setBusy(false)}}
 return <form className="acct-form" onSubmit={submit} noValidate>
  {!verified&&<Notice tone="info">Confirm your email to post a brief. The link is in your inbox, or send it again from <a href="/account/">your account</a>.</Notice>}
  {error&&<Notice tone="error">{error}</Notice>}
  <div className="form-field"><label htmlFor="jf-title">Brief title</label><input id="jf-title" maxLength={140} value={f.title} onChange={set('title')} placeholder="Product photos for a new juice range" aria-invalid={!!errors.title}/>{err('title')}</div>
  <div className="form-grid">
   <div className="form-field"><label htmlFor="jf-disc">Discipline</label><select id="jf-disc" value={f.discipline} onChange={set('discipline')}>{DISCIPLINES.map(d=><option key={d}>{d}</option>)}</select>{err('discipline')}</div>
   <div className="form-field"><label htmlFor="jf-org">Organisation (optional)</label><input id="jf-org" maxLength={120} value={f.orgName} onChange={set('orgName')} placeholder="Shown instead of your name"/><p className="helper">{fromBusiness?<>From <a href="/account/business/">your business details</a>.</>:<>Add a logo and description in <a href="/account/business/">your business details</a>.</>}</p></div>
  </div>
  <div className="form-field"><label htmlFor="jf-desc">What you need</label><textarea id="jf-desc" rows={8} maxLength={8000} value={f.description} onChange={set('description')} aria-invalid={!!errors.description} placeholder={'What the work is for and who will see it.\nWhat you will receive (files, sizes, how many).\nAnything the creator must know: brand, language, places, timing.'}/><p className="helper">Please don’t add phone numbers or emails. Creators reply to you on Pamsika.</p>{err('description')}</div>
  <fieldset className="jf-budget"><legend>Budget (Malawi kwacha)</legend>
   <div className="acct-tabs" role="radiogroup">{(['fixed','hourly'] as const).map(t=><button key={t} type="button" role="radio" aria-selected={f.budgetType===t} aria-checked={f.budgetType===t} onClick={()=>setF({...f,budgetType:t})}>{t==='fixed'?'Fixed price':'Per hour'}</button>)}</div>
   <div className="form-grid"><div className="form-field"><label htmlFor="jf-min">From</label><input id="jf-min" inputMode="numeric" value={f.budgetMin} onChange={e=>setF({...f,budgetMin:e.target.value.replace(/\D/g,'')})} placeholder="150000"/></div>
   <div className="form-field"><label htmlFor="jf-max">Up to</label><input id="jf-max" inputMode="numeric" value={f.budgetMax} onChange={e=>setF({...f,budgetMax:e.target.value.replace(/\D/g,'')})} placeholder="400000"/></div></div>
   <p className="helper">Leave both empty to ask for proposals.</p>
  </fieldset>
  <div className="form-grid">
   <div className="form-field"><label htmlFor="jf-loc">Location (optional)</label><input id="jf-loc" maxLength={80} value={f.location} onChange={set('location')} placeholder="Lilongwe"/></div>
   <div className="form-field"><label htmlFor="jf-dl">Needed by (optional)</label><input id="jf-dl" type="date" value={f.deadline} onChange={set('deadline')} aria-invalid={!!errors.deadline}/>{err('deadline')}</div>
  </div>
  <label className="acct-check"><input type="checkbox" checked={f.remote} onChange={set('remote')}/><span>Creators can work remotely</span></label>
  <button className="button button-primary" disabled={busy||!verified}>{busy?'Saving…':id?'Save changes':'Post the brief'}</button>
  <p className="acct-alt">Posting is free. The Pamsika team may give new briefs and edits a quick check before they appear on the <a href="/briefs/">open briefs board</a>. We email you when yours is live.</p>
 </form>;
}
