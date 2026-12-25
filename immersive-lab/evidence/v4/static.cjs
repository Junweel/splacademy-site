const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath: '/usr/bin/chromium'});
  try {
    for (const variant of ['no-js', 'save-data', 'no-webgl']) {
      for (const path of ['', 'en.html']) {
        const page = await browser.newPage({
          viewport: {width: 320, height: 568},
          javaScriptEnabled: variant !== 'no-js'
        });
        const requests = [];
        page.on('request', req => requests.push(req.url()));
        await page.addInitScript(mode => {
          if (mode === 'save-data') Object.defineProperty(navigator.connection, 'saveData', {value: true});
          if (mode === 'no-webgl') {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(type, ...args) {
              return type.startsWith('webgl') ? null : get.call(this,type,...args);
            };
          }
        }, variant);
        await page.goto('http://127.0.0.1:3000/immersive-lab/' + path + '#orbita');
        await page.waitForTimeout(1100);
        assert.equal(await page.locator('.globe-actions').isVisible(), false);
        if (variant === 'no-webgl') {
          assert.ok(await page.locator('.earth-poster').evaluate(img => img.naturalWidth > 0 &&
            +getComputedStyle(img.closest('.globe')).opacity > .99));
        } else {
          assert.match(await page.locator('.orbit-fallback').evaluate(el => getComputedStyle(el).backgroundImage), /earth-poster/);
          assert.ok(!requests.some(url => /\/(near|mid|far)\.webp/.test(url)));
        }
        assert.ok(!requests.some(url => /globe\.js|\.mp4|\.webm/.test(url)));
        await page.locator('.links .lab-button').click();
        await page.waitForURL('**/contato/#diagnostico');
        assert.ok(await page.locator('#diagnostico').isVisible());
        console.log(variant, path || 'index.html', 'poster, CTA OK');
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})();
