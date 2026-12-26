'use client';
import {useState} from 'react';
import {Copy,Download} from 'lucide-react';
/** Shown once, right after they are made. The visitor confirms they saved them. */
export function RecoveryCodes({codes,onDone,doneLabel='I have saved my codes'}:{codes:string[];onDone:()=>void;doneLabel?:string}){
 const [saved,setSaved]=useState(false),[copied,setCopied]=useState(false);
 const text=`Pamsika recovery codes\nEach code works once. Keep them somewhere safe.\n\n${codes.join('\n')}\n`;
 const download=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='pamsika-recovery-codes.txt';a.click();URL.revokeObjectURL(a.href)};
 return <div className="acct-codes">
  <h2>Save your recovery codes</h2>
  <p>If you lose your phone, each of these codes lets you sign in once. We will not show them again.</p>
  <ol>{codes.map(c=><li key={c}><code>{c}</code></li>)}</ol>
  <div className="acct-row">
   <button type="button" className="button button-secondary" onClick={async()=>{await navigator.clipboard.writeText(text);setCopied(true)}}><Copy size={16} aria-hidden/>{copied?'Copied':'Copy'}</button>
   <button type="button" className="button button-secondary" onClick={download}><Download size={16} aria-hidden/>Download</button>
  </div>
  <label className="acct-check"><input type="checkbox" checked={saved} onChange={e=>setSaved(e.target.checked)}/>I have stored these codes somewhere safe</label>
  <button type="button" className="button button-primary" disabled={!saved} onClick={onDone}>{doneLabel}</button>
 </div>;
}
