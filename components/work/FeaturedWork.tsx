import {SiteLink as Link} from '@/components/site/SiteLink';
import {ArrowUpRight} from 'lucide-react';
import {LoopFilm} from '@/components/home/LoopFilm';
import type {ClientWork} from '@/lib/work';
/** A finished project (client or studio) shown at full width: the film playing silently, with the facts a buyer looks for. */
export function FeaturedWork({work}:{work:ClientWork}){return <article className="fw">
 <Link className="fw-media" href={`/work/${work.slug}/`} data-theme="dark" aria-label={`Watch the case study: ${work.client}, ${work.title}`}>
  <LoopFilm src={work.film.preview} poster={`${work.image}-1672.webp`} label={`A silent preview of ${work.client}’s ${work.category.toLowerCase()}`}/>
  <span className="fw-badge">{work.kind==='studio'?'Studio work':'Client work'} · {work.category}</span>
  <span className="fw-open">Watch the case study<ArrowUpRight size={18} aria-hidden/></span>
 </Link>
 <div className="fw-info">
  <div><p className="fw-client">{work.client} · {work.location} · {work.year}</p><h3><Link href={`/work/${work.slug}/`}>{work.title}</Link></h3><p>{work.description}</p></div>
  <dl>
   <div><dt>What we did</dt><dd>{work.services.join(', ')}</dd></div>
   <div><dt>Delivered</dt><dd>{work.deliverables.join('; ')}</dd></div>
   <div><dt>Running time</dt><dd>{work.film.duration}</dd></div>
  </dl>
 </div>
</article>}
