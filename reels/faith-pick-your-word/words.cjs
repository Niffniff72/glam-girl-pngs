// renders transparent print PNGs: node words.cjs OUTDIR
const { chromium } = require('playwright'); const path=require('path');
(async()=>{const out=process.argv[2];const b=await chromium.launch();
const p=await b.newPage({viewport:{width:4000,height:4000},deviceScaleFactor:2});
await p.goto('file://'+path.resolve(__dirname,'words.html'));await p.evaluate(()=>document.fonts.ready);
const jobs=[['restored',"make('RESTORED','pink',3)"],['chosen',"make('CHOSEN','teal',11)"],['covered',"make('COVERED','goldw',5)"],['restored-chosen-covered','stack()']];
for(const [n,js] of jobs){await p.evaluate(js);await p.waitForTimeout(200);await p.locator('#w').screenshot({path:`${out}/${n}.png`,omitBackground:true});}
await b.close();})();
