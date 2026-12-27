'use client';
import {useEffect,useRef,useState} from 'react';
import {Camera,Check,Circle,ExternalLink} from 'lucide-react';
import {accountApi,accountUpload,AccountError,getSession} from '@/lib/account';
import {Notice} from './Shell';

export type CreatorProfile={handle:string;saved:boolean;name:string;headline:string;bio:string;location:string;disciplines:string[];links:string[];avatar:string;available:boolean;visibility:'visible'|'hidden';moderationNote:string|null;isPublic:boolean;emailVerified:boolean;disciplineOptions:string[]};
type Work={status:string};

/** What a creator shows the world: address, headline, disciplines, bio, links and photo. */
export function ProfileEditor(){
 const [p,setP]=useState<CreatorProfile|null>(null),[approved,setApproved]=useState(0);
 const [errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[ok,setOk]=useState(''),[busy,setBusy]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 useEffect(()=>{(async()=>{
  const s=await getSession();if(!s.signedIn){location.assign('/account/sign-in/?next=/account/profile/');return}
  const r=await accountApi<{profile:CreatorProfile}>('/api/creator/profile.php');setP({...r.profile,links:[...r.profile.links,'','',''].slice(0,Math.max(3,r.profile.links.length+1))});
  if(r.profile.saved){const w=await accountApi<{work:Work[]}>('/api/creator/work.php');setApproved(w.work.filter(x=>x.status==='approved').length)}
 })().catch(()=>setError('Your profile runs on the Pamsika server and is not reachable from here.'))},[]);
 if(!p)return <p className="acct-wait" role="status">{error||'Loading your profile…'}</p>;
 const set=<K extends keyof CreatorProfile>(k:K,v:CreatorProfile[K])=>setP({...p,[k]:v});
 const toggle=(d:string)=>set('disciplines',p.disciplines.includes(d)?p.disciplines.filter(x=>x!==d):p.disciplines.length>=4?p.disciplines:[...p.disciplines,d]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setOk('');setErrors({});
  try{const r=await accountApi<{profile:CreatorProfile}>('/api/creator/profile.php',{handle:p!.handle,headline:p!.headline,bio:p!.bio,location:p!.location,disciplines:p!.disciplines,links:p!.links.filter(Boolean),available:p!.available});
   setP({...r.profile,links:[...r.profile.links,'',''].slice(0,Math.max(3,r.profile.links.length+1))});setOk(p!.saved?'Profile saved.':'Profile saved. Now add your first piece of work.')}
  catch(err){if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('Could not save. Try again.')}finally{setBusy(false)}}
 async function photo(f:File){setBusy(true);setError('');const fd=new FormData();fd.append('file',f);
  try{const r=await accountUpload<{avatar:string}>('/api/creator/avatar.php',fd);set('avatar',r.avatar)}catch(err){setError(err instanceof Error?err.message:'Upload failed.')}finally{setBusy(false)}}
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 const steps:[boolean,string][]= [[p.emailVerified,'Confirm your email'],[p.saved,'Save your profile'],[approved>0,'Get one piece of work approved']];

 return <div className="pe">
  <div className="pe-status">
   {p.isPublic?<p><Check size={16} aria-hidden/>Your page is live: <a href={`/creators/${p.handle}/`} target="_blank" rel="noopener">pamsika.com/creators/{p.handle}<ExternalLink size={13} aria-hidden/></a></p>
    :<><p className="pe-status-h">Your page goes live when you:</p><ul>{steps.map(([done,label])=><li key={label} className={done?'is-done':''}>{done?<Check size={15} aria-hidden/>:<Circle size={15} aria-hidden/>}{label}</li>)}</ul></>}
   {p.visibility==='hidden'&&<Notice tone="error">Your profile is hidden while we review it.{p.moderationNote?` ${p.moderationNote}`:''}</Notice>}
  </div>
  {error&&<Notice tone="error">{error}</Notice>}
  {ok&&<Notice tone="ok">{ok} {p.saved&&<a href="/account/work/">Add work</a>}</Notice>}
  <form className="acct-form" onSubmit={save} noValidate>
   <div className="pe-photo">
    {p.avatar?<img src={p.avatar} alt="" width={96} height={96}/>:<span aria-hidden>{p.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}</span>}
    <div><b>{p.name}</b><button type="button" className="button button-secondary" disabled={busy||!p.saved||!p.emailVerified} onClick={()=>file.current?.click()}><Camera size={16} aria-hidden/>{p.avatar?'Change photo':'Add a photo'}</button>
     {(!p.saved||!p.emailVerified)&&<small>{!p.emailVerified?'Confirm your email to add a photo.':'Save your profile first.'}</small>}</div>
    <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void photo(f);e.target.value=''}}/>
   </div>
   <div className="form-field"><label htmlFor="pe-handle">Your page address</label><div className="pe-handle"><span>pamsika.com/creators/</span><input id="pe-handle" value={p.handle} onChange={e=>set('handle',e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))} maxLength={30} aria-invalid={!!errors.handle} required/></div>{err('handle')}</div>
   <div className="form-field"><label htmlFor="pe-headline">What you do, in one line</label><input id="pe-headline" value={p.headline} maxLength={120} placeholder="Documentary photographer for NGOs and brands" onChange={e=>set('headline',e.target.value)} aria-invalid={!!errors.headline} required/>{err('headline')}</div>
   <div className="form-field"><label htmlFor="pe-location">Where you work</label><input id="pe-location" value={p.location} maxLength={80} placeholder="Lilongwe, Malawi" onChange={e=>set('location',e.target.value)}/></div>
   <fieldset className="pe-disc"><legend>Disciplines <small>Up to four · {p.disciplines.length} chosen</small></legend>
    <div>{p.disciplineOptions.map(d=><label key={d} className={p.disciplines.includes(d)?'is-on':''}><input type="checkbox" checked={p.disciplines.includes(d)} onChange={()=>toggle(d)} disabled={!p.disciplines.includes(d)&&p.disciplines.length>=4}/>{d}</label>)}</div>{err('disciplines')}
   </fieldset>
   <div className="form-field"><label htmlFor="pe-bio">About you and your work</label><textarea id="pe-bio" value={p.bio} maxLength={2000} rows={6} placeholder="Who you work with, what you’re known for, the kind of projects you want next." onChange={e=>set('bio',e.target.value)}/><p className="helper">{p.bio.length} / 2000. Please don’t add phone numbers or emails: clients contact you through Pamsika.</p>{err('bio')}</div>
   <fieldset className="pe-links"><legend>Links to your work elsewhere</legend>
    {p.links.map((l,i)=><input key={i} type="url" inputMode="url" placeholder={['behance.net/yourname','instagram.com/yourname','yourwebsite.com'][i]??'Another link'} value={l} aria-label={`Link ${i+1}`} onChange={e=>{const links=[...p.links];links[i]=e.target.value;if(i===links.length-1&&e.target.value&&links.length<5)links.push('');set('links',links)}}/>)}
    {err('links')}
   </fieldset>
   <label className="acct-check"><input type="checkbox" checked={p.available} onChange={e=>set('available',e.target.checked)}/><span><b>I’m taking new work.</b> Organisations can invite you to briefs.</span></label>
   <button className="button button-primary" type="submit" disabled={busy}>{busy?'Saving…':'Save profile'}</button>
  </form>
 </div>;
}
