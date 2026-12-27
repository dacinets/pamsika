'use client';
import {useCallback,useEffect,useState} from 'react';
import {AudioLines,Check,ExternalLink,EyeOff,Trash2,X} from 'lucide-react';
import {api,ApiError} from './api';

type Item={id:number;title:string;description:string;discipline:string;kind:'image'|'audio'|'video';client:string;src:string;thumb:string;video:{watch:string;embed:string}|null;status:string;note:string|null;createdAt:string;reviewedAt:string|null;rights:boolean;
 creator:{id:number;name:string;email:string;handle:string|null;verified:boolean;account:string;visibility:string|null}};
type Photo={userId:number;kind:'avatar'|'logo';src:string;name:string;label:string|null;email:string;at:string};
type PendingJob={id:number;title:string;description:string;discipline:string;budgetType:string;budgetMin:number|null;budgetMax:number|null;currency:string;location:string;remote:boolean;deadline:string|null;client:string;createdAt:string;updatedAt:string;
 owner:{id:number;name:string;email:string;verified:boolean;account:string}};
type Queue={items:Item[];counts:Record<string,number>;status:string;photos?:Photo[];jobs?:PendingJob[];jobsReview?:boolean};
const TABS:[string,string][]= [['pending','To review'],['approved','Live'],['rejected','Sent back'],['removed','Taken down']];
const when=(utc:string)=>new Date(utc.replace(' ','T')+'Z').toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const JOB_REASONS=['It asks creators to pay or put down a deposit.','It shows contact details. Creators reply through Pamsika.','It does not say clearly what work is needed.','It is not a creative project.'];
const money=(n:number|null,c:string)=>n===null?'':`${c} ${n.toLocaleString('en-GB')}`;
const jobBudget=(j:PendingJob)=>j.budgetMin===null&&j.budgetMax===null?'Budget open':[money(j.budgetMin,j.currency),money(j.budgetMax,j.currency)].filter(Boolean).join(' to ')+(j.budgetType==='hourly'?' an hour':'');
const REASONS=['The image is too small or blurry to show well.','We could not confirm this is your own work.','It shows contact details. Clients reach you through Pamsika.','It is not suitable for a professional portfolio.'];

