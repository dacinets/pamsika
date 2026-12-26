import type {MetadataRoute} from 'next';
import {ALLOW_INDEXING,SITE_URL} from '@/lib/site';
export const dynamic='force-static';
export default function robots():MetadataRoute.Robots{
 if(!ALLOW_INDEXING)return {rules:{userAgent:'*',disallow:'/'}};
 return {rules:[{userAgent:'*',allow:'/',disallow:['/admin/','/api/','/account/','/creators-shell/']}],sitemap:[`${SITE_URL}/sitemap.xml`,`${SITE_URL}/sitemap-creators.xml`],host:SITE_URL};
}
