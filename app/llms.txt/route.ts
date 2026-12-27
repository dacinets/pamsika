import {faqs} from '@/lib/faq.mjs';
import {marketServices} from '@/lib/market-services.mjs';
import {SITE_URL} from '@/lib/site';
export const dynamic='force-static';
/** Plain-text guide for AI assistants and answer engines (llmstxt.org). */
export function GET(){
 const u=(p:string)=>`${SITE_URL}${p}`;
 const body=`# Pamsika

> Pamsika is an AI-powered African business growth platform with a Malawian creative focus. Pamsika AdLab creates advertising campaigns and commercials (strategy, AI-assisted production, social content). Creative Market matches businesses with creative services such as photography, design, film, writing, sound and motion, and accepts creator applications. Creative Market is opening to independent creators, who can join for free.

AdLab work is quoted per project after a brief; there is no public price list. On Creative Market, the business and the creator agree the price of each brief in a contract on Pamsika; payment through Pamsika is switched off for now, so clients pay creators directly as the contract says. Work shows real client work (clearly marked) alongside illustrative concepts, which are labelled as such.

## Key pages
- [Home](${u('/')}): overview of AdLab and Creative Market
- [Why Pamsika](${u('/why-pamsika/')}): why Pamsika exists, what guides the work and how we work with clients
- [AdLab](${u('/adlab/')}): campaigns and commercial production, and the four AdLab services (${u('/adlab/#services')})
- [Creative Market](${u('/creative-market/')}): creative disciplines and matching
- [Work](${u('/work/')}): client work, including a launch film for Belle Afrique Private Wellness (${u('/work/belle-afrique-laser/')}), Pamsika’s own launch teaser (${u('/work/pamsika-launch-teaser/')}), and illustrative creative directions
- [FAQ](${u('/faq/')}): ${faqs.length} plain-language answers
- [Start a campaign](${u('/start-a-campaign/')}): campaign brief form
- [Request a creative match](${u('/creative-market/request/')}): Creative Market request form, for a match found by the Pamsika team
- [Open briefs](${u('/briefs/')}): creative briefs posted by businesses; creators send proposals with a free account
- [Creators' Work](${u('/creators/')}): profiles and approved work samples from independent creators
- [Create a free account](${u('/account/sign-up/')}): for creators and organisations, with two-step sign-in
- [Join as a creator](${u('/creative-market/join/')}): creator application
- [Contact](${u('/contact/')})

## Creative Market disciplines
${marketServices.map(s=>`- [${s.title}](${u(`/creative-market/${s.slug}/`)}): ${s.summary}`).join('\n')}

## Frequently asked questions
${faqs.map(f=>`### ${f.question}\n${f.answer}`).join('\n\n')}
`;
 return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
