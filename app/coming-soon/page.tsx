import type {Metadata} from 'next';
import {ComingSoonPage} from '@/components/site-states/StatePages';
import {Enhancements} from '@/components/site/Enhancements';
// Served in place of every page while Admin → Site is set to "Coming soon".
export const metadata:Metadata={title:{absolute:'Pamsika · Opening soon'},description:'Pamsika is opening soon: one place where Malawi’s businesses find filmmakers, photographers, designers, writers, voices and animators.',robots:{index:false,follow:false}};
export default function Page(){return <><ComingSoonPage/><Enhancements/></>}
