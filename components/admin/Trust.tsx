'use client';
import {useCallback,useEffect,useState} from 'react';
import {api,ApiError} from './api';

type Signal={id:number;source:string;score:number;reasons:string[];excerpt:string;ai:string|null;reporter:string|null;at:string};
type Case={id:number;score:number;status:string;outcome:string|null;note:string|null;openedAt:string;decidedAt:string|null;decidedBy:string|null;priorActions:number;
 user:{id:number;name:string;email:string;status:string;joined:string;handle:string|null;roles:string[]};signals:Signal[]};
type Data={cases:Case[];counts:Record<string,number>;aiCheck:boolean};
const when=(utc:string)=>new Date(utc.replace(' ','T')+'Z').toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const SOURCE:Record<string,string>={message:'Message',report:'Report',proposal:'Proposal',job:'Brief post',profile:'Profile',review:'Review'};
const OUTCOME:Record<string,string>={dismiss:'Dismissed',warn:'Warned',suspend:'Suspended',ban:'Banned'};

/** Possible off-platform deals. Detection only opens a case: a person here decides each one. */
export function Trust({onExpired}:{onExpired:()=>void}){
 const [status,setStatus]=useState<'open'|'closed'>('open'),[data,setData]=useState<Data|null>(null),[error,setError]=useState('');
 const [notes,setNotes]=useState<Record<number,string>>({}),[busy,setBusy]=useState<number|null>(null);
 const load=useCallback(async()=>{setError('');try{setData(await api<Data>(`trust.php?status=${status}`))}catch(e){if(e instanceof ApiError&&e.status===401)onExpired();else setError(e instanceof Error?e.message:'Could not load cases.')}},[status,onExpired]);
 useEffect(()=>{void load()},[load]);
 async function decide(c:Case,outcome:'dismiss'|'warn'|'suspend'|'ban'){
  if(outcome==='ban'&&!confirm(`Close ${c.user.name}’s account? They are signed out everywhere and emailed the reason.`))return;
  setBusy(c.id);setError('');try{await api('trust.php',{method:'POST',body:{caseId:c.id,outcome,note:notes[c.id]??''}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(null)}}
 async function restore(c:Case){const note=notes[c.id]??'';setBusy(c.id);setError('');try{await api('trust.php',{method:'POST',body:{userId:c.user.id,outcome:'restore',note}});await load()}catch(e){setError(e instanceof Error?e.message:'That did not work.')}finally{setBusy(null)}}
 return <div className="admin-mod">
  <div className="admin-toolbar"><div><h1>Trust cases</h1><p className="admin-muted">Messages, posts and reports that look like a deal moving off Pamsika. Nothing happens to an account until someone here decides.{data&&!data.aiCheck?' The AI second check is off.':''}</p></div></div>
  <div className="admin-mod-tabs" role="tablist">{(['open','closed'] as const).map(k=><button key={k} role="tab" aria-selected={status===k} onClick={()=>setStatus(k)}>{k==='open'?'Open':'Decided'}<span>{data?.counts[k]??0}</span></button>)}</div>
  {error&&<p className="admin-alert" role="alert">{error}</p>}
  {!data?<p className="admin-muted">Loading…</p>:data.cases.length===0?<div className="admin-card glass"><p className="admin-empty">{status==='open'?'No open cases.':'Nothing decided yet.'}</p></div>:
  <ul className="admin-trust-list">{data.cases.map(c=><li key={c.id} className="admin-card glass">
   <header className="admin-trust-head">
    <div><h2>{c.user.name}</h2><p className="admin-muted">{c.user.email} · {c.user.roles.join(' and ')||'member'} · joined {when(c.user.joined)}{c.user.handle&&<> · <a href={`/creators/${c.user.handle}/`} target="_blank" rel="noopener">/{c.user.handle}</a></>}</p></div>
    <div className="admin-trust-score"><b>{c.score}</b><span>points</span></div>
   </header>
   <p className="admin-muted">Opened {when(c.openedAt)} · account {c.user.status}{c.priorActions>0?` · ${c.priorActions} earlier action${c.priorActions>1?'s':''}`:' · no earlier actions'}</p>
   <ol className="admin-trust-signals">{c.signals.map(s=><li key={s.id}>
    <p className="admin-trust-meta"><b>{SOURCE[s.source]??s.source}</b> · {s.score} pts · {when(s.at)}{s.reporter&&<> · reported by {s.reporter}</>}</p>
    {s.reasons.length>0&&<p className="admin-trust-reasons">{s.reasons.join(' · ')}</p>}
    {s.excerpt&&<blockquote>{s.excerpt}</blockquote>}
    {s.ai&&<p className="admin-muted">AI check: {s.ai}</p>}
   </li>)}</ol>
   {c.status==='open'?<div className="admin-mod-actions">
    <textarea aria-label="Note to the member" rows={2} placeholder="What you saw and what happens next. The member reads this (not needed to dismiss)." value={notes[c.id]??''} onChange={e=>setNotes({...notes,[c.id]:e.target.value})}/>
    <div className="admin-mod-buttons">
     <button className="button button-secondary" disabled={busy===c.id} onClick={()=>void decide(c,'dismiss')}>Dismiss, false alarm</button>
     <button className="button button-secondary" disabled={busy===c.id} onClick={()=>void decide(c,'warn')}>Warn</button>
     <button className="button button-secondary" disabled={busy===c.id} onClick={()=>void decide(c,'suspend')}>Suspend</button>
     <button className="button button-primary admin-danger" disabled={busy===c.id} onClick={()=>void decide(c,'ban')}>Ban</button>
    </div></div>
   :<div className="admin-mod-actions"><p><b>{OUTCOME[c.outcome??'']??c.outcome}</b>{c.decidedBy&&` by ${c.decidedBy}`}{c.decidedAt&&` · ${when(c.decidedAt)}`}{c.note&&<> · {c.note}</>}</p>
    {(c.user.status==='suspended'||c.user.status==='banned')&&<><textarea aria-label="Note to the member" rows={2} placeholder="Why the account is back." value={notes[c.id]??''} onChange={e=>setNotes({...notes,[c.id]:e.target.value})}/>
     <div className="admin-mod-buttons"><button className="button button-secondary" disabled={busy===c.id} onClick={()=>void restore(c)}>Restore the account</button></div></>}
   </div>}
  </li>)}</ul>}
 </div>;
}
