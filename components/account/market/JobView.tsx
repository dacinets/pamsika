'use client';
import {useEffect,useState} from 'react';
import {ExternalLink,MessageSquare,Pencil,Star,X} from 'lucide-react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from '../Shell';
import {JOB_LABEL,budget,day,mwk,needSession,type Job} from './shared';

type Proposal={id:number;creator:{name:string;handle:string|null;headline:string|null;avatar:string};coverLetter:string;amount:number;days:number;status:string;threadId:number|null;createdAt:string};

/** The client's view of one brief: compare proposals, shortlist, decline, talk, hire. */
export function JobView(){
 const [brief,setJob]=useState<Job|null>(null),[props,setProps]=useState<Proposal[]>([]),[error,setError]=useState(''),[posted,setPosted]=useState(false);
 const load=async(id:number)=>{const r=await accountApi<{job:Job;isOwner:boolean;proposals?:Proposal[]}>(`/api/market/jobs.php?id=${id}`);if(!r.isOwner){location.assign(`/briefs/${id}/`);return}setJob(r.job);setProps(r.proposals??[])};
 useEffect(()=>{(async()=>{const s=await needSession(location.pathname+location.search);if(!s)return;const q=new URLSearchParams(location.search);setPosted(q.get('posted')==='1'||q.get('saved')==='1');await load(Number(q.get('id')))})().catch(e=>setError(e instanceof AccountError?e.message:'Could not load the brief.'))},[]);
 if(!brief)return <p className="acct-wait" role="status">{error||'Loading…'}</p>;
 const act=async(body:Record<string,unknown>,path='/api/market/proposals.php')=>{setError('');try{await accountApi(path,body);await load(brief.id)}catch(e){setError(e instanceof AccountError?e.message:'That did not work.')}};
 return <div className="mk">
  {posted&&brief.status==='pending'&&<Notice tone="ok">Thanks. Your brief is waiting for a quick check by the Pamsika team, and we’ll email you as soon as it is live on the open briefs board.</Notice>}
  {posted&&brief.status==='open'&&<Notice tone="ok">Your brief is live on the <a href={`/briefs/${brief.id}/`}>open briefs board</a>. We’ll email you when proposals arrive.</Notice>}
  {!posted&&brief.status==='pending'&&<Notice tone="info">This brief is waiting for approval. Creators can see it once the Pamsika team has checked it.</Notice>}
  {brief.status==='declined'&&<Notice tone="info">We sent this brief back. The reason is in your email. Edit it to send it again.</Notice>}
  {error&&<Notice tone="error">{error}</Notice>}
  <div className="mk-job">
   <p className="acct-step">{brief.discipline} · {budget(brief)} · {JOB_LABEL[brief.status]}</p>
   <h2 className="acct-h">{brief.title}</h2>
   <div className="acct-row">
    {!['pending','declined','removed'].includes(brief.status)&&<a className="button button-secondary" href={`/briefs/${brief.id}/`}><ExternalLink size={15} aria-hidden/>Public page</a>}
    <a className="button button-secondary" href={`/account/briefs/new/?id=${brief.id}`}><Pencil size={15} aria-hidden/>Edit</a>
    {brief.status==='open'?<button className="button button-secondary" onClick={()=>act({action:'close',id:brief.id},'/api/market/jobs.php')}>Stop taking proposals</button>
     :brief.status==='closed'&&<button className="button button-secondary" onClick={()=>act({action:'reopen',id:brief.id},'/api/market/jobs.php')}>Reopen</button>}
   </div>
  </div>
  <h2 className="wm-h">Proposals <sup>{props.length}</sup></h2>
  {props.length===0?<p className="acct-muted">{brief.status==='pending'?'Creators can send proposals once your brief is approved.':'No proposals yet. Creators usually reply within a day or two.'}</p>:
  <ul className="mk-props">{props.map(p=><li key={p.id} className={`is-${p.status}`}>
   <header>
    {p.creator.avatar?<img src={p.creator.avatar} alt="" width={48} height={48}/>:<span className="mk-ini" aria-hidden>{p.creator.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('')}</span>}
    <div><b>{p.creator.name}</b>{p.creator.headline&&<small>{p.creator.headline}</small>}{p.creator.handle&&<a href={`/creators/${p.creator.handle}/`} target="_blank" rel="noopener">See their work</a>}</div>
    <div className="mk-price"><b>{mwk(p.amount)}</b><small>{p.days} day{p.days===1?'':'s'} · {day(p.createdAt)}</small></div>
   </header>
   <p className="mk-letter">{p.coverLetter}</p>
   <div className="acct-row">
    {p.threadId&&<a className="button button-primary" href={`/account/messages/?t=${p.threadId}`}><MessageSquare size={15} aria-hidden/>{p.status==='hired'?'Open contract':'Message and hire'}</a>}
    {p.status==='submitted'&&<button className="button button-secondary" onClick={()=>act({action:'shortlist',id:p.id})}><Star size={15} aria-hidden/>Shortlist</button>}
    {(p.status==='submitted'||p.status==='shortlisted')&&<button className="button button-secondary" onClick={()=>act({action:'decline',id:p.id})}><X size={15} aria-hidden/>Decline</button>}
    {p.status!=='submitted'&&<span className={`mk-pill is-${p.status}`}>{p.status}</span>}
   </div>
  </li>)}</ul>}
 </div>;
}
