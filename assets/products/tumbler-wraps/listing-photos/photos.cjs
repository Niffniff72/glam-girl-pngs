// node photos.cjs  -> renders listing photos 1-6 (2400x1800, 4:3)
const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2400,height:1800}});
const names=['1-main','2-closeup-on-tumbler','3-on-mirror-spinner','4-faith-words-detail','5-fresh-print','6-what-you-get'];
for(let i=1;i<=6;i++){await p.goto('file://'+path.resolve(__dirname,'photos.html')+'?p='+i);await p.waitForFunction(()=>document.title==='ready');await p.waitForTimeout(250);
await p.screenshot({path:path.join(__dirname,`chosen-queen-listing-${names[i-1]}.jpg`),type:'jpeg',quality:90});}
await b.close();})();
