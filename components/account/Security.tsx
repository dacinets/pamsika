'use client';
import {useCallback,useEffect,useState} from 'react';
import {Fingerprint,KeyRound,LogOut,MonitorSmartphone,Smartphone,Trash2} from 'lucide-react';
import {accountApi,AccountError,getSession,passkeyMessage,passkeysSupported,registerPasskey,type AccountSession} from '@/lib/account';
import {Notice} from './Shell';
import {TwoStepSetup} from './TwoStepSetup';
import {RecoveryCodes} from './RecoveryCodes';

type Passkey={id:number;label:string;created_at:string;last_used_at:string|null};
type Device={label:string;first_seen:string;last_seen:string};
const day=(s:string|null)=>s?new Date(s.replace(' ','T')+'Z').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'never';

/** Everything about how the visitor signs in. Sensitive changes ask for the password again. */
export function Security(){
 const [s,setS]=useState<AccountSession|null>(null);
 const [keys,setKeys]=useState<Passkey[]>([]),[devices,setDevices]=useState<Device[]>([]);
 const [panel,setPanel]=useState<''|'app'|'confirm-app'|'confirm-passkey'|'codes'|'password'|'off'|`remove-${number}`>('');
 const [codes,setCodes]=useState<string[]>([]);
 const [pw,setPw]=useState(''),[nextPw,setNextPw]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[ok,setOk]=useState('');
 const load=useCallback(async()=>{
  const session=await getSession();
  if(!session.signedIn){location.assign('/account/sign-in/?next=/account/security/');return}
  setS(session);const l=await accountApi<{passkeys:Passkey[];devices:Device[]}>('passkeys.php');setKeys(l.passkeys);setDevices(l.devices);
 },[]);
 useEffect(()=>{load().catch(()=>setError('Your account runs on the Pamsika server and is not reachable from here.'))},[load]);
 async function run(fn:()=>Promise<void>,done=''){setBusy(true);setError('');setOk('');try{await fn();setOk(done);setPw('');setNextPw('')}catch(e){setError(e instanceof AccountError?e.message:'That did not work. Try again.')}finally{setBusy(false)}}
 const close=()=>{setPanel('');setPw('')};
 const acct=s?.account;
 if(!acct)return <p className="acct-wait" role="status">{error||'Loading your security settings…'}</p>;
 const pwField=<div className="form-field"><label htmlFor="sec-pw">Your current password</label><input id="sec-pw" type="password" autoComplete="current-password" value={pw} onChange={e=>setPw(e.target.value)} required/></div>;
 const addPasskey=()=>{setBusy(true);setError('');registerPasskey().then(()=>{setOk('Passkey added. We emailed you about the change.');return load()}).catch(e=>setError(passkeyMessage(e))).finally(()=>setBusy(false))};
 /* Adding or changing a second step asks for the password first (the server checks it too). */
 const confirmForm=(then:()=>void)=><form className="acct-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await accountApi('reauth.php',{password:pw});setPanel('');then()})}}>
  <p className="acct-muted">To keep your account safe, confirm it’s you before changing how you sign in.</p>{pwField}<button className="button button-primary" disabled={busy}>Continue</button></form>;

 return <div className="acct-sec">
  {s?.adminNeedsPasskey&&<Notice tone="info">The admin dashboard needs a passkey sign-in. {acct.passkeys?'Sign out, then sign in again with your passkey.':'Add a passkey below, then sign in again with it.'}</Notice>}
  {error&&<Notice tone="error">{error}</Notice>}
  {ok&&<Notice tone="ok">{ok}</Notice>}
  {codes.length>0&&<RecoveryCodes codes={codes} onDone={()=>{setCodes([]);void load()}} doneLabel="Done"/>}

  <section className="acct-item">
   <header><Smartphone size={20} aria-hidden/><div><h2>Authenticator app</h2><p>{acct.totp?'On. Your app gives a new 6-digit code every 30 seconds.':'Off.'}</p></div>
    {acct.totp?<button type="button" className="acct-link" onClick={()=>setPanel(panel==='off'?'':'off')}>Turn off</button>:<button type="button" className="button button-secondary" onClick={()=>setPanel(panel==='confirm-app'?'':'confirm-app')}>Set up</button>}</header>
   {panel==='confirm-app'&&confirmForm(()=>setPanel('app'))}
   {panel==='app'&&<TwoStepSetup initial="app" onDone={r=>{setPanel('');if(r.recoveryCodes)setCodes(r.recoveryCodes);void load()}}/>}
   {panel==='off'&&<form className="acct-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await accountApi('totp-disable.php',{password:pw});close();await load()},'The authenticator app is turned off. Your passkey is now your second step.')}}>
    {acct.passkeys===0&&<Notice tone="info">Add a passkey first. Every account needs at least one second step.</Notice>}
    {pwField}<button className="button button-secondary" disabled={busy||acct.passkeys===0}>Turn off the app</button></form>}
  </section>

  <section className="acct-item">
   <header><Fingerprint size={20} aria-hidden/><div><h2>Passkeys</h2><p>{acct.passkeys?`${acct.passkeys} saved. Sign in with your fingerprint, face or screen lock.`:'None yet. A passkey is the safest way to sign in.'}</p></div>
    {passkeysSupported()&&<button type="button" className="button button-secondary" disabled={busy} onClick={()=>setPanel(panel==='confirm-passkey'?'':'confirm-passkey')}>Add a passkey</button>}</header>
   {panel==='confirm-passkey'&&confirmForm(addPasskey)}
   {keys.length>0&&<ul className="acct-list">{keys.map(k=><li key={k.id}><span><b>{k.label}</b><small>Added {day(k.created_at)} · last used {day(k.last_used_at)}</small></span>
    <button type="button" className="acct-icon" aria-label={`Remove ${k.label}`} onClick={()=>setPanel(`remove-${k.id}`)}><Trash2 size={16} aria-hidden/></button>
    {panel===`remove-${k.id}`&&<form className="acct-form acct-inline" onSubmit={e=>{e.preventDefault();void run(async()=>{await accountApi('passkeys.php',{id:k.id,password:pw});close();await load()},'Passkey removed.')}}>{pwField}<button className="button button-secondary" disabled={busy}>Remove</button></form>}
   </li>)}</ul>}
  </section>

  <section className="acct-item">
   <header><KeyRound size={20} aria-hidden/><div><h2>Recovery codes</h2><p>{acct.recoveryCodesLeft} of 10 left. Each one signs you in once if you lose your phone.</p></div>
    <button type="button" className="button button-secondary" onClick={()=>setPanel(panel==='codes'?'':'codes')}>Make new codes</button></header>
   {panel==='codes'&&<form className="acct-form" onSubmit={e=>{e.preventDefault();void run(async()=>{const r=await accountApi('recovery-codes.php',{password:pw});setCodes(r.recoveryCodes??[]);close()})}}>
    <p className="acct-muted">Your old codes stop working straight away.</p>{pwField}<button className="button button-primary" disabled={busy}>Make 10 new codes</button></form>}
  </section>

  <section className="acct-item">
   <header><KeyRound size={20} aria-hidden/><div><h2>Password</h2><p>Changing it signs out every other device.</p></div>
    <button type="button" className="button button-secondary" onClick={()=>setPanel(panel==='password'?'':'password')}>Change</button></header>
   {panel==='password'&&<form className="acct-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await accountApi('password.php',{action:'change',password:pw,next:nextPw});close();await load()},'Password changed. Other devices were signed out.')}}>
    {pwField}<div className="form-field"><label htmlFor="sec-new">New password</label><input id="sec-new" type="password" autoComplete="new-password" minLength={12} value={nextPw} onChange={e=>setNextPw(e.target.value)} required/><p className="helper">At least 12 characters.</p></div>
    <button className="button button-primary" disabled={busy}>Change password</button></form>}
  </section>

  <section className="acct-item">
   <header><MonitorSmartphone size={20} aria-hidden/><div><h2>Where you’re signed in</h2><p>We email you when a new device signs in.</p></div>
    <button type="button" className="button button-secondary" disabled={busy} onClick={()=>void run(async()=>{await accountApi('logout.php',{everywhere:true});location.assign('/account/sign-in/')})}><LogOut size={16} aria-hidden/>Sign out everywhere</button></header>
   {devices.length>0&&<ul className="acct-list">{devices.map(d=><li key={d.label+d.first_seen}><span><b>{d.label}</b><small>First seen {day(d.first_seen)} · last seen {day(d.last_seen)}</small></span></li>)}</ul>}
  </section>
 </div>;
}
