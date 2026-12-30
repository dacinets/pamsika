import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {Reset} from '@/components/account/Reset';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Reset your password','Reset the password for your Pamsika account.','/account/reset'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Reset your password" title="Reset your password" intro="We will email you a link that works for one hour."><Reset/></AccountShell>}
