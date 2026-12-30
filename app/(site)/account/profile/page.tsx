import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {ProfileEditor} from '@/components/account/ProfileEditor';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Your creator profile','Edit your Pamsika creator profile.','/account/profile'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creator profile" title="Your page" intro="This is what organisations see before they invite you to a brief. Lead with what you want to be hired for." aside={<p className="acct-safe">Your page goes public once your email is confirmed and your first piece of work is approved. Clients reach you through Pamsika, so keep contact details off it.</p>}><ProfileEditor/></AccountShell>}