/** The review queue for Creative Market work. Nothing is public until someone here approves it. */
export function Moderation({onExpired}:{onExpired:()=>void}){
 const [status,setStatus]=useState('pending'),[data,setData]=useState<Queue|null>(null),[error,setError]=useState('');
 const [notes,setNotes]=useState<Record<number,string>>({}),[busy,setBusy]=useState<number|null>(null);
 const load=useCallback(async()=>{setError('');try{setData(await api<Queue>(`moderation.php?status=${status}`))}catch(e){if(e instanceof ApiError&&e.status===401)onExpired();else setError(e instanceof Error?e.message:'Could not load the queue.')}},[status,onExpired]);
 useEffect(()=>{void load()},[load]);
 async function decide(id:number,decision:'approve'|'reject'|'remove'){setBusy(id);setError('');
  try{await api('moderation.php',{method:'POST',body:{id,decision,note:notes[id]??''}});setData(d=>d&&{...d,items:d.items.filter(i=>i.id!==id),counts:{...d.counts,[status]:(d.counts[status]??1)-1}})}
  catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(null)}}
 const [photoNotes,setPhotoNotes]=useState<Record<string,string>>({});
 async function removePhoto(p:Photo){const k=p.kind+p.userId;setError('');
  try{await api('moderation.php',{method:'POST',body:{photo:p.userId,kind:p.kind,note:photoNotes[k]??''}});setData(d=>d&&{...d,photos:(d.photos??[]).filter(x=>x.kind+x.userId!==k)})}
  catch(e){setError(e instanceof Error?e.message:'That did not work.')}}
 const [jobNotes,setJobNotes]=useState<Record<number,string>>({});
 async function decideJob(j:PendingJob,decision:'approve'|'decline'){setBusy(-j.id);setError('');
  try{await api('moderation.php',{method:'POST',body:{job:j.id,decision,note:jobNotes[j.id]??''}});setData(d=>d&&{...d,jobs:(d.jobs??[]).filter(x=>x.id!==j.id)})}
  catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(null)}}
 async function setJobsReview(on:boolean){setError('');
  try{await api('moderation.php',{method:'POST',body:{jobsReview:on}});setData(d=>d&&{...d,jobsReview:on})}
  catch(e){setError(e instanceof Error?e.message:'That did not work.')}}
 async function hide(i:Item){if(!confirm(`Hide ${i.creator.name}’s whole profile from the public site?`))return;
  try{await api('moderation.php',{method:'POST',body:{profile:i.creator.id,visibility:'hidden',note:notes[i.id]??''}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}}

 return <div className="admin-mod">
  <div className="admin-toolbar"><div><h1>Moderation</h1><p className="admin-muted">New briefs and Creative Market samples wait here until someone approves them. Owners get an email either way.</p></div></div>
  {data&&<section className="admin-mod-jobs">
   <div className="admin-mod-jobs-head"><h2>New briefs <span>{data.jobs?.length??0}</span></h2>
    <label className="admin-switch"><input type="checkbox" checked={!!data.jobsReview} onChange={e=>void setJobsReview(e.target.checked)}/><span>Check briefs before they go live</span></label></div>
   <p className="admin-muted">{data.jobsReview?'New briefs, and edits to live briefs, wait here until you approve them. The client gets an email either way.':'Briefs go live as soon as they are posted. Turning this on again holds the next ones here.'}</p>
   {(data.jobs?.length??0)===0?<div className="admin-card glass"><p className="admin-empty">No briefs waiting.</p></div>:
   <ul className="admin-mod-list">{data.jobs!.map(j=><li key={j.id} className="admin-card glass"><div className="admin-mod-info">
    <h2>{j.title}</h2>
    <p className="admin-muted">{j.discipline} · {jobBudget(j)} · {j.remote?'remote':j.location||'on site'}{j.deadline?` · needed by ${j.deadline}`:''} · sent {when(j.updatedAt)}</p>
    <p className="admin-mod-desc">{j.description}</p>
    <p className="admin-mod-by"><b>{j.client||j.owner.name}</b>{j.client&&j.client!==j.owner.name?` (${j.owner.name})`:''} · {j.owner.email}
     {!j.owner.verified&&<span className="admin-flag">email not confirmed</span>}{j.owner.account!=='active'&&<span className="admin-flag">{j.owner.account}</span>}</p>
    <label className="admin-mod-note"><span>Reason (sent to the client if you send it back)</span><input value={jobNotes[j.id]??''} maxLength={500} list={`job-reasons-${j.id}`} onChange={e=>setJobNotes({...jobNotes,[j.id]:e.target.value})}/><datalist id={`job-reasons-${j.id}`}>{JOB_REASONS.map(r=><option key={r} value={r}/>)}</datalist></label>
    <div className="admin-mod-actions">
     <button className="button button-primary" disabled={busy===-j.id} onClick={()=>decideJob(j,'approve')}><Check size={16} aria-hidden/>Approve</button>
     <button className="button button-glass" disabled={busy===-j.id||!(jobNotes[j.id]??'').trim()} onClick={()=>decideJob(j,'decline')}><X size={16} aria-hidden/>Send back</button>
    </div>
   </div></li>)}</ul>}
  </section>}
  <h2 className="admin-mod-sub">Work samples</h2>
  <div className="admin-mod-tabs" role="tablist">{TABS.map(([k,l])=><button key={k} role="tab" aria-selected={status===k} onClick={()=>setStatus(k)}>{l}<span>{data?.counts[k]??0}</span></button>)}</div>
  {error&&<p className="admin-alert" role="alert">{error}</p>}
  {!data?<p className="admin-muted">Loading…</p>:data.items.length===0?<div className="admin-card glass"><p className="admin-empty">{status==='pending'?'Nothing to review. New uploads appear here.':'Nothing here.'}</p></div>:
  <ul className="admin-mod-list">{data.items.map(i=><li key={i.id} className="admin-card glass">
   <div className="admin-mod-media">
    {i.kind==='image'&&<a href={i.src} target="_blank" rel="noopener"><img src={i.thumb} alt={i.title}/></a>}
    {i.kind==='audio'&&<div className="admin-mod-audio">{i.thumb!==i.src?<img src={i.thumb} alt=""/>:<AudioLines size={32} aria-hidden/>}<audio controls preload="none" src={i.src}/></div>}
    {i.kind==='video'&&i.video&&<a className="admin-mod-video" href={i.video.watch} target="_blank" rel="noopener noreferrer">Watch on {i.video.watch.includes('vimeo')?'Vimeo':'YouTube'}<ExternalLink size={14} aria-hidden/></a>}
   </div>
   <div className="admin-mod-info">
    <h2>{i.title}</h2>
    <p className="admin-muted">{i.discipline}{i.client?` · for ${i.client}`:''} · {i.kind} · sent {when(i.createdAt)}</p>
    {i.description&&<p className="admin-mod-desc">{i.description}</p>}
    <p className="admin-mod-by"><b>{i.creator.name}</b> · {i.creator.email}{i.creator.handle&&<> · <a href={`/creators/${i.creator.handle}/`} target="_blank" rel="noopener">/{i.creator.handle}</a></>}
     {!i.creator.verified&&<span className="admin-flag">email not confirmed</span>}{i.creator.account!=='active'&&<span className="admin-flag">{i.creator.account}</span>}{i.creator.visibility==='hidden'&&<span className="admin-flag">profile hidden</span>}</p>
    {i.note&&status!=='pending'&&<p className="admin-muted">Note: {i.note}</p>}
    {(status==='pending'||status==='approved')&&<>
     <label className="admin-mod-note"><span>Reason (sent to the creator if you send it back or take it down)</span><input value={notes[i.id]??''} maxLength={500} list={`reasons-${i.id}`} onChange={e=>setNotes({...notes,[i.id]:e.target.value})}/><datalist id={`reasons-${i.id}`}>{REASONS.map(r=><option key={r} value={r}/>)}</datalist></label>
     <div className="admin-mod-actions">
      {status==='pending'&&<button className="button button-primary" disabled={busy===i.id} onClick={()=>decide(i.id,'approve')}><Check size={16} aria-hidden/>Approve</button>}
      {status==='pending'&&<button className="button button-glass" disabled={busy===i.id||!(notes[i.id]??'').trim()} onClick={()=>decide(i.id,'reject')}><X size={16} aria-hidden/>Send back</button>}
      <button className="button button-glass" disabled={busy===i.id||!(notes[i.id]??'').trim()} onClick={()=>decide(i.id,'remove')}><Trash2 size={16} aria-hidden/>Take down</button>
      {i.creator.visibility!=='hidden'&&<button className="button button-glass" onClick={()=>hide(i)}><EyeOff size={16} aria-hidden/>Hide profile</button>}
     </div></>}
   </div>
  </li>)}</ul>}
  {status==='pending'&&(data?.photos?.length??0)>0&&<section className="admin-mod-photos">
   <h2>New profile photos and logos</h2>
   <p className="admin-muted">These go live as soon as they are uploaded. Take down anything that shows contact details or isn’t suitable; the owner gets an email with your reason.</p>
   <ul>{data!.photos!.map(p=>{const k=p.kind+p.userId;return <li key={k} className="admin-card glass">
    <a href={p.src} target="_blank" rel="noopener"><img src={p.src} alt="" width={96} height={96}/></a>
    <div><b>{p.name}</b><p className="admin-muted">{p.kind==='logo'?`Logo · ${p.label??''}`:`Photo · /${p.label??''}`} · {when(p.at)}</p>
     <label className="admin-mod-note"><span>Reason</span><input value={photoNotes[k]??''} maxLength={500} onChange={e=>setPhotoNotes({...photoNotes,[k]:e.target.value})}/></label>
     <button className="button button-glass" disabled={!(photoNotes[k]??'').trim()} onClick={()=>removePhoto(p)}><Trash2 size={16} aria-hidden/>Take down</button></div>
   </li>})}</ul>
  </section>}
 </div>;
}
