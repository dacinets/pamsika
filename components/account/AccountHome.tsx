'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,BadgeCheck,Briefcase,Building2,Images,MessagesSquare,LayoutDashboard,LogOut,MailWarning,ShieldCheck} from 'lucide-react';
import {accountApi,AccountError,getSession,type AccountSession} from '@/lib/account';
import {Notice} from './Shell';

/** The signed-in home: who you are, what's set up, and what to do next. */
export function AccountHome(){
 const [s,setS]=useState<AccountSession|null>(null),[error,setError]=useState(''),[sent,setSent]=useState(false),[welcome,setWelcome]=useState(false);
 useEffect(()=>{
  setWelcome(new URLSearchParams(location.search).get('welcome')==='1');
  getSession().then(r=>{if(!r.signedIn)location.assign('/account/sign-in/?next=/account/');else setS(r)}).catch(()=>setError('Your account runs on the Pamsika server and is not reachable from here.'));
 },[]);
 const a=s?.account;
 if(!a)return <p className="acct-wait" role="status">{error||'Loading your account…'}</p>;
 const resend=async()=>{try{await accountApi('verify-email.php',{resend:true});setSent(true)}catch(e){setError(e instanceof AccountError?e.message:'Could not send it.')}};
 return <div className="acct-home">
  {welcome&&<Notice tone="ok">Welcome to Pamsika, {a.name.split(' ')[0]}. Your account is protected with two-step sign-in.</Notice>}
  {error&&<Notice tone="error">{error}</Notice>}
  {a.status==='suspended'&&<Notice tone="error">This account is suspended while we review a report. You can still read your account, but not change anything. We have emailed you the details.</Notice>}
  {!a.emailVerified&&<div className="acct-banner"><MailWarning size={20} aria-hidden/><p>Confirm your email to publish work and reply to briefs. We sent a link to <b>{a.email}</b>.</p><button type="button" className="button button-secondary" onClick={resend} disabled={sent}>{sent?'Sent':'Send again'}</button></div>}
  <div className="acct-tiles">
   <a className="acct-tile" href="/account/messages/"><MessagesSquare size={22} aria-hidden/><b>Messages</b><span>Conversations about briefs, with their contracts</span></a>
   <a className="acct-tile" href="/account/briefs/"><Briefcase size={22} aria-hidden/><b>Briefs and contracts</b><span>{a.roles.includes('organisation')?'Post a brief and compare proposals':'Your proposals and contracts'}</span></a>
   <a className="acct-tile" href="/account/security/"><ShieldCheck size={22} aria-hidden/><b>Security</b><span>{[a.totp&&'Authenticator app',a.passkeys&&`${a.passkeys} passkey${a.passkeys>1?'s':''}`].filter(Boolean).join(' · ')} · {a.recoveryCodesLeft} recovery codes</span></a>
   {a.roles.includes('organisation')&&<a className="acct-tile" href="/account/business/"><Building2 size={22} aria-hidden/><b>Your business</b><span>Name, logo and the details creators see on your briefs</span></a>}
   {a.roles.includes('creator')?<><a className="acct-tile" href="/account/profile/"><BadgeCheck size={22} aria-hidden/><b>Your creator page</b><span>Headline, disciplines, bio and links</span></a>
    <a className="acct-tile" href="/account/work/"><Images size={22} aria-hidden/><b>Your work</b><span>Add images, audio and video links for review</span></a></>
   :<a className="acct-tile is-soon" href="/account/profile/"><BadgeCheck size={22} aria-hidden/><b>Show your work too</b><span>Set up a free creator page alongside your organisation.</span></a>}
   
   {a.roles.includes('admin')&&<a className="acct-tile" href="/admin/"><LayoutDashboard size={22} aria-hidden/><b>Admin dashboard</b><span>{s?.adminNeedsPasskey?'Needs a passkey sign-in':'Analytics, leads and moderation'}</span><ArrowUpRight size={16} aria-hidden/></a>}
  </div>
  <button type="button" className="acct-link" onClick={async()=>{await accountApi('logout.php',{});location.assign('/')}}><LogOut size={14} aria-hidden/>Sign out</button>
 </div>;
}
