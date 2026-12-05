// usage: node cap.cjs reel.html preview OUTDIR   |   node cap.cjs reel.html video OUT.mp4
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path=require('path');
const [,, html, mode, out] = process.argv;
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await pg.goto('file://' + path.resolve(html)); await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(400);
  if (mode === 'preview') {
    for (const t of (process.env.TIMES||"1,3.2,5.2,7.6,12").split(",").map(Number)) { await pg.evaluate(t => render(t), t); await pg.screenshot({ path: `${out}/prev_${t}.png` }); }
  } else {
    const FPS = 30, DUR = +(process.env.DUR||13), ff = spawn('ffmpeg', ['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-i','-',
      '-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest',
      '-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart', out], { stdio: ['pipe','inherit','inherit'] });
    for (let f = 0; f < FPS * DUR; f++) { await pg.evaluate(t => render(t), f / FPS); ff.stdin.write(await pg.screenshot({ type: 'jpeg', quality: 95 })); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})();
