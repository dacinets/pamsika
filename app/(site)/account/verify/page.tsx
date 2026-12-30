import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {Verify} from '@/components/account/Verify';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Confirm your email','Confirm the email for your Pamsika account.','/account/verify'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Confirm your email" title="Confirm your email" intro="One moment while we check your link."><Verify/></AccountShell>}
