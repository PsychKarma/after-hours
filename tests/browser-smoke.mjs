import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true});
const editions=[
  ['/', ['home','dossier','terminal','radio','chaos','confessional','booth','evidence','blackout']],
  ['/underworld/', ['home','map','dossier','council','story','case','puzzle','arcade','terminal','museum','radio','comic','booth','chaos','foundry','darkroom','vault','sanctum']],
  ['/underworld/classic01.html',['home','map','radio','vault']],
  ['/underworld/edition02/', ['home','council','story','case','comic','radio','arcade','foundry','vault']],
  ['/underworld/edition03/', ['home','records','case','council','museum','radio','cinema','workshop','passport']],
  ['/underworld/volume00/', ['home','dossier','masks','story','terminal','chaos','booth','radio','archive','puzzle','notes','foundry']]
];
const failures=[];
try {
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const context=await browser.newContext({viewport,serviceWorkers:'block'});
    const page=await context.newPage(), issues=[];
    page.on('pageerror',e=>issues.push('JS '+e.message));
    page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)issues.push('HTTP '+r.status()+' '+r.url());});
    await page.addInitScript(()=>{window.__pkCsp=[];document.addEventListener('securitypolicyviolation',e=>window.__pkCsp.push(e.violatedDirective+' '+e.blockedURI));});
    for(const [path,routes] of editions){
      await page.goto(origin+path,{waitUntil:'load'});
      for(const route of routes){
        await page.evaluate(r=>{location.hash=r;},route);
        await page.waitForTimeout(120);
        const info=await page.evaluate(()=>({
          main:!!document.querySelector('main'),
          rendered:(document.querySelector('#screen')?.textContent||document.querySelector('main')?.textContent||'').trim().length,
          csp:window.__pkCsp,
          overflow:document.documentElement.scrollWidth-innerWidth,
          offenders:[...document.querySelectorAll('main *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>innerWidth+4}).slice(0,8).map(e=>e.tagName+'.'+String(e.className).slice(0,80))
        }));
        const prefix=viewport.width+' '+path+'#'+route;
        const before=failures.length;
        if(!info.main||!info.rendered)failures.push(prefix+' missing content');
        if(info.csp.length)failures.push(prefix+' CSP '+info.csp.join(', '));
        if(info.overflow>4)failures.push(prefix+' horizontal overflow '+info.overflow+' '+info.offenders.join(', '));
        console.log(before===failures.length?'PASS':'FAIL',prefix);
      }
    }
    failures.push(...issues.map(s=>viewport.width+' '+s));
    await context.close();
  }
  if(failures.length)console.error('Layout/runtime findings:\n'+failures.join('\n'));
  const ctx=await browser.newContext();
  const page=await ctx.newPage();
  await page.goto(origin+'/underworld/edition02/#arcade');
  await page.evaluate(()=>localStorage.setItem('psychkarma.district02.v1',JSON.stringify({arcadeWins:'<b>invalid</b>',stamps:['arcade','arcade'],clues:[]})));
  await page.reload();
  assert.equal(await page.locator('#arcadeWinCount').textContent(),'0');
  const normalized=await page.evaluate(()=>JSON.parse(localStorage.getItem('psychkarma.district02.v1')));
  assert.deepEqual(normalized.stamps,['arcade']);
  await page.goto(origin+'/underworld/');
  await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker ready timeout')),30000))]));
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:30000});
  const cacheEntries=await page.evaluate(async()=>{const key=(await caches.keys()).find(k=>k.startsWith('psychkarma-overload-phase2-'));return key?(await(await caches.open(key)).keys()).length:0;});
  assert.equal(cacheEntries,85);
  await ctx.setOffline(true);
  await page.goto(origin+'/underworld/edition02/#comic');
  assert(await page.locator('.comic-img').isVisible());
  const range=await page.evaluate(async()=>{const r=await fetch('../assets/overload/red-eclipse.mp3',{headers:{Range:'bytes=0-15'}});return [r.status,(await r.arrayBuffer()).byteLength];});
  assert.deepEqual(range,[206,16]);
  await page.goto(origin+'/underworld/edition03/#records');
  await page.locator('#read-0').waitFor({state:'visible'});
  await page.locator('#read-0').click();
  assert((await page.locator('#screen').textContent()).includes('1 / 6 records examined'));
  await page.goto(origin+'/underworld/edition03/#museum');
  await page.locator('#desk-disk').click();
  await page.locator('#retro-file-1').click();
  assert.match(await page.locator('#retro-file-view').textContent(),/five minutes/);
  await page.locator('#desk-basic').click();
  await page.locator('#retro-basic-run').click();
  assert.match(await page.locator('#retro-basic-output').textContent(),/LEAVE INSTRUCTIONS/);
  console.log('PASS offline worker, all edition navigation, retro workstation and byte-range media');
  await ctx.close();
  assert.deepEqual(failures,[]);
}finally{await browser.close();}
