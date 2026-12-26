import type {Metadata} from 'next';
import {pageMetadata} from '@/lib/site';
/**
 * The site's header, footer and styles around an empty slot. Creators' Work pages are
 * rendered by PHP (public/api/render/), which reads this exported file, fills the slot
 * and swaps the __PM_*__ tokens, so a new creator shows up the moment their work is approved.
 * The page itself is never served: .htaccess answers 404 for /creators-shell/.
 */
export const metadata:Metadata=pageMetadata('__PM_TITLE__','__PM_DESC__','/__pm_path__','/__pm_image__');
export default function Page(){return <div className="pm-slot" data-pm-slot="" dangerouslySetInnerHTML={{__html:'<!--PM_SLOT-->'}}/>}
