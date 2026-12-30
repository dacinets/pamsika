// node stills.js W H t1,t2,... outprefix
const {chromium}=require('playwright');
(async()=>{const [W,H,ts,pre]=[+process.argv[2],+process.argv[3],process.argv[4].split(',').map(Number),process.argv[5]||'/tmp/tz/s'];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('LOG',m.text()));
await p.goto(`file://${require('path').join(__dirname,'film.html')}?w=${W}&h=${H}`);await p.waitForFunction('window.READY',null,{timeout:10000});
for(const t of ts){await p.evaluate(t=>render(t),t);await p.waitForTimeout(50);await p.screenshot({path:`${pre}-${W}x${H}-${t}.jpg`,type:'jpeg',quality:80});}
await b.close()})();
