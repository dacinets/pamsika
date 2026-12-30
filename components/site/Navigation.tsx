'use client';
import {SiteLink as Link} from '@/components/site/SiteLink';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight, Menu, X} from 'lucide-react';
import {Logo} from '../brand/Logo';
import {ThemeToggle} from './ThemeToggle';
const links=[['/work','Work'],['/adlab','AdLab'],['/creative-market','Creative Market'],['/creators/','Creators'],['/why-pamsika','Why Pamsika']];
export function Navigation(){
 const path=usePathname(),[open,setOpen]=useState(false),toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setOpen(false)},[path]);
 const [signedIn,setSignedIn]=useState(false);
 useEffect(()=>{setSignedIn(/(?:^|; )pm_in=1/.test(document.cookie))},[]);
 useEffect(()=>{if(!open)return; const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[open]);
 return <header className="site-header"><div className="container header-inner"><Link href="/" aria-label="Pamsika home"><Logo dark="auto" width={132}/></Link><nav className="desktop-nav" aria-label="Main navigation">{links.map(([href,label])=><Link href={href} key={href} aria-current={(path===href||path+'/'===href||(href!=='/creators/'&&href==='/creative-market'&&path.startsWith(href+'/'))||(href==='/creators/'&&path.startsWith('/creators/')))?'page':undefined}>{label}</Link>)}</nav><div className="header-actions">{signedIn?<Link className="header-signin" href="/account/">Your account</Link>:<Link className="header-signin" href="/account/sign-in" data-track="Sign in (header)">Sign in</Link>}<ThemeToggle/><Link className="button button-primary header-cta" href="/start-a-campaign" data-track="Start a campaign (header)">Start a campaign<ArrowUpRight size={18} aria-hidden/></Link><button ref={toggle} className="menu-toggle" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></div><nav id="mobile-navigation" className="mobile-nav container" aria-label="Mobile navigation" hidden={!open}>{[['/','Home'],...links,['/briefs/','Open briefs'],signedIn?['/account/','Your account']:['/account/sign-in','Sign in or join'],['/faq','FAQ'],['/about','About'],['/contact','Contact'],['/start-a-campaign','Start a campaign']].map(([href,label])=><Link href={href} key={href} aria-current={(path===href||path+'/'===href||(href!=='/creators/'&&href==='/creative-market'&&path.startsWith(href+'/'))||(href==='/creators/'&&path.startsWith('/creators/')))?'page':undefined}>{label}<ArrowUpRight size={18} aria-hidden/></Link>)}<ThemeToggle labelled/></nav></header>;
}
