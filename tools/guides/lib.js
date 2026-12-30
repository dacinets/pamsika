// Step recorder: every frame is a full-resolution screenshot given a duration on a virtual clock,
// so typing, scrolling and sheets come out smooth and crisp whatever the machine speed.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execSync}=require('child_process');
const REPO=path.resolve(__dirname,'../..'), BASE='http://localhost:8080', DSF=2, FPS=30;
const VO=fs.existsSync(__dirname+'/tts/durations.json')?JSON.parse(fs.readFileSync(__dirname+'/tts/durations.json','utf8')):{};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function resetDb(){fs.rmSync(REPO+'/tools/dev-data',{recursive:true,force:true});execSync('php tools/dev-setup.php',{cwd:REPO});}
function sql(q){fs.writeFileSync('/tmp/q.sql',q);return execSync(`php -r '$p=new PDO("sqlite:${REPO}/tools/dev-data/pamsika.sqlite");$r=$p->query(file_get_contents("/tmp/q.sql"));echo json_encode($r?$r->fetchAll(PDO::FETCH_ASSOC):[]);'`).toString().trim();}
function totp(b32){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const c of b32.replace(/=+$/,'').toUpperCase())bits+=A.indexOf(c).toString(2).padStart(5,'0');
 const key=Buffer.from(bits.match(/.{8}/g).map(b=>parseInt(b,2)));const ctr=Buffer.alloc(8);ctr.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=crypto.createHmac('sha1',key).update(ctr).digest();const o=h[19]&15;return String(((h.readUInt32BE(o)&0x7fffffff)%1e6)).padStart(6,'0');}
