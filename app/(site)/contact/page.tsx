import {BriefPage} from '@/components/forms/BriefPage';
import {pageMetadata} from '@/lib/site';
export const metadata=pageMetadata('Contact us about a campaign or creative work','Talk to Pamsika about your business, a creative collaboration or a new campaign. Send a message or a brief and the team replies by email.','/contact');
export default function Contact(){return <BriefPage kind="contact"/>}
