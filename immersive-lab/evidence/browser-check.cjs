const { chromium, devices } = require('playwright-core');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const output = process.env.WOR5_OUTPUT || '/tmp/wor5-capturas';
const lab = process.env.WOR5_LAB || 'http://localhost:3000/immersive-lab/';
const baseline = process.env.WOR5_BASELINE || 'http://localhost:3001/';
mkdirSync(output, { recursive: true });
async function open(browser, options, url, pause = false) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  await page.addInitScript(({ pause }) => {
    window.metrics = { lcp: 0, cls: 0, interactionMax: 0, interactionCount: 0 };
    new PerformanceObserver(list => {
      for (const item of list.getEntries()) window.metrics.lcp = item.startTime;
    }).observe({type:'largest-contentful-paint', buffered:true});
    new PerformanceObserver(list => {
      for (const item of list.getEntries()) if (!item.hadRecentInput) window.metrics.cls += item.value;
    }).observe({type:'layout-shift', buffered:true});
    new PerformanceObserver(list => {
      for (const item of list.getEntries()) if (item.interactionId) {
        window.metrics.interactionMax = Math.max(window.metrics.interactionMax, item.duration);
        window.metrics.interactionCount++;
      }
    }).observe({type:'event', buffered:true, durationThreshold:16});
    if (pause) sessionStorage.setItem('spla-immersive-opening', '1');
  }, { pause });
  await page.goto(url);
  return { page, context, errors };
}
async function counters(page) {
  return page.evaluate(() => ({
    ...window.metrics,
    requests: performance.getEntriesByType('resource').length,
    bytes: performance.getEntriesByType('resource').reduce((sum, resource) => sum + resource.transferSize, 0),
  }));
}
async function screenshot(page, name) { await page.screenshot({path: join(output, name + '.png')}); }
async function hasNoOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
}
async function frame(page) {
  return page.locator('.globe canvas').screenshot();
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.WOR5_CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const desktop = {viewport: {width: 1440, height: 900}};
  const mobile = devices['Pixel 7'];
  for (const [name, profile] of [['desktop',desktop],['mobile',mobile]]) {
    const base = await open(browser, profile, baseline);
    await base.page.locator('#entrada').waitFor({state:'detached', timeout:22000});
    await base.page.waitForTimeout(500);
    await screenshot(base.page, 'baseline-' + name);
    console.log('baseline', name, await counters(base.page), base.errors);
    await base.context.close();

    const { page, context, errors } = await open(browser, profile, lab);
    const opening = page.locator('.entrada');
    await opening.locator('video').waitFor({state:'visible'});
    await page.waitForFunction(() => document.querySelector('.entrada video')?.currentTime > .2);
    if (name === 'desktop') {
      await page.locator('.entrada.is-focus').waitFor({timeout:14000});
      await page.waitForTimeout(900);
      await screenshot(page, 'logo-' + name);
      await page.locator('.entrada.is-out').waitFor({timeout:10000});
      assert.match(await page.locator('.entrada__logo').getAttribute('style'), /translate.*scale/);
    } else {
      await page.getByRole('button', {name:'Pular a abertura'}).tap();
    }
    await opening.waitFor({state:'detached', timeout:18000});
    await page.waitForTimeout(450);
    await hasNoOverflow(page);
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('three-globe-core.js'))), false);
    await screenshot(page, 'paulista-' + name);
    console.log('lab entrance', name, await counters(page));
    await page.getByRole('link', {name:/Explorar/}).click();
    await page.waitForTimeout(250);
    await screenshot(page, 'clouds-' + name);
    await page.locator('#orbita').evaluate(el => el.scrollIntoView());
    await page.locator('.globe.is-ready.is-interactive').waitFor({state:'attached',timeout:15000});
    await page.waitForTimeout(250);
    await screenshot(page, 'orbit-' + name);
    await hasNoOverflow(page);
    const initial = await frame(page);
    const canvas = page.locator('.globe canvas');
    const rect = await canvas.boundingBox();
    const x = Math.round(rect.x + rect.width / 2);
    const y = Math.round(rect.y + rect.height / 2);
    if (name === 'mobile') {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
      for (const offset of [20,50,90,120]) {
        await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x+offset,y}]});
      }
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+120,y,{steps:8});
      await page.mouse.up();
    }
    await page.waitForTimeout(150);
    assert(!(await frame(page)).equals(initial), 'Drag must rotate the globe');
    const reset = page.locator('button[data-turn="0"]');
    await reset.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    assert((await frame(page)).equals(initial), 'Keyboard reset must return to São Paulo');
    await page.locator('button[data-turn="1"]').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    assert(!(await frame(page)).equals(initial), 'Keyboard button must rotate the globe');
    const axe = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    console.log('axe', name, axe.violations.map(v=> [v.id,v.nodes.map(n=>n.target)]));
    assert.equal(axe.violations.length,0);
    if (name === 'mobile') {
      await page.setViewportSize({width: 787, height: 393});
      await page.locator('#orbita').evaluate(el => el.scrollIntoView());
      await hasNoOverflow(page);
      const landscape = await canvas.boundingBox();
      assert(landscape.x >= 0 && landscape.y >= 0);
      assert(landscape.x + landscape.width <= 787 && landscape.y + landscape.height <= 393);
      await screenshot(page, 'orbit-landscape');
    }
    assert.deepEqual(errors,[]);
    console.log('lab orbit', name, await counters(page));
    await context.close();
  }
  const reduced = await open(browser, {...mobile,reducedMotion:'reduce'}, lab + 'en.html#orbita');
  assert.equal(await reduced.page.locator('html').getAttribute('lang'),'en');
  assert.equal(await reduced.page.locator('.has-story, .entrada, .globe.is-ready').count(),0);
  await reduced.page.locator('.orbit-fallback').waitFor();
  await screenshot(reduced.page,'reduced-motion-en');
  assert.deepEqual(reduced.errors,[]);
  await reduced.context.close();

  const noGL = await browser.newContext(desktop);
  await noGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...options) {
      return type === 'webgl2' ? null : original.call(this,type,...options);
    };
  });
  const fallback = await noGL.newPage();
  await fallback.goto(lab+'#orbita');
  await fallback.waitForTimeout(450);
  assert.equal(await fallback.locator('.globe.is-ready').count(),0);
  assert((await fallback.locator('.globe').evaluate(el=>Number(getComputedStyle(el).opacity))) > .98);
  assert(await fallback.locator('.earth-poster').evaluate(el=>el.complete && el.naturalWidth > 0));
  await screenshot(fallback,'fallback-no-webgl');
  await noGL.close();

  const denied = await browser.newContext(desktop);
  await denied.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('blocked','NotAllowedError')); });
  const deniedPage = await denied.newPage();
  await deniedPage.goto(lab);
  await deniedPage.waitForFunction(() => sessionStorage.getItem('spla-immersive-opening'));
  await deniedPage.locator('.entrada').waitFor({state:'detached'});
  assert(await deniedPage.getByRole('link',{name:/Explorar/}).isVisible());
  await denied.close();

  const noJS = await open(browser,{...mobile,javaScriptEnabled:false},lab+'#orbita');
  assert(await noJS.page.getByRole('link',{name:/Fazer diagnóstico/}).isVisible());
  await hasNoOverflow(noJS.page);
  await noJS.context.close();

  const slow = await browser.newContext(mobile);
  await slow.addInitScript(() => Object.defineProperty(navigator, 'connection', {value:{saveData:true,effectiveType:'2g',downlink:.25}}));
  const slowPage = await slow.newPage();
  const cdp = await slow.newCDPSession(slowPage);
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:300,downloadThroughput:400*1024/8,uploadThroughput:200*1024/8});
  await slowPage.goto(lab);
  assert.equal(await slowPage.locator('.has-story, .entrada').count(),0);
  await slowPage.locator('.lab-skip').focus();
  await slowPage.keyboard.press('Enter');
  assert.equal(new URL(slowPage.url()).hash,'#orbita');
  assert((await slowPage.locator('.orbit-fallback').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('earth-poster'));
  assert.equal(await slowPage.evaluate(() => performance.getEntriesByType('resource').some(e => /entrada-v2|three-globe/.test(e.name))), false);
  console.log('2G / Save-Data', await counters(slowPage));
  await slow.close();
  console.log('PASS: mouse drag, touch, keyboard, orientation, axe, no WebGL, autoplay denied, reduced motion EN, no JS and 2G');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
