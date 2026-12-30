'use client';
import {useEffect,useRef,useState} from 'react';
import {Building2,Check,ImagePlus} from 'lucide-react';
import {accountApi,accountUpload,AccountError,getSession} from '@/lib/account';
import {Notice} from './Shell';

export type BusinessProfile={saved:boolean;name:string;sector:string;location:string;website:string;about:string;logo:string;contactName:string;emailVerified:boolean;sectorOptions:string[]};

/** A business's own details, with a live preview of the card creators see on its briefs. */
export function BusinessEditor(){
 const [b,setB]=useState<BusinessProfile|null>(null);
 const [errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[ok,setOk]=useState(''),[busy,setBusy]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 useEffect(()=>{(async()=>{
  const s=await getSession();if(!s.signedIn){location.assign('/account/sign-in/?next=/account/business/');return}
  const r=await accountApi<{business:BusinessProfile}>('/api/business/profile.php');setB(r.business);
 })().catch(()=>setError('Your business details run on the Pamsika server and are not reachable from here.'))},[]);
 if(!b)return <p className="acct-wait" role="status">{error||'Loading your business details…'}</p>;
 const set=<K extends keyof BusinessProfile>(k:K,v:BusinessProfile[K])=>setB({...b,[k]:v});
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');setOk('');setErrors({});
  try{const first=!b!.saved;const r=await accountApi<{business:BusinessProfile}>('/api/business/profile.php',{name:b!.name,sector:b!.sector,location:b!.location,website:b!.website,about:b!.about});
   setB(r.business);setOk(first?'Saved. Creators now see these details on your briefs.':'Business details saved.')}
  catch(err){if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('Could not save. Try again.')}finally{setBusy(false)}}
 async function logo(f:File){setBusy(true);setError('');setOk('');const fd=new FormData();fd.append('file',f);
  try{const r=await accountUpload<{logo:string}>('/api/business/logo.php',fd);set('logo',r.logo);setOk('Logo updated.')}catch(err){setError(err instanceof Error?err.message:'Upload failed.')}finally{setBusy(false)}}
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 const meta=[b.sector,b.location].filter(Boolean).join(' · ');
 const site=b.website.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');

 return <div className="be">
  <figure className="be-preview" aria-label="How creators see your business">
   <figcaption>How creators see you on your briefs</figcaption>
   <div className="jd-biz">
    <header>{b.logo?<img src={b.logo} alt="" width={64} height={64}/>:<span className="jd-biz-ini" aria-hidden>{(b.name||b.contactName).slice(0,1).toUpperCase()}</span>}
     <div><p className="eyebrow">About the business</p><h2>{b.name||'Your business name'}</h2>{meta&&<p>{meta}</p>}</div></header>
    <p className="jd-biz-about">{b.about||'A few lines about what you do and who your customers are.'}</p>
    {site&&<span className="jd-biz-web">{site}</span>}
   </div>
  </figure>
  {error&&<Notice tone="error">{error}</Notice>}
  {ok&&<Notice tone="ok"><Check size={15} aria-hidden/> {ok} <a href="/account/briefs/new/">Post a brief</a></Notice>}
  <form className="acct-form" onSubmit={save} noValidate>
   <div className="pe-photo be-logo">
    {b.logo?<img src={b.logo} alt="" width={96} height={96}/>:<span aria-hidden><Building2 size={30}/></span>}
    <div><b>Logo</b><button type="button" className="button button-secondary" disabled={busy||!b.saved||!b.emailVerified} onClick={()=>file.current?.click()}><ImagePlus size={16} aria-hidden/>{b.logo?'Change logo':'Add your logo'}</button>
     <small>{!b.emailVerified?'Confirm your email to add a logo.':!b.saved?'Save your details first.':'JPG, PNG or WebP. Square logos look best.'}</small></div>
    <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void logo(f);e.target.value=''}}/>
   </div>
   <div className="form-field"><label htmlFor="be-name">Business name</label><input id="be-name" value={b.name} maxLength={120} autoComplete="organization" placeholder="Chisomo Juices" onChange={e=>set('name',e.target.value)} aria-invalid={!!errors.name} required/>{err('name')}<p className="helper">Shown on your briefs instead of your own name.</p></div>
   <div className="form-grid">
    <div className="form-field"><label htmlFor="be-sector">What kind of business</label><select id="be-sector" value={b.sector} onChange={e=>set('sector',e.target.value)}><option value="">Choose one</option>{b.sectorOptions.map(o=><option key={o}>{o}</option>)}</select></div>
    <div className="form-field"><label htmlFor="be-loc">Where you are</label><input id="be-loc" value={b.location} maxLength={80} placeholder="Lilongwe" onChange={e=>set('location',e.target.value)}/></div>
   </div>
   <div className="form-field"><label htmlFor="be-about">About your business</label><textarea id="be-about" rows={5} maxLength={1500} value={b.about} placeholder="What you make or sell, who your customers are, and the kind of creative work you usually need." onChange={e=>set('about',e.target.value)} aria-invalid={!!errors.about}/><p className="helper">{b.about.length} / 1500. Leave out phone numbers and emails: creators reply to you on Pamsika.</p>{err('about')}</div>
   <div className="form-field"><label htmlFor="be-web">Website (optional)</label><input id="be-web" type="url" inputMode="url" value={b.website} maxLength={200} placeholder="chisomojuices.mw" onChange={e=>set('website',e.target.value)} aria-invalid={!!errors.website}/>{err('website')}</div>
   <button className="button button-primary" type="submit" disabled={busy}>{busy?'Saving…':b.saved?'Save changes':'Save business details'}</button>
  </form>
 </div>;
}
