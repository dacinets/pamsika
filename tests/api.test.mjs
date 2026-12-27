// Integration tests for the PHP API, run against `php -S` with a throwaway SQLite database.
// Requires the php CLI with pdo_sqlite (present on CI and most dev machines).
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createHmac} from 'node:crypto';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateEnquiry} from '../lib/enquiry-validation.mjs';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const port=18000+Math.floor(Math.random()*1000);
const base=`http://127.0.0.1:${port}`;
const origin={Origin:base};
let server,dir;

before(async()=>{
 dir=mkdtempSync(join(tmpdir(),'pamsika-api-'));
 const db=join(dir,'test.sqlite');
 execFileSync('php',['-r',`$p=new PDO('sqlite:${db}');$p->exec(file_get_contents('${join(root,'tools/dev-schema.sqlite.sql')}'));`]);
 writeFileSync(join(dir,'config.php'),`<?php return ['db'=>['driver'=>'sqlite','path'=>'${db}'],'app'=>['url'=>'${base}','hash_salt'=>'test-salt','secret_key'=>'${'ab'.repeat(32)}','allowed_origins'=>[]],'notify'=>['to'=>'','from'=>''],'mail'=>['log_only'=>true,'log_file'=>'${join(dir,'mail.log')}'],'storage'=>['driver'=>'local','local_dir'=>'${join(dir,'uploads')}'],'market'=>['review_jobs'=>false],'payments'=>['enabled'=>false,'provider'=>'sandbox','fee_percent'=>0],'security'=>['enquiries_per_hour'=>100,'check_breached_passwords'=>false,'admin_requires_passkey'=>false,'rate_limit_scale'=>20]];`);
 server=spawn('php',['-S',`127.0.0.1:${port}`,'-t',join(root,'public')],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')},stdio:'ignore'});
 for(let i=0;i<50;i++){try{await fetch(`${base}/api/health.php`);return}catch{await new Promise(r=>setTimeout(r,100))}}
 throw new Error('PHP server did not start');
});
after(()=>{server?.kill();rmSync(dir,{recursive:true,force:true})});

const uuid=()=>crypto.randomUUID();
const good=()=>({kind:'campaign',name:'Test Person',email:'person@example.com',business:'Example business',message:'Launch our new product to local customers.',consent:true,budget:'Discuss with us',services:['Commercial production'],requestId:uuid()});
const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...origin,...headers},body:JSON.stringify(body)});

test('health check reaches the database',async()=>{
 const r=await fetch(`${base}/api/health.php`);assert.equal(r.status,200);assert.equal((await r.json()).ok,true);
});

test('stores a valid enquiry and is idempotent per request id',async()=>{
 const body=good();
 const first=await post('/api/enquiry.php',body);assert.equal(first.status,201);
 const {reference}=await first.json();assert.match(reference,/^PAM-[0-9A-F]{8}$/);
 const retry=await post('/api/enquiry.php',body);assert.equal(retry.status,201);assert.equal((await retry.json()).reference,reference);
 const reused=await post('/api/enquiry.php',{...body,message:'A different message for the same id.'});assert.equal(reused.status,409);
});

test('rejects cross-site posts, wrong content type and the honeypot',async()=>{
 assert.equal((await post('/api/enquiry.php',good(),{Origin:'https://evil.example'})).status,403);
 assert.equal((await fetch(`${base}/api/enquiry.php`,{method:'POST',headers:{...origin,'Content-Type':'text/plain'},body:'{}'})).status,415);
 assert.equal((await post('/api/enquiry.php',{...good(),website:'spam'})).status,400);
 assert.equal((await fetch(`${base}/api/enquiry.php`)).status,405);
});

test('PHP and browser validation agree on the same inputs',async()=>{
 const cases=[good(),{...good(),consent:false,email:'bad'},{...good(),kind:'adapt'},{...good(),kind:'admin'},{...good(),message:'a'.repeat(5001)},
  {...good(),kind:'market',services:['Film and video']},{...good(),kind:'market',services:[]},
  {...good(),kind:'creator',business:'',services:['Photography'],market:'Lilongwe',portfolio:'https://portfolio.example/work'},
  {...good(),kind:'creator',services:['Photography'],market:'Lilongwe',portfolio:'http://example.com'},{...good(),requestId:'not-a-uuid'}];
 for(const body of cases){
  const js=validateEnquiry(body);
  const r=await post('/api/enquiry.php',body);
  const php=await r.json();
  if(js.success)assert.equal(r.status,201,`expected PHP to accept ${JSON.stringify(body).slice(0,80)}`);
  else{assert.equal(r.status,400);assert.deepEqual(Object.keys(php.errors).sort(),Object.keys(js.errors).sort())}
 }
});

test('analytics beacon records page views without query strings and skips DNT',async()=>{
 const send=(body,headers={})=>fetch(`${base}/api/collect.php`,{method:'POST',headers:{...origin,'User-Agent':'Mozilla/5.0 Chrome/120',...headers},body:JSON.stringify(body)});
 assert.equal((await send({t:'pageview',p:'/adlab?utm=x',r:'https://www.google.com/',w:390})).status,204);
 assert.equal((await send({t:'pageview',p:'/faq'},{DNT:'1'})).status,204);
 assert.equal((await send({t:'not-allowed',p:'/'})).status,204);
 const rows=execFileSync('php',['-r',`$p=new PDO('sqlite:${join(dir,'test.sqlite')}');echo json_encode($p->query('SELECT type,path,referrer,device FROM analytics_events')->fetchAll(PDO::FETCH_ASSOC));`]).toString();
 assert.deepEqual(JSON.parse(rows),[{type:'pageview',path:'/adlab/',referrer:'google.com',device:'mobile'}]);
});

/* ---------------- Accounts and two-step sign-in ---------------- */

