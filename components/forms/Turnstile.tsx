'use client';
import {useCallback,useEffect,useRef,useState} from 'react';

/**
 * Cloudflare Turnstile bot check. The site key comes from /api/site-config.php at run time,
 * so the widget only appears once keys are in the private config; until then forms work without it.
 */
type TurnstileApi={render:(el:HTMLElement,opts:Record<string,unknown>)=>string;reset:(id?:string)=>void;remove:(id:string)=>void};
declare global{interface Window{turnstile?:TurnstileApi}}

let siteKeyPromise:Promise<string>|null=null;
const loadSiteKey=()=>siteKeyPromise??=fetch('/api/site-config.php').then(r=>r.ok?r.json():{}).then((d:{turnstileSiteKey?:string})=>d.turnstileSiteKey||'').catch(()=>'');
let scriptPromise:Promise<void>|null=null;
const loadScript=()=>scriptPromise??=new Promise<void>((resolve,reject)=>{
 if(window.turnstile){resolve();return}
 const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;
 s.onload=()=>resolve();s.onerror=()=>{scriptPromise=null;reject(new Error('turnstile'))};document.head.appendChild(s);
});

/** Returns the widget to place in the form, the current token, whether a token is still needed, whether the check failed to load or run, and a reset. */
export function useTurnstile(action:string){
 const [box,setBox]=useState<HTMLDivElement|null>(null),widget=useRef<string|null>(null);
 const [siteKey,setSiteKey]=useState(''),[token,setToken]=useState(''),[failed,setFailed]=useState(false);
 useEffect(()=>{let live=true;void loadSiteKey().then(k=>{if(live)setSiteKey(k)});return()=>{live=false}},[]);
 useEffect(()=>{
  if(!siteKey||!box)return;let live=true;
  loadScript().then(()=>{
   if(!live||!window.turnstile)return;
   widget.current=window.turnstile.render(box,{sitekey:siteKey,action,theme:document.documentElement.dataset.theme==='light'?'light':'dark',size:'flexible',
    callback:(t:string)=>{setToken(t);setFailed(false)},'expired-callback':()=>setToken(''),'error-callback':()=>{setToken('');setFailed(true)}});
  }).catch(()=>{setFailed(true)/* the server lets people through if the check can't load for them either */});
  return()=>{live=false;if(widget.current&&window.turnstile)window.turnstile.remove(widget.current);widget.current=null};
 },[siteKey,action,box]);
 const reset=useCallback(()=>{setToken('');if(widget.current&&window.turnstile)window.turnstile.reset(widget.current)},[]);
 const element=siteKey?<div className="turnstile-box" ref={setBox}/>:null;
 return {element,token,waiting:!!siteKey&&!token,failed,reset};
}
