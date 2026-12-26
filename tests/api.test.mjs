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
 writeFileSync(join(dir,'config.php'),`<?php return ['db'=>['driver'=>'sqlite','path'=>'${db}'],'app'=>['url'=>'${base}','hash_salt'=>'test-salt','secret_key'=>'${'ab'.repeat(32)}','allowed_origins'=>[]],'notify'=>['to'=>'','from'=>''],'mail'=>['log_only'=>true,'log_file'=>'${join(dir,'mail.log')}'],'security'=>['enquiries_per_hour'=>100,'check_breached_passwords'=>false,'admin_requires_passkey'=>false,'rate_limit_scale'=>20]];`);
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
 return {call,setCsrf:t=>{csrf=t},jar};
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

test('private helpers are not web-accessible through Apache rules',()=>{
 assert.match(readFileSync(join(root,'public/api/inc/.htaccess'),'utf8'),/Require all denied/);
});
