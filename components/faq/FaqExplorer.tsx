'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Search,ArrowRight,ArrowLeft,Check,Link as LinkIcon} from 'lucide-react';
import {SiteLink as Link} from '@/components/site/SiteLink';
import {faqs,faqTopics,guidePaths,popularFaqs,searchFaq} from '@/lib/faq.mjs';
import {track} from '@/lib/analytics';

/**
 * The FAQ as one question board instead of a long accordion. Every question is on
 * the page at once, grouped by topic and flowing like a word cloud, with the most
 * asked questions set larger. Pointing at (mouse), focusing (keyboard) or tapping a
 * question opens its answer in the reader: sticky beside the board on wide screens,
 * directly under the question's topic on phones. Search and the topic filter
 * highlight matches on desktop and hide the rest on phones.
 * Every answer is rendered into the page (one shown at a time) so search engines
 * and voice assistants read them all; the FAQPage JSON-LD lives in the page.
 */
type Faq=(typeof faqs)[number];
const ORDERED:Faq[]=faqTopics.flatMap(t=>faqs.filter(f=>f.topic===t));
const N=ORDERED.length;
const POPULAR=new Set(popularFaqs);
const pad=(n:number)=>String(n).padStart(2,'0');
const FIRST=ORDERED[0].id;

export function FaqExplorer(){
 const [mode,setMode]=useState('answers'),[query,setQuery]=useState(''),[topic,setTopic]=useState('All topics'),[active,setActive]=useState(FIRST),[goal,setGoal]=useState('');
 const hover=useRef<number|undefined>(undefined),searchTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),opened=useRef(new Set<string>()),scrollTarget=useRef('');
 const path=guidePaths.find(item=>item.id===goal);
 const filtering=query.trim()!==''||topic!=='All topics';
 const found=searchFaq(query,topic),matches=new Set(found.map(item=>item.id));
 const item=ORDERED.find(f=>f.id===active)??ORDERED[0],index=ORDERED.indexOf(item);

 function open(id:string,how:'point'|'pick'='pick'){
  setActive(id);
  if(how==='pick'){
   try{history.replaceState(history.state,'',`${location.pathname}${location.search}#${id}`)}catch{/* sandboxed preview */}
   if(!opened.current.has(id)){opened.current.add(id);track('faq_open',id);}
  }
 }
 // Deep links (/faq#pricing) and the guide's "Read the related answer" open that answer.
 function revealAnswer(id:string){setMode('answers');setQuery('');setTopic('All topics');setActive(id);scrollTarget.current=id;}
 useEffect(()=>{function readLocation(){let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{return;}if(faqs.some(f=>f.id===id)){revealAnswer(id);}else{setMode(new URLSearchParams(location.search).get('view')==='guide'?'guide':'answers');}}readLocation();window.addEventListener('hashchange',readLocation);window.addEventListener('popstate',readLocation);return()=>{window.removeEventListener('hashchange',readLocation);window.removeEventListener('popstate',readLocation)}},[]);
 useEffect(()=>{if(!scrollTarget.current)return;const id=scrollTarget.current;scrollTarget.current='';requestAnimationFrame(()=>{const wide=matchMedia('(min-width:1024px)').matches;(wide?document.querySelector('.qb-board'):document.getElementById(`qb-q-${id}`))?.scrollIntoView({block:'start'});});},[active,mode]);

 // Keep the open answer among the matches while searching or filtering.
 function refine(q:string,t:string){
  clearTimeout(searchTimer.current);const term=q.trim().toLowerCase();if(term.length>2)searchTimer.current=setTimeout(()=>track('faq_search',term),1500);
  setQuery(q);setTopic(t);const hits=searchFaq(q,t);
  if(hits.length&&!hits.some(f=>f.id===active))setActive(q.trim()?hits[0].id:ORDERED.find(f=>hits.includes(f))!.id);
 }
 function step(by:number){const next=ORDERED[(index+by+N)%N];open(next.id);document.getElementById(`qb-q-${next.id}`)?.focus({preventScroll:true});}

 const answer=(f:Faq,where:'reader'|'inline')=>{const n=ORDERED.indexOf(f)+1;return <article key={`${where}-${f.id}`} className="qb-answer" id={where==='reader'?`answer-${f.id}`:undefined} hidden={where==='reader'&&f.id!==item.id?true:undefined} aria-labelledby={where==='reader'?`qb-h-${f.id}`:undefined}>
  <p className="qb-answer-meta"><b>{pad(n)} / {pad(N)}</b>{f.topic}</p>
  <h3 id={where==='reader'?`qb-h-${f.id}`:undefined}>{f.question}</h3>
  <p>{f.answer}</p>
  <div className="qb-answer-actions">
   <Link className="text-link" href={f.href}>{f.action}<ArrowUpRight size={17} aria-hidden/></Link>
   <Link href={`/faq#${f.id}`} aria-label={`Link to answer: ${f.question}`} className="faq-permalink"><LinkIcon size={15} aria-hidden/>Link to answer</Link>
  </div>
 </article>;};

 const pager=<div className="qb-pager"><button type="button" onClick={()=>step(-1)} aria-label="Previous question"><ArrowLeft size={18} aria-hidden/></button><span>{pad(index+1)} / {pad(N)}</span><button type="button" onClick={()=>step(1)} aria-label="Next question"><ArrowRight size={18} aria-hidden/></button></div>;

 return <div className="faq-workspace qb">
 <div className="faq-mode-switch" role="group" aria-label="Choose how to explore"><button type="button" aria-pressed={mode==='answers'} onClick={()=>setMode('answers')}>Find an answer</button><button type="button" aria-pressed={mode==='guide'} onClick={()=>setMode('guide')}>Help me choose<ArrowRight size={18} aria-hidden/></button></div>
 {mode==='answers'?<>
 <div className="qb-controls">
  <div className="market-search"><label htmlFor="faq-search">What would you like to know?</label><div><Search size={20} aria-hidden/><input id="faq-search" type="search" value={query} onChange={e=>refine(e.target.value,topic)} placeholder="Try ‘How much does it cost?’" maxLength={200} aria-describedby="faq-search-help"/></div></div>
  <div className="market-filters" role="group" aria-label="Show a topic">{['All topics',...faqTopics].map(value=><button type="button" key={value} aria-pressed={topic===value} onClick={()=>refine(query,value)}>{value==='All topics'?'All':value}<small>{value==='All topics'?N:faqs.filter(f=>f.topic===value).length}</small></button>)}</div>
 </div>
 <p className="qb-count" role="status"><span id="faq-search-help">{filtering?<>{matches.size} of {N} answers match. <button type="button" onClick={()=>refine('','All topics')}>Show all</button></>:<>{N} questions in {faqTopics.length} topics. The bigger ones are asked most. Your search stays in this browser.</>}</span></p>
 {filtering&&!matches.size?<div className="faq-empty"><h2>No published answer matches that search.</h2><p>Try a shorter phrase such as “pricing”, “portfolio” or “AI”. You can also explore the guide to find your next step.</p><div className="actions"><button className="button button-primary" type="button" onClick={()=>setMode('guide')}>Help me choose<ArrowRight size={18} aria-hidden/></button><Link className="text-link" href="/contact">Ask Pamsika<ArrowUpRight size={18} aria-hidden/></Link></div></div>:
 <div className="qb-layout">
  <div className="qb-board">
   {faqTopics.map((t,ti)=>{const items=ORDERED.filter(f=>f.topic===t),visible=items.some(f=>matches.has(f.id));return <section className="qb-group" key={t} aria-labelledby={`qb-t-${ti}`} data-dim={filtering&&!visible?'':undefined}>
    <h2 className="qb-group-label" id={`qb-t-${ti}`}><span>{pad(ti+1)}</span>{t}</h2>
    <ul className="qb-questions">{items.map(f=><li key={f.id} data-miss={filtering&&!matches.has(f.id)?'':undefined}>
     <a className="qb-q" id={`qb-q-${f.id}`} href={`#${f.id}`} aria-current={f.id===item.id?'true':undefined} aria-controls={`answer-${f.id}`} data-size={POPULAR.has(f.id)?'lg':undefined}
      onClick={e=>{e.preventDefault();open(f.id);if(!matchMedia('(min-width:1024px)').matches)requestAnimationFrame(()=>document.querySelector('.qb-inline')?.scrollIntoView({block:'nearest',behavior:'smooth'}));}}
      onFocus={()=>open(f.id,'point')}
      onPointerEnter={e=>{if(e.pointerType!=='mouse')return;clearTimeout(hover.current);hover.current=window.setTimeout(()=>open(f.id,'point'),140);}}
      onPointerLeave={()=>clearTimeout(hover.current)}>{f.question}</a>
    </li>)}</ul>
    {item.topic===t&&<div className="qb-inline" aria-live="polite">{answer(item,'inline')}{pager}</div>}
   </section>;})}
  </div>
  <aside className="qb-reader" aria-label="Answer">{ORDERED.map(f=>answer(f,'reader'))}{pager}</aside>
 </div>}</>:<section className="faq-guide" aria-label="Find your next step"><div className="faq-guide-heading"><p className="eyebrow">A starting point, chosen by you</p><h2>What brings you to Pamsika?</h2><p>Choose the closest fit. We’ll show you where to go and what to prepare.</p></div><div className="faq-guide-grid"><div className="faq-goals" role="group" aria-label="Your goal">{guidePaths.map(g=><button type="button" key={g.id} aria-pressed={goal===g.id} onClick={()=>setGoal(g.id)}><span>{g.label}</span>{goal===g.id?<Check size={20} aria-hidden/>:<ArrowRight size={20} aria-hidden/>}</button>)}</div><div className="faq-recommendation" aria-live="polite" aria-atomic="true">{path?<><span className="eyebrow">Your suggested next step</span><h3>{path.title}</h3><p>{path.text}</p><ol>{path.steps.map(s=><li key={s}>{s}</li>)}</ol><Link className="button button-primary" href={path.href}>{path.action}<ArrowUpRight size={18} aria-hidden/></Link><Link className="text-link" href={`/faq#${path.faq}`} onClick={()=>revealAnswer(path.faq)}>Read the related answer<ArrowRight size={18} aria-hidden/></Link></>:<><span className="eyebrow">Two connected offerings</span><h3>One business goal.<br/>A clear way forward.</h3><p><strong>AdLab</strong> brings the campaign together, from thinking to production.</p><p><strong>Creative Market</strong> starts with a particular creative skill.</p><p className="helper">Select your goal to see a suggested path. This guide does not submit a brief or book any work.</p></>}</div></div></section>}
 </div>;
}
