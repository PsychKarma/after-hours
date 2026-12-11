import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url);
const axeSource=await readFile(require.resolve('axe-core'),'utf8');
const base='http://127.0.0.1:8765/underworld/edition03/workstation/';
const key='psychkarma.workstation003.v1';
const browser=await chromium.launch({headless:true});
const issues=[];
const routes=['files','bbs','repair','clock','terminal','notes'];
try{
 for(const width of [320,390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  const p=await ctx.newPage();
  p.on('pageerror',e=>issues.push(e.message));
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(/^https?:$/.test(u.protocol)&&u.origin!=='http://127.0.0.1:8765'){issues.push('Unexpected external request '+u.hostname);return r.abort();}return r.continue();});
  await p.addInitScript(()=>{window.__violations=[];document.addEventListener('securitypolicyviolation',e=>window.__violations.push(e.violatedDirective));});
  for(const route of routes){
   await p.goto(base+'?qa='+route+'#'+route);await p.waitForFunction(r=>document.querySelector('#apps [aria-current=page]')?.hash==='#'+r,route);
   assert(await p.locator('main h1').isVisible());
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4),true,route+' overflow at '+width);
   assert.deepEqual(await p.evaluate(()=>window.__violations),[]);
   console.log('PASS WORKSTATION ROUTE',width,route);
   if(width===390){
    // Axe is injected via the isolated test harness, never served by the application.
    await p.evaluate(axeSource);
    const result=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));});
    if(result.length)issues.push('AXE '+route+' '+JSON.stringify(result));
    else console.log('PASS AXE WORKSTATION',route);
   }
  }
  await ctx.close();
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',acceptDownloads:true});
 const p=await ctx.newPage();p.on('pageerror',e=>issues.push(e.message));
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const click=id=>p.locator('#'+id).click();
 async function go(route){await p.locator('#apps a[href="#'+route+'"]').click();await p.waitForFunction(r=>document.querySelector('#apps [aria-current=page]')?.hash==='#'+r,route);}
 await p.goto(base);await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.className),'skip');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'main');
 await go('repair');await click('reconstruct');assert.match(await p.locator('#repair-result').textContent(),/Inspect MANIFEST/);
 await go('files');await click('file-manifest');assert.match(await p.locator('#file-viewer').textContent(),/SYNC header/);
 await click('file-clock');assert.match(await p.locator('#file-viewer').textContent(),/23:59/);
 await go('bbs');await click('read-notice');assert.equal((await state()).board,true);
 await go('repair');for(const id of ['D2','A1','C4'])await click('sector-'+id);await click('reconstruct');assert.match(await p.locator('#repair-result').textContent(),/rejected/);
 await click('clear-sequence');for(const id of ['B3','A1','C4'])await click('sector-'+id);await click('reconstruct');assert.equal((await state()).recovered,true);
 await go('clock');await p.locator('#correction').fill('-5');await click('calibrate');assert.match(await p.locator('#clock-result').textContent(),/rejected/);
 await p.locator('#correction').fill('5');await click('calibrate');assert.equal((await state()).calibrated,true);assert.equal(await p.locator('#case-stamp').textContent(),'CLOSED');
 await p.reload();assert.equal(await p.locator('#case-stamp').textContent(),'CLOSED');
 await go('terminal');await p.locator('#command').fill('<img id="qa-marker" src="x">');await p.locator('#command').press('Enter');assert.equal(await p.locator('#qa-marker').count(),0);assert.match(await p.locator('#console-output').textContent(),/qa-marker/);
 await p.locator('#command').fill('type CLOCK.LOG');await p.locator('#command').press('Enter');assert.match(await p.locator('#console-output').textContent(),/23:59/);
 await go('notes');await p.locator('#note').fill('Synthetic note 003-B');await go('files');await go('notes');assert.equal(await p.locator('#note').inputValue(),'Synthetic note 003-B');
 const [file]=await Promise.all([p.waitForEvent('download'),click('download-note')]);assert.equal(await readFile(await file.path(),'utf8'),'Synthetic note 003-B');
 assert(!JSON.stringify(await state()).includes('Synthetic note'));
 await p.reload();assert.equal(await p.locator('#note').inputValue(),'');
 await p.evaluate(()=>localStorage.setItem('psychkarma.blackarchive03.v1','{"qa":"isolation"}'));
 p.once('dialog',d=>d.accept());await click('reset');assert.equal((await state()).calibrated,false);assert.equal(await p.evaluate(()=>localStorage.getItem('psychkarma.blackarchive03.v1')),'{"qa":"isolation"}');
 await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({read:['manifest','manifest','bad'],board:true,recovered:true,calibrated:true})),key);await p.reload();assert.equal(await p.locator('#case-stamp').textContent(),'OPEN');
 await ctx.close();assert.deepEqual(issues,[]);
 console.log('PASS WORKSTATION GAMEPLAY / evidence, wrong and correct reconstruction, signed calibration, persistence, inert console, scratchpad export, reset isolation and malformed state');
}finally{await browser.close();}
