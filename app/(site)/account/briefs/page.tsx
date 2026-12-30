import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {JobsHome} from '@/components/account/market/JobsHome';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Briefs and contracts','Post briefs and compare proposals, or follow the proposals you sent. Contracts for both sides live here too.','/account/briefs'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creative Market" title="Briefs and contracts" intro="Post briefs and compare proposals, or follow the proposals you sent. Contracts for both sides live here too."><JobsHome/></AccountShell>}
