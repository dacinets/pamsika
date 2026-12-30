import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {JobForm} from '@/components/account/market/JobForm';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Post a brief','Describe the work. Creators reply with an approach, a price and a time. Posting is free.','/account/briefs/new'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Hiring" title="Post a brief" intro="Describe the work. Creators reply with an approach, a price and a time. Posting is free."><JobForm/></AccountShell>}
