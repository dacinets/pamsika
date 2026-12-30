'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,AudioLines,Image as ImageIcon,Pencil,Trash2,UploadCloud,Video} from 'lucide-react';
import {accountApi,accountUpload,AccountError,getSession} from '@/lib/account';
import {Notice} from './Shell';

type Kind='image'|'audio'|'video';
type Work={id:number;title:string;description:string;discipline:string;kind:Kind;client:string;src:string;thumb:string;width:number|null;height:number|null;video:{watch:string;embed:string}|null;status:'pending'|'approved'|'rejected';note:string|null;createdAt:string};
const STATUS:Record<Work['status'],string>={pending:'In review',approved:'Live',rejected:'Needs changes'};
const LIMITS={image:'JPG, PNG or WebP, up to 15 MB. At least 1200 pixels wide looks best.',audio:'MP3, M4A, WAV or OGG, up to 20 MB. Add a cover image if you have one.',video:'Paste a YouTube or Vimeo link. Video files are not uploaded here.'};

/** Add, edit, order and remove work samples. Every new piece waits for review. */
export function WorkManager(){
 const [work,setWork]=useState<Work[]|null>(null),[disciplines,setDisciplines]=useState<string[]>([]),[mine,setMine]=useState<string[]>([]),[limit,setLimit]=useState(24);
 const [kind,setKind]=useState<Kind>('image'),[file,setFile]=useState<File|null>(null),[cover,setCover]=useState<File|null>(null),[preview,setPreview]=useState('');
 const [f,setF]=useState({title:'',description:'',discipline:'',client:'',url:'',rights:false});
 const [errors,setErrors]=useState<Record<string,string>>({}),[error,setError]=useState(''),[ok,setOk]=useState(''),[progress,setProgress]=useState<number|null>(null);
 const [editing,setEditing]=useState<number|null>(null),[edit,setEdit]=useState({title:'',description:'',discipline:'',client:''});
 const [drag,setDrag]=useState(false);const input=useRef<HTMLInputElement>(null);

 useEffect(()=>{(async()=>{
  const s=await getSession();if(!s.signedIn){location.assign('/account/sign-in/?next=/account/work/');return}
  const p=await accountApi<{profile:{saved:boolean;disciplines:string[]}}>('/api/creator/profile.php');
  if(!p.profile.saved){location.assign('/account/profile/?first=1');return}
  setMine(p.profile.disciplines);setF(x=>({...x,discipline:p.profile.disciplines[0]??''}));
  const r=await accountApi<{work:Work[];limit:number;disciplines:string[]}>('/api/creator/work.php');setWork(r.work);setLimit(r.limit);setDisciplines(r.disciplines);
 })().catch(e=>setError(e instanceof AccountError?e.message:'Your work runs on the Pamsika server and is not reachable from here.'))},[]);
 useEffect(()=>{if(!file||kind!=='image'){setPreview('');return}const u=URL.createObjectURL(file);setPreview(u);return()=>URL.revokeObjectURL(u)},[file,kind]);

 if(!work)return <p className="acct-wait" role="status">{error||'Loading your work…'}</p>;
 const choose=(fl:File|undefined)=>{if(!fl)return;setFile(fl);setErrors({});if(!f.title)setF(x=>({...x,title:fl.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,120)}))};
 const order=[...mine,...disciplines.filter(d=>!mine.includes(d))];
 async function upload(e:React.FormEvent){e.preventDefault();setError('');setOk('');setErrors({});
  if(kind!=='video'&&!file){setErrors({file:'Choose a file first.'});return}
  const fd=new FormData();fd.append('kind',kind);Object.entries(f).forEach(([k,v])=>fd.append(k,typeof v==='boolean'?(v?'1':'0'):v));
  if(file&&kind!=='video')fd.append('file',file);if(cover&&kind==='audio')fd.append('cover',cover);
  setProgress(0);
  try{const r=await accountUpload<{work:Work[]}>('/api/creator/work.php',fd,setProgress);setWork(r.work);setFile(null);setCover(null);setF(x=>({...x,title:'',description:'',client:'',url:'',rights:false}));setOk('Thanks. We’ll review it, usually within a day, and email you when it’s live.')}
  catch(err){if(err instanceof AccountError){setError(err.message);setErrors(err.errors??{})}else setError('The upload did not work.')}finally{setProgress(null)}}
 async function act(body:Record<string,unknown>,done=''){setError('');setOk('');try{const r=await accountApi<{work:Work[]}>('/api/creator/work.php',body);setWork(r.work);setEditing(null);if(done)setOk(done)}catch(err){setError(err instanceof AccountError?err.message:'That did not work.')}}
 const move=(i:number,d:-1|1)=>{const ids=work.map(w=>w.id);[ids[i],ids[i+d]]=[ids[i+d],ids[i]];void act({action:'order',ids})};
 const err=(k:string)=>errors[k]?<p className="field-error">{errors[k]}</p>:null;
 const full=work.filter(w=>w.status!=='rejected').length>=limit;

 return <div className="wm">
  {error&&<Notice tone="error">{error}</Notice>}
  {ok&&<Notice tone="ok">{ok}</Notice>}
  {full?<Notice tone="info">You are showing {limit} pieces, the most a profile can hold. Remove one to add another.</Notice>:
  <form className="acct-form wm-form" onSubmit={upload} noValidate>
   <div className="acct-tabs" role="tablist" aria-label="What are you adding?">
    {([['image','Image',ImageIcon],['audio','Audio',AudioLines],['video','Video link',Video]] as const).map(([k,l,I])=><button key={k} type="button" role="tab" aria-selected={kind===k} onClick={()=>{setKind(k);setFile(null);setErrors({})}}><I size={16} aria-hidden/>{l}</button>)}
   </div>
   {kind==='video'?<div className="form-field"><label htmlFor="wm-url">YouTube or Vimeo link</label><input id="wm-url" type="url" inputMode="url" placeholder="https://youtu.be/…" value={f.url} onChange={e=>setF({...f,url:e.target.value})} aria-invalid={!!errors.url}/>{err('url')}</div>
   :<div className={`wm-drop${drag?' is-drag':''}${file?' has-file':''}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);choose(e.dataTransfer.files[0])}}>
    {preview?<img src={preview} alt=""/>:<UploadCloud size={28} aria-hidden/>}
    <p>{file?<b>{file.name}</b>:<>Drop a file here, or</>} <button type="button" className="acct-link" onClick={()=>input.current?.click()}>{file?'choose another':'choose one'}</button></p>
    <input ref={input} type="file" hidden accept={kind==='image'?'image/jpeg,image/png,image/webp':'audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg,.m4a'} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/>
   </div>}
   <p className="helper">{LIMITS[kind]}</p>{err('file')}
   {kind==='audio'&&<div className="form-field"><label htmlFor="wm-cover">Cover image (optional)</label><input id="wm-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCover(e.target.files?.[0]??null)}/></div>}
   <div className="form-grid">
    <div className="form-field"><label htmlFor="wm-title">Title</label><input id="wm-title" value={f.title} maxLength={120} onChange={e=>setF({...f,title:e.target.value})} aria-invalid={!!errors.title}/>{err('title')}</div>
    <div className="form-field"><label htmlFor="wm-disc">Discipline</label><select id="wm-disc" value={f.discipline} onChange={e=>setF({...f,discipline:e.target.value})} aria-invalid={!!errors.discipline}>{order.map(d=><option key={d}>{d}</option>)}</select>{err('discipline')}</div>
   </div>
   <div className="form-field"><label htmlFor="wm-client">Made for (optional)</label><input id="wm-client" value={f.client} maxLength={120} placeholder="Client or project name, if you may say it" onChange={e=>setF({...f,client:e.target.value})}/></div>
   <div className="form-field"><label htmlFor="wm-desc">About this piece (optional)</label><textarea id="wm-desc" rows={3} maxLength={1200} value={f.description} placeholder="The brief, your role, what you used." onChange={e=>setF({...f,description:e.target.value})} aria-invalid={!!errors.description}/>{err('description')}</div>
   <label className="acct-check"><input type="checkbox" checked={f.rights} onChange={e=>setF({...f,rights:e.target.checked})} aria-invalid={!!errors.rights}/><span>I made this work (or led it), I have permission to show it, and it contains no one’s private details.</span></label>{err('rights')}
   {progress!==null&&<div className="wm-progress" role="progressbar" aria-valuenow={Math.round(progress*100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${progress*100}%`}}/></div>}
   <button className="button button-primary" type="submit" disabled={progress!==null}>{progress!==null?(progress<1?`Uploading ${Math.round(progress*100)}%`:'Processing…'):'Send for review'}</button>
  </form>}

  <h2 className="wm-h">Your work <sup>{work.length}</sup></h2>
  {work.length===0?<p className="acct-muted">Nothing yet. Your first approved piece makes your page public.</p>:
  <ul className="wm-list">{work.map((w,i)=><li key={w.id} className={`is-${w.status}`}>
   <div className="wm-thumb">{w.kind==='video'?<Video size={22} aria-hidden/>:w.kind==='audio'&&w.thumb===w.src?<AudioLines size={22} aria-hidden/>:<img src={w.thumb} alt="" loading="lazy"/>}</div>
   <div className="wm-body">
    {editing===w.id?<form className="acct-form" onSubmit={e=>{e.preventDefault();void act({action:'update',id:w.id,...edit},w.status==='approved'?'Saved. The change goes live after a quick review.':'Saved.')}}>
     <input aria-label="Title" value={edit.title} maxLength={120} onChange={e=>setEdit({...edit,title:e.target.value})}/>
     <select aria-label="Discipline" value={edit.discipline} onChange={e=>setEdit({...edit,discipline:e.target.value})}>{order.map(d=><option key={d}>{d}</option>)}</select>
     <input aria-label="Made for" value={edit.client} maxLength={120} placeholder="Made for" onChange={e=>setEdit({...edit,client:e.target.value})}/>
     <textarea aria-label="About this piece" rows={3} maxLength={1200} value={edit.description} onChange={e=>setEdit({...edit,description:e.target.value})}/>
     <div className="acct-row"><button className="button button-primary">Save</button><button type="button" className="button button-secondary" onClick={()=>setEditing(null)}>Cancel</button></div>
    </form>:<>
     <p className="wm-title"><b>{w.title}</b><span className={`wm-badge is-${w.status}`}>{STATUS[w.status]}</span></p>
     <p className="wm-meta">{w.discipline}{w.client?` · for ${w.client}`:''}</p>
     {w.status==='rejected'&&w.note&&<p className="wm-note"><b>Why:</b> {w.note}</p>}
    </>}
   </div>
   {editing!==w.id&&<div className="wm-tools">
    <button type="button" className="acct-icon" aria-label={`Move ${w.title} up`} disabled={i===0} onClick={()=>move(i,-1)}><ArrowUp size={15} aria-hidden/></button>
    <button type="button" className="acct-icon" aria-label={`Move ${w.title} down`} disabled={i===work.length-1} onClick={()=>move(i,1)}><ArrowDown size={15} aria-hidden/></button>
    <button type="button" className="acct-icon" aria-label={`Edit ${w.title}`} onClick={()=>{setEditing(w.id);setEdit({title:w.title,description:w.description,discipline:w.discipline,client:w.client})}}><Pencil size={15} aria-hidden/></button>
    <button type="button" className="acct-icon" aria-label={`Remove ${w.title}`} onClick={()=>{if(confirm(`Remove “${w.title}”? This deletes the file.`))void act({action:'delete',id:w.id},'Removed.')}}><Trash2 size={15} aria-hidden/></button>
   </div>}
  </li>)}</ul>}
 </div>;
}
