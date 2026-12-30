import {studioWork} from '@/lib/work';
import {ClientCaseStudy,caseMetadata} from '@/components/work/ClientCaseStudy';
const work=studioWork.find(w=>w.slug==='pamsika-launch-teaser')!;
export const metadata=caseMetadata(work);
export default function PamsikaLaunchTeaser(){return <ClientCaseStudy work={work}/>}
