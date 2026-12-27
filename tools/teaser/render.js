// node render.js W H out.mp4 [t0 t1]
const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const [W,H,out]=[+process.argv[2],+process.argv[3],process.argv[4]];
const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`file://${require('path').join(__dirname,'film.html')}?w=${W}&h=${H}`);await p.waitForFunction('window.READY');
const FPS=await p.evaluate('FPS'),DUR=await p.evaluate('DUR');const t0=+(process.argv[5]||0),t1=+(process.argv[6]||DUR);
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-r',String(FPS),out],{stdio:['pipe','inherit','inherit']});
const n0=Math.round(t0*FPS),n1=Math.round(t1*FPS);const st=Date.now();
for(let f=n0;f<n1;f++){await p.evaluate(t=>render(t),f/FPS);const buf=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%150==0)console.log(f,((Date.now()-st)/1000).toFixed(0)+'s');}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',((Date.now()-st)/1000).toFixed(0)+'s')})();
