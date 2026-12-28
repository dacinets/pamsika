import type {CSSProperties,ReactNode} from 'react';
import {Logo} from '@/components/brand/Logo';
import {ButtonLink} from '@/components/site/UI';
import {MissingPath} from './MissingPath';

/**
 * The three "the site isn't here right now" pages: Coming soon, Maintenance and 404.
 * Each one tells its joke with something from Pamsika's own world (a brief and its
 * proposals, a client's "one small change", a group chat asking around) and then
 * gets out of the way with a clear next step. CSS-only motion; complete without JS.
 * Coming soon and Maintenance are served by api/render/site-gate.php while the
 * switch in Admin → Site is on (see DEPLOYMENT.md, "Coming soon and maintenance").
 */

const FACEBOOK='https://www.facebook.com/Pamsika';
const EMAIL='hello@pamsika.com';

type Person={name:string;craft:string;tone:'blue'|'orange'|'ink'};
const crew:Record<string,Person>={
 film:{name:'Chikondi',craft:'Film',tone:'blue'},
 photo:{name:'Thoko',craft:'Photography',tone:'orange'},
 design:{name:'Mphatso',craft:'Design',tone:'blue'},
 words:{name:'Kondwani',craft:'Writing',tone:'ink'},
 voice:{name:'Tiwonge',craft:'Voice',tone:'orange'},
 motion:{name:'Limbani',craft:'Animation',tone:'blue'},
};
const initials=(p:Person)=>p.name.slice(0,1);
const step=(i:number)=>({'--i':i} as CSSProperties);

function Stage({kind,children}:{kind:'soon'|'maintenance'|'missing';children:ReactNode}){
 return <div className={`ss-stage ss-${kind}`}>
  <div className="ss-ambient" aria-hidden="true"><i/><i/><i/></div>
  <div className="ss-grid" aria-hidden="true"/>
  {children}
 </div>;
}

function StandaloneTop({label}:{label:string}){
 return <header className="ss-top container">
  <Logo dark="auto" width={132}/>
  <span className="ss-status"><b aria-hidden="true"/>{label}</span>
 </header>;
}

function StandaloneFoot(){
 return <footer className="ss-foot container">
  <span>© {new Date().getFullYear()} Pamsika · Lilongwe</span>
  <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
  <a href="/admin/" className="ss-team">Team sign in</a>
 </footer>;
}

/* ------------------------------------------------------------------ */
/* Coming soon: the site itself is a brief, and the creators are on it */
/* ------------------------------------------------------------------ */

const proposals:{who:Person;text:string}[]=[
 {who:crew.film,text:'One more take. The light was perfect, then a minibus parked in it.'},
 {who:crew.photo,text:'Took 2,400 photos of the logo. Choosing the best one may take a while.'},
 {who:crew.design,text:'Made the logo bigger. Then smaller. Client wants the first one. It was this one.'},
 {who:crew.words,text:'This is my 48th way of saying “coming soon”. The first 47 had too many exclamation marks.'},
 {who:crew.voice,text:'Recorded the announcement. A rooster joined at 0:42. He’s very committed.'},
 {who:crew.motion,text:'Rendering now. If the power holds, we finish tonight.'},
];

export function ComingSoonPage(){
 return <Stage kind="soon">
  <StandaloneTop label="Opening soon"/>
  <main id="main" className="ss-main container">
   <div className="ss-copy">
    <p className="ss-eyebrow">Brief #001 · Open Pamsika</p>
    <h1 className="ss-title">We know people who are <span className="ss-accent">almost done.</span></h1>
    <p className="ss-lead">Pamsika is opening soon: one place where Malawi’s businesses find filmmakers, photographers, designers, writers, voices and animators. They’re putting the finishing touches on it. Some of them are on touch number forty.</p>
    <div className="ss-actions">
     <ButtonLink href={FACEBOOK} track="soon_facebook">Follow the opening on Facebook</ButtonLink>
     <a className="ss-quiet-link" href={`mailto:${EMAIL}`}>Or say hello: {EMAIL}</a>
    </div>
    <p className="ss-aside">Looking for Pamsika auctions? They’ve retired, for good. This is what comes next.</p>
   </div>

   <section className="ss-brief" aria-label="The brief for this website, and the proposals so far">
    <article className="ss-card ss-brief-card">
     <header><span>Brief</span><b>In progress</b></header>
     <h2>Open Pamsika</h2>
     <dl>
      <div><dt>Client</dt><dd>Malawi’s businesses</dd></div>
      <div><dt>Looking for</dt><dd>Film · Photo · Design · Words · Voice · Animation</dd></div>
      <div><dt>Budget</dt><dd>Free to join</dd></div>
      <div><dt>Deadline</dt><dd>Soon. We promised not to say when.</dd></div>
     </dl>
    </article>
    <p className="ss-count"><span>Proposals</span><b>{proposals.length}</b></p>
    <ol className="ss-thread">
     {proposals.map((p,i)=><li key={p.who.name} className="ss-card ss-msg" style={step(i)}>
      <span className={`ss-avatar is-${p.who.tone}`} aria-hidden="true">{initials(p.who)}</span>
      <div><p className="ss-who">{p.who.name}<span>{p.who.craft}</span></p><p>{p.text}</p></div>
     </li>)}
     <li className="ss-typing" style={step(proposals.length)}><span aria-hidden="true"><i/><i/><i/></span>Somebody’s cousin is typing a proposal…</li>
    </ol>
   </section>
  </main>
  <StandaloneFoot/>
 </Stage>;
}

