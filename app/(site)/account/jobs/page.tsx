import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {JobsHome} from '@/components/account/market/JobsHome';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Jobs and contracts','Post jobs and compare proposals, or follow the proposals you sent. Contracts for both sides live here too.','/account/jobs'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creative Market" title="Jobs and contracts" intro="Post jobs and compare proposals, or follow the proposals you sent. Contracts for both sides live here too."><JobsHome/></AccountShell>}
