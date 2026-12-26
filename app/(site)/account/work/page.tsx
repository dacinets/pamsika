import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {WorkManager} from '@/components/account/WorkManager';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Your work','Add and manage the work on your Pamsika creator page.','/account/work'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creator profile" title="Your work" intro="Show your best pieces, not all of them. Eight strong ones beat thirty mixed ones." aside={<p className="acct-safe">A person at Pamsika looks at every piece before it goes on your page and the Creators’ Work wall, usually within a day. Images are re-saved without camera location data.</p>}><WorkManager/></AccountShell>}
