// node band.cjs OUT.png "line one" "script line"
const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+path.resolve(__dirname,'band.html')+'?a='+encodeURIComponent(process.argv[3]||'')+'&b='+encodeURIComponent(process.argv[4]||'')+'&pos='+(process.argv[5]||'bottom'));
await p.waitForFunction(()=>document.title==='ready');await p.screenshot({path:process.argv[2],omitBackground:true});await b.close();})();