// RFC 6238 in the test, independent of the PHP implementation.
const b32=s=>{const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const c of s.replace(/=+$/,''))bits+=a.indexOf(c).toString(2).padStart(5,'0');const out=[];for(let i=0;i+8<=bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8),2));return Buffer.from(out)};
const totp=(secret,offset=0)=>{const step=Math.floor(Date.now()/30000)+offset;const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(step));const h=createHmac('sha1',b32(secret)).update(msg).digest();const o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1e6).padStart(6,'0')};

/** A browser-like client: keeps cookies and the CSRF token. */
function client(){
 const jar=new Map();let csrf='';
 const call=async(path,body)=>{
  const headers={...origin,Cookie:[...jar].map(([k,v])=>`${k}=${v}`).join('; ')};
  if(body!==undefined){headers['Content-Type']='application/json';headers['X-CSRF-Token']=csrf;}
  const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
  for(const c of r.headers.getSetCookie()){const [kv]=c.split(';');const [k,v]=kv.split('=');if(v==='deleted'||c.includes('Max-Age=0'))jar.delete(k);else jar.set(k,v)}
  let data=null;try{data=await r.json()}catch{/* csv or empty */}
  if(data?.csrf)csrf=data.csrf;
  return {status:r.status,data};
 };
 const upload=async(path,form)=>{
  const r=await fetch(base+path,{method:'POST',headers:{...origin,'X-CSRF-Token':csrf,Cookie:[...jar].map(([k,v])=>`${k}=${v}`).join('; ')},body:form});
  return {status:r.status,data:await r.json().catch(()=>null)};
 };
 return {call,upload,setCsrf:t=>{csrf=t},jar};
}
const mails=()=>{try{return readFileSync(join(dir,'mail.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch{return[]}};
const linkToken=(to,purpose)=>{const m=mails().filter(x=>x.to===to&&x.text.includes(purpose)).pop();return m?.text.match(/token=([A-Za-z0-9_-]+)/)?.[1]};
const signupBody=(email,extra={})=>({name:'Test Creator',email,password:'a long and quiet river',roles:['creator'],terms:true,...extra});

/** Signs up and finishes authenticator set-up; returns the signed-in client and secret. */
async function enrolled(email,roles=['creator']){
 const c=client();await c.call('/api/account/session.php');
 const r=await c.call('/api/account/signup.php',signupBody(email,{roles}));assert.equal(r.status,201);
 const {data:{secret}}=await c.call('/api/account/totp-begin.php',{});
 const done=await c.call('/api/account/totp-enable.php',{code:totp(secret)});assert.equal(done.status,200);
 return {c,secret,codes:done.data.recoveryCodes};
}

test('sign-up checks the details and starts half signed in',async()=>{
 const c=client();await c.call('/api/account/session.php');
 const weak=await c.call('/api/account/signup.php',signupBody('weak@example.com',{password:'short'}));
 assert.equal(weak.status,422);assert.ok(weak.data.errors.password);
 const noRole=await c.call('/api/account/signup.php',signupBody('weak@example.com',{roles:[]}));assert.ok(noRole.data.errors.roles);
 const noTerms=await c.call('/api/account/signup.php',signupBody('weak@example.com',{terms:false}));assert.ok(noTerms.data.errors.terms);
 const ok=await c.call('/api/account/signup.php',signupBody('new@example.com',{roles:['creator','organisation']}));
 assert.equal(ok.status,201);assert.equal(ok.data.signedIn,false);assert.equal(ok.data.stage,'password');
 assert.deepEqual(ok.data.account.roles,['creator','organisation']);assert.equal(ok.data.account.hasSecondFactor,false);
 // Half signed in: account endpoints that need a full sign-in refuse.
 assert.equal((await c.call('/api/account/passkeys.php')).status,401);
 // A second sign-up with the same email doesn't reveal the account; the owner gets an email.
 const dup=await client().call('/api/account/signup.php',signupBody('new@example.com'));assert.equal(dup.status,202);
 assert.ok(mails().some(m=>m.to==='new@example.com'&&/tried to create/.test(m.subject)));
});

test('authenticator set-up, sign-in with a code, no replays',async()=>{
 const {c,secret,codes}=await enrolled('maker@example.com');
 assert.equal(codes.length,10);assert.match(codes[0],/^[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/);
 const s=await c.call('/api/account/session.php');assert.equal(s.data.signedIn,true);assert.equal(s.data.account.totp,true);
 await c.call('/api/account/logout.php',{});
 const d=client();await d.call('/api/account/session.php');
 assert.equal((await d.call('/api/account/login.php',{email:'maker@example.com',password:'wrong password here'})).status,401);
 const li=await d.call('/api/account/login.php',{email:'maker@example.com',password:'a long and quiet river'});
 assert.equal(li.status,200);assert.equal(li.data.next,'verify');assert.equal(li.data.signedIn,false);
 // The code used to enable the app can't be replayed; the next one works.
 assert.equal((await d.call('/api/account/second-factor.php',{code:totp(secret)})).status,401);
 const ok=await d.call('/api/account/second-factor.php',{code:totp(secret,1)});assert.equal(ok.status,200);assert.equal(ok.data.signedIn,true);
 assert.equal((await d.call('/api/account/passkeys.php')).status,200);
});

test('recovery codes work once each',async()=>{
 const {codes}=await enrolled('lost-phone@example.com');
 const sign=async code=>{const c=client();await c.call('/api/account/session.php');await c.call('/api/account/login.php',{email:'lost-phone@example.com',password:'a long and quiet river'});return c.call('/api/account/second-factor.php',{recovery:code.toLowerCase()})};
 const first=await sign(codes[3]);assert.equal(first.status,200);assert.equal(first.data.account.recoveryCodesLeft,9);
 assert.equal((await sign(codes[3])).status,401);
});

test('email confirmation and password reset by one-time link',async()=>{
 const {c}=await enrolled('links@example.com');
 const token=linkToken('links@example.com','verify');assert.ok(token);
 assert.equal((await client().call('/api/account/verify-email.php',{token})).status,200);
 assert.equal((await client().call('/api/account/verify-email.php',{token})).status,410,'a link works once');
 assert.equal((await c.call('/api/account/session.php')).data.account.emailVerified,true);
 const f=client();
 assert.equal((await f.call('/api/account/password.php',{action:'forgot',email:'nobody@example.com'})).status,200,'unknown emails look the same');
 await f.call('/api/account/password.php',{action:'forgot',email:'links@example.com'});
 const reset=linkToken('links@example.com','reset');assert.ok(reset);
 assert.equal((await f.call('/api/account/password.php',{action:'reset',token:reset,password:'short'})).status,422);
 assert.equal((await f.call('/api/account/password.php',{action:'reset',token:reset,password:'a brand new long phrase'})).status,200);
 // Every device is signed out, and the old password no longer works.
 assert.equal((await c.call('/api/account/session.php')).data.signedIn,false);
 const g=client();await g.call('/api/account/session.php');
 assert.equal((await g.call('/api/account/login.php',{email:'links@example.com',password:'a long and quiet river'})).status,401);
 assert.equal((await g.call('/api/account/login.php',{email:'links@example.com',password:'a brand new long phrase'})).data.next,'verify');
});

test('account writes need the CSRF token, and banned accounts cannot sign in',async()=>{
 const {c}=await enrolled('csrf@example.com');
 c.setCsrf('wrong');
 assert.equal((await c.call('/api/account/recovery-codes.php',{password:'a long and quiet river'})).status,403);
 await c.call('/api/account/session.php');
 assert.equal((await c.call('/api/account/recovery-codes.php',{password:'nope'})).status,403);
 assert.equal((await c.call('/api/account/recovery-codes.php',{password:'a long and quiet river'})).data.recoveryCodes.length,10);
 execFileSync('php',['-r',`$p=new PDO('sqlite:${join(dir,'test.sqlite')}');$p->exec("UPDATE users SET status='banned' WHERE email='csrf@example.com'");`]);
 assert.equal((await c.call('/api/account/session.php')).data.signedIn,false,'a ban ends live sessions');
 const b=client();await b.call('/api/account/session.php');
 const r=await b.call('/api/account/login.php',{email:'csrf@example.com',password:'a long and quiet river'});assert.equal(r.status,403);assert.equal(r.data.code,'banned');
});

test('admin dashboard needs an admin account with two-step sign-in, and CSRF',async()=>{
 assert.equal((await fetch(`${base}/api/admin/stats.php`)).status,401);
 assert.equal((await post('/api/admin/login.php',{email:'a',password:'b'})).status,410,'the old password-only login is retired');
 const {c:creator}=await enrolled('not-admin@example.com');
 assert.equal((await creator.call('/api/admin/stats.php')).status,401,'creators are not admins');
 const out=execFileSync('php',[join(root,'tools/create-admin.php'),'admin@example.com','Test Admin'],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')}}).toString();
 const password=out.match(/One-time password: (\S+)/)[1];
 const c=client();await c.call('/api/account/session.php');
 const li=await c.call('/api/account/login.php',{email:'admin@example.com',password});assert.equal(li.data.next,'enrol');
 assert.equal((await c.call('/api/admin/stats.php')).status,401,'no dashboard before two-step set-up');
 const {data:{secret}}=await c.call('/api/account/totp-begin.php',{});
 await c.call('/api/account/totp-enable.php',{code:totp(secret)});
 const session=await c.call('/api/admin/session.php');assert.equal(session.status,200);assert.equal(session.data.email,'admin@example.com');
 const stats=await c.call('/api/admin/stats.php?days=7');assert.equal(stats.status,200);assert.equal(stats.data.series.length,7);assert.ok(stats.data.totals.enquiries>=1);
 const leads=(await c.call('/api/admin/leads.php')).data;assert.ok(leads.total>=1);
 const id=leads.leads[0].id;
 c.setCsrf('');assert.equal((await c.call('/api/admin/leads.php',{id,status:'won'})).status,403,'missing CSRF token');
 await c.call('/api/admin/session.php');
 assert.equal((await c.call('/api/admin/leads.php',{id,status:'won'})).status,200);
 assert.equal((await c.call('/api/admin/leads.php',{id,status:'bogus'})).status,400);
});

/* ---------------- Creator profiles, work samples and moderation ---------------- */

const sql=q=>execFileSync('php',['-r',`$p=new PDO('sqlite:${join(dir,'test.sqlite')}');echo json_encode($p->query(${JSON.stringify(q)})->fetchAll(PDO::FETCH_ASSOC));`]).toString();
/** A real JPEG with GPS EXIF-free pixels, made by PHP's GD so the test needs no image files. */
const jpeg=(w=1600,h=1000)=>{const f=join(dir,`img-${w}x${h}.jpg`);execFileSync('php',['-r',`$i=imagecreatetruecolor(${w},${h});imagefilledrectangle($i,0,0,${w},${h},imagecolorallocate($i,240,120,20));imagejpeg($i,'${f}',90);`]);return new Blob([readFileSync(f)],{type:'image/jpeg'})};
const sample=(fields,file)=>{const fd=new FormData();for(const [k,v] of Object.entries(fields))fd.append(k,v);if(file)fd.append('file',file,'photo.jpg');return fd};
async function admin(){
 const email=`mod-${Date.now()}-${Math.random().toString(36).slice(2,6)}@example.com`;
 const out=execFileSync('php',[join(root,'tools/create-admin.php'),email,'Mod'],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')}}).toString();
 const c=client();await c.call('/api/account/session.php');await c.call('/api/account/login.php',{email,password:out.match(/One-time password: (\S+)/)[1]});
 const {data:{secret}}=await c.call('/api/account/totp-begin.php',{});await c.call('/api/account/totp-enable.php',{code:totp(secret)});
 await c.call('/api/admin/session.php');return c;
}

test('creator profile: handle rules, disciplines and links',async()=>{
 const {c}=await enrolled('profile@example.com');
 const start=await c.call('/api/creator/profile.php');assert.equal(start.status,200);assert.equal(start.data.profile.saved,false);assert.match(start.data.profile.handle,/^test-creator/);
 const bad=await c.call('/api/creator/profile.php',{handle:'admin',headline:'',disciplines:['Not a thing']});
 assert.equal(bad.status,422);assert.ok(bad.data.errors.handle);assert.ok(bad.data.errors.headline);assert.ok(bad.data.errors.disciplines);
 const ok=await c.call('/api/creator/profile.php',{handle:'chikondi-banda',headline:'Documentary photographer',location:'Lilongwe',disciplines:['Photography','Film and video'],links:['behance.net/chikondi','javascript:alert(1)'],available:true});
 assert.equal(ok.status,200);assert.equal(ok.data.profile.handle,'chikondi-banda');assert.deepEqual(ok.data.profile.links,['https://behance.net/chikondi']);
 const {c:other}=await enrolled('other-profile@example.com');
 assert.ok((await other.call('/api/creator/profile.php',{handle:'chikondi-banda',headline:'x',disciplines:['Photography']})).data.errors.handle,'handles are unique');
});

test('work samples need a confirmed email, are checked by their bytes and wait for review',async()=>{
 const {c}=await enrolled('uploader@example.com');
 await c.call('/api/creator/profile.php',{handle:'uploader',headline:'Designer',disciplines:['Design and branding'],available:true});
 const fields={kind:'image',title:'Brand for a tea estate',discipline:'Design and branding',rights:'1'};
 assert.equal((await c.upload('/api/creator/work.php',sample(fields,jpeg()))).data.code,'email_unverified');
 await client().call('/api/account/verify-email.php',{token:linkToken('uploader@example.com','verify')});
 const fake=await c.upload('/api/creator/work.php',sample(fields,new Blob(['<?php echo 1; ?>'],{type:'image/jpeg'})));assert.equal(fake.status,422,'a PHP file named .jpg is refused');
 assert.equal((await c.upload('/api/creator/work.php',sample({...fields,rights:'0'},jpeg()))).data.errors.rights!==undefined,true);
 assert.equal((await c.upload('/api/creator/work.php',sample({kind:'video',title:'Reel',discipline:'Film and video',rights:'1',url:'https://example.com/v.mp4'}))).data.errors.url!==undefined,true);
 const vid=await c.upload('/api/creator/work.php',sample({kind:'video',title:'Showreel',discipline:'Design and branding',rights:'1',url:'https://youtu.be/dQw4w9WgXcQ'}));assert.equal(vid.status,201);
 const img=await c.upload('/api/creator/work.php',sample(fields,jpeg()));assert.equal(img.status,201);
 const item=img.data.work.find(w=>w.kind==='image');assert.equal(item.status,'pending');assert.match(item.src,/^\/uploads\/work\/\d{4}\/\d{2}\/[0-9a-f]{32}\.webp$/);
 assert.equal(item.width,1600);
 // Not public while pending.
 const wall=await (await fetch(`${base}/api/render/creators.php`)).text();assert.ok(!wall.includes('Brand for a tea estate'));
 assert.equal((await fetch(`${base}/api/render/creator.php?handle=uploader`)).status,404);
 // A moderator approves the image and sends the video back with a reason.
 const m=await admin();
 const q=await m.call('/api/admin/moderation.php');assert.equal(q.status,200);assert.ok(q.data.items.length>=2);
 assert.equal((await m.call('/api/admin/moderation.php',{id:vid.data.work.find(w=>w.kind==='video').id,decision:'reject'})).status,422,'a reason is required');
 assert.equal((await m.call('/api/admin/moderation.php',{id:vid.data.work.find(w=>w.kind==='video').id,decision:'reject',note:'Please link your own reel.'})).status,200);
 assert.equal((await m.call('/api/admin/moderation.php',{id:item.id,decision:'approve'})).status,200);
 assert.ok(mails().some(x=>x.to==='uploader@example.com'&&/is live/.test(x.subject)));
 const page=await fetch(`${base}/api/render/creator.php?handle=uploader`);assert.equal(page.status,200);
 const html=await page.text();assert.ok(html.includes('Brand for a tea estate'));assert.ok(!html.includes('Showreel'),'rejected work stays private');
 assert.ok((await (await fetch(`${base}/api/render/creators.php`)).text()).includes('Brand for a tea estate'));
 // Owners see their statuses and the reason; strangers can't touch their work.
 const mine=(await c.call('/api/creator/work.php')).data.work;assert.equal(mine.find(w=>w.kind==='video').note,'Please link your own reel.');
 const {c:stranger}=await enrolled('stranger@example.com');
 await client().call('/api/account/verify-email.php',{token:linkToken('stranger@example.com','verify')});
 await stranger.call('/api/creator/profile.php',{handle:'stranger',headline:'x',disciplines:['Photography']});
 assert.equal((await stranger.call('/api/creator/work.php',{action:'delete',id:item.id})).status,404,'others cannot delete your work');
 // Hiding the profile takes the page down.
 await m.call('/api/admin/moderation.php',{profile:Number(sql("SELECT id FROM users WHERE email='uploader@example.com'").match(/"id":"?(\d+)/)[1]),visibility:'hidden',note:'Review'});
 assert.equal((await fetch(`${base}/api/render/creator.php?handle=uploader`)).status,404);
});

test('creator pages escape what creators type',async()=>{
 const {c}=await enrolled('xss@example.com');
 await client().call('/api/account/verify-email.php',{token:linkToken('xss@example.com','verify')});
 await c.call('/api/creator/profile.php',{handle:'xss-test',headline:'<img src=x onerror=alert(1)>',bio:'"><script>alert(1)</script>',disciplines:['Photography'],available:true});
 const r=await c.upload('/api/creator/work.php',sample({kind:'image',title:'</figcaption><script>x()</script>',discipline:'Photography',rights:'1'},jpeg(1200,900)));
 const m=await admin();await m.call('/api/admin/moderation.php',{id:r.data.work[0].id,decision:'approve'});
 const html=await (await fetch(`${base}/api/render/creator.php?handle=xss-test`)).text();
 assert.ok(!html.includes('<script>alert(1)</script>')&&!html.includes('<script>x()</script>')&&!html.includes('<img src=x'));
 assert.ok(html.includes('&lt;script&gt;x()&lt;/script&gt;'));
});

const verify=async email=>client().call('/api/account/verify-email.php',{token:linkToken(email,'verify')});
const jobBody=(extra={})=>({title:'Product photos for a new juice',description:'We need twelve product photos of our new orange drink for the launch posters and social media.',discipline:'Photography',budgetType:'fixed',budgetMin:150000,budgetMax:300000,location:'Lilongwe',remote:false,orgName:'Lalanje Drinks',...extra});
const letter='I would shoot the bottles in natural light at my Area 47 studio, then style a lifestyle set at a market stall. You get 12 edited photos.';
async function market(tag){
 const org=await enrolled(`org-${tag}@example.com`,['organisation']);await verify(`org-${tag}@example.com`);
 const cr=await enrolled(`cr-${tag}@example.com`);await verify(`cr-${tag}@example.com`);
 await cr.c.call('/api/creator/profile.php',{handle:`cr-${tag}`,headline:'Product photographer',disciplines:['Photography'],available:true});
 const job=(await org.c.call('/api/market/jobs.php',jobBody())).data.job;
 return {org:org.c,cr:cr.c,job};
}

test('jobs: contact details are refused, open jobs are public and escaped',async()=>{
 const {c}=await enrolled('jobs-org@example.com',['organisation']);
 assert.equal((await c.call('/api/market/jobs.php',jobBody())).data.code,'email_unverified');
 await verify('jobs-org@example.com');
 const short=await c.call('/api/market/jobs.php',jobBody({description:'Photos please',discipline:'Nope'}));
 assert.equal(short.status,422);assert.ok(short.data.errors.description);assert.ok(short.data.errors.discipline);
 const phone=await c.call('/api/market/jobs.php',jobBody({description:jobBody().description+' WhatsApp me on 0991 234 567 for details.'}));
 assert.equal(phone.status,422);assert.match(phone.data.errors.description,/phone numbers/);
 const ok=await c.call('/api/market/jobs.php',jobBody({title:'<script>alert(1)</script> poster shoot'}));assert.equal(ok.status,201);
 const board=await (await fetch(`${base}/api/render/jobs.php`)).text();
 assert.ok(board.includes('&lt;script&gt;alert(1)&lt;/script&gt; poster shoot'));assert.ok(!board.includes('<script>alert(1)</script>'));
 const page=await fetch(`${base}/api/render/job.php?id=${ok.data.job.id}`);assert.equal(page.status,200);assert.ok((await page.text()).includes('/account/propose/?job='+ok.data.job.id));
 await c.call('/api/market/jobs.php',{action:'close',id:ok.data.job.id});
 assert.ok(!(await (await fetch(`${base}/api/render/jobs.php`)).text()).includes('poster shoot'),'closed jobs leave the board');
});

test('proposal to completed contract, with direct payment while payments are off',async()=>{
 const {org,cr,job}=await market('flow');
 assert.equal((await cr.call('/api/market/proposals.php',{jobId:job.id,coverLetter:'Too short',amount:5,days:0})).status,422);
 const p=await cr.call('/api/market/proposals.php',{jobId:job.id,coverLetter:letter,amount:220000,days:10});assert.equal(p.status,201);
 assert.equal((await cr.call('/api/market/proposals.php',{jobId:job.id,coverLetter:letter,amount:220000,days:10})).status,409,'one proposal per job');
 assert.equal((await org.call('/api/market/proposals.php',{jobId:job.id,coverLetter:letter,amount:1000,days:1})).status,409,'clients cannot propose to their own job without a creator page');
 const view=await org.call(`/api/market/jobs.php?id=${job.id}`);assert.equal(view.data.proposals.length,1);
 const list=await org.call('/api/market/messages.php');assert.equal(list.data.threads[0].unread,1);
 const tid=p.data.threadId;
 // Stranger cannot read the thread.
 const {c:other}=await enrolled('nosy@example.com');assert.equal((await other.call(`/api/market/messages.php?t=${tid}`)).status,404);
 // Offer, accept with payout details, deliver, mark paid, complete.
 assert.equal((await cr.call('/api/market/contracts.php',{action:'offer',threadId:tid,scope:'x'.repeat(40),amount:220000})).status,403,'only the client offers');
 const offer=await org.call('/api/market/contracts.php',{action:'offer',threadId:tid,title:'Lalanje launch photos',scope:'Twelve edited product photos, 3000 px, white and lifestyle backgrounds.',amount:220000});assert.equal(offer.status,201);
 const id=offer.data.contractId;
 assert.equal((await cr.call('/api/market/contracts.php',{action:'accept',id})).status,422,'payout details needed while payments are off');
 assert.equal((await cr.call('/api/market/contracts.php',{action:'accept',id,payoutNote:'Airtel Money, registered name Test Creator'})).status,200);
 const seen=await org.call(`/api/market/messages.php?t=${tid}`);
 assert.equal(seen.data.contract.status,'active');assert.equal(seen.data.contract.payoutNote,'Airtel Money, registered name Test Creator');assert.equal(seen.data.paymentsEnabled,false);
 assert.equal(JSON.parse(sql(`SELECT status FROM jobs WHERE id=${job.id}`))[0].status,'filled');
 assert.equal((await cr.call('/api/market/contracts.php',{action:'mark_paid',id})).status,403,'only the client records payment');
 assert.equal((await org.call('/api/market/contracts.php',{action:'mark_paid',id})).status,200);
 assert.equal((await org.call('/api/market/contracts.php',{action:'mark_paid',id})).status,409);
 assert.equal((await cr.call('/api/market/contracts.php',{action:'deliver',id,note:'Files are in the delivery folder.'})).status,200);
 assert.equal((await org.call('/api/market/contracts.php',{action:'complete',id,rating:5,review:'Lovely light and on time.'})).status,200);
 const end=(await cr.call(`/api/market/messages.php?t=${tid}`)).data;
 assert.equal(end.contract.status,'completed');assert.equal(end.contract.paymentStatus,'paid_direct');
 assert.ok(end.messages.some(m=>m.kind==='event'&&/paid/.test(m.body)));
});

test('messages hide contact details, reports open a case, and a person decides the ban',async()=>{
 const {org,cr,job}=await market('trust');
 const {data:{threadId:tid}}=await cr.call('/api/market/proposals.php',{jobId:job.id,coverLetter:letter,amount:200000,days:7});
 const plain=await cr.call('/api/market/messages.php',{threadId:tid,body:'I can start on Monday. Is the 12th a good date for the shoot?'});
 assert.equal(plain.status,201);assert.equal(plain.data.masked,false);assert.equal(plain.data.warning,null);
 const sneaky=await cr.call('/api/market/messages.php',{threadId:tid,body:'Lets do this outside the site, call me on zero nine nine one two three four five six seven or wa.me/265991234567'});
 assert.equal(sneaky.data.masked,true);assert.match(sneaky.data.warning,/hid the contact details/);
 const seen=(await org.call(`/api/market/messages.php?t=${tid}`)).data.messages;
 const last=seen[seen.length-1];assert.ok(!/wa\.me|265991234567/.test(last.body));assert.match(last.body,/contact details hidden/);
 const orig=JSON.parse(sql(`SELECT original FROM messages WHERE id=${sneaky.data.id}`))[0].original;assert.match(orig,/wa\.me/,'the original is kept for review');
 assert.equal((await org.call('/api/market/messages.php',{action:'report',messageId:last.id,reason:'Asked to pay off the site'})).status,200);
 // The case waits for a person.
 assert.equal(JSON.parse(sql(`SELECT status FROM users WHERE email='cr-trust@example.com'`))[0].status,'active');
 const m=await admin();
 const cases=(await m.call('/api/admin/trust.php')).data.cases;const k=cases.find(x=>x.user.email==='cr-trust@example.com');
 assert.ok(k);assert.ok(k.score>=10);assert.ok(k.signals.some(s=>s.source==='report'));
 assert.equal((await m.call('/api/admin/trust.php',{caseId:k.id,outcome:'ban'})).status,422,'a reason is required');
 assert.equal((await m.call('/api/admin/trust.php',{caseId:k.id,outcome:'ban',note:'Shared a WhatsApp link to take payment off Pamsika.'})).status,200);
 assert.equal((await cr.call('/api/account/session.php')).data.signedIn,false,'a ban ends their sessions');
 assert.ok(mails().some(x=>x.to==='cr-trust@example.com'&&/closed/.test(x.subject)));
 assert.equal((await org.call('/api/market/messages.php',{threadId:tid,body:'Hello?'})).status,409,'banned members cannot receive messages');
 const uid=k.user.id;assert.equal((await m.call('/api/admin/trust.php',{userId:uid,outcome:'restore',note:'Appeal accepted.'})).status,200);
 assert.equal(JSON.parse(sql(`SELECT status FROM users WHERE id=${uid}`))[0].status,'active');
});

test('payments stay off until an admin switches them on, then money is held and paid out',async()=>{
 const {org,cr,job}=await market('pay');
 const {data:{threadId:tid}}=await cr.call('/api/market/proposals.php',{jobId:job.id,coverLetter:letter,amount:100000,days:5});
 const off=await org.call('/api/market/contracts.php',{action:'offer',threadId:tid,scope:'Ten edited photos for the launch posters.',amount:100000});
 await cr.call('/api/market/contracts.php',{action:'accept',id:off.data.contractId,payoutNote:'Airtel Money, Test Creator'});
 assert.equal((await org.call('/api/market/pay.php',{contractId:off.data.contractId})).data.code,'payments_off');
 const m=await admin();
 const s0=(await m.call('/api/admin/payments.php')).data;assert.equal(s0.live,false);assert.equal(s0.providerReady,true);
 assert.equal((await m.call('/api/admin/payments.php',{action:'settings',enabled:true,feePercent:50})).status,422);
 assert.equal((await m.call('/api/admin/payments.php',{action:'settings',enabled:true,feePercent:10})).status,200);
 try{
  // The contract agreed while payments were off stays direct.
  assert.equal((await org.call('/api/market/contracts.php',{action:'mark_paid',id:off.data.contractId})).status,200);
  await org.call('/api/market/contracts.php',{action:'cancel',id:off.data.contractId,reason:'Starting a new contract.'});
  const offer=await org.call('/api/market/contracts.php',{action:'offer',threadId:tid,scope:'Ten edited photos for the launch posters.',amount:100000});const id=offer.data.contractId;
  await cr.call('/api/market/contracts.php',{action:'accept',id,payoutNote:'Airtel Money, Test Creator'});
  const seenByClient=(await org.call(`/api/market/messages.php?t=${tid}`)).data.contract;
  assert.equal(seenByClient.paymentStatus,'awaiting');assert.equal(seenByClient.payoutNote,null,'payout details are private once Pamsika pays out');
  assert.equal((await cr.call(`/api/market/messages.php?t=${tid}`)).data.contract.creatorReceives,90000);
  assert.equal((await org.call('/api/market/contracts.php',{action:'mark_paid',id})).status,409);
  assert.equal((await cr.call('/api/market/pay.php',{contractId:id})).status,404,'only the client pays');
  const start=await org.call('/api/market/pay.php',{contractId:id});assert.equal(start.status,201);assert.match(start.data.url,/sandbox=1/);
  assert.equal((await org.call(`/api/market/pay.php?ref=${start.data.ref}`)).data.status,'held');
  assert.equal((await post('/api/payments/webhook.php',{tx_ref:start.data.ref})).status,200,'a repeated webhook changes nothing');
  assert.equal(JSON.parse(sql(`SELECT COUNT(*) AS n FROM messages WHERE thread_id=${tid} AND body LIKE '%held safely%'`))[0].n,1);
  await org.call('/api/market/contracts.php',{action:'complete',id,rating:4});
  const due=(await m.call('/api/admin/payments.php')).data.payments.find(p=>p.txRef===start.data.ref);
  assert.equal(due.status,'release_due');assert.equal(due.payout,90000);assert.equal(due.fee,10000);
  assert.equal((await m.call('/api/admin/payments.php',{action:'paid_out',paymentId:due.id})).status,422,'a reference is required');
  assert.equal((await m.call('/api/admin/payments.php',{action:'paid_out',paymentId:due.id,reference:'AM-123'})).status,200);
  assert.equal((await cr.call(`/api/market/messages.php?t=${tid}`)).data.contract.paymentStatus,'released');
 }finally{await m.call('/api/admin/payments.php',{action:'settings',enabled:false,feePercent:0})}
});

test('legal drafts are linked from sign-up and kept out of search while they are drafts',()=>{
 for(const page of ['terms','privacy']){const src=readFileSync(join(root,`app/(site)/legal/${page}/page.tsx`),'utf8');assert.match(src,/index:false/);assert.match(src,/LegalPage/)}
 assert.match(readFileSync(join(root,'components/legal/LegalPage.tsx'),'utf8'),/Draft for legal review/);
});

test('private helpers are not web-accessible through Apache rules',()=>{
 assert.match(readFileSync(join(root,'public/api/inc/.htaccess'),'utf8'),/Require all denied/);
});

/* ---------------- Pre-launch audit fixes ---------------- */

test('changing two-step sign-in needs the password again, and the owner is emailed',async()=>{
 const email='reauth@example.com';
 const {c}=await enrolled(email);
 const blocked=await c.call('/api/account/totp-begin.php',{});
 assert.equal(blocked.status,403);assert.equal(blocked.data.code,'reauth');
 assert.equal((await c.call('/api/account/passkey-options.php',{mode:'register'})).data.code,'reauth');
 assert.equal((await c.call('/api/account/reauth.php',{password:'not my password'})).status,403);
 assert.equal((await c.call('/api/account/reauth.php',{password:signupBody(email).password})).status,200);
 const begin=await c.call('/api/account/totp-begin.php',{});assert.equal(begin.status,200);
 await new Promise(r=>setTimeout(r,31000-(Date.now()%30000)+500));
 const swap=await c.call('/api/account/totp-enable.php',{code:totp(begin.data.secret)});
 assert.equal(swap.status,200);assert.equal(swap.data.recoveryCodes.length,10);
 assert.ok(mails().some(m=>m.to===email&&m.subject.includes('sign-in settings changed')));
});

test('chat and contact links are refused on creator and business profiles',async()=>{
 const {c}=await enrolled('contact-links@example.com',['creator','organisation']);
 const wa=await c.call('/api/creator/profile.php',{handle:'links-test',headline:'Photographer',disciplines:['Photography'],links:['wa.me/265991234567']});
 assert.equal(wa.status,422);assert.ok(wa.data.errors.links);
 for(const bad of ['https://chat.whatsapp.com/abc','t.me/someone','mailto:me@example.com','tel:+265991234567']){
  const r=await c.call('/api/creator/profile.php',{handle:'links-test',headline:'Photographer',disciplines:['Photography'],links:[bad]});
  assert.equal(r.status,422,bad);
 }
 const ok=await c.call('/api/creator/profile.php',{handle:'links-test',headline:'Photographer',disciplines:['Photography'],links:['instagram.com/links','https://user:pw@evil.example']});
 assert.equal(ok.status,200);assert.deepEqual(ok.data.profile.links,['https://instagram.com/links']);
 const biz=await c.call('/api/business/profile.php',{name:'Links Ltd',website:'https://wa.me/265888000111'});
 assert.equal(biz.status,422);assert.ok(biz.data.errors.website);
});

test('sign-up refuses links in names',async()=>{
 const c=client();await c.call('/api/account/session.php');
 for(const name of ['Win at https://spam.example','Visit www.spam.example','me@spam.example','Call 0991234567']){
  const r=await c.call('/api/account/signup.php',signupBody('spam-name@example.com',{name}));
  assert.equal(r.status,422,name);assert.ok(r.data.errors.name,name);
 }
});

test('Cloudflare visitor address is trusted only from Cloudflare',()=>{
 const run=(remote,cf)=>execFileSync('php',['-r',`$_SERVER['REMOTE_ADDR']='${remote}';$_SERVER['HTTP_CF_CONNECTING_IP']='${cf}';$_SERVER['HTTP_X_FORWARDED_PROTO']='https';require '${join(root,'public/api/inc/bootstrap.php')}';echo client_ip(),'|',is_https()?'https':'http';`],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')}}).toString();
 assert.equal(run('162.158.10.20','41.77.1.2'),'41.77.1.2|https');
 assert.equal(run('2a06:98c1::5','41.77.1.2'),'41.77.1.2|https');
 assert.equal(run('203.0.113.9','41.77.1.2'),'203.0.113.9|http');
});

test('per-account limits do not reset when the address changes',()=>{
 const out=execFileSync('php',['-r',`require '${join(root,'public/api/inc/bootstrap.php')}';$r=[];foreach(['198.51.100.1','198.51.100.2'] as $ip){$_SERVER['REMOTE_ADDR']=$ip;for($i=0;$i<5;$i++)$r[]=rate_limit('acct_test_1',6,300,false)?1:0;}echo implode('',$r);`],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')}}).toString();
 // rate_limit_scale is 20 in tests, so the allowance is 120: check the counter is shared instead.
 const hits=execFileSync('php',['-r',`$p=new PDO('sqlite:${join(dir,'test.sqlite')}');echo $p->query("SELECT MAX(hits) FROM rate_limits")->fetchColumn();`]).toString();
 assert.equal(out,'1111111111');assert.ok(Number(hits)>=10);
});

test('public site config exposes no secrets and Turnstile stays off without keys',async()=>{
 const r=await fetch(`${base}/api/site-config.php`);assert.equal(r.status,200);assert.deepEqual(await r.json(),{turnstileSiteKey:''});
});

/* ---------------- After-launch audit items ---------------- */

test('jobs asking creators for a fee are refused; open jobs carry JobPosting data and are in the sitemap',async()=>{
 const {c}=await enrolled('jobs-seo@example.com',['organisation']);
 await verify('jobs-seo@example.com');
 const scam=await c.call('/api/market/jobs.php',jobBody({description:jobBody().description+' Successful creators pay a registration fee of MWK 5,000 first.'}));
 assert.equal(scam.status,422);assert.match(scam.data.errors.description,/never pay/);
 const ok=await c.call('/api/market/jobs.php',jobBody({title:'Hourly retouching help',budgetType:'hourly',budgetMin:5000,budgetMax:8000,remote:true}));assert.equal(ok.status,201);
 const html=await (await fetch(`${base}/api/render/job.php?id=${ok.data.job.id}`)).text();
 const ld=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/g).map(s=>s.replace(/<[^>]+>/g,'')).find(s=>s.includes('JobPosting')));
 assert.equal(ld['@type'],'JobPosting');assert.equal(ld.title,'Hourly retouching help');assert.equal(ld.jobLocationType,'TELECOMMUTE');
 assert.equal(ld.baseSalary.currency,'MWK');assert.equal(ld.baseSalary.value.minValue,5000);assert.ok(ld.hiringOrganization.name);
 const map=await (await fetch(`${base}/api/render/sitemap-creators.php`)).text();
 assert.ok(map.includes(`/briefs/${ok.data.job.id}/`));assert.ok(map.includes('/briefs/</loc>'));
});

test('talk of skipping the fees gets a warning',()=>{
 const out=execFileSync('php',['-r',`require '${join(root,'public/api/inc/bootstrap.php')}';require '${join(root,'public/api/inc/detection.php')}';echo json_encode(scan_text('Pay me on airtel money and skip the site fees'));`],{env:{...process.env,PAMSIKA_CONFIG:join(dir,'config.php')}}).toString();
 const scan=JSON.parse(out);assert.ok(scan.score>=6,`score ${scan.score}`);assert.ok(scan.reasons.includes('wants to avoid Pamsika fees'));
});

test('with review on, new jobs wait for an admin and edits go back for review',async()=>{
 const mod=await admin();
 assert.equal((await mod.call('/api/admin/moderation.php',{jobsReview:true})).data.jobsReview,true);
 try{
  const {c}=await enrolled('jobs-review@example.com',['organisation']);await verify('jobs-review@example.com');
  const {c:other}=await enrolled('jobs-review-other@example.com');await verify('jobs-review-other@example.com');
  const r=await c.call('/api/market/jobs.php',jobBody({title:'Waiting for review shoot'}));assert.equal(r.status,201);assert.equal(r.data.job.status,'pending');
  const id=r.data.job.id;
  assert.equal((await fetch(`${base}/api/render/job.php?id=${id}`)).status,404,'not public while waiting');
  assert.ok(!(await (await fetch(`${base}/api/render/jobs.php`)).text()).includes('Waiting for review shoot'));
  assert.equal((await other.call(`/api/market/jobs.php?id=${id}`)).status,404,'others cannot open it');
  assert.equal((await c.call('/api/market/jobs.php',{action:'reopen',id})).status,409,'reopen cannot skip review');
  const q=(await mod.call('/api/admin/moderation.php')).data;assert.ok(q.jobs.some(j=>j.id===id));
  assert.equal((await mod.call('/api/admin/moderation.php',{job:id,decision:'decline'})).status,422,'a reason is needed');
  assert.equal((await mod.call('/api/admin/moderation.php',{job:id,decision:'decline',note:'Say what the photos are for.'})).status,200);
  assert.ok(mails().some(m=>m.to==='jobs-review@example.com'&&m.text.includes('Say what the photos are for.')));
  assert.equal((await c.call('/api/market/jobs.php',jobBody({action:'update',id,title:'Waiting for review shoot again'}))).data.job.status,'pending','an edit resends it');
  assert.equal((await mod.call('/api/admin/moderation.php',{job:id,decision:'approve'})).status,200);
  assert.equal((await fetch(`${base}/api/render/job.php?id=${id}`)).status,200,'public once approved');
  assert.equal((await c.call('/api/market/jobs.php',jobBody({action:'update',id,title:'Swapped text after approval'}))).data.job.status,'pending','editing a live job sends it back for review');
 }finally{
  assert.equal((await mod.call('/api/admin/moderation.php',{jobsReview:false})).data.jobsReview,false);
 }
});