/* ------------------------------------------------------------------ */
/* Maintenance: a client asked for one small change                   */
/* ------------------------------------------------------------------ */

const versions=[
 {file:'pamsika-FINAL',note:'Approved'},
 {file:'pamsika-FINAL-v2',note:'“Can the logo be bigger?”'},
 {file:'pamsika-FINAL-v2-REAL',note:'“Smaller again, please”'},
];

export function MaintenancePage(){
 return <Stage kind="maintenance">
  <StandaloneTop label="Back shortly"/>
  <main id="main" className="ss-main container">
   <div className="ss-copy">
    <p className="ss-eyebrow">Maintenance · Back in a few minutes</p>
    <h1 className="ss-title">Someone asked for <span className="ss-accent">one small change.</span></h1>
    <p className="ss-lead">We’re tuning Pamsika so briefs, messages and work pages run better. Your account and your work are safe, and we’ll be back in a few minutes.</p>
    <div className="ss-actions">
     <a className="button button-primary" href="?again">Try again</a>
     <a className="ss-quiet-link" href={FACEBOOK}>Updates on Facebook</a>
    </div>
    <p className="ss-aside">Refreshing faster doesn’t make it go faster. We’ve tried.</p>
   </div>

   <section className="ss-card ss-history" aria-label="Version history of the small change">
    <header><span>Version history</span><b>Revision 4 of “one small change”</b></header>
    <ol>
     {versions.map((v,i)=><li key={v.file} style={step(i)}>
      <span className="ss-check" aria-hidden="true"/>
      <div><p className="ss-file">{v.file}<span>.zip</span></p><p className="ss-note">{v.note}</p></div>
      <span className="ss-tag">Done</span>
     </li>)}
     <li className="is-current" style={step(versions.length)}>
      <span className="ss-spin" aria-hidden="true"/>
      <div><p className="ss-file">pamsika-FINAL-v2-REAL-use-this-one<span>.zip</span></p><p className="ss-note">Applying it now</p>
       <div className="ss-bar" role="img" aria-label="Almost finished"><i/></div>
      </div>
      <span className="ss-tag is-live" aria-hidden="true"><span className="ss-pct">92%</span></span>
     </li>
    </ol>
    <footer>The last 8% always takes the longest.</footer>
   </section>
  </main>
  <StandaloneFoot/>
 </Stage>;
}

/* ------------------------------------------------------------------ */
/* 404: we asked around                                               */
/* ------------------------------------------------------------------ */

const replies:{who:Person|{name:string;craft:string;tone:'ink'};text:string}[]=[
 {who:crew.photo,text:'Not in any of my shots. I checked all 2,400.'},
 {who:crew.design,text:'Looked in every layer. Even the hidden ones.'},
 {who:crew.words,text:'I could write you a new page by Friday?'},
 {who:{name:'Auntie Grace',craft:'Family group',tone:'ink'},text:'My cousin can find it. He has a laptop.'},
];

export function NotFoundBoard(){
 return <Stage kind="missing">
  <section className="ss-main container" aria-labelledby="nf-title">
   <div className="ss-copy">
    <p className="ss-eyebrow">404 · Page not found</p>
    <h1 className="ss-title" id="nf-title">We asked <span className="ss-accent">around.</span></h1>
    <p className="ss-lead">Nobody has seen this page. It may have moved, or the link has a typo. The rest of Pamsika is right where we left it.</p>
    <div className="ss-actions">
     <ButtonLink href="/">Back to home</ButtonLink>
     <a className="ss-quiet-link" href="/creative-market/">Find a creator</a>
     <a className="ss-quiet-link" href="/faq/">Search the FAQ</a>
    </div>
   </div>

   <section className="ss-card ss-chat" aria-label="A group chat looking for this page">
    <header><span className="ss-avatar is-blue" aria-hidden="true">P</span><div><b>Pamsika creatives</b><span>6 members</span></div></header>
    <ol>
     <li className="ss-bubble is-me" style={step(0)}>Has anyone seen <MissingPath/>?</li>
     {replies.map((r,i)=><li key={r.who.name} className="ss-bubble" style={step(i+1)}>
      <span className="ss-who">{r.who.name}<span>{r.who.craft}</span></span>{r.text}
     </li>)}
     <li className="ss-system" style={step(replies.length+1)}>Cousin left the group</li>
    </ol>
   </section>
  </section>
 </Stage>;
}
