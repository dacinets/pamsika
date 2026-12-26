/** Browser client for /api/account and the passkey (WebAuthn) ceremonies. */
export type Account={id:number;email:string;name:string;roles:('creator'|'organisation'|'admin')[];status:'active'|'suspended'|'banned';emailVerified:boolean;totp:boolean;passkeys:number;recoveryCodesLeft:number;hasSecondFactor:boolean};
export type AccountSession={signedIn:boolean;stage?:'password'|'full';mfa?:string|null;account?:Account;adminNeedsPasskey?:boolean;csrf?:string;next?:'verify'|'enrol';recoveryCodes?:string[];created?:boolean;checkEmail?:boolean};
export class AccountError extends Error{constructor(message:string,public status:number,public code?:string,public errors?:Record<string,string>){super(message)}}

let csrf='';
export async function accountApi<T=AccountSession>(path:string,body?:unknown):Promise<T>{
 if(body!==undefined&&!csrf)await accountApi('session.php');
 const r=await fetch(path.startsWith('/')?path:`/api/account/${path}`,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?undefined:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 let data:Record<string,unknown>|null=null;try{data=await r.json()}catch{/* empty */}
 if(data&&typeof data.csrf==='string')csrf=data.csrf;
 if(!r.ok)throw new AccountError((data?.error as string)||'Something went wrong. Please try again.',r.status,data?.code as string|undefined,data?.errors as Record<string,string>|undefined);
 return data as T;
}
export const getSession=()=>accountApi('session.php');

/** Multipart upload with progress (fetch has no upload progress). Same CSRF and error shape as accountApi. */
export async function accountUpload<T>(path:string,form:FormData,onProgress?:(share:number)=>void):Promise<T>{
 if(!csrf)await accountApi('session.php');
 return new Promise<T>((resolve,reject)=>{
  const x=new XMLHttpRequest();x.open('POST',path);x.withCredentials=true;x.setRequestHeader('X-CSRF-Token',csrf);x.responseType='json';x.timeout=180000;
  x.upload.onprogress=e=>{if(e.lengthComputable)onProgress?.(e.loaded/e.total)};
  x.onload=()=>{const d=(x.response??{}) as Record<string,unknown>;if(x.status>=200&&x.status<300)resolve(d as T);else reject(new AccountError((d.error as string)||(x.status===413?'This file is too large.':'The upload did not work. Try again.'),x.status,d.code as string|undefined,d.errors as Record<string,string>|undefined))};
  x.onerror=x.ontimeout=()=>reject(new AccountError('The upload was interrupted. Check your connection and try again.',0));
  x.send(form);
 });
}

/** Only same-site paths are allowed as a place to return to after signing in. */
export function safeNext(raw:string|null,fallback='/account/'){return raw&&raw.startsWith('/')&&!raw.startsWith('//')&&!raw.includes('\\')?raw:fallback}

/* ---------------- Passkeys ---------------- */
const fromB64=(s:string)=>{const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4));return Uint8Array.from(b,c=>c.charCodeAt(0)).buffer};
const toB64=(buf:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
type Cred={id:string;type:string;transports?:string[]};
export const passkeysSupported=()=>typeof window!=='undefined'&&!!window.PublicKeyCredential&&!!navigator.credentials;

export async function registerPasskey(label=''){
 const {options}=await accountApi<{options:{publicKey:Record<string,unknown>&{challenge:string;user:{id:string;name:string;displayName:string};excludeCredentials?:Cred[]}}}>('passkey-options.php',{mode:'register'});
 const pk=options.publicKey;
 const cred=await navigator.credentials.create({publicKey:{...pk,challenge:fromB64(pk.challenge),user:{...pk.user,id:fromB64(pk.user.id)},excludeCredentials:(pk.excludeCredentials??[]).map(c=>({...c,id:fromB64(c.id)}))} as unknown as PublicKeyCredentialCreationOptions}) as PublicKeyCredential|null;
 if(!cred)throw new AccountError('No passkey was created.',400);
 const res=cred.response as AuthenticatorAttestationResponse;
 return accountApi('passkey-register.php',{clientDataJSON:toB64(res.clientDataJSON),attestationObject:toB64(res.attestationObject),label});
}

export async function signInWithPasskey(){
 const {options}=await accountApi<{options:{publicKey:Record<string,unknown>&{challenge:string;allowCredentials?:Cred[]}}}>('passkey-options.php',{mode:'login'});
 const pk=options.publicKey;
 const cred=await navigator.credentials.get({publicKey:{...pk,challenge:fromB64(pk.challenge),allowCredentials:(pk.allowCredentials??[]).map(c=>({...c,id:fromB64(c.id)}))} as unknown as PublicKeyCredentialRequestOptions}) as PublicKeyCredential|null;
 if(!cred)throw new AccountError('The passkey was not used.',400);
 const res=cred.response as AuthenticatorAssertionResponse;
 return accountApi('passkey-login.php',{id:toB64(cred.rawId),clientDataJSON:toB64(res.clientDataJSON),authenticatorData:toB64(res.authenticatorData),signature:toB64(res.signature)});
}

/** Friendlier words for the browser's own passkey errors. */
export function passkeyMessage(e:unknown){
 if(e instanceof AccountError)return e.message;
 if(e instanceof DOMException&&e.name==='NotAllowedError')return 'The passkey request was cancelled or timed out.';
 if(e instanceof DOMException&&e.name==='InvalidStateError')return 'This device already has a passkey for your account.';
 return 'Your device could not use a passkey here. Use your authenticator app instead.';
}
