import {MarketBrief} from '@/components/market/MarketBrief';
import {pageMetadata} from '@/lib/site';
export const metadata=pageMetadata('Request a creative match','Tell Pamsika Creative Market about your project, and our team will explore the creative skills and the match your business needs.','/creative-market/request');
export default function RequestMatch(){return <MarketBrief/>}
