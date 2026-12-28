require('node:fs').mkdirSync('.taste-skill', {recursive:true});
const {chromium} = require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  for (const width of [390,1440]) {
   const p=await browser.newPage({viewport:{width,height:width===390?844:960},reducedMotion:width===390?'reduce':'no-preference'});
   p.setDefaultTimeout(4500);
   let errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
   await p.waitForTimeout(1450);
   await p.screenshot({path:'.taste-skill/home-'+width+'.png'});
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
   const active = () => p.locator('#choices [aria-pressed="true"]');
   await active().click();
   assert(await p.locator('#choices .is-flipped').count());
   await p.keyboard.press('ArrowRight');
   assert.equal(await active().getAttribute('aria-label'), '启核图策');
   assert(await p.locator('#choices [aria-pressed="true"]:focus').count());
   assert.equal(await p.locator('#choices .is-flipped').count(), 0);
   await p.click('#prevCard');
   assert.equal(await active().getAttribute('aria-label'), 'NexCode');
   if (width === 390) {
     await p.locator('#choices').evaluate(deck => {
       const touch = x => new Touch({ identifier: 1, target: deck, clientX: x, clientY: 50 });
       deck.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(220)] }));
       deck.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, changedTouches: [touch(95)] }));
     });
     assert.equal(await active().getAttribute('aria-label'), '启核图策');
   }
   await p.locator('#preview img').evaluate(img => img.decode());
   await p.waitForFunction(() => getComputedStyle(document.querySelector('#preview figure')).opacity === '1');
   await p.locator('#productDeck').screenshot({path:'.taste-skill/deck-'+width+'.png'});
   for(let i of [1,2,3,0]){
     const card = p.locator('#choices button').nth(i);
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
