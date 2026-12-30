import {ButtonLink,TextLink} from '@/components/site/UI';
import {Logo} from '@/components/brand/Logo';
import {StockImage} from '@/components/site/StockImage';
import {OneIdeaHero} from '@/components/home/OneIdeaHero';
import {LoopFilm} from '@/components/home/LoopFilm';
import {JsonLd} from '@/components/site/StructuredData';
import {SiteLink as Link} from '@/components/site/SiteLink';
import {ArrowUpRight,Plus} from 'lucide-react';
import {marketGroups,marketServices} from '@/lib/market-services.mjs';
import {clientWork} from '@/lib/work';
import {faqs} from '@/lib/faq.mjs';
import {pageMetadata} from '@/lib/site';

export const metadata=pageMetadata('Ideas that move business.','Pamsika takes one idea from a sketch to film, the street and every feed: AdLab campaigns and Creative Market creators for African businesses.','/');

const homeAnswers=['what-is-pamsika','choose-an-offering','pricing','ai-production'].map(id=>faqs.find(item=>item.id===id)!).filter(Boolean);
const film=clientWork[0];

export default function Home(){return <>
<JsonLd data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:homeAnswers.map(item=>({'@type':'Question',name:item.question,acceptedAnswer:{'@type':'Answer',text:item.answer}}))}}/>

<OneIdeaHero/>

{/* 2. Proof: real client work, playing */}
<section className="section container home-proof" aria-labelledby="proof-title">
 <div className="hp-head">
  <p className="running-head">Client work</p>
  <h2 id="proof-title">The idea, <span className="accent-text">finished.</span></h2>
  <p className="lead">{film.client} brought a new laser treatment to Lilongwe and a set of still photographs. We made a launch film that explains the science in plain words.</p>
 </div>
 <Link className="hp-film" href={`/work/${film.slug}/`} data-theme="dark" data-track="Client film (home)">
  <LoopFilm src={film.film.preview} poster={film.film.poster} label={`A silent preview of ${film.client}’s launch film`}/>
  <span className="hp-film-meta"><b>{film.title}</b><span>{film.category} · {film.location} · {film.year}</span><span className="hp-film-open">Watch with sound<ArrowUpRight size={18} aria-hidden/></span></span>
 </Link>
</section>

{/* 3. Two doors */}
<section className="home-doors" data-theme="dark" aria-label="Two ways to work with Pamsika">
 <Link className="door" href="/adlab/" data-track="AdLab door (home)">
  <StockImage name="production-crew" sizes="(max-width:899px) 100vw, 60vw" position="50% 35%"/>
  <span className="door-copy">
   <Logo kind="adlab" dark width={150}/>
   <b>Bring us the business problem.<br/>Leave with a campaign.</b>
   <span>Strategy, film, social and design, made in Malawi to a world standard.</span>
   <span className="door-go">Explore AdLab<ArrowUpRight size={18} aria-hidden/></span>
  </span>
 </Link>
 <Link className="door" href="/creative-market/" data-track="Creative Market door (home)">
  <StockImage name="fashion-print" sizes="(max-width:899px) 100vw, 60vw" position="50% 30%"/>
  <span className="door-copy">
   <span className="door-label">Creative Market</span>
   <b>Bring us the project.<br/>Meet the people who make it.</b>
   <span>Fourteen disciplines, from film and photography to web and analytics.</span>
   <span className="door-go">Explore the market<ArrowUpRight size={18} aria-hidden/></span>
  </span>
 </Link>
</section>

{/* 4. For creators: every discipline, set as type */}
<section className="section container home-creators" aria-labelledby="creators-title">
 <div className="hc-copy">
  <p className="running-head">For creators</p>
  <h2 id="creators-title">Your work belongs <span className="accent-text">in the market.</span></h2>
  <p className="lead">Creative Market is opening to independent creators. Joining is free: build a profile, show your best work and get found by the businesses that need it.</p>
  <div className="actions"><ButtonLink href="/creative-market/join" variant="accent" track="Join as a creator (home)">Join Creative Market</ButtonLink><TextLink href="/creative-market">See every discipline</TextLink></div>
 </div>
 <ul className="hc-index" aria-label="Creative Market disciplines">
  {marketGroups.map(g=>marketServices.filter(s=>s.group===g).map((s,i)=><li key={s.slug}>{i===0&&<span className="hc-group">{g}</span>}<Link href={`/creative-market/${s.slug}/`} data-track={`Discipline: ${s.title}`}>{s.title}</Link></li>))}
 </ul>
</section>

{/* 5. Straight answers, then the next move */}
<section className="section container home-close" aria-labelledby="answers-title">
 <div className="hcl-answers">
  <p className="running-head">Straight answers</p>
  <h2 id="answers-title">Ask in your own words.</h2>
  <div className="hcl-list">
   {homeAnswers.map((item,i)=><details key={item.id} open={i===0}><summary>{item.question}<Plus size={20} aria-hidden/></summary><p>{item.answer}</p></details>)}
  </div>
  <TextLink href="/faq">All {faqs.length} answers</TextLink>
 </div>
 <div className="hcl-move" data-theme="dark">
  <p className="hcl-kicker">Your move</p>
  <p className="hcl-big">Tell us what the business needs to do next.</p>
  <p>A launch, a new market, a reason for people to choose you. Start with a sentence; we will shape the rest with you.</p>
  <div className="actions"><ButtonLink href="/start-a-campaign" variant="inverse" track="Start a campaign (home close)">Start a campaign</ButtonLink><TextLink href="/contact">Talk to us</TextLink></div>
 </div>
</section>
</>}
