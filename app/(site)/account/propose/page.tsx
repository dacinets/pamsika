import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {ProposalForm} from '@/components/account/market/ProposalForm';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Send a proposal','Lead with how you would take on the brief. Clients look at your page before they reply.','/account/propose'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creative Market" title="Send a proposal" intro="Lead with how you would take on the brief. Clients look at your page before they reply."><ProposalForm/></AccountShell>}
