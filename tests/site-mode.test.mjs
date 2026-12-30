// The Coming soon / Maintenance switch, through tools/php-router.php (which mirrors the .htaccess rules).
// Needs no config or database: the gate only reads files in api/state/.
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFileSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const pub=join(root,'public'),state=join(pub,'api/state');
const port=19000+Math.floor(Math.random()*1000),base=`http://127.0.0.1:${port}`;
const key='0123456789abcdef0123456789abcdef';
let server;
const clean=()=>{for(const f of readdirSync(state))if(f!=='.htaccess')rmSync(join(state,f))};
before(async()=>{
 mkdirSync(state,{recursive:true});clean();
 server=spawn('php',['-S',`127.0.0.1:${port}`,'-t',pub,join(root,'tools/php-router.php')],{stdio:'ignore'});
 for(let i=0;i<50;i++){try{await fetch(`${base}/favicon.svg`);return}catch{await new Promise(r=>setTimeout(r,100))}}
 throw new Error('PHP server did not start');
});
after(()=>{server?.kill();clean()});
const get=(path,cookie)=>fetch(base+path,{redirect:'manual',headers:cookie?{Cookie:cookie}:{}});

test('live: no gate',async()=>{
 assert.equal((await get('/creative-market/')).headers.get('x-pamsika-site-mode'),null);
});

test('coming soon: pages are gated, assets and sign-in are not, a preview key passes',async()=>{
 writeFileSync(join(state,'site-mode'),'coming-soon\n');writeFileSync(join(state,`pass-${key}`),'');
 for(const p of ['/','/adlab/','/creators/','/briefs/3/','/account/sign-up/']){
  const r=await get(p);assert.equal(r.status,200,p);assert.equal(r.headers.get('x-pamsika-site-mode'),'coming-soon',p);assert.match(r.headers.get('x-robots-tag')??'',/noindex/);
 }
 for(const p of ['/favicon.svg','/api/site-pass.php','/account/sign-in/','/admin/'])assert.equal((await get(p)).headers.get('x-pamsika-site-mode'),null,p);
 assert.equal((await get('/adlab/',`pm_preview=${key}`)).headers.get('x-pamsika-site-mode'),null);
 assert.equal((await get('/adlab/','pm_preview='+'f'.repeat(32))).headers.get('x-pamsika-site-mode'),'coming-soon');
 const link=await get(`/preview/${key}/`);
 assert.equal(link.status,302);assert.match(link.headers.get('set-cookie')??'',new RegExp(`pm_preview=${key};.*HttpOnly`,'i'));
 const bad=await get('/preview/'+'e'.repeat(32)+'/');assert.equal(bad.headers.get('set-cookie'),null);
});

test('maintenance: 503 with Retry-After',async()=>{
 writeFileSync(join(state,'site-mode'),'maintenance\n');
 const r=await get('/faq/');assert.equal(r.status,503);assert.equal(r.headers.get('x-pamsika-site-mode'),'maintenance');assert.ok(Number(r.headers.get('retry-after'))>0);
 rmSync(join(state,'site-mode'));
 assert.equal((await get('/faq/')).headers.get('x-pamsika-site-mode'),null);
});
