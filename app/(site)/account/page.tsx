import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {AccountHome} from '@/components/account/AccountHome';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Your account','Your Pamsika account.','/account/'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Pamsika account" title="Your account" intro="Everything for your creator or organisation account, in one place."><AccountHome/></AccountShell>}
