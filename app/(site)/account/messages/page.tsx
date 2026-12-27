import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {Messages} from '@/components/account/market/Messages';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Messages','Every conversation is about a brief. Keep contact details and payment here: it protects both sides.','/account/messages'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creative Market" title="Messages" intro="Every conversation is about a brief. Keep contact details and payment here: it protects both sides." wide><Messages/></AccountShell>}
