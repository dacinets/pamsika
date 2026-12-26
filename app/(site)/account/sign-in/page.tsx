import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {SignIn} from '@/components/account/SignIn';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Sign in','Sign in to your Pamsika account.','/account/sign-in'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Welcome back" title="Sign in" intro="Sign in to your creator or organisation account."><SignIn/></AccountShell>}
