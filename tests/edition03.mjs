import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const origin='http://127.0.0.1:8765',path='/underworld/edition03/',key='psychkarma.blackarchive03.v1';
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'});
const p=await ctx.newPage(),errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{window.__violations=[];document.addEventListener('securitypolicyviolation',e=>window.__violations.push(e.violatedDirective));});
await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(/^https?:$/.test(u.protocol)&&u.origin!==origin){errors.push('External request '+u.hostname);return r.abort();}return r.continue();});
const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const click=id=>p.locator('#'+id).click();
async function go(route,ready){await p.goto(origin+path+'#'+route);await p.locator(ready).waitFor({state:'visible'});}
async function upload(value){await p.locator('#import-file').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});}
try{
 await go('case','#answer-1');assert(await p.locator('#answer-1').isDisabled());
 await go('records','#read-0');for(let i=0;i<6;i++)await click('read-'+i);
 assert.equal((await state()).records.length,6);
 await go('case','#answer-1');await click('answer-0');assert.equal((await state()).solved,false);
 await click('answer-1');assert.equal((await state()).solved,true);
 await go('council','#choice-preserve');for(const ending of ['preserve','repair','release']){await click('choice-'+ending);await click('restart-story');}
 assert.equal((await state()).endings.length,3);
 await go('museum','#exhibit-bbs');for(const id of ['bbs','disk','dialup'])await click('exhibit-'+id);

 // The new read-only workstation works at the same narrow mobile viewport.
 const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 const checkFit=async()=>assert((await overflow())<=4);
 await click('desk-disk');assert.equal(await p.locator('#retro-window-title').textContent(),'File Cabinet');
 assert.equal(await p.locator('#retro-window-title').evaluate(e=>e===document.activeElement),true);
 await p.locator('#retro-search').fill('clock');assert.equal(await p.locator('#retro-file-0').count(),0);
 await click('retro-file-1');assert.match(await p.locator('#retro-file-view').textContent(),/five minutes/);
 await p.locator('#retro-search').fill('<synthetic>');assert.match(await p.locator('.retro-list').textContent(),/No matching/);
 await p.locator('#retro-search').fill('');await checkFit();
 await click('retro-minimize');assert.equal(await p.locator('#retro-window-title').count(),0);
 assert.equal(await p.locator('#retro-restore').evaluate(e=>e===document.activeElement),true);
 await click('retro-restore');assert.match(await p.locator('#retro-file-view').textContent(),/five minutes/);
 await click('retro-close');assert.equal(await p.locator('#desk-disk').evaluate(e=>e===document.activeElement),true);
 await click('desk-bbs');await click('retro-post-2');assert.match(await p.locator('#retro-post-view').textContent(),/not an endorsement/);await checkFit();
 await click('desk-modem');await click('retro-modem-toggle');assert.match(await p.locator('#retro-modem-status').textContent(),/ESTABLISHED/);
 await click('retro-modem-toggle');assert.match(await p.locator('#retro-modem-status').textContent(),/OFFLINE/);await checkFit();
 await click('desk-basic');await click('retro-basic-list');assert.match(await p.locator('#retro-basic-output').textContent(),/10 PRINT/);
 await click('retro-basic-run');assert.match(await p.locator('#retro-basic-output').textContent(),/LEAVE INSTRUCTIONS/);
 await p.locator('#retro-basic-command').fill('<b id="retro-inert">demo</b>');await p.locator('#retro-basic-command').press('Enter');
 assert.equal(await p.locator('#retro-inert').count(),0);assert.match(await p.locator('#retro-basic-output').textContent(),/Nothing executed/);await checkFit();
 await click('desk-web');await click('retro-site-2');assert.equal(await p.locator('#retro-web-address').textContent(),'archive://guestbook');
 assert.match(await p.locator('#retro-web-content').textContent(),/Evidence before mythology/);await checkFit();
 await click('retro-close');
 assert.equal((await state()).exhibits.length,3);
 console.log('PASS RETRO WORKSTATION / five apps, file filtering, keyboard focus, window controls, simulated commands, local navigation and mobile width');
 await p.locator('#command').fill('<b id="qa-inert">synthetic</b>');await p.locator('#command').press('Enter');
 assert.equal(await p.locator('#qa-inert').count(),0);assert.match(await p.locator('#console-output').textContent(),/synthetic/);
 await go('radio','#play-track');await click('play-track');await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).heard,key);
 await go('cinema','#read-page');for(let i=0;i<3;i++){await click('read-page');if(i<2)await click('next-page');}
 assert.equal((await state()).pages.length,3);
 await go('workshop','#tool-input');await p.locator('#tool-input').fill('abc');await click('hash');
 const expected=createHash('sha256').update('abc').digest('hex');
 await p.waitForFunction(v=>document.querySelector('#tool-output').textContent===v,expected);
 await go('passport','#export');assert.match(await p.locator('#receiptCount').textContent(),/07 \/ 07/);
 assert.match(await p.locator('#screen').textContent(),/Final transmission unlocked/);
 await p.evaluate(()=>localStorage.setItem('psychkarma.overload01.v1','{"qa":"isolation"}'));
 const [download]=await Promise.all([p.waitForEvent('download'),click('export')]);const backup=JSON.parse(await readFile(await download.path(),'utf8'));
 p.once('dialog',d=>d.accept());await click('reset');assert.match(await p.locator('#receiptCount').textContent(),/00 \/ 07/);
 p.once('dialog',d=>d.accept());await upload(backup);
 await p.waitForFunction(()=>document.querySelector('#receiptCount').textContent.includes('07 / 07'));
 await upload({...backup,state:{...backup.state,records:[0,0,1,2,3,4]}});await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Invalid Black Archive backup'));
 await p.reload();assert.match(await p.locator('#receiptCount').textContent(),/07 \/ 07/);
 assert.equal(await p.evaluate(()=>localStorage.getItem('psychkarma.overload01.v1')),'{"qa":"isolation"}');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4),true);
 assert.deepEqual(await p.evaluate(()=>window.__violations),[]);assert.deepEqual(errors,[]);
 console.log('PASS BLACK ARCHIVE / six records, correct verdict, three endings, museum, terminal, audio, three pages, hash, seven receipts, export/restore, invalid import and edition isolation');
}finally{await browser.close();}
