'use client';
import {useCallback,useEffect,useState} from 'react';
import {BarChart3,Inbox,ShieldAlert,ShieldCheck,Wallet,LogOut,LockKeyhole,ArrowUpRight,Fingerprint,Power} from 'lucide-react';
import {Logo} from '@/components/brand/Logo';
import {SiteLink} from '@/components/site/SiteLink';
import {api,ApiError,setCsrf,type Session} from './api';
import {Overview} from './Overview';
import {Leads} from './Leads';
import {Moderation} from './Moderation';
import {Trust} from './Trust';
import {Payments} from './Payments';
import {SiteSwitch,SITE_MODE_LABELS,type SiteState} from './SiteSwitch';

type Tab='overview'|'leads'|'moderation'|'trust'|'payments'|'site';
export function AdminApp(){
 const [session,setSession]=useState<Session|null>(null);
 const [error,setError]=useState('');
 const [gate,setGate]=useState<'signed_out'|'passkey_required'>('signed_out');
 const [tab,setTab]=useState<Tab>('overview');
 const [site,setSite]=useState<SiteState|null>(null);

 const load=useCallback(async()=>{
  try{const s=await api<Session>('session.php');if(s.csrf)setCsrf(s.csrf);setSession(s);setError('');
   // Also hands this admin the preview cookie, so the real site stays visible while the switch is on.
   api<SiteState>('site-mode.php').then(setSite,()=>{/* shown on the Site tab */});}
  catch(e){
   const status=e instanceof ApiError?e.status:0;
   setGate(e instanceof ApiError&&e.code==='passkey_required'?'passkey_required':'signed_out');
   setError(status===401||status===403?'':status===503?'The dashboard can’t reach its database. Check the private config file on the server.':'The dashboard API isn’t reachable. It runs on the Bluehost server, not in local `next dev`.');
   setSession({signedIn:false});
  }
 },[]);
 useEffect(()=>{void load();setTab(location.hash==='#leads'?'leads':location.hash==='#moderation'?'moderation':location.hash==='#trust'?'trust':location.hash==='#payments'?'payments':location.hash==='#site'?'site':'overview');},[load]);
 const switchTab=(next:Tab)=>{setTab(next);history.replaceState(null,'',next==='overview'?'#':`#${next}`);};
 const onExpired=useCallback(()=>setSession({signedIn:false}),[]);

 if(!session)return <main className="admin-loading" role="status">Loading dashboard…</main>;
 if(!session.signedIn)return <SignInGate gate={gate} notice={error}/>;

 async function signOut(){try{await api('logout.php',{method:'POST'})}finally{location.assign('/account/sign-in/?next=/admin/')}}

 return <div className="admin-shell">
  <header className="admin-top glass">
   <SiteLink href="/" aria-label="Back to the Pamsika website" className="admin-brand"><Logo width={120}/><span>Dashboard</span></SiteLink>
   <nav className="admin-tabs" aria-label="Dashboard sections">
    <button type="button" aria-current={tab==='overview'?'page':undefined} onClick={()=>switchTab('overview')}><BarChart3 size={16} aria-hidden/>Analytics</button>
    <button type="button" aria-current={tab==='leads'?'page':undefined} onClick={()=>switchTab('leads')}><Inbox size={16} aria-hidden/>Leads</button>
    <button type="button" aria-current={tab==='moderation'?'page':undefined} onClick={()=>switchTab('moderation')}><ShieldCheck size={16} aria-hidden/>Moderation</button>
    <button type="button" aria-current={tab==='trust'?'page':undefined} onClick={()=>switchTab('trust')}><ShieldAlert size={16} aria-hidden/>Trust</button>
    <button type="button" aria-current={tab==='payments'?'page':undefined} onClick={()=>switchTab('payments')}><Wallet size={16} aria-hidden/>Payments</button>
    <button type="button" aria-current={tab==='site'?'page':undefined} onClick={()=>switchTab('site')}><Power size={16} aria-hidden/>Site{site&&site.mode!=='live'&&<span className="admin-site-badge">{SITE_MODE_LABELS[site.mode]}</span>}</button>
   </nav>
   <div className="admin-user"><span>{session.email}</span><SiteLink className="admin-icon-button" href="/" target="_blank" rel="noopener" aria-label="Open website in a new tab"><ArrowUpRight size={16} aria-hidden/></SiteLink><button type="button" className="admin-icon-button" onClick={signOut} aria-label="Sign out"><LogOut size={16} aria-hidden/></button></div>
  </header>
  <main className="admin-main" id="main">{tab==='overview'?<Overview onExpired={onExpired} onOpenLeads={()=>switchTab('leads')}/>:tab==='leads'?<Leads onExpired={onExpired}/>:tab==='moderation'?<Moderation onExpired={onExpired}/>:tab==='trust'?<Trust onExpired={onExpired}/>:tab==='payments'?<Payments onExpired={onExpired}/>:<SiteSwitch onExpired={onExpired} onChange={setSite}/>}</main>
 </div>;
}

/** Admins sign in like everyone else, with two steps. The dashboard also needs a passkey sign-in. */
function SignInGate({gate,notice}:{gate:'signed_out'|'passkey_required';notice:string}){
 const passkey=gate==='passkey_required';
 return <main className="admin-login-wrap" id="main"><div className="admin-login glass">
  <Logo width={140}/>
  <h1>{passkey?<Fingerprint size={20} aria-hidden/>:<LockKeyhole size={20} aria-hidden/>}{passkey?'Passkey needed':'Dashboard sign in'}</h1>
  <p className="admin-muted">{passkey?'You are signed in, but the dashboard needs a sign-in with your passkey. Add one on your security page if you have not yet, then sign in again with it.':'Analytics and enquiries for the Pamsika website. Sign in with your Pamsika account and its second step.'}</p>
  {notice&&<p className="admin-alert" role="status">{notice}</p>}
  {passkey?<SiteLink className="button button-primary" href="/account/security/">Go to my security page</SiteLink>
   :<SiteLink className="button button-primary" href="/account/sign-in/?next=/admin/">Sign in</SiteLink>}
 </div></main>;
}
