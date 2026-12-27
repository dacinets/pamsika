'use client';
import {useCallback,useEffect,useState} from 'react';
import {AudioLines,Check,ExternalLink,EyeOff,Trash2,X} from 'lucide-react';
import {api,ApiError} from './api';

type Item={id:number;title:string;description:string;discipline:string;kind:'image'|'audio'|'video';client:string;src:string;thumb:string;video:{watch:string;embed:string}|null;status:string;note:string|null;createdAt:string;reviewedAt:string|null;rights:boolean;
 creator:{id:number;name:string;email:string;handle:string|null;verified:boolean;account:string;visibility:string|null}};
type Photo={userId:number;kind:'avatar'|'logo';src:string;name:string;label:string|null;email:string;at:string};
type Queue={items:Item[];counts:Record<string,number>;status:string;photos?:Photo[]};
const TABS:[string,string][]= [['pending','To review'],['approved','Live'],['rejected','Sent back'],['removed','Taken down']];
const when=(utc:string)=>new Date(utc.replace(' ','T')+'Z').toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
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
 async function hide(i:Item){if(!confirm(`Hide ${i.creator.name}’s whole profile from the public site?`))return;
  try{await api('moderation.php',{method:'POST',body:{profile:i.creator.id,visibility:'hidden',note:notes[i.id]??''}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}}

 return <div className="admin-mod">
  <div className="admin-toolbar"><div><h1>Moderation</h1><p className="admin-muted">Every Creative Market sample waits here until someone approves it. Creators get an email either way.</p></div></div>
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
