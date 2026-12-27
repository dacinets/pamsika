import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {JobView} from '@/components/account/market/JobView';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Your brief','Compare proposals, talk to creators and offer a contract to the one you choose.','/account/briefs/view'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Hiring" title="Your brief" intro="Compare proposals, talk to creators and offer a contract to the one you choose."><JobView/></AccountShell>}
