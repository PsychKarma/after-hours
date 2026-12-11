import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true});
const editions=[
  ['/', ['home','dossier','terminal','radio','chaos','confessional','booth','evidence','blackout']],
  ['/underworld/', ['home','map','dossier','council','story','case','puzzle','arcade','terminal','museum','radio','comic','booth','chaos','foundry','darkroom','vault','sanctum']],
  ['/underworld/classic01.html',['home','map','radio','vault']],
  ['/underworld/edition02/', ['home','council','story','case','comic','radio','arcade','foundry','vault']],
  ['/underworld/volume00/', ['home','dossier','masks','story','terminal','chaos','booth','radio','archive','puzzle','notes','foundry']]
];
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
          overflow:document.documentElement.scrollWidth-innerWidth
        }));
        assert(info.main&&info.rendered>0,path+'#'+route+' rendered');
        assert.equal(info.csp.length,0,path+'#'+route+' CSP '+info.csp.join(', '));
        assert(info.overflow<=4,path+'#'+route+' horizontal overflow '+info.overflow);
        console.log('PASS',viewport.width,path+'#'+route);
      }
    }
    assert.deepEqual(issues,[]);
    await context.close();
  }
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
  assert.equal(cacheEntries,80);
  await ctx.setOffline(true);
  await page.goto(origin+'/underworld/edition02/#comic');
  assert(await page.locator('.comic-img').isVisible());
  const range=await page.evaluate(async()=>{const r=await fetch('../assets/overload/red-eclipse.mp3',{headers:{Range:'bytes=0-15'}});return [r.status,(await r.arrayBuffer()).byteLength];});
  assert.deepEqual(range,[206,16]);
  console.log('PASS offline worker, edition navigation and byte-range media');
  await ctx.close();
}finally{await browser.close();}
