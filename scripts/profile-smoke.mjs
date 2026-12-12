// Run after build with Playwright installed and the static preview at port 4321.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome'});
try {
 for (const width of [360, 1440]) {
  const page = await browser.newPage({viewport:{width,height:width===360?800:960},isMobile:width===360,hasTouch:width===360});
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4321/') ? route.continue() : route.abort());
  for (const path of ['/documentation/', '/creative/', '/creative/lab/', '/creative/music/', '/creative/contact/','/creative/about/','/creative/journey/','/creative/method/','/creative/backstage/']) {
   console.log(width,path);
   await page.goto('http://127.0.0.1:4321'+path,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>document.fonts.ready);
   const doc = path.includes('documentation');
   const visible = async selector => {
    const el=page.locator(selector);
    await el.scrollIntoViewIfNeeded({timeout:5000});
    assert(await el.isVisible(),selector);
   };
   await visible('main');
   if(doc || path.includes('/lab/')){
    for(const id of (doc?['curadoria','traducao','arquitetura','documentacao','praxis-fluxo','rhea-acervo']:['rhea','praxis','reflexao'])) await visible('#'+id);
    assert.equal(await page.locator(doc?'#praxis, #rhea':'#praxis-fluxo, #rhea-acervo').count(),0);
   }
   if(doc || path.includes('/music/')){
    await visible('#music-title');
    const sizes = await page.locator('.playlist-player :is(h2,h3)').evaluateAll(nodes =>
     nodes.map(el=>parseFloat(getComputedStyle(el).fontSize)));
    assert(sizes.length && sizes.every(size=>size<=26), JSON.stringify(sizes));
    const summary=page.locator('.playlist-disclosure summary').first();
    await summary.click({timeout:8000}).catch(async error=>{
     console.log(await summary.evaluate(node=>{
      const out=[];
      while(node){const s=getComputedStyle(node);out.push([node.className,s.pointerEvents,s.clipPath,s.zIndex,s.opacity]);node=node.parentElement;}
      return JSON.stringify(out);
     }));
     throw error;
    });
    assert(await page.locator('.playlist-player iframe').first().isVisible());
    await summary.click({timeout:5000});
    assert(!(await page.locator('.playlist-player iframe').first().isVisible()));
   }
   if(doc || path.includes('/contact/')) await visible('main a[href^="mailto:"]');
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert(overflow<=1,'overflow: '+overflow);
   await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const entrances = document.getAnimations().filter(a =>
     a.playState === 'running' && a.effect.getTiming().iterations === 1 &&
     a.effect.getComputedTiming().endTime < 2000);
    // Offscreen scenes can pause before the animation finishes.
    await Promise.race([
     Promise.allSettled(entrances.map(a=>a.finished)),
     new Promise(resolve=>setTimeout(resolve,2000)),
    ]);
   });
   await page.screenshot({path:'profile-'+width+'-'+(path.split('/').filter(Boolean).pop()||'home')+'.png'});
  }
  await page.close();
 }
} finally { await browser.close(); }
