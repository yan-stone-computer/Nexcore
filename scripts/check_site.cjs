require('node:fs').mkdirSync('.taste-skill', {recursive:true});
const {chromium} = require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  for (const width of [390,1440]) {
   const p=await browser.newPage({viewport:{width,height:width===390?844:960},hasTouch:width===390,reducedMotion:width===390?'reduce':'no-preference'});
   p.setDefaultTimeout(4500);
   let errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
   await p.waitForTimeout(1450);
   await p.screenshot({path:'.taste-skill/home-'+width+'.png'});
   const active = () => p.locator('#choices [aria-pressed="true"]');
   const spread = () => p.locator('.deck-card').evaluateAll(cards => {
     const centers = cards.map(card => {
       const r = card.getBoundingClientRect();
       return r.left + r.width / 2;
     });
     return Math.max(...centers) - Math.min(...centers);
   });
   const full = await spread();
   assert(full > width * .2);
   const motion = () => p.locator('.seed-float').evaluate(el => getComputedStyle(el).transform);
   const before = await motion();
   await p.waitForTimeout(350);
   assert.equal(before === await motion(),width === 390);
   const logo = await p.locator('#seed').boundingBox();
   const x = logo.x + logo.width * .69, y = logo.y + logo.height * .54;
   if (width === 390) {
     await p.touchscreen.tap(x,y);
   } else {
     await p.mouse.move(x,y);
     await p.waitForTimeout(450);
     assert((await p.locator('#seed').boundingBox()).width > logo.width);
     await p.mouse.click(x,y);
     await p.waitForFunction(distance => {
       const cards = [...document.querySelectorAll('.deck-card')];
       const xs = cards.map(c => c.getBoundingClientRect().left);
       return Math.max(...xs) - Math.min(...xs) < distance * .45;
     },full);
     await p.waitForTimeout(1100);
   }
   assert.equal(await active().getAttribute('aria-label'), '启核图策');
   assert(Math.abs(full - await spread()) < 1);
   await p.click('#prevCard');
   for(const i of [1,2,3,0]){
     const card = p.locator('.deck-card').nth(i);
     await card.click({timeout:2500});
     assert.equal(await card.getAttribute('aria-pressed'),'true');
   }
   await p.click('#motion');
   await p.waitForTimeout(1250);
   const toggled = await motion();
   await p.waitForTimeout(300);
   assert.equal(toggled === await motion(),width !== 390);
   assert(Math.abs(full - await spread()) < 1);
   await p.click('#motion');
   assert.equal(await p.locator('.article').count(),12);
   assert.equal(await p.locator('.article:visible').count(),4);
   assert.equal(await p.locator('#featured a').count(),4);
   assert.equal(await p.locator('#repos a').count(),5);
   if(width===390) {
     await p.click('#menu');await p.waitForSelector('nav.open');
     await p.keyboard.press('Escape');assert(await p.locator('#menu:focus').count());
     await p.click('#menu');await p.click('#nav a[href="#articles"]');
     assert.equal(await p.locator('nav.open').count(),0);
   }
   await p.click('.brand');await p.waitForTimeout(600);
   await p.click('#theme');await p.reload();await p.waitForTimeout(1400);
   assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
   await p.screenshot({path:'.taste-skill/dark-'+width+'.png'});
   await p.click('#theme');await p.click('.hero .ts-button');await p.waitForTimeout(650);
   assert(p.url().endsWith('#products'));
   await p.click('#moreProducts');await p.click('#moreList button');
   assert(await p.locator('#reader[open]').count());
   await p.keyboard.press('Escape');assert(await p.locator('#moreList button:focus').count());
   await p.click('#moreProducts');
   await p.click('.brand');await p.waitForTimeout(750);
   await active().click();
   assert(await p.locator('#choices .is-flipped').count());
   await p.keyboard.press('ArrowRight');
   assert.equal(await active().getAttribute('aria-label'), '启核图策');
   assert(await p.locator('#choices [aria-pressed="true"]:focus').count());
   assert.equal(await p.locator('#choices .is-flipped').count(), 0);
   await p.click('#prevCard');
   assert.equal(await active().getAttribute('aria-label'), 'NexCode');
   const box = await active().boundingBox();
   const start = box.x + box.width/2, mid = box.y + box.height/2;
   if (width === 390) {
     const cdp = await p.context().newCDPSession(p);
     for (const dx of [0,15,45,80,110]) {
       await cdp.send('Input.dispatchTouchEvent',{type:dx?'touchMove':'touchStart',touchPoints:[{x:start-dx,y:mid}]});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
   } else {
     await p.mouse.move(start,mid);
     await p.mouse.down();
     await p.mouse.move(start-120,mid,{steps:10});
     await p.mouse.up();
     await p.mouse.move(10,10);
   }
   assert.equal(await active().getAttribute('aria-label'), '启核图策');
   assert.equal(await p.locator('.deck-card.is-flipped').count(),0);
   await p.waitForTimeout(650);
   await p.locator('.hero').screenshot({path:'.taste-skill/deck-'+width+'.png'});
   await p.click('#seeCard');await p.waitForTimeout(800);
   assert(p.url().endsWith('#productDeck'));
   await p.locator('#preview img').evaluate(img => img.decode());
   await p.waitForFunction(() => getComputedStyle(document.querySelector('#preview figure')).opacity === '1');
   await p.locator('#productDeck').screenshot({path:'.taste-skill/preview-'+width+'.png'});
   for(let i of [1,2,3,0]){
     const card = p.locator('#previewSwitch button').nth(i);
     if (await card.getAttribute('aria-pressed') !== 'true') await card.click();
     assert.equal(await p.locator('#preview a').first().getAttribute('href'),await p.locator('#featured a').nth(i).getAttribute('href'));
     await p.click('#preview .zoom');await p.locator('#viewer img').evaluate(i=>i.decode());
     await p.keyboard.press('Escape');assert(await p.locator('#preview .zoom:focus').count());
     await p.locator('#steps button').nth(i).click();
     await p.click('#method .zoom');await p.locator('#viewer img').evaluate(i=>i.decode());await p.keyboard.press('Escape');
     await p.click('#readStep');
     assert(await p.locator('#reader[open] .md').count());
     await p.keyboard.press('Escape');
   }
   await p.fill('#articleSearch','zzzzzzzz');assert(await p.locator('.art-empty').count());
   await p.fill('#articleSearch','GraphRAG');assert(await p.locator('.article').count());
   await p.fill('#articleSearch','');await p.click('#moreArticles');
   assert.equal(await p.locator('.article:visible').count(),12);
   for(const a of await p.locator('.article').all()){
     await a.click();assert(await p.locator('#reader[open]').count());
     await p.locator('.md img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
     assert(await p.locator('.md').innerText());
     await p.keyboard.press('Escape');assert(await p.locator('.article:focus').count());
   }
   await p.click('#moreArticles');assert.equal(await p.locator('.article:visible').count(),4);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
