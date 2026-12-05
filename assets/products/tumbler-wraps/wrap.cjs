// node wrap.cjs OUT.png  -> renders wrap.html at 2790x2460 (9.3x8.2in @300dpi)
const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2790,height:2460}});
await p.goto('file://'+path.resolve(__dirname,'wrap.html')+(process.env.H?'?h='+process.env.H:''));
await p.waitForFunction(()=>document.title.startsWith('ready'));await p.waitForTimeout(300);
console.log(await p.title());await p.screenshot({path:process.argv[2]});await b.close();})();
