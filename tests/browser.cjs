'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {solve,sample}=require('../engine.js');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});console.log('Chromium',browser.version());
 try{
  for(const viewport of [{width:1440,height:1000},{width:375,height:812}]){
   const context=await browser.newContext({viewport,acceptDownloads:true});
   const page=await context.newPage(),errors=[],network=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
   await context.route(/^https?:/,r=>r.abort());
   await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
   const get=id=>page.locator(id);
   assert.equal(await get('#maximum').innerText(),'0.83 m');assert.match(await get('#verdict').innerText(),/All shots fit/);
   assert.equal(await get('#cards article').count(),3);
   assert.match(await get('#limit').innerText(),/Full-length portrait/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'initial overflow');assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.tablewrap')].every(e=>e.scrollWidth<=e.clientWidth+1)),'clipped lens table');
   if(process.env.BACKDROP_SCREENSHOT&&viewport.width===1440){await page.locator('#results-title').evaluate(e=>e.scrollIntoView({block:'start'}));await page.screenshot({path:process.env.BACKDROP_SCREENSHOT,type:'jpeg',quality:82});}
   if(process.env.BACKDROP_MOBILE&&viewport.width===375)await page.screenshot({path:process.env.BACKDROP_MOBILE,type:'png',fullPage:true});
   let downloadPromise=page.waitForEvent('download');await get('#export').click();let dl=await downloadPromise;assert.deepEqual(JSON.parse(await fs.readFile(await dl.path(),'utf8')),solve(sample));
   await get('#requestedGap').fill('1');assert.equal(await get('#results').isVisible(),false);await get('#calculate').click();assert.match(await get('#verdict').innerText(),/exceeds/);assert.equal(await get('#maximum').innerText(),'0.83 m');
   await get('#lenses').fill('50,');await get('#calculate').click();assert.match(await get('#error').innerText(),/separated by commas/);assert.equal(await get('#results').isVisible(),false);
   await get('#reset').click();assert.equal(await get('#maximum').innerText(),'0.83 m');await get('#depth').fill('0.1');await get('#calculate').click();assert.equal(await get('#maximum').innerText(),'No fit');
   await get('#reset').click();await get('#add').click();assert.equal(await get('#shots .shot').count(),4);await get('#shots .shot').last().locator('[data-key=name]').fill('<img src=x onerror=alert(1)>');await get('#calculate').click();assert.match(await get('#cards article').last().locator('h3').innerText(),/<img src=x/);assert.equal(await get('#cards img').count(),0);
   await get('#shots .shot').last().getByRole('button',{name:'Remove'}).click();await get('#calculate').click();assert.equal(await get('#cards article').count(),3);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'final overflow');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.equal(await page.evaluate(()=>{try{return localStorage.length}catch{return 0}}),0);
   await context.close();console.log('PASS',viewport.width);
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
