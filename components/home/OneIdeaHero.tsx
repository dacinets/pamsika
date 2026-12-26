'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Bookmark,Heart,MessageCircle,Send} from 'lucide-react';
import {ButtonLink,TextLink} from '@/components/site/UI';

/**
 * Home hero: "One idea, four lives".
 * One illustrative product idea (a Malawian orange drink, "Lalanje") lives five
 * moments as the visitor scrolls: a pencil sketch, a creator's photograph, an
 * AdLab film frame, a billboard on a city street at dusk, and a post in a phone
 * feed. A single frame element travels between those positions, so the visitor
 * watches the same idea change form instead of a slideshow of separate pictures.
 *
 * One scroll position drives everything: JavaScript turns it into a progress value
 * p (0 to 4, with a hold at each stage) and writes the frame's rectangle and the
 * layer strengths as CSS custom properties. React only re-renders when the active
 * stage changes. With reduced motion the stage rail jumps between stages without
 * scrolling; without JavaScript the hero rests on the photograph with the full copy.
 */
const STAGES=[
 {n:'01',label:'Idea',where:'A brief and a pencil',line:'starts on paper.',body:'Every Pamsika project begins as a sketch: who it is for, and what it should make them feel.',credit:'Sketch · the brief'},
 {n:'02',label:'Craft',where:'Creative Market',line:'meets its maker.',body:'Creative Market matches the idea with the right creator. Here, a product photographer gives it light.',credit:'Photography · Creative Market'},
 {n:'03',label:'Film',where:'AdLab',line:'becomes a story.',body:'AdLab turns the picture into a film, with sound and a line people remember.',credit:'Film · AdLab'},
 {n:'04',label:'Street',where:'Out of home',line:'takes the street.',body:'Then it goes where your customers already are: the road to work, the market, the bus stage.',credit:'Billboard · AdLab'},
 {n:'05',label:'Feed',where:'Social',line:'lives in every feed.',body:'And into the feeds they scroll every evening. One idea, carried everywhere. That is Pamsika.',credit:'Social · AdLab'},
] as const;
const LAST=STAGES.length-1;
type Rect={x:number;y:number;w:number;h:number;r:number};
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

/** Where the frame sits at each stage, and where the phone sits, for a W×H stage. */
function layout(W:number,H:number){
 const narrow=W<900;
 const top=narrow?Math.max(H*.5,330):104, bottom=narrow?H-92:H-118;
 const x0=narrow?16:W*.47, x1=narrow?W-16:W*.965;
 const rw=x1-x0, rh=bottom-top, cx=(x0+x1)/2, cy=(top+bottom)/2;
 const fit=(aspect:number,maxW:number,maxH:number,yc=cy,r=8):Rect=>{const w=Math.min(maxW,maxH*aspect);const h=w/aspect;return {x:cx-w/2,y:yc-h/2,w,h,r};};
 const sketch=fit(16/9,rw*.94,rh*.88,cy,6);
 const photo=fit(16/9,rw*.94,rh*.88,cy,10);
 // Full-bleed on wide screens; on phones a full-width band under the copy, shot wider than 16:9.
 const film:Rect=narrow?{x:0,y:top-24,w:W,h:rh+48,r:0}:{x:0,y:0,w:W,h:H,r:0};
 const ratio=narrow?1.85:2.39;
 const board=fit(2.25,rw*(narrow?.92:.84),rh*.62,top+rh*(narrow?.36:.4),2);
 const ph=Math.min(rh*.98,620), pw=ph/2.05;
 const phone={x:cx-pw/2,y:cy-ph/2,w:pw,h:ph};
 const inset=Math.max(8,pw*.04), mw=pw-inset*2;
 const media:Rect={x:phone.x+inset,y:phone.y+ph*.14,w:mw,h:mw*1.25,r:4};
 return {rects:[sketch,photo,film,board,media],phone,letterbox:Math.max(0,(film.h-film.w/ratio)/2),narrow};
}

