import type {ReactNode} from 'react';
import {ShieldCheck} from 'lucide-react';
/** The frame every account page shares: a short promise on the left, the task on the right. */
export function AccountShell({kicker,title,intro,children,aside,wide=false}:{kicker:string;title:string;intro:string;children:ReactNode;aside?:ReactNode;wide?:boolean}){
 return <section className={`container acct${wide?' acct-wide-layout':''}`}>
  <div className="acct-copy">
   <p className="eyebrow">{kicker}</p>
   <h1>{title}</h1>
   <p className="lead">{intro}</p>
   {aside??<p className="acct-safe"><ShieldCheck size={18} aria-hidden/>Every Pamsika account uses two-step sign-in: your password, then your phone or a passkey.</p>}
  </div>
  <div className="acct-card">{children}</div>
 </section>;
}
export function Notice({tone='info',children}:{tone?:'info'|'error'|'ok';children:ReactNode}){
 return <p className={`acct-notice is-${tone}`} role={tone==='error'?'alert':'status'}>{children}</p>;
}
