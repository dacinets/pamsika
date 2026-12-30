'use client';
import {useEffect,useState} from 'react';
import {accountApi,AccountError} from '@/lib/account';
import {Notice} from './Shell';
import {useTurnstile} from '@/components/forms/Turnstile';

/** Ask for a reset link, or, arriving from one, choose a new password. */
export function Reset(){
 const [token,setToken]=useState<string|null>(null),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false);
 const bot=useTurnstile('password_forgot');
 useEffect(()=>{setToken(new URLSearchParams(location.search).get('token'))},[]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn()}catch(e){setError(e instanceof AccountError?e.message:'Could not reach Pamsika. Try again.')}finally{setBusy(false)}}
 if(token)return <form className="acct-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await accountApi('password.php',{action:'reset',token,password});location.assign('/account/sign-in/?reset=1')})}}>
  {error&&<Notice tone="error">{error}</Notice>}
  <div className="form-field"><label htmlFor="rs-pw">New password</label><input id="rs-pw" type="password" autoComplete="new-password" minLength={12} value={password} onChange={e=>setPassword(e.target.value)} required/><p className="helper">At least 12 characters. Every device will be signed out, and you will still need your phone or passkey to sign in.</p></div>
  <button className="button button-primary" disabled={busy}>{busy?'Saving…':'Set new password'}</button>
 </form>;
 if(sent)return <Notice tone="ok">If that email has a Pamsika account, a reset link is on its way. It works for one hour.</Notice>;
 return <form className="acct-form" onSubmit={e=>{e.preventDefault();if(bot.waiting){setError('Please wait for the security check to finish, then try again.');return}void run(async()=>{try{await accountApi('password.php',{action:'forgot',email,turnstile:bot.token})}catch(err){bot.reset();throw err}setSent(true)})}}>
  {error&&<Notice tone="error">{error}</Notice>}
  <div className="form-field"><label htmlFor="rs-email">Your account email</label><input id="rs-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
  {bot.element}
  <button className="button button-primary" disabled={busy}>{busy?'Sending…':'Email me a reset link'}</button>
  <p className="acct-alt"><a href="/account/sign-in/">Back to sign in</a></p>
 </form>;
}
