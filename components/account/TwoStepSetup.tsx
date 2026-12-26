'use client';
import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {Fingerprint,Smartphone} from 'lucide-react';
import {accountApi,AccountError,passkeyMessage,passkeysSupported,registerPasskey,type AccountSession} from '@/lib/account';
import {Notice} from './Shell';

/**
 * Set up an authenticator app (scan a QR code, type the code) or a passkey.
 * Used during sign-up/first sign-in and from the security page.
 */
export function TwoStepSetup({onDone,initial='app'}:{onDone:(s:AccountSession)=>void;initial?:'app'|'passkey'}){
 const [method,setMethod]=useState<'app'|'passkey'>(initial);
 const [secret,setSecret]=useState(''),[uri,setUri]=useState(''),[qr,setQr]=useState(''),[code,setCode]=useState('');
 /* On a phone you can't scan your own screen: offer a link that opens the authenticator app instead. */
 const [onPhone,setOnPhone]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [canPasskey,setCanPasskey]=useState(false);
 useEffect(()=>{setCanPasskey(passkeysSupported());setOnPhone(matchMedia('(pointer: coarse)').matches)},[]);
 useEffect(()=>{
  if(method!=='app'||secret)return;
  accountApi<{secret:string;uri:string}>('totp-begin.php',{}).then(async r=>{setSecret(r.secret);setUri(r.uri);setQr(await QRCode.toString(r.uri,{type:'svg',margin:1,errorCorrectionLevel:'M',color:{dark:'#0a0f1a',light:'#ffffff'}}))}).catch(e=>setError(e instanceof Error?e.message:'Could not start set-up.'));
 },[method,secret]);
 async function confirm(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');
  try{onDone(await accountApi('totp-enable.php',{code}))}catch(err){setError(err instanceof AccountError?err.message:'That did not work. Try again.')}finally{setBusy(false)}}
 async function passkey(){setBusy(true);setError('');try{onDone(await registerPasskey())}catch(err){setError(passkeyMessage(err))}finally{setBusy(false)}}
 return <div className="acct-setup">
  <div className="acct-tabs" role="tablist" aria-label="Choose your second step">
   <button type="button" role="tab" aria-selected={method==='app'} onClick={()=>setMethod('app')}><Smartphone size={16} aria-hidden/>Authenticator app</button>
   {canPasskey&&<button type="button" role="tab" aria-selected={method==='passkey'} onClick={()=>setMethod('passkey')}><Fingerprint size={16} aria-hidden/>Passkey</button>}
  </div>
  {error&&<Notice tone="error">{error}</Notice>}
  {method==='app'?<form onSubmit={confirm} className="acct-form">
   <ol className="acct-steps">
    <li>Install a free authenticator app, such as Google Authenticator or Microsoft Authenticator.</li>
    <li>{onPhone?'Tap the button to add Pamsika to the app. On a computer, scan the code instead.':'In the app, add an account and scan this code.'}</li>
   </ol>
   {onPhone&&uri&&<a className="button button-secondary acct-open-app" href={uri}><Smartphone size={18} aria-hidden/>Add to my authenticator app</a>}
   <div className={`acct-qr${onPhone?' is-small':''}`} aria-hidden={!qr}>{qr?<span dangerouslySetInnerHTML={{__html:qr}}/>:<span className="acct-qr-wait">Preparing…</span>}</div>
   {secret&&<details className="acct-manual"><summary>Can’t scan? Type this key instead</summary><code>{secret.match(/.{1,4}/g)?.join(' ')}</code></details>}
   <div className="form-field"><label htmlFor="setup-code">3. Enter the 6-digit code the app shows</label><input id="setup-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} value={code} onChange={e=>setCode(e.target.value)} required/></div>
   <button className="button button-primary" type="submit" disabled={busy||!secret}>{busy?'Checking…':'Turn on two-step sign-in'}</button>
  </form>:<div className="acct-form">
   <p>A passkey uses your phone or computer’s fingerprint, face or screen lock. Nothing to type, and it can’t be phished.</p>
   <button type="button" className="button button-primary" onClick={passkey} disabled={busy}><Fingerprint size={18} aria-hidden/>{busy?'Waiting for your device…':'Create a passkey on this device'}</button>
  </div>}
 </div>;
}
