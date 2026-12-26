import {SiteLink as Link} from '@/components/site/SiteLink';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import {PatternArt} from '@/components/art/PatternArt';
export function ButtonLink({href,children,variant='primary',arrow=true,track}:{href:string;children:ReactNode;variant?:'primary'|'secondary'|'accent'|'inverse'|'glass';arrow?:boolean;track?:string}) {
 return <Link className={`button button-${variant}`} href={href} data-track={track}>{children}{arrow&&<ArrowUpRight size={20} strokeWidth={1.75} aria-hidden/>}</Link>;
}
export function TextLink({href,children}:{href:string;children:ReactNode}) { return <Link className="text-link" href={href}>{children}<ArrowRight size={20} aria-hidden/></Link>; }
export function Eyebrow({children}:{children:ReactNode}) {return <p className="eyebrow">{children}</p>;}
export function SectionHeading({eyebrow,title,description,action}:{eyebrow:string;title:string;description?:string;action?:ReactNode}){
 return <div className="section-heading"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2>{description&&<p className="section-description">{description}</p>}</div>{action}</div>;
}
export function CTA({title='Tell us the move you want to make.',description='A launch, a new market, a reason for people to choose you. Start with a sentence and we’ll shape the rest with you.'}:{title?:string;description?:string}) {
 return <section className="cta-band"><div className="container"><div className="cta-shell" data-theme="dark" data-reveal><PatternArt id="cta"/><div><Eyebrow>Your next move</Eyebrow><h2>{title}</h2><p>{description}</p></div><ButtonLink href="/start-a-campaign" variant="inverse" track="Start a campaign (CTA band)">Start a campaign</ButtonLink></div></div></section>;
}
export function PageIntro({eyebrow,title,description}:{eyebrow:string;title:string;description:string}) {return <div className="page-intro container"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p className="lead">{description}</p></div>;}
