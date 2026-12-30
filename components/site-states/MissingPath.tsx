'use client';
import {useSyncExternalStore} from 'react';
/** The address the visitor tried, shown in the 404 chat. The static 404.html can't know it, so it's read in the browser. */
const FALLBACK='this page';
const read=()=>{try{const p=decodeURIComponent(location.pathname).slice(0,60);return p&&p!=='/404.html'&&p!=='/'?p:FALLBACK}catch{return FALLBACK}};
const subscribe=()=>()=>{};
export function MissingPath(){return <code className="ss-path">{useSyncExternalStore(subscribe,read,()=>FALLBACK)}</code>}
