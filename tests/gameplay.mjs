import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';

// Fresh, isolated browser contexts; no real visitor data or credentials.
const origin='http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true});
const failures=[];
const O='psychkarma.overload01.v1', D='psychkarma.district02.v1';
const marker='<b id="pk-qa-marker">synthetic text</b>';
const stored=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const waitState=(p,key,field,value)=>p.waitForFunction(([k,f,v])=>JSON.stringify(JSON.parse(localStorage.getItem(k))?.[f])===JSON.stringify(v),[key,field,value]);
const go=async(p,path,route,selector)=>{await p.goto(origin+path+'#'+route,{waitUntil:'load'});await p.locator(selector).first().waitFor({state:'visible'});};
const click=(p,s)=>p.locator(s).first().click();
const confirmNext=(p,accept=true)=>p.once('dialog',d=>accept?d.accept():d.dismiss());
const upload=(p,id,body,name='synthetic-backup.json')=>p.locator(id).setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(body))});
async function download(p,selector,accept){
  if(accept!==undefined)confirmNext(p,accept);
  const [file]=await Promise.all([p.waitForEvent('download'),click(p,selector)]);
  return await readFile(await file.path(),'utf8');
}
async function suite(name,run){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',acceptDownloads:true});
  const p=await ctx.newPage(), problems=[];
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>problems.push('JS '+e.message));
  await p.addInitScript(()=>{window.__qaCsp=[];document.addEventListener('securitypolicyviolation',e=>window.__qaCsp.push(e.violatedDirective));});
  await ctx.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if((url.protocol==='http:'||url.protocol==='https:')&&url.origin!==origin){
      problems.push('Unexpected external request: '+url.hostname);await route.abort();return;
    }
    await route.continue();
  });
  try{
    await run(p);
    assert.deepEqual(problems,[]);
    assert.deepEqual(await p.evaluate(()=>window.__qaCsp),[]);
    console.log('PASS GAMEPLAY '+name);
  }catch(e){failures.push(name+': '+e.message);console.error('FAIL GAMEPLAY '+name+': '+e.message);}
  finally{await ctx.close();}
}
try{
  await suite('original terminal, note persistence and deletion',async p=>{
    await go(p,'/','terminal','#command');
    await p.locator('#command').fill(marker);await p.locator('#command').press('Enter');
    assert((await p.locator('#terminalOutput').textContent()).includes(marker));
    assert.equal(await p.locator('#pk-qa-marker').count(),0);
    await go(p,'/','confessional','#notes');
    await p.locator('#notes').fill('Synthetic QA note');await click(p,'#saveNote');
    await p.reload();assert.equal(await p.locator('#notes').inputValue(),'Synthetic QA note');
    confirmNext(p);await click(p,'#clearNote');
    assert.equal(await p.evaluate(()=>localStorage.getItem('pk.note')),null);
    assert.equal(await p.locator('#notes').inputValue(),'');
  });
  await suite('Volume 00 endings, cipher and safe terminal',async p=>{
    const path='/underworld/volume00/';
    await go(p,path,'story','#choices button');
    for(const steps of [[0,0],[2,1],[1,1]]){
      await click(p,'#restart');
      for(const n of steps)await p.locator('#choices button').nth(n).click();
    }
    assert.equal(await p.locator('#endCount').textContent(),'ENDINGS 3/3');
    await p.reload();assert.equal(await p.locator('#endCount').textContent(),'ENDINGS 3/3');
    await go(p,path,'puzzle','#cipherInput');
    await p.locator('#cipherInput').fill('MIDNIGHT');await p.locator('#cipherInput').press('Enter');
    assert.match(await p.locator('#cipherResult').textContent(),/UNLOCKED/);
    await go(p,path,'terminal','#command');
    await p.locator('#command').fill(marker);await p.locator('#command').press('Enter');
    assert((await p.locator('#terminalOutput').textContent()).includes(marker));
    assert.equal(await p.locator('#pk-qa-marker').count(),0);
  });
  await suite('Overload 01 four endings, twelve earned sigils, tools and backups',async p=>{
    const path='/underworld/';
    await go(p,path,'council','[data-mask]');
    const masks=await p.locator('[data-mask]').evaluateAll(a=>a.map(x=>x.dataset.mask));
    assert.equal(masks.length,7);
    for(const mask of masks){await click(p,'[data-mask="'+mask+'"]');assert.equal((await stored(p,O)).mask,mask);}
    await go(p,path,'story','[data-story]');
    for(const steps of [['token','repair'],['ledger','archive'],['switch','release'],['switch','loop']]){
      for(const step of steps)await click(p,'[data-story="'+step+'"]');
      await click(p,'[data-story="start"]');
    }
    assert.deepEqual(new Set((await stored(p,O)).endings),new Set(['repair','archive','release','loop']));
    await go(p,path,'case','[data-evidence]');
    assert(await p.locator('[data-suspect="1"]').isDisabled());
    for(let i=0;i<4;i++)await click(p,'[data-evidence="'+i+'"]');
    await click(p,'[data-suspect="0"]');assert(!(await stored(p,O)).awards.includes('case'));
    await click(p,'[data-suspect="1"]');assert((await stored(p,O)).awards.includes('case'));
    await go(p,path,'puzzle','.cipherform');
    for(const [i,answer] of ['MIDNIGHT','SIGNAL','NODE'].entries()){
      const input=p.locator('.cipherform[data-cipher="'+i+'"] input');
      await input.fill(answer);await input.press('Enter');
    }
    assert.equal((await stored(p,O)).locks.length,3);
    await go(p,path,'arcade','.gameboard');
    // Match cards by observing actual revealed symbols, not reading internal game state.
    for(let pair=0;pair<6;pair++){
      const remaining=await p.locator('[data-card]:not(.matched)').evaluateAll(a=>a.map(x=>x.dataset.card));
      const first=remaining[0], card=n=>p.locator('[data-card="'+n+'"]');
      let found=false;
      for(const second of remaining.slice(1)){
        await card(first).click();const symbol=await card(first).textContent();
        await card(second).click();
        if(await card(first).evaluate(el=>el.classList.contains('matched'))){found=true;break;}
        await p.waitForFunction(n=>!document.querySelector('[data-card="'+n+'"]').disabled,first);
      }
      assert(found,'A matching card must exist');
    }
    assert.equal(await p.locator('[data-card].matched').count(),12);
    await click(p,'#reaction');
    await p.waitForFunction(()=>document.querySelector('#reaction').classList.contains('ready'));
    await click(p,'#reaction');assert((await stored(p,O)).awards.includes('reaction'));
    await go(p,path,'museum','[data-exhibit]');
    for(let i=0;i<3;i++)await click(p,'[data-exhibit="'+i+'"]');
    await go(p,path,'radio','[data-action="play"]');
    await click(p,'[data-action="play"]');
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).awards.includes('radio'),O);
    assert.equal(await p.locator('#audio').evaluate(a=>a.paused),false);
    await click(p,'#miniplay');
    await go(p,path,'comic','[data-comic="1"]');
    for(let i=0;i<3;i++)await click(p,'[data-comic="1"]');
    await go(p,path,'booth','[data-action="booth-next"]');
    for(let i=0;i<3;i++)await click(p,'[data-action="booth-next"]');
    await go(p,path,'chaos','[data-action="chaos"]');await click(p,'[data-action="chaos"]');
    await go(p,path,'foundry','#jsoninput');
    await p.locator('#jsoninput').fill('{"ok":true}');await click(p,'[data-action="json"]');
    assert.deepEqual(JSON.parse(await p.locator('#jsonoutput').textContent()),{ok:true});
    await p.locator('#hashinput').fill('abc');await click(p,'[data-action="hash"]');
    const hash=createHash('sha256').update('abc').digest('hex');
    await p.waitForFunction(v=>document.querySelector('#hashoutput').textContent===v,hash);
    await go(p,path,'terminal','#cmd');
    await p.locator('#cmd').fill(marker);await p.locator('#cmd').press('Enter');
    assert((await p.locator('#terminalOutput').textContent()).includes(marker));
    assert.equal(await p.locator('#pk-qa-marker').count(),0);
    await go(p,path,'darkroom','#draft');
    await p.locator('#draft').fill('Synthetic draft only');await click(p,'[data-action="save-note"]');
    await p.reload();assert.equal(await p.locator('#draft').inputValue(),'Synthetic draft only');
    assert.equal((await stored(p,O)).awards.length,12);
    await go(p,path,'sanctum','[data-action="certificate"]');
    assert.match(await download(p,'[data-action="certificate"]'),/12\/12/);
    await go(p,path,'vault','[data-action="backup"]');
    const backup=JSON.parse(await download(p,'[data-action="backup"]',false));
    assert.equal(backup.format,O);assert(!Object.hasOwn(backup.state,'note'));assert(!Object.hasOwn(backup.state,'logs'));
    confirmNext(p);await upload(p,'#importfile',backup);await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Backup restored'));
    assert.equal((await stored(p,O)).note,'Synthetic draft only');
    await upload(p,'#importfile',{format:'wrong',state:{}},'invalid.json');
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Invalid Overload backup'));
    assert.equal((await stored(p,O)).awards.length,12);
    await go(p,path,'darkroom','#draft');confirmNext(p);await click(p,'[data-action="clear-note"]');
    assert.equal((await stored(p,O)).note,'');
  });
  await suite('District 02 complete case, three endings, three arcade wins and passport restore',async p=>{
    const path='/underworld/edition02/', act=(a,v)=>'[data-act="'+a+'"]'+(v===undefined?'':'[data-arg="'+v+'"]');
    await go(p,path,'council',act('councilTask'));await click(p,act('councilTask'));
    await go(p,path,'story',act('story','radioPath'));
    for(const steps of [['radioPath','truth'],['clockPath','build'],['walk','free']]){
      for(const step of steps)await click(p,act('story',step));
      assert.match(await p.locator('.story-shell h2').textContent(),/Ending/);
      await click(p,act('story','start'));
    }
    await go(p,path,'case',act('evidence'));
    for(const i of [0,1,5])await click(p,act('evidence',i));
    assert(await p.locator(act('solve',1)).isDisabled());
    await click(p,act('evidence',2));await p.locator(act('play')).waitFor();
    await click(p,act('play'));
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).clues.includes(2),D);
    assert.equal(await p.locator('#player').evaluate(a=>a.paused),false);
    await go(p,path,'case',act('evidence'));
    assert.equal(await p.locator('#player').evaluate(a=>a.paused),true);
    await click(p,act('evidence',3));await p.locator(act('comicClue')).waitFor();await click(p,act('comicClue'));
    for(let i=1;i<11;i++)await click(p,act('page',1));
    assert.equal((await stored(p,D)).page,11);
    await go(p,path,'case',act('evidence'));await click(p,act('evidence',4));
    await p.locator(act('gameStart')).waitFor();
    // Lights Out starts with a known solvable board. Solve it through the UI.
    await click(p,act('mode','lights'));await click(p,act('gameStart'));
    for(const i of [0,4,8])await click(p,act('cell',i));
    await waitState(p,D,'arcadeWins',1);
    // Read the five visible Memory Circuit flashes, including repeated cells.
    await click(p,act('mode','sequence'));await click(p,act('gameStart'));
    const sequence=[];
    for(let i=0;i<5;i++){
      const handle=await p.waitForFunction(()=>document.querySelector('.gridgame .lit')?.dataset.arg||false);
      sequence.push(await handle.jsonValue());await handle.dispose();
      await p.waitForFunction(()=>!document.querySelector('.gridgame .lit'));
    }
    await p.waitForFunction(()=>document.querySelector('#gameMsg').textContent.includes('Repeat'));
    for(const i of sequence)await click(p,act('cell',i));
    await waitState(p,D,'arcadeWins',2);
    await click(p,act('mode','target'));await click(p,act('gameStart'));
    for(let i=0;i<8;i++){const target=p.locator('.gridgame .target');await target.waitFor();await target.click();}
    await waitState(p,D,'arcadeWins',3);
    await go(p,path,'case',act('solve',1));
    assert.equal((await stored(p,D)).clues.length,6);
    await click(p,act('solve',0));assert.equal((await stored(p,D)).solved,false);
    await click(p,act('solve',1));assert.equal((await stored(p,D)).solved,true);
    await go(p,path,'foundry','#toolInput');await p.locator('#toolInput').fill('abc');
    await click(p,act('tool','hash'));
    const hash=createHash('sha256').update('abc').digest('hex');
    await p.waitForFunction(v=>document.querySelector('#toolOutput').textContent===v,hash);
    await go(p,path,'vault',act('export'));
    assert.equal((await stored(p,D)).stamps.length,7);
    const backup=JSON.parse(await download(p,act('export')));
    confirmNext(p);await click(p,act('reset'));await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).stamps.length===0,D);
    await go(p,path,'vault',act('import'));
    confirmNext(p);await upload(p,'#districtImport',backup);
    await waitState(p,D,'arcadeWins',3);
    assert.equal((await stored(p,D)).stamps.length,7);
    await upload(p,'#districtImport',{...backup,state:{...backup.state,stamps:['case','case']}},'invalid.json');
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Invalid District 02 backup'));
    assert.equal((await stored(p,D)).stamps.length,7);
    await p.reload();assert.equal((await stored(p,D)).solved,true);
  });
  assert.deepEqual(failures,[]);
}finally{await browser.close();}
