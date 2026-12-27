'use client';
import {useEffect,useState} from 'react';
import {Briefcase,FileText,Handshake,Plus} from 'lucide-react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from '../Shell';
import {CONTRACT_LABEL,JOB_LABEL,budget,day,mwk,needSession,type Contract,type Job} from './shared';

type Proposal={id:number;jobId:number;jobTitle:string;jobStatus:string;client:string;amount:number;days:number;status:string;threadId:number|null;createdAt:string};
const P_LABEL:Record<string,string>={submitted:'Sent',shortlisted:'Shortlisted',declined:'Not selected',withdrawn:'Withdrawn',hired:'Hired'};

/** One place for both sides: briefs you posted, proposals you sent, and contracts. */
export function JobsHome(){
 const [tab,setTab]=useState<'hiring'|'proposals'|'contracts'>('hiring');
 const [briefs,setJobs]=useState<Job[]|null>(null),[props,setProps]=useState<Proposal[]>([]),[contracts,setContracts]=useState<Contract[]>([]),[error,setError]=useState('');
 useEffect(()=>{(async()=>{
  const s=await needSession('/account/briefs/');if(!s)return;
  const [j,p,c]=await Promise.all([accountApi<{jobs:Job[]}>('/api/market/jobs.php?mine=1'),accountApi<{proposals:Proposal[]}>('/api/market/proposals.php'),accountApi<{contracts:Contract[]}>('/api/market/contracts.php')]);
  setJobs(j.jobs);setProps(p.proposals);setContracts(c.contracts);
  const roles=s.account?.roles??[];const h=location.hash.slice(1);
  setTab(h==='proposals'||h==='contracts'||h==='hiring'?h:roles.includes('creator')&&!roles.includes('organisation')?'proposals':'hiring');
 })().catch(e=>setError(e instanceof AccountError?e.message:'Briefs run on the Pamsika server and are not reachable from here.'))},[]);
 if(!briefs)return <p className="acct-wait" role="status">{error||'Loading…'}</p>;
 const go=(t:typeof tab)=>{setTab(t);history.replaceState(null,'',`#${t}`)};
 const open=contracts.filter(c=>['offered','active','delivered'].includes(c.status)).length;
 return <div className="mk">
  <div className="acct-tabs" role="tablist">
   <button role="tab" aria-selected={tab==='hiring'} onClick={()=>go('hiring')}><Briefcase size={16} aria-hidden/>Hiring <sup>{briefs.length}</sup></button>
   <button role="tab" aria-selected={tab==='proposals'} onClick={()=>go('proposals')}><FileText size={16} aria-hidden/>My proposals <sup>{props.length}</sup></button>
   <button role="tab" aria-selected={tab==='contracts'} onClick={()=>go('contracts')}><Handshake size={16} aria-hidden/>Contracts <sup>{open}</sup></button>
  </div>
  {tab==='hiring'&&<>
   <a className="button button-primary mk-new" href="/account/briefs/new/"><Plus size={16} aria-hidden/>Post a brief</a>
   {briefs.length===0?<p className="acct-muted">You have not posted a brief yet. Posting is free, and creators reply with proposals you can compare.</p>:
   <ul className="mk-list">{briefs.map(j=><li key={j.id}><a href={`/account/briefs/view/?id=${j.id}`}>
    <span><b>{j.title}</b><small>{j.discipline} · {budget(j)} · posted {day(j.createdAt)}</small></span>
    <span className="mk-right">{j.newProposals?<span className="mk-pill is-new">{j.newProposals} new</span>:null}<span className={`mk-pill is-${j.status}`}>{j.status==='open'?`${j.proposals} proposal${j.proposals===1?'':'s'}`:JOB_LABEL[j.status]}</span></span>
   </a></li>)}</ul>}
  </>}
  {tab==='proposals'&&<>
   <a className="button button-secondary mk-new" href="/briefs/">Find briefs</a>
   {props.length===0?<p className="acct-muted">No proposals yet. Browse <a href="/briefs/">open briefs</a> and send one in a few minutes.</p>:
   <ul className="mk-list">{props.map(p=><li key={p.id}><a href={p.threadId?`/account/messages/?t=${p.threadId}`:`/briefs/${p.jobId}/`}>
    <span><b>{p.jobTitle}</b><small>{p.client} · {mwk(p.amount)} in {p.days} days · {day(p.createdAt)}</small></span>
    <span className="mk-right"><span className={`mk-pill is-${p.status}`}>{P_LABEL[p.status]??p.status}</span></span>
   </a></li>)}</ul>}
  </>}
  {tab==='contracts'&&(contracts.length===0?<p className="acct-muted">Contracts appear here once a client makes an offer and the creator accepts it.</p>:
   <ul className="mk-list">{contracts.map(c=><li key={c.id}><a href={`/account/messages/?t=${c.threadId}`}>
    <span><b>{c.title}</b><small>{c.role==='client'?'With':'For'} {c.counterpart} · {mwk(c.amount)}{c.dueDate?` · due ${day(c.dueDate)}`:''}</small></span>
    <span className="mk-right"><span className={`mk-pill is-${c.status}`}>{CONTRACT_LABEL[c.status]}</span></span>
   </a></li>)}</ul>)}
  {error&&<Notice tone="error">{error}</Notice>}
 </div>;
}
