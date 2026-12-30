'use client';
import {useEffect,useState} from 'react';
import {Fingerprint,KeyRound} from 'lucide-react';
import {accountApi,AccountError,getSession,passkeyMessage,passkeysSupported,safeNext,signInWithPasskey,type AccountSession} from '@/lib/account';
import {Notice} from './Shell';
import {TwoStepSetup} from './TwoStepSetup';
import {RecoveryCodes} from './RecoveryCodes';
import {useTurnstile} from '@/components/forms/Turnstile';

/** Password, then the second step (code, passkey or recovery code), or first-time set-up. */
export function SignIn(){
 const [step,setStep]=useState<'loading'|'password'|'verify'|'enrol'|'codes'>('loading');
 const [session,setSession]=useState<AccountSession|null>(null);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[code,setCode]=useState('');
 const [useRecovery,setUseRecovery]=useState(false),[codes,setCodes]=useState<string[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 /* Cloudflare bot check on the password step. If it can't load, sign-in still works (the server allows a few tries). */
 const bot=useTurnstile('login');
 /* Each step is shorter or longer than the last: bring its start into view. */
 useEffect(()=>{if(!['details','password','loading'].includes(step))document.querySelector('.acct-card')?.scrollIntoView({block:'start',behavior:'instant'})},[step]);
 const next=()=>safeNext(new URLSearchParams(location.search).get('next'));
 const finish=(s:AccountSession)=>{if(s.recoveryCodes?.length){setCodes(s.recoveryCodes);setStep('codes');return}location.assign(next())};

 useEffect(()=>{
  const q=new URLSearchParams(location.search);
  if(q.get('reset')==='1')setNotice('Your password was changed. Sign in with the new one.');
  getSession().then(s=>{setSession(s);if(s.signedIn)location.assign(next());else if(s.stage==='password')setStep(s.account?.hasSecondFactor?'verify':'enrol');else setStep('password')}).catch(()=>{setStep('password');setError('Sign-in runs on the Pamsika server and is not reachable from here.')});
 },[]);

 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn()}catch(err){setError(err instanceof AccountError?err.message:'Could not reach Pamsika. Check your connection and try again.')}finally{setBusy(false)}}
 const submitPassword=(e:React.FormEvent)=>{e.preventDefault();if(bot.waiting&&!bot.failed){setError('Please wait for the security check to finish, then try again.');return}void run(async()=>{try{const s=await accountApi('login.php',{email,password,turnstile:bot.token});setSession(s);setPassword('');setStep(s.next==='enrol'?'enrol':'verify')}finally{bot.reset()}})};
 const submitCode=(e:React.FormEvent)=>{e.preventDefault();void run(async()=>finish(await accountApi('second-factor.php',useRecovery?{recovery:code}:{code})))};
 const passkey=async()=>{setBusy(true);setError('');try{finish(await signInWithPasskey())}catch(err){setError(passkeyMessage(err))}finally{setBusy(false)}};
 const restart=()=>void run(async()=>{await accountApi('logout.php',{});setStep('password');setSession(null)});

 if(step==='loading')return <p className="acct-wait" role="status">Checking your session…</p>;
 if(step==='codes')return <RecoveryCodes codes={codes} onDone={()=>location.assign(next())} doneLabel="Continue"/>;
 if(step==='enrol')return <>
  <p className="acct-step">One more step</p><h2 className="acct-h">Set up two-step sign-in</h2>
  <p className="acct-muted">Every Pamsika account needs it. It takes about a minute.</p>
  <TwoStepSetup onDone={finish}/>
  <button type="button" className="acct-link" onClick={restart}>Use a different account</button>
 </>;
 if(step==='verify'){
  const hasPasskey=(session?.account?.passkeys??0)>0&&passkeysSupported();
  return <>
   <p className="acct-step">Step 2 of 2</p><h2 className="acct-h">Confirm it’s you</h2>
   {error&&<Notice tone="error">{error}</Notice>}
   {hasPasskey&&<button type="button" className="button button-primary acct-wide" onClick={passkey} disabled={busy}><Fingerprint size={18} aria-hidden/>Use my passkey</button>}
   {(session?.account?.totp||useRecovery)&&<form className="acct-form" onSubmit={submitCode}>
    {hasPasskey&&<p className="acct-or"><span>or</span></p>}
    <div className="form-field"><label htmlFor="si-code">{useRecovery?'A recovery code':'The 6-digit code from your authenticator app'}</label>
     <input id="si-code" autoFocus autoComplete="one-time-code" inputMode={useRecovery?'text':'numeric'} maxLength={useRecovery?16:7} value={code} onChange={e=>setCode(e.target.value)} required/></div>
    <button className={`button ${hasPasskey?'button-secondary':'button-primary'}`} type="submit" disabled={busy}>{busy?'Checking…':'Sign in'}</button>
   </form>}
   <button type="button" className="acct-link" onClick={()=>{setUseRecovery(!useRecovery);setCode('')}}><KeyRound size={14} aria-hidden/>{useRecovery?'Use my authenticator app instead':'Lost your phone? Use a recovery code'}</button>
   <button type="button" className="acct-link" onClick={restart}>Use a different account</button>
  </>;
 }
 return <form className="acct-form" onSubmit={submitPassword}>
  <p className="acct-step">Step 1 of 2</p>
  {notice&&<Notice tone="ok">{notice}</Notice>}
  {error&&<Notice tone="error">{error}</Notice>}
  <div className="form-field"><label htmlFor="si-email">Email</label><input id="si-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
  <div className="form-field"><label htmlFor="si-password">Password</label><input id="si-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></div>
  {bot.element}
  <button className="button button-primary" type="submit" disabled={busy}>{busy?'Signing in…':'Continue'}</button>
  <p className="acct-alt"><a href="/account/reset/">Forgot your password?</a> · New here? <a href="/account/sign-up/">Create a free account</a></p>
 </form>;
}
