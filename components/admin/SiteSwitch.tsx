'use client';
import {useCallback,useEffect,useState} from 'react';
import {Globe,Hourglass,Wrench,ExternalLink,Copy,RefreshCw,CheckCircle2,AlertTriangle} from 'lucide-react';
import {api,ApiError} from './api';

export type SiteMode='live'|'coming-soon'|'maintenance';
export type SiteState={mode:SiteMode;previewUrl:string};
export const SITE_MODE_LABELS:Record<SiteMode,string>={live:'Live','coming-soon':'Coming soon',maintenance:'Maintenance'};

const OPTIONS:{mode:SiteMode;icon:typeof Globe;title:string;body:string;page?:string}[]=[
 {mode:'live',icon:Globe,title:'Live',body:'Everyone sees the full website.'},
 {mode:'coming-soon',icon:Hourglass,title:'Coming soon',body:'Visitors see the “almost done” page. Search engines are asked not to list it. Sign-in and this dashboard keep working.',page:'/coming-soon/'},
 {mode:'maintenance',icon:Wrench,title:'Maintenance',body:'Visitors see “one small change” and search engines are told to come back later (503). Use it while you upload an update.',page:'/maintenance/'},
];

/** What a signed-out visitor gets for the home page right now, read from the gate's header. */
async function visitorSees():Promise<SiteMode>{
 const r=await fetch(`/?check=${Date.now()}`,{credentials:'omit',cache:'no-store',redirect:'manual'});
 const h=r.headers.get('X-Pamsika-Site-Mode');
 return h==='coming-soon'||h==='maintenance'?h:'live';
}

/** Admin → Site: the Coming soon / Maintenance switch and the preview link. */
export function SiteSwitch({onExpired,onChange}:{onExpired:()=>void;onChange:(s:SiteState)=>void}){
 const [state,setState]=useState<SiteState|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [check,setCheck]=useState<'checking'|'ok'|'mismatch'|null>(null),[copied,setCopied]=useState(false);

 const verify=useCallback(async(expected:SiteMode)=>{
  setCheck('checking');
  try{setCheck(await visitorSees()===expected?'ok':'mismatch')}catch{setCheck(null)}
 },[]);
 const apply=useCallback((s:SiteState)=>{setState(s);onChange(s);void verify(s.mode)},[onChange,verify]);
 const fail=useCallback((e:unknown)=>{if(e instanceof ApiError&&e.status===401)onExpired();else setError(e instanceof Error?e.message:'That did not work.')},[onExpired]);

 useEffect(()=>{api<SiteState>('site-mode.php').then(apply,fail)},[apply,fail]);

 async function choose(mode:SiteMode){
  if(!state||mode===state.mode)return;
  if(mode!=='live'&&!confirm(`Switch the whole website to “${SITE_MODE_LABELS[mode]}”? Visitors will only see that page until you switch back.`))return;
  setBusy(true);setError('');
  try{apply(await api<SiteState>('site-mode.php',{method:'POST',body:{mode}}))}catch(e){fail(e)}finally{setBusy(false)}
 }
 async function resetLink(){
  if(!confirm('Make a new preview link? Everyone using the old link goes back to seeing the Coming soon or Maintenance page.'))return;
  setBusy(true);setError('');
  try{apply(await api<SiteState>('site-mode.php',{method:'POST',body:{resetPreview:true}}))}catch(e){fail(e)}finally{setBusy(false)}
 }
 async function copy(){if(!state)return;try{await navigator.clipboard.writeText(state.previewUrl);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{/* select it by hand */}}

 return <div className="admin-site">
  <div className="admin-toolbar"><div><h1>Site switch</h1><p className="admin-muted">Show visitors a Coming soon or Maintenance page instead of the website. You, and anyone with the preview link, still see the real site.</p></div></div>
  {error&&<p className="admin-alert" role="alert">{error}</p>}
  {!state?<div className="admin-card glass"><p className="admin-empty">Loading…</p></div>:<>
   <div className="admin-site-options" role="radiogroup" aria-label="What visitors see">
    {OPTIONS.map(o=>{const on=state.mode===o.mode;const Icon=o.icon;return <div key={o.mode} className={`admin-card glass admin-site-option${on?' is-on':''}`}>
     <button type="button" role="radio" aria-checked={on} disabled={busy} onClick={()=>void choose(o.mode)}>
      <span className="admin-site-icon"><Icon size={18} aria-hidden/></span>
      <span><b>{o.title}</b>{on&&<em>On now</em>}</span>
      <span className="admin-muted">{o.body}</span>
     </button>
     {o.page&&<a className="admin-site-peek" href={o.page} target="_blank" rel="noopener">See the page<ExternalLink size={14} aria-hidden/></a>}
    </div>})}
   </div>

   {state.mode!=='live'&&check&&<p className={`admin-site-check is-${check}`} role="status">
    {check==='checking'?'Checking what visitors see…':check==='ok'?<><CheckCircle2 size={16} aria-hidden/>Checked: signed-out visitors now get the {SITE_MODE_LABELS[state.mode]} page.</>
     :<><AlertTriangle size={16} aria-hidden/>The switch is saved, but visitors still get the full site. The server isn’t reading the switch: see “Coming soon and maintenance” in DEPLOYMENT.md.</>}
   </p>}

   <section className="admin-card glass admin-site-preview">
    <h2>Preview link</h2>
    <p className="admin-muted">Send this to anyone who should see the real site while it’s switched off, such as your lawyer or a tester. It works for 30 days on their device. Make a new link to shut old ones out.</p>
    <div className="admin-site-link"><input readOnly value={state.previewUrl} onFocus={e=>e.currentTarget.select()} aria-label="Preview link"/>
     <button type="button" className="button button-glass" onClick={()=>void copy()}><Copy size={16} aria-hidden/>{copied?'Copied':'Copy'}</button>
     <button type="button" className="button button-glass" disabled={busy} onClick={()=>void resetLink()}><RefreshCw size={16} aria-hidden/>New link</button>
    </div>
   </section>
  </>}
 </div>;
}
