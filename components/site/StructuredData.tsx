import {SITE_URL} from '@/lib/site';
/** JSON-LD for search engines and AI/voice assistants. Values are escaped against script injection. */
export function JsonLd({data}:{data:object}){
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
// Pamsika's official profiles. Add TikTok and others to NEXT_PUBLIC_SOCIAL_LINKS (comma separated) when they open.
const sameAs=(process.env.NEXT_PUBLIC_SOCIAL_LINKS||'https://www.facebook.com/Pamsika').split(',').map(s=>s.trim()).filter(Boolean);
/* Contact facts voice assistants read ("email Pamsika", "where is Pamsika"). The same details as the Facebook page; the build can override each one. */
const email=process.env.NEXT_PUBLIC_CONTACT_EMAIL||'hello@pamsika.com';
const phone=(process.env.NEXT_PUBLIC_CONTACT_PHONE||'+265 882 19 71 32').trim();
const city=(process.env.NEXT_PUBLIC_CITY||'Lilongwe').trim();
const address=city?{'@type':'PostalAddress',addressLocality:city,addressCountry:'MW'}:undefined;
export const organization={
 '@type':'Organization','@id':`${SITE_URL}/#organization`,name:'Pamsika',url:`${SITE_URL}/`,
 logo:{'@type':'ImageObject',url:`${SITE_URL}/brand/pamsika-app-icon.svg`},
 slogan:'Ideas that move business.',
 description:'Pamsika is an AI-powered African business growth platform. Pamsika AdLab creates advertising campaigns and commercials; Creative Market connects businesses with creative services.',
 areaServed:[{'@type':'Country',name:'Malawi'},{'@type':'Place',name:'Africa'}],
 knowsAbout:['Advertising','Commercial production','Brand strategy','Social media campaigns','Photography','Graphic design','AI-assisted creative production'],
 ...(sameAs.length?{sameAs}:{}),
 email,
 ...(phone?{telephone:phone}:{}),
 ...(address?{address}:{}),
 contactPoint:[{'@type':'ContactPoint',contactType:'customer service',email,...(phone?{telephone:phone}:{}),areaServed:'MW',availableLanguage:['English'],url:`${SITE_URL}/contact/`}],
};
/** The studio as a local professional service, linked to the organisation. */
const professionalService={
 '@type':'ProfessionalService','@id':`${SITE_URL}/#studio`,name:'Pamsika',url:`${SITE_URL}/`,image:`${SITE_URL}/og/default.jpg`,
 description:'Creative studio and marketplace in Malawi: AdLab advertising campaigns and commercials, and Creative Market creators for film, design, photography, writing and more.',
 parentOrganization:{'@id':`${SITE_URL}/#organization`},email,...(phone?{telephone:phone}:{}),...(address?{address}:{}),
 areaServed:[{'@type':'Country',name:'Malawi'}],
 ...(sameAs.length?{sameAs}:{}),
};
export function SiteStructuredData(){
 return <JsonLd data={{'@context':'https://schema.org','@graph':[organization,professionalService,{'@type':'WebSite','@id':`${SITE_URL}/#website`,url:`${SITE_URL}/`,name:'Pamsika',inLanguage:'en',publisher:{'@id':`${SITE_URL}/#organization`}}]}}/>;
}
export function Breadcrumbs({items}:{items:[string,string][]}){
 return <JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],...items].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:`${SITE_URL}${path.endsWith('/')?path:path+'/'}`}))}}/>;
}
export function ServiceLd({name,description,path,type='Service'}:{name:string;description:string;path:string;type?:string}){
 return <JsonLd data={{'@context':'https://schema.org','@type':type,name,description,url:`${SITE_URL}${path}`,provider:{'@id':`${SITE_URL}/#organization`},areaServed:'Malawi'}}/>;
}
