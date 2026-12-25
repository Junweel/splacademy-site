const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.LAB || 'http://127.0.0.1:3000/immersive-lab/';
(async () => {
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
  try {
    for (const mode of ['skip','escape','reduced','save','change','failure','portrait','deep']) {
      const page=await browser.newPage({
        viewport:{width:320,height:568},
        reducedMotion:mode==='reduced'?'reduce':'no-preference'
      });
      const videos=[];
      page.on('request',r=>{if(r.url().endsWith('.mp4'))videos.push(r.url())});
      if(mode==='failure') await page.route('**/*.mp4',r=>r.abort());
      if(mode==='save') await page.addInitScript(()=>Object.defineProperty(navigator.connection,'saveData',{value:true}));
      await page.goto(url+(mode==='escape'?'en.html':mode==='deep'?'#desafio':''));
      const dialog=page.locator('dialog');
      const action=dialog.locator('button');
      if (['reduced','save','deep'].includes(mode)) {
        assert.equal(videos.length,0);
      } else if (mode!=='failure') {
        await page.waitForFunction(()=>document.querySelector('video').currentTime>.15,null,{timeout:8000});
        assert.ok(await dialog.evaluate(el=>el.matches(':modal')));
        assert.equal(await page.getByRole('button').count(),1);
        assert.ok(await action.evaluate(el=>document.activeElement===el && +getComputedStyle(el).opacity===1));
        if(mode==='skip'){
          await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
          const violations=await page.evaluate(async()=> (await axe.run()).violations.map(x=>x.id));
          assert.deepEqual(violations,[]);
          await page.keyboard.press('Enter');
        } else if(mode==='escape') await page.keyboard.press('Escape');
        else if(mode==='change') await page.emulateMedia({reducedMotion:'reduce'});
        else {
          await page.setViewportSize({width:568,height:320});
          await action.click();
        }
      }
      await dialog.waitFor({state:'hidden',timeout:6000});
      assert.ok(await page.locator('h1').isVisible());
      if(mode==='skip'){
        await page.reload();
        assert.equal(videos.length,1);
        assert.equal(await dialog.isVisible(),false);
      }
      console.log(mode,'OK');
      await page.close();
    }
  } finally { await browser.close(); }
})();
