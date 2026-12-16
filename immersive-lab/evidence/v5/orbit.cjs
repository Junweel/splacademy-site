const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {createHash} = require('node:crypto');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader']
  });
  try {
    const url = process.env.LAB || 'http://127.0.0.1:3000/immersive-lab/';
    for (const [width,height,file] of [[390,844,'index.html'], [1440,900,'en.html']]) {
      const page = await browser.newPage({viewport:{width,height}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url+file+'#orbita');
      const canvas = page.locator('.globe canvas');
      const ready = page.locator('.globe.is-ready.is-interactive');
      await ready.waitFor({timeout:9000});
      await page.waitForTimeout(900);
      const digest = async () => createHash('sha256').update(await canvas.screenshot()).digest('hex');
      const start = await digest();
      const {x,y,width:w,height:h} = await canvas.boundingBox();
      await page.mouse.move(x+w/2,y+h/2);
      await page.mouse.down();
      await page.mouse.move(x+w*.75,y+h/2,{steps:5});
      await page.mouse.up();
      assert.notEqual(await digest(),start,'drag');
      await page.locator('[data-turn="0"]').press('Enter');
      await page.evaluate(() => document.querySelector('#orbita').scrollIntoView());
      await page.waitForTimeout(600);
      assert.equal(await digest(),start,'return to São Paulo');
      await page.locator('[data-turn="1"]').press('Enter');
      await page.evaluate(() => document.querySelector('#orbita').scrollIntoView());
      await page.waitForTimeout(500);
      assert.notEqual(await digest(),start,'keyboard');
      await canvas.evaluate(el => {
        window.loss = el.getContext('webgl2').getExtension('WEBGL_lose_context');
        loss.loseContext();
      });
      await ready.waitFor({state:'hidden'});
      await page.waitForTimeout(550);
      assert.equal(await page.locator('.earth-poster').evaluate(el => getComputedStyle(el).opacity),'1');
      await page.evaluate(() => loss.restoreContext());
      await ready.waitFor();
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(() => !document.querySelector(".globe").classList.contains("is-ready"));
      assert.equal(await page.locator('.globe-actions').isVisible(),false);
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.setViewportSize({width:height,height:width});
      await page.evaluate(() => document.querySelector('#orbita').scrollIntoView());
      await ready.waitFor();
      assert.equal(await page.locator('.globe canvas').count(),1);
      assert.deepEqual(errors,[]);
      console.log(file, width, 'drag, keyboard, reset, context loss/restore, reduced motion, resize OK');
      await page.close();
    }
  } finally { await browser.close(); }
})();
