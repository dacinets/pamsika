import {SectionHeading} from '@/components/site/UI';
import {guide,GUIDES_UPLOADED,type Guide} from '@/lib/guides';
import {SITE_URL} from '@/lib/site';
const absoluteUrl=(p:string)=>SITE_URL+p;

/** One phone-shaped guide film with its steps and a transcript for people who can't play sound or video. */
export function GuideFilm({g}:{g:Guide}){
 return <article className="guide" id={`guide-${g.slug}`}>
  <div className="guide-frame"><video controls playsInline preload="none" poster={g.poster} width={720} height={1280} aria-label={`${g.title} (${g.duration})`}><source src={g.src} type="video/mp4"/></video></div>
  <div className="guide-copy">
   <p className="guide-meta"><span>{g.audience}</span><span>{g.duration}</span></p>
   <h3>{g.title}</h3>
   <p>{g.description}</p>
   <ol className="guide-steps">{g.steps.map(s=><li key={s}>{s}</li>)}</ol>
   <details className="guide-transcript"><summary>Read it instead</summary><p>{g.transcript}</p></details>
  </div>
 </article>;
}

/** Structured data so search and voice assistants can find each guide. */
export function guideSchema(gs:Guide[]){
 return gs.map(g=>({'@context':'https://schema.org','@type':'VideoObject',name:g.title,description:g.description,thumbnailUrl:absoluteUrl(g.poster),contentUrl:absoluteUrl(g.src),uploadDate:GUIDES_UPLOADED,duration:g.isoDuration,inLanguage:'en',transcript:g.transcript}));
}

export function GuideFilms({slugs,eyebrow='Watch it first',title,description,id='how-it-works',className=''}:{slugs:string[];eyebrow?:string;title:string;description?:string;id?:string;className?:string}){
 const gs=slugs.map(guide);
 return <section className={`section guides ${className}`} id={id}><div className="container">
  <SectionHeading eyebrow={eyebrow} title={title} description={description}/>
  <div className="guide-row">{gs.map(g=><GuideFilm key={g.slug} g={g}/>)}</div>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(guideSchema(gs)).replace(/</g,'\\u003c')}}/>
 </div></section>;
}
