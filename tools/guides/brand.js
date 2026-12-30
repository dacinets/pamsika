// Rasterises the production logos (transparent, from public/brand/on-dark) for compose.py: node brand.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SRC=path.resolve(__dirname,'../../public/brand/on-dark');
const OUT=[['pamsika-A-wordmark-reversed.svg','assets/v3-wordmark.png',1200],['pamsika-B-tagline-lockup-reversed.svg','assets/v3-lockup.png',1400]];
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 for(const [svg,png,w] of OUT){const s=fs.readFileSync(path.join(SRC,svg),'utf8');const m=s.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);const h=Math.round(w*m[4]/m[3]);
  await p.setViewportSize({width:w,height:h});await p.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}" style="display:block;width:${w}px;height:${h}px">`);
  await p.waitForTimeout(200);await p.screenshot({path:path.join(__dirname,png),omitBackground:true});console.log(png,w,h);}
 await b.close();})();