function lastLink(re){const lines=fs.readFileSync(REPO+'/tools/dev-data/mail.log','utf8').trim().split('\n').map(l=>JSON.parse(l));for(const l of lines.reverse()){const m=l.text.match(re);if(m)return m[0];}return null;}
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const NOANIM='*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important;scroll-behavior:auto!important} input,textarea{caret-color:#FF7A00}';
class Rec{
 constructor(name){this.name=name;this.dir=path.join(__dirname,'rec',name);fs.rmSync(this.dir,{recursive:true,force:true});fs.mkdirSync(this.dir,{recursive:true});this.frames=[];this.marks=[];this.n=0;this.vt=0;}
 async start(opts={}){this.b=await chromium.launch();this.ctx=await this.b.newContext({viewport:{width:390,height:844},deviceScaleFactor:DSF,isMobile:true,hasTouch:true,colorScheme:'dark',locale:'en-GB',timezoneId:'Africa/Blantyre',userAgent:'Mozilla/5.0 (Linux; Android 14; SM-A156E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',...opts});
  await this.ctx.addInitScript(css=>{try{localStorage.setItem('pm-theme','dark')}catch(e){};document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)})},NOANIM);
  this.p=await this.ctx.newPage();this.p.on('response',async r=>{if(r.url().includes('totp-begin.php')){try{this.secret=(await r.json()).secret}catch(e){}}});
  this.p.on('dialog',d=>d.accept());}
 async shot(dur=1/FPS){if(this.silent)return;const file=String(this.n++).padStart(5,'0')+'.jpg';await this.p.screenshot({path:path.join(this.dir,file),type:'jpeg',quality:92});this.frames.push({t:this.vt,d:dur,f:file});this.vt+=dur;}
 async hold(s){await this.shot(s);}
 mark(o){if(this.silent)return;this.marks.push({t:this.vt,...o});}
 async cap(text,sub,say){if(this.silent)return;if(this.voUntil&&this.vt<this.voUntil)await this.shot(this.voUntil-this.vt);this.mark({type:'cap',text,sub,say});const v=VO[say||text];this.voUntil=v?this.vt+v.d+0.3:0;}
 chapter(n,title){this.mark({type:'chapter',n,title});}
 async settle(){await this.p.waitForLoadState('networkidle').catch(()=>{});await sleep(250);}
 async go(url,hold=0.8){await this.p.goto(BASE+url,{waitUntil:'networkidle'});await sleep(300);await this.shot(hold);}
 async scrollY(target,secs=0.7){const from=await this.p.evaluate(()=>scrollY);const max=await this.p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);target=Math.max(0,Math.min(max,target));if(Math.abs(target-from)<4)return;
  const n=Math.max(6,Math.round(secs*FPS));for(let i=1;i<=n;i++){await this.p.evaluate(y=>scrollTo(0,y),from+(target-from)*ease(i/n));await this.shot();}}
 async show(sel,block='center'){const el=this.p.locator(sel).first();await el.waitFor({state:'visible',timeout:15000});
  const y=await el.evaluate((e,b)=>{const r=e.getBoundingClientRect();const top=r.top+scrollY;return b==='start'?top-90:top-(innerHeight-r.height)/2},block);
  const vis=await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>80&&r.bottom<innerHeight-40});if(!vis||block==='start')await this.scrollY(y);return el;}
 async waitVo(){const until=this.voUntil-0.75;if(this.voUntil&&this.vt<until)await this.shot(until-this.vt);}
 async tapAt(el){const bx=await el.boundingBox();this.mark({type:'tap',x:(bx.x+Math.min(bx.width/2,140))*DSF,y:(bx.y+bx.height/2)*DSF});await this.shot(0.45);}
 async tap(sel,{after=0.6,nav=false}={}){const el=await this.show(sel);await this.waitVo();await this.tapAt(el);await el.click();await this.settle();if(nav)await sleep(600);await this.shot(after);}
 async type(sel,text,{cps=16,after=0.35,clear=false}={}){const el=await this.show(sel);await this.tapAt(el);if(clear)await el.fill('');await el.focus();await this.shot(0.15);
  const step=text.length>40?2:1;for(let i=0;i<text.length;i+=step){await this.p.keyboard.type(text.slice(i,i+step));await this.shot(step/cps);}
  await this.p.evaluate(()=>document.activeElement&&document.activeElement.blur());await this.shot(after);}
 async blur(sel){await this.p.addStyleTag({content:`${sel}{filter:blur(6px)!important}`});}
 async sheet(html,hold){await this.p.evaluate(h=>{const d=document.createElement('div');d.id='fake-app';d.innerHTML=h;Object.assign(d.style,{position:'fixed',inset:'0',zIndex:99999,transform:'translateY(100%)',boxShadow:'0 -20px 60px rgba(0,0,0,.5)'});document.body.appendChild(d)},html);
  for(let i=1;i<=12;i++){await this.p.evaluate(v=>document.getElementById('fake-app').style.transform=`translateY(${v}%)`,100*(1-ease(i/12)));await this.shot();}await this.shot(hold);}
 async closeSheet(){for(let i=1;i<=10;i++){await this.p.evaluate(v=>document.getElementById('fake-app').style.transform=`translateY(${v}%)`,100*ease(i/10));await this.shot();}await this.p.evaluate(()=>document.getElementById('fake-app').remove());}
 async stop(){if(this.voUntil&&this.vt<this.voUntil)await this.shot(this.voUntil-this.vt);await this.shot(0.8);await this.b.close();
  fs.writeFileSync(path.join(this.dir,'timeline.json'),JSON.stringify({frames:this.frames,marks:this.marks,dur:this.vt}));console.log(this.name,'frames',this.frames.length,'dur',this.vt.toFixed(1));}
}
const STYLE=`font-family:Inter,system-ui,sans-serif;`;
function authApp(account,code){return `<div style="${STYLE}height:100%;background:#f4f5f7;color:#111;padding:54px 20px 20px">
 <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:22px"><b style="font-size:21px">Authenticator</b><span style="font-size:13px;color:#555;background:#e6e8ec;border-radius:20px;padding:6px 12px">Your phone’s app</span></div>
 <div style="background:#e8f5ec;color:#155c2e;border-radius:12px;padding:12px 14px;font-size:14px;margin-bottom:16px">✓ Pamsika account added</div>
 <div style="background:#fff;border-radius:14px;padding:18px 18px 20px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
  <div style="font-size:14px;color:#444">Pamsika</div><div style="font-size:13px;color:#777;margin-bottom:10px">${account}</div>
  <div style="display:flex;align-items:center;justify-content:space-between"><span style="font-size:40px;font-weight:600;letter-spacing:4px;color:#005ABD;font-variant-numeric:tabular-nums">${code.slice(0,3)} ${code.slice(3)}</span>
  <svg width="34" height="34" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="#dde3ee" stroke-width="5"/><circle cx="18" cy="18" r="15" fill="none" stroke="#005ABD" stroke-width="5" stroke-dasharray="94" stroke-dashoffset="30" transform="rotate(-90 18 18)"/></svg></div></div>
 <p style="font-size:13px;color:#666;margin-top:14px;line-height:1.5">A new code every 30 seconds. Works without data or airtime.</p></div>`;}
function inbox(from,subject,body,linkText,foot='If you did not create a Pamsika account, ignore this email.'){return `<div style="${STYLE}height:100%;background:#fff;color:#111;overflow:auto">
 <div style="padding:52px 18px 12px;border-bottom:1px solid #eee;display:flex;gap:12px;align-items:center"><span style="font-size:22px">‹</span><b style="font-size:17px">Inbox</b><span style="margin-left:auto;font-size:12px;color:#777;background:#f1f1f1;border-radius:14px;padding:5px 10px">Your email app</span></div>
 <div style="padding:20px 18px"><h1 style="font-size:21px;line-height:1.3;margin:0 0 14px;font-weight:600">${subject}</h1>
 <div style="display:flex;gap:10px;align-items:center;margin-bottom:20px"><span style="width:38px;height:38px;border-radius:50%;background:#005ABD;color:#fff;display:grid;place-items:center;font-weight:700">P</span><div><b style="font-size:14px">${from}</b><div style="font-size:12px;color:#777">to me · just now</div></div></div>
 <div style="font-size:15px;line-height:1.6;color:#333">${body}</div>
 <span id="mail-link" style="display:inline-block;margin:18px 0;background:#005ABD;color:#fff;padding:13px 20px;border-radius:8px;font-weight:600;font-size:15px">${linkText}</span>
 <p style="font-size:12.5px;color:#888;line-height:1.5">${foot}</p></div></div>`;}
module.exports={Rec,resetDb,sql,totp,lastLink,authApp,inbox,sleep,BASE};
