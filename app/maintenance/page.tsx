import type {Metadata} from 'next';
import {MaintenancePage} from '@/components/site-states/StatePages';
// Served (with 503 and Retry-After) in place of every page while Admin → Site is set to "Maintenance".
export const metadata:Metadata={title:{absolute:'Pamsika · Back in a few minutes'},description:'Pamsika is getting a small update and will be back in a few minutes.',robots:{index:false,follow:false}};
export default function Page(){return <MaintenancePage/>}
