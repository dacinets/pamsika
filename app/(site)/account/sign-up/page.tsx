import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {SignUp} from '@/components/account/SignUp';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Create a free account','Join Creative Market as a creator or an organisation. Free while the marketplace opens.','/account/sign-up'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Creative Market is open" title="Create a free account" intro="Creators show their work and get hired. Organisations post briefs and find the right maker. Joining is free."><SignUp/></AccountShell>}
