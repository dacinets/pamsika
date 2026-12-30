'use client';
import {useEffect,useState} from 'react';
import {accountApi,AccountError,type AccountSession} from '@/lib/account';
import {Notice} from './Shell';
import {TwoStepSetup} from './TwoStepSetup';
import {RecoveryCodes} from './RecoveryCodes';
import {useTurnstile} from '@/components/forms/Turnstile';

/** Sign-up in three steps: details, two-step set-up, recovery codes. */
export function SignUp(){
 const [step,setStep]=useState<'details'|'setup'|'codes'|'check'>('details');
 const [form,setForm]=useState({name:'',email:'',password:'',creator:true,organisation:false,terms:false,website:''});
 const [errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [codes,setCodes]=useState<string[]>([]);
 const bot=useTurnstile('signup');
 /* Each step is shorter or longer than the last: bring its start into view. */
 useEffect(()=>{if(!['details','password','loading'].includes(step))document.querySelector('.acct-card')?.scrollIntoView({block:'start',behavior:'instant'})},[step]);
 const set=(k:keyof typeof form)=>(e:React.ChangeEvent<HTMLInputElement>)=>setForm(f=>({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value}));
 async function submit(e:React.FormEvent){e.preventDefault();if(bot.waiting){setError('Please wait for the security check to finish, then try again.');return}setBusy(true);setError('');setErrors({});
  try{
   const r=await accountApi('signup.php',{name:form.name,email:form.email,password:form.password,roles:[form.creator&&'creator',form.organisation&&'organisation'].filter(Boolean),terms:form.terms,website:form.website,turnstile:bot.token});
   setStep(r.created?'setup':'check');
  }catch(err){bot.reset();if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('Could not reach Pamsika. Check your connection and try again.')}
  finally{setBusy(false)}}
 const done=(s:AccountSession)=>{if(s.recoveryCodes?.length){setCodes(s.recoveryCodes);setStep('codes')}else location.assign('/account/')};
 const fieldError=(k:string)=>errors[k]?<p className="field-error" id={`su-${k}-error`}>{errors[k]}</p>:null;

 if(step==='check')return <Notice tone="ok">Check your inbox. If this email can be used, we have sent the next step there.</Notice>;
 if(step==='setup')return <><p className="acct-step">Step 2 of 3 · Two-step sign-in</p><h2 className="acct-h">Protect your account</h2><TwoStepSetup onDone={done}/></>;
 if(step==='codes')return <><p className="acct-step">Step 3 of 3 · Recovery codes</p><RecoveryCodes codes={codes} onDone={()=>location.assign('/account/?welcome=1')} doneLabel="Go to my account"/></>;
 return <form className="acct-form" onSubmit={submit} noValidate>
  <p className="acct-step">Step 1 of 3 · Your details</p>
  {error&&<Notice tone="error">{error}</Notice>}
  <fieldset className="acct-roles"><legend>I am joining as</legend>
   <label><input type="checkbox" checked={form.creator} onChange={set('creator')}/><span><b>A creator</b><small>Show your work and get hired</small></span></label>
   <label><input type="checkbox" checked={form.organisation} onChange={set('organisation')}/><span><b>An organisation</b><small>Post briefs and hire creators</small></span></label>
  </fieldset>
  {fieldError('roles')}
  <div className="form-field"><label htmlFor="su-name">Your name</label><input id="su-name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} required/>{fieldError('name')}</div>
  <div className="form-field"><label htmlFor="su-email">Email</label><input id="su-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} required/>{fieldError('email')}</div>
  <div className="form-field"><label htmlFor="su-password">Password</label><input id="su-password" type="password" autoComplete="new-password" minLength={12} value={form.password} onChange={set('password')} aria-invalid={!!errors.password} aria-describedby="su-password-help" required/><p className="helper" id="su-password-help">At least 12 characters. A short sentence you can remember works well.</p>{fieldError('password')}</div>
  <input className="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')}/>
  <label className="acct-check"><input type="checkbox" checked={form.terms} onChange={set('terms')} aria-invalid={!!errors.terms}/><span>I agree to the <a href="/legal/terms/" target="_blank" rel="noopener">terms</a>, including keeping work and payment for Creative Market briefs on Pamsika, and the <a href="/legal/privacy/" target="_blank" rel="noopener">privacy policy</a>.</span></label>
  {fieldError('terms')}
  {bot.element}
  <button className="button button-primary" type="submit" disabled={busy}>{busy?'Creating your account…':'Create a free account'}</button>
  <p className="acct-alt">Already have an account? <a href="/account/sign-in/">Sign in</a></p>
  <p className="acct-guide-link">New here? <a href={form.organisation&&!form.creator?'/creative-market/#guide-business-sign-up':'/creative-market/#guide-creator-sign-up'} target="_blank" rel="noopener">Watch the 2-minute guide</a></p>
 </form>;
}
