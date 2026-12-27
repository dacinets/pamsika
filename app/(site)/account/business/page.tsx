import type {Metadata} from 'next';
import {AccountShell} from '@/components/account/Shell';
import {BusinessEditor} from '@/components/account/BusinessEditor';
import {pageMetadata} from '@/lib/site';
export const metadata:Metadata={...pageMetadata('Your business details','Edit the business details creators see on your Pamsika briefs.','/account/business'),robots:{index:false,follow:false}};
export default function Page(){return <AccountShell kicker="Business profile" title="Your business" intro="Creators read this before they send a proposal. A clear name, logo and a few lines about what you do bring better proposals." aside={<p className="acct-safe">Your details appear on every brief you post. Creators reply on Pamsika, so keep phone numbers and emails off this page.</p>}><BusinessEditor/></AccountShell>}
