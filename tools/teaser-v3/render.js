// node render.js W H out.mp4 [fps=60] [f0 f1]   frames are always 60 fps timeline frames
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{const [W,H,out]=[+process.argv[2],+process.argv[3],process.argv[4]];const fps=+(process.argv[5]||60),step=60/fps;
const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`file://${path.join(__dirname,'film.html')}?w=${W}&h=${H}${process.env.SOON === '0' ? '&soon=0' : ''}`);await p.waitForFunction('window.READY',null,{timeout:20000});
const N=await p.evaluate('FRAMES');const f0=+(process.argv[6]||0),f1=+(process.argv[7]||N);
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-r',String(fps),out],{stdio:['pipe','inherit','inherit']});
const st=Date.now();
for(let f=f0;f<f1;f+=step){await p.evaluate(f=>render(f),f);const buf=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%300==0)console.log(f,((Date.now()-st)/1000).toFixed(0)+'s');}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',((Date.now()-st)/1000).toFixed(0)+'s')})();
