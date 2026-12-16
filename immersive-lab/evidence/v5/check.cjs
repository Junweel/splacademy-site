const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const record = process.argv.includes('--record');
const url = 'http://127.0.0.1:3000/immersive-lab/';
async function run(browser, width, height, mode, lang) {
  const id = [lang,width,height,mode].join('-');
  const viewport = {width,height};
  const context = await browser.newContext({
    viewport, reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
    recordVideo: record ? {dir: __dirname, size: width>1000 ? {width:960,height:600} : viewport} : undefined
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response', r=>{if(r.status()>=400) errors.push(r.url())});
  await page.addInitScript(({mode,record})=>{
    if (!record) sessionStorage.setItem('spla-immersive-opening','1');
    if (mode==='fallback') {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args){
        return type.startsWith('webgl') ? null : get.call(this,type,...args);
      };
    }
    window.metrics = {lcp:0,cls:0};
    new PerformanceObserver(l=>metrics.lcp=l.getEntries().at(-1).startTime)
      .observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(l=>l.getEntries().forEach(e=>{
      if(!e.hadRecentInput) metrics.cls+=e.value;
    })).observe({type:'layout-shift',buffered:true});
  },{mode,record});
  await page.goto(url+(lang==='en'?'en.html':''));
  await page.evaluate(()=>document.fonts.ready);
  if(record) {
    await page.waitForSelector('.entrada',{timeout:4000});
    await page.evaluate(() => {
      const v = document.querySelector('video');
      const box = v.parentElement;
      metrics.obstructions = 0;
      metrics.samples = 0;
      v.addEventListener('timeupdate', () => {
        if (!box.open || v.ended) return;
        metrics.samples++;
        const front = document.elementFromPoint(innerWidth/2,innerHeight/2);
        if (!box.contains(front) || scrollY || !box.matches(':modal') ||
            box.querySelector('a,img,form,nav,h1,h2')) metrics.obstructions++;
      });
      v.addEventListener('ended', () => {
        const q = v.getVideoPlaybackQuality();
        metrics.video = {seconds:v.duration, width:v.videoWidth, height:v.videoHeight,
          decoded:q.totalVideoFrames, dropped:q.droppedVideoFrames};
      });
    });
    await page.waitForSelector('.entrada',{state:'hidden',timeout:42000});
    assert.ok(await page.evaluate(() => metrics.video?.seconds === 25 &&
      metrics.samples > 20 && !metrics.obstructions && scrollY === 0));
    await page.waitForTimeout(1700);
  }
  await page.waitForTimeout(150);
  if(record) {
    await page.evaluate(()=>new Promise(resolve=>{
      metrics.openingLcp = metrics.lcp;
      let last, start;
      const frames=[];
      function step(t){
        start ??= t;
        if(last) frames.push(t-last);
        last=t;
        const u=Math.min(1,(t-start)/15500);
        scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*u);
        if(u<1) return requestAnimationFrame(step);
        frames.sort((a,b)=>a-b);
        Object.assign(metrics,{frames:frames.length,over50:frames.filter(f=>f>50.1).length,
          p95:Math.round(frames[Math.floor(frames.length*.95)]),max:Math.round(frames.at(-1))});
        resolve();
      }
      requestAnimationFrame(step);
    }));
  }
  if (!record) await page.evaluate(async()=>{
    document.querySelector(".scene-tutors").scrollIntoView();
    await Promise.all([...document.querySelectorAll(".tutor-grid img")].map(img=>img.decode()));
  });
  if (!record) await page.evaluate(()=>document.querySelector('#orbita').scrollIntoView());
  if(mode==='normal') {
    await page.waitForSelector('.globe.is-ready',{timeout:7000});
    if (!record) for(const n of [1,0]) await page.locator('[data-turn="'+n+'"]').click();
  } else assert.equal(await page.locator('.globe-actions').isVisible(),false);
  await page.waitForTimeout(record ? 850 : 150);
  const result=await page.evaluate(()=>{
    const boxes=[];
    const issues=new Set();
    const doc=document.documentElement;
    if(doc.scrollWidth>innerWidth) issues.add('overflow');
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.textContent.trim()||node.parentElement.closest('script, .lab-skip')) continue;
      const range=new Range();
      range.selectNodeContents(node);
      for(const r of range.getClientRects()){
        if(!r.width) continue;
        const label=node.textContent.trim().slice(0,22);
        if(r.left<-.5||r.right>innerWidth+.5||r.bottom+scrollY>doc.scrollHeight+1) issues.add(label);
        for(const [b,name] of boxes) {
          if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>2 &&
            Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>4) issues.add(label+' / '+name);
        }
        boxes.push([r,label]);
      }
    }
    return {...metrics,bytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((a,r)=>a+r.transferSize,0),issues:[...issues]};
  });
  if(!record){
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    result.axe=await page.evaluate(async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
  }
  console.log(id,JSON.stringify({...result,errors}));
  if(errors.length||result.issues.length||result.axe?.length) process.exitCode=1;
  if(record) await page.waitForTimeout(1200);
  await context.close();
  if(record) fs.renameSync(await page.video().path(),__dirname+'/'+id+'.webm');
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  console.log(browser.version());
  for(const lang of record?['pt']:['pt','en']){
    for(const [w,h] of record?[[390,844],[1440,900]]:[[320,568],[390,844],[430,932],[568,320],[844,390],[932,430],[1440,900]]){
      for(const mode of record?['normal']:['normal','reduce','fallback']) await run(browser,w,h,mode,lang);
    }
  }
 }finally{await browser.close()}
})();
