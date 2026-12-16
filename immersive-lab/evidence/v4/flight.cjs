const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath:'/usr/bin/chromium', args:['--enable-unsafe-swiftshader']
  });
  try {
    for (const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1440,900]]) {
      const page = await browser.newPage({viewport:{width,height}});
      await page.goto('http://127.0.0.1:3000/immersive-lab/#paulista');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(650);
      const result = await page.evaluate(async () => {
        const get = name => document.querySelector('.' + name);
        const flight = ScrollTrigger.getAll()[0];
        const start = 1 - get('ascent').offsetHeight / flight.end;
        const issues = new Set();
        const visible = new Set();
        let last = Infinity;
        const tick = () => new Promise(done => requestAnimationFrame(done));
        for (let step = 0; step <= 60; step++) {
          const progress = step/60;
          scrollTo(0, progress*flight.end);
          ScrollTrigger.update();
          flight.getTween()?.progress(1);
          await tick();
          if(document.documentElement.scrollWidth>innerWidth) issues.add('overflow');
          const alpha = el => Number(getComputedStyle(el).opacity);
          for (const name of ['city','facades','skyline','cloud-mid','atlas','globe']) {
            if (alpha(get(name))>.5) visible.add(name);
          }
          if (progress < start || alpha(get('atlas'))<.1) continue;
          const origin = get('origin').getBoundingClientRect();
          for (const [name,span] of [['state',.15],['brazil',.70],['world',1]]) {
            if (alpha(get(name)) < .1) continue;
            visible.add(name);
            const rect = get(name).getBoundingClientRect();
            const delta = Math.hypot(rect.x+rect.width/2-origin.x-origin.width/2,
              rect.y+rect.height/2-origin.y-origin.height/2);
            if (delta>1.5) issues.add('axis');
            const size = rect.width/span;
            if (size>last+2) issues.add('reversed zoom');
            last = size;
          }
        }
        return {visible:[...visible], issues:[...issues]};
      });
      console.log(width,height,JSON.stringify(result));
      assert.deepEqual(result.issues,[]);
      assert.equal(result.visible.length,9);
      await page.close();
    }
  } finally { await browser.close(); }
})();
