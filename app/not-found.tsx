import {Navigation} from '@/components/site/Navigation';
import {Footer} from '@/components/site/Footer';
import {Enhancements} from '@/components/site/Enhancements';
import {NotFoundBoard} from '@/components/site-states/StatePages';
export default function NotFound(){return <><a className="skip-link" href="#main">Skip to content</a><Navigation/><main id="main" tabIndex={-1}><NotFoundBoard/></main><Footer/><Enhancements/></>}
