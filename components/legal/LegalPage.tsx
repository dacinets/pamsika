import type {ReactNode} from 'react';
import {Eyebrow} from '@/components/site/UI';

export type LegalSection={id:string;title:string;body:ReactNode};

/** A legal document with a contents rail. Draft banner stays until a lawyer has approved the text. */
export function LegalPage({title,intro,version,sections,draft=true}:{title:string;intro:string;version:string;sections:LegalSection[];draft?:boolean}){
 return <article className="container legal">
  <header className="legal-head">
   <Eyebrow>Legal</Eyebrow>
   <h1>{title}</h1>
   <p className="lead">{intro}</p>
   <p className="legal-version">Version {version}</p>
   {draft&&<p className="legal-draft" role="note"><b>Draft for legal review.</b> This text has not been approved by a lawyer yet. Parts in square brackets need a decision before it is published, and it may change before launch.</p>}
  </header>
  <div className="legal-body">
   <nav className="legal-toc" aria-label="Contents"><ol>{sections.map(s=><li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol></nav>
   <div className="legal-text">{sections.map((s,i)=><section key={s.id} id={s.id}><h2><span>{String(i+1).padStart(2,'0')}</span>{s.title}</h2>{s.body}</section>)}</div>
  </div>
 </article>;
}