export function OneIdeaHero(){
 const root=useRef<HTMLElement>(null);
 const [stage,setStage]=useState(1);
 const [mode,setMode]=useState<'static'|'scroll'|'reduced'>('static');
 const pRef=useRef(1);
 const rails=useRef<(HTMLElement|null)[]>([]);
 const stageRef=useRef(1);

 /** Writes every layer for progress p (0 to LAST). */
 const paint=useCallback((p:number)=>{
  const el=root.current;if(!el)return;
  const W=el.clientWidth, H=window.innerHeight;
  const {rects,phone,letterbox}=layout(W,H), media=rects[LAST];
  const i=Math.min(LAST-1,Math.floor(p)), f=ease(clamp(p-i));
  const a=rects[i], b=rects[i+1];
  const s=el.style;
  s.setProperty('--fx',`${lerp(a.x,b.x,f)}px`);s.setProperty('--fy',`${lerp(a.y,b.y,f)}px`);
  s.setProperty('--fw',`${lerp(a.w,b.w,f)}px`);s.setProperty('--fh',`${lerp(a.h,b.h,f)}px`);
  s.setProperty('--fr',`${lerp(a.r,b.r,f)}px`);
  s.setProperty('--rot',`${-2.4*(1-ease(clamp(p)))}deg`);
  const film=clamp(1-Math.abs(p-2));
  s.setProperty('--reveal',`${ease(clamp(p))}`);
  s.setProperty('--notes',`${clamp(1-p*2.2)}`);
  s.setProperty('--film',`${film}`);
  s.setProperty('--filmui',`${clamp(1-Math.abs(p-2)*2.4)}`);
  s.setProperty('--lb',`${letterbox*ease(film)}px`);
  s.setProperty('--street',`${clamp(1-Math.abs(p-3)*1.15)}`);
  s.setProperty('--board',`${clamp(1-Math.abs(p-3)*2.6)}`);
  const ph=clamp((p-3)*1.25);
  s.setProperty('--phone',`${ph}`);
  s.setProperty('--px',`${phone.x}px`);s.setProperty('--py',`${phone.y}px`);s.setProperty('--pw',`${phone.w}px`);s.setProperty('--ph',`${phone.h}px`);
  s.setProperty('--pft',`${media.y-phone.y+media.h+14}px`);
  rails.current.forEach((bar,k)=>bar?.style.setProperty('--fill',`${clamp(p-k+1)}`));
  const st=Math.round(p);
  if(st!==stageRef.current){stageRef.current=st;setStage(st);}
 },[]);

 useEffect(()=>{
  const el=root.current;if(!el)return;
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0;
  /** Scroll position to progress, holding still for a moment at each stage. */
  const read=()=>{
   const r=el.getBoundingClientRect(), span=Math.max(1,el.offsetHeight-window.innerHeight);
   const t=clamp(-r.top/span)*LAST, k=Math.min(LAST-1,Math.floor(t)), u=t-k;
   return k+clamp((u-.28)/.52);
  };
  const frame=()=>{raf=0;const p=read();pRef.current=p;paint(p);};
  const onScroll=()=>{if(!raf)raf=requestAnimationFrame(frame);};
  const onResize=()=>paint(pRef.current);
  const apply=()=>{
   window.removeEventListener('scroll',onScroll);
   if(mq.matches){setMode('reduced');pRef.current=LAST;paint(LAST);}
   else{setMode('scroll');window.addEventListener('scroll',onScroll,{passive:true});requestAnimationFrame(frame);}
  };
  apply();
  mq.addEventListener('change',apply);window.addEventListener('resize',onResize);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onResize);mq.removeEventListener('change',apply);};
 },[paint]);

 const goTo=(k:number)=>{
  const el=root.current;if(!el)return;
  if(mode!=='scroll'){pRef.current=k;paint(k);return;}
  const span=el.offsetHeight-window.innerHeight;
  const t=k===LAST?1:(k+.14)/LAST;
  window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY+span*t,behavior:'smooth'});
 };

 const cur=STAGES[stage];
 return <section ref={root} className={`one-idea oi-${mode}`} data-theme="dark" data-stage={stage} aria-labelledby="oi-title">
  <div className="oi-pin">
   <div className="oi-street" aria-hidden="true">
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
     <defs>
      <linearGradient id="oi-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a16"/><stop offset=".55" stopColor="#0d2348"/><stop offset=".82" stopColor="#3a2a3a"/><stop offset="1" stopColor="#b8571a"/></linearGradient>
      <radialGradient id="oi-glow" cx=".5" cy="1" r=".6"><stop offset="0" stopColor="#ff7a00" stopOpacity=".55"/><stop offset="1" stopColor="#ff7a00" stopOpacity="0"/></radialGradient>
     </defs>
     <rect width="1600" height="900" fill="url(#oi-sky)"/>
     <rect y="560" width="1600" height="340" fill="url(#oi-glow)"/>
     <g fill="#050912">
      <path d="M0 720V610h70v-40h60v40h40v-90h110v120h50v-60h90v-50h70v80h60v-30h120v70h40v-110h130v90h60v-40h80v60h70v-70h100v100h50v-50h90v-80h120v130h60v-40h90V720Z"/>
      <rect x="0" y="718" width="1600" height="182"/>
     </g>
     <g fill="#ffcf8a" opacity=".55">
      {[[120,640],[150,662],[300,600],[320,628],[520,610],[560,640],[700,632],[930,600],[960,640],[1150,650],[1180,610],[1340,560],[1380,600],[1420,640]].map(([x,y])=><rect key={`${x}-${y}`} x={x} y={y} width="10" height="12"/>)}
     </g>
     <g className="oi-traffic">
      <rect className="oi-car a" x="-200" y="742" width="180" height="3" rx="1.5" fill="#ffd9a0"/>
      <rect className="oi-car b" x="-200" y="752" width="120" height="3" rx="1.5" fill="#ff3b2f"/>
      <rect className="oi-car c" x="-200" y="764" width="220" height="3" rx="1.5" fill="#ffe7c2"/>
     </g>
    </svg>
   </div>

   <div className="oi-phone" aria-hidden="true">
    <div className="oi-phone-top"><span className="oi-avatar">L</span><span><b>lalanje.mw</b><small>Illustrative concept</small></span></div>
    <div className="oi-phone-foot">
     <div className="oi-phone-icons"><Heart size={18}/><MessageCircle size={18}/><Send size={18}/><Bookmark size={18}/></div>
     <p><b>lalanje.mw</b> Cold. Bright. Ours. Squeezed in Malawi.</p>
    </div>
   </div>

   <figure className="oi-frame" aria-hidden="true">
    <img className="oi-sketch" src="/media/home/sketch-1280.webp" srcSet="/media/home/sketch-640.webp 640w, /media/home/sketch-1280.webp 1280w, /media/home/sketch-1672.webp 1672w" sizes="(max-width:899px) 92vw, 50vw" width="1672" height="941" alt="" fetchPriority="high"/>
    <div className="oi-photo"><img src="/media/citrus-1280.webp" srcSet="/media/citrus-640.webp 640w, /media/citrus-1280.webp 1280w, /media/citrus-1672.webp 1672w" sizes="100vw" width="1672" height="941" alt=""/></div>
    <span className="oi-scan"/>
    <svg className="oi-notes" viewBox="0 0 160 90" preserveAspectRatio="none">
     <path d="M66 6c14-6 30-3 33 12 4 18 2 46 1 62-1 8-20 9-32 6-8-2-9-20-9-38 0-18-2-36 7-42Z" fill="none" stroke="#e8590c" strokeWidth=".7" strokeLinecap="round"/>
     <path d="M104 22c10-4 18-6 24-6" fill="none" stroke="#e8590c" strokeWidth=".5" strokeLinecap="round"/>
    </svg>
    <span className="oi-note n1">the bottle is the hero</span>
    <span className="oi-note n2">cold. bright. ours.</span>
    <span className="oi-note n3">Lilongwe, 3 pm heat</span>
    <span className="oi-lb top"/><span className="oi-lb bottom"/>
    <span className="oi-film-ui"><span className="oi-rec">REC</span><span>00:00:04:12</span><span>Scope</span></span>
    <span className="oi-subtitle">Cold. Bright. Ours.</span>
    <span className="oi-board"><b>Lalanje</b><span>Cold. Bright. Ours.</span><small>Squeezed in Malawi</small></span>
    <figcaption className="oi-credit">{cur.credit} <em>· Illustrative concept</em></figcaption>
   </figure>

   <div className="oi-scrim" aria-hidden="true"/>

   <div className="oi-copy container">
    <p className="oi-step"><span>{cur.n}</span>{cur.label}<em>{cur.where}</em></p>
    <h1 id="oi-title"><span className="oi-h1">One idea</span><span className="sr-only">, from a pencil sketch to a creator’s photograph, a film, a billboard and every feed. Pamsika: ideas that move business.</span></h1>
    <div className="oi-lines" aria-hidden="true">{STAGES.map((s,k)=><span key={s.n} className={k===stage?'is-on':k<stage?'is-past':''}>{s.line}</span>)}</div>
    <p className="oi-body">{cur.body}</p>
    <div className="actions oi-actions"><ButtonLink href="/start-a-campaign" track="Start a campaign (home hero)">Start a campaign</ButtonLink><TextLink href="/creative-market">Find a creator</TextLink></div>
   </div>

   <nav className="oi-rail container" aria-label="The life of one idea">
    <ol>{STAGES.map((s,k)=><li key={s.n}><button type="button" aria-current={k===stage?'step':undefined} onClick={()=>goTo(k)}><span>{s.n}</span>{s.label}<i ref={node=>{rails.current[k]=node}}/></button></li>)}</ol>
    {mode==='scroll'&&<span className="oi-hint">Scroll<ArrowUpRight size={14} aria-hidden style={{transform:'rotate(135deg)'}}/></span>}
   </nav>
  </div>
 </section>;
}
