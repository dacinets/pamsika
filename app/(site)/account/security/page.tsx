import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {Security} from '@/components/account/Security';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Security','Manage two-step sign-in for your Pamsika account.','/account/security'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Security" title="Security" intro="How you sign in: authenticator app, passkeys, recovery codes and devices."><Security/></AccountShell>}
