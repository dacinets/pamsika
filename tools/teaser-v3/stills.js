// node stills.js W H f1,f2,... outprefix   (frames at 60 fps)
const {chromium}=require('playwright');const path=require('path');
(async()=>{const [W,H,fs,pre]=[+process.argv[2],+process.argv[3],process.argv[4].split(',').map(Number),process.argv[5]||'/tmp/tv3/s'];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('LOG',m.text()));
await p.goto(`file://${path.join(__dirname,'film.html')}?w=${W}&h=${H}${process.env.SOON === '0' ? '&soon=0' : ''}`);await p.waitForFunction('window.READY',null,{timeout:20000});
for(const f of fs){await p.evaluate(f=>render(f),f);await p.waitForTimeout(60);await p.screenshot({path:`${pre}-${f}.png`});}
await b.close()})();
