'use strict';
// Fictional disk and clock, not access to a device, operating system or remote service.
const KEY='psychkarma.workstation003.v1';
const files=[
 ['manifest','MANIFEST.TXT','Read-only directory index','SPOOL 003-B / RECOVERY MANIFEST\n\nReconstruct the message in this order:\n1. SYNC header\n2. MINUTE delta\n3. END marker\n\nIgnore sectors labeled TEST and UNUSED. The calibration value must be inferred from the actual clock log.'],
 ['clock','CLOCK.LOG','Two independent clocks','BENCH LOG / EXHIBITION CLOSING\n\nReference clock: 00:04\nBench clock:     23:59\n\nThe clocks describe the same instant. The reference is correct. Compute the signed correction to the bench clock, accounting for midnight.'],
 ['service','SERVICE.TXT','Maintenance record','A volunteer moved the archive spool from Cabinet B to the listening room. One record was split into three pieces while the exhibition was closed.\n\nNo real device was damaged. This is a fictional reconstruction.'],
 ['readme','README.TXT','Workstation guide','Read MANIFEST.TXT and CLOCK.LOG. Then inspect the repair notice on the local BBS. Reassemble the spool in Disk Recovery and enter the correction at the Clock Bench.\n\nThe Console accepts only a small fixed set of simulated commands. The Scratchpad is not saved after reload.']
];
const fragments=[['B3','SYNC','START OF RECORD'],['D2','TEST','DEMO DATA'],['A1','MINUTE','DELTA +05'],['E5','UNUSED','EMPTY SECTOR'],['C4','END','RECORD COMPLETE']];
const initial=()=>({read:[],board:false,recovered:false,calibrated:false});
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function normalize(raw){
 const p=isRecord(raw)?raw:{},own=k=>Object.hasOwn(p,k)?p[k]:undefined;
 const read=Array.isArray(own('read'))?[...new Set(own('read').filter(x=>files.some(f=>f[0]===x)))]:[];
 const board=own('board')===true;
 const recovered=own('recovered')===true&&read.includes('manifest')&&read.includes('clock')&&board;
 return {read,board,recovered,calibrated:recovered&&own('calibrated')===true};
}
const $=s=>document.querySelector(s);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function group(cls,...children){const n=el('div',undefined,cls);n.append(...children);return n;}
function button(label,id,handler,cls=''){const n=el('button',label,cls);n.type='button';if(id)n.id=id;n.addEventListener('click',handler);return n;}
const routes=['files','bbs','repair','clock','terminal','notes'];
const captions={files:['FILE MANAGER','DRIVE A: / READ-ONLY EXHIBIT'],bbs:['LOCAL BBS','OFFLINE MESSAGE BOARD'],repair:['DISK RECOVERY','SPOOL 003-B / SIMULATED SECTORS'],clock:['CLOCK BENCH','TIME CORRECTION / FICTIONAL EXERCISE'],terminal:['CONSOLE','INERT SIMULATION / NO SHELL'],notes:['SCRATCHPAD','SESSION ONLY / NOT SAVED']};
let state=initial(),selected='readme',sequence=[],feedback='',noteText='',terminal=['NIGHT SHIFT SYSTEMS / V.003-B','Type help. No OS commands or network requests are executed.'];
try{state=normalize(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{}
function announce(text){$('#notice').textContent=text;clearTimeout(announce.timer);announce.timer=setTimeout(()=>{$('#notice').textContent='';},5500);}
function persist(next){try{const raw=JSON.stringify(next);localStorage.setItem(KEY,raw);return localStorage.getItem(KEY)===raw;}catch{return false;}}
function update(){
 const count=Number(state.recovered)+Number(state.calibrated);$('#progress').value=count;$('#progress-label').textContent=count+' / 2 stages';
 $('#case-stamp').textContent=state.calibrated?'CLOSED':'OPEN';
 $('#case-status').textContent=state.calibrated?'RECORD RESTORED. The recovered spool and the clock log agree: the bench clock was five minutes slow. No missing hour, only an ordinary calibration error.':state.recovered?'Spool reconstructed. Verify the signed clock correction at the bench.':'Read the files and noticeboard, reconstruct the spool, then calibrate the bench clock.';
}
function save(){const ok=persist(state);update();if(!ok)announce('Storage unavailable. Progress is available for this session only.');}
function inspect(id){if(!state.read.includes(id))state.read.push(id);save();}
function heading(title,desc){return group('screen-head',el('p','WORKSTATION 003 / CASE FILE 003-B','micro'),el('h1',title),el('p',desc));}
function fileView(){
 const listing=group('file-list'),f=files.find(x=>x[0]===selected);
 files.forEach(([id,name,desc])=>{const b=button(name,'file-'+id,()=>{selected=id;inspect(id);render(false,'file-'+id);});b.setAttribute('aria-pressed',String(id===selected));b.append(el('small',(state.read.includes(id)?'READ / ':'UNREAD / ')+desc));listing.append(b);});
 const viewer=group('paper',el('p','A:\\ARCHIVE\\'+f[1],'micro'),el('h2',f[2]),el('pre',f[3]));viewer.id='file-viewer';
 return [heading('Archive disk','Choose a virtual file to record it as inspected. All files are fictional and read-only.'),group('split',group('pane',el('h2','A:\\ARCHIVE'),listing),viewer)];
}
function boardView(){
 const open=button(state.board?'Notice inspected':'Read repair notice','read-notice',()=>{state.board=true;save();render(false,'read-notice');},'primary');
 return [heading('Local noticeboard','An offline recreation of a bulletin board. These are authored fictional messages, not live posts.'),group('board',group('message',el('p','THREAD 001 / ARCHIVIST / 23:50','micro'),el('h2','The exhibit is closing'),el('p','The clocks were not synchronized. Do not make a mystery out of a maintenance error.')),group('message',el('p','THREAD 002 / TECHNICIAN / 23:59','micro'),el('h2','Repair notice'),el('p',state.board?'Use the manifest order, not the numerical sector addresses. The reference clock remains correct; apply the signed correction to the bench. Reconstructed message fragments are labelled SYNC, MINUTE and END.':'This notice contains the last recovery instruction. Select Read repair notice to inspect it.'),open),group('message',el('p','THREAD 003 / CARETAKER / 00:04','micro'),el('h2','Leave the workshop open'),el('p','Document what actually happened. Leave the fiction in the story.')))];
}
function prerequisites(){return state.read.includes('manifest')&&state.read.includes('clock')&&state.board;}
function repairView(){
 const grid=group('disk-grid');fragments.forEach(([id,label,payload])=>{
  const b=button('', 'sector-'+id,()=>{if(sequence.includes(id))sequence=sequence.filter(x=>x!==id);else if(sequence.length<3)sequence.push(id);else{announce('Only three fragments fit. Remove one first.');return;}feedback='';render(false,'sector-'+id);},'sector');
  b.append(el('span',id+' / '+label),el('small',payload));b.setAttribute('aria-pressed',String(sequence.includes(id)));b.disabled=state.recovered;grid.append(b);
 });
 const output=el('p',state.recovered?'SYNC / DELTA +05 / END\nSpool recovered. Continue to the clock bench.':feedback||'Select three sectors in manifest order.','result');output.id='repair-result';output.setAttribute('role','status');
 const verify=button('Reconstruct spool','reconstruct',()=>{if(!prerequisites()){feedback='Inspect MANIFEST.TXT, CLOCK.LOG and the repair notice first.';}else if(sequence.join(',')!=='B3,A1,C4'){feedback='Record rejected. Review the manifest order and fragment labels.';}else{state.recovered=true;save();feedback='';}render(false,'repair-result');},'primary');verify.disabled=state.recovered;
 const clear=button('Clear sequence','clear-sequence',()=>{sequence=[];feedback='';render(false,'sector-B3');});clear.disabled=state.recovered;
 const order=el('p',state.recovered?'B3 → A1 → C4':sequence.length?sequence.join(' → '):'No fragments selected','sequence');order.id='sequence';order.setAttribute('aria-label','Selected fragment order');
 output.tabIndex=-1;
 return [heading('Reconstruct the spool','Recover the three labelled fragments from a fictional disk. Use evidence rather than guessing.'),el('p',prerequisites()?'EVIDENCE READY / all required records inspected':'EVIDENCE MISSING / inspect manifest, clock log and repair notice','micro'),grid,el('h2','Selected order'),order,group('row',verify,clear),output];
}
function clockView(){
 const field=el('label','Signed correction in minutes','field'),input=el('input');input.id='correction';input.type='number';input.min='-60';input.max='60';input.step='1';input.value='0';input.disabled=!state.recovered||state.calibrated;field.append(input);
 const result=el('p',state.calibrated?'CALIBRATION VERIFIED / 00:04. Case closed.':state.recovered?'Enter the signed correction from the log. Positive adds minutes to the bench.':'Recover the spool first.','result');result.id='clock-result';result.setAttribute('role','status');
 const verify=button('Apply correction','calibrate',()=>{if(!state.recovered)return;const value=input.valueAsNumber;if(!Number.isInteger(value)||value!==5){result.textContent='Correction rejected. Compare 23:59 with 00:04 across midnight.';return;}state.calibrated=true;save();render(false,'clock-result');},'primary');verify.disabled=!state.recovered||state.calibrated;result.tabIndex=-1;
 return [heading('Clock calibration bench','The recovered record must agree with the original clock log.'),group('split',group('pane',el('h2','Reference'),el('p','00:04','clockface'),el('p','BENCH: '+(state.calibrated?'00:04':'23:59'),'clockface')),group('pane',el('h2','Calibration'),field,verify,result))];
}
function terminalView(){
 const out=el('pre',terminal.join('\n'));out.id='console-output';out.setAttribute('role','log');out.setAttribute('aria-label','Simulated console output');
 const form=el('form'),field=el('label','Simulated command','field'),input=el('input');input.id='command';input.maxLength=160;input.autocomplete='off';field.append(input);const submit=el('button','EXECUTE');submit.type='submit';form.append(field,submit);
 form.addEventListener('submit',event=>{event.preventDefault();const raw=input.value.trim();input.value='';if(!raw)return;const cmd=raw.toLowerCase();if(cmd==='clear')terminal=[];else{let answer;if(cmd==='help')answer='help | dir | type FILENAME | status | clear';else if(cmd==='dir')answer=files.map(f=>f[1]).join('\n');else if(cmd==='status')answer='LOCAL SIMULATION / '+(state.calibrated?'CASE CLOSED':'CASE OPEN');else if(cmd.startsWith('type ')){const f=files.find(x=>x[1].toLowerCase()===cmd.slice(5).trim());answer=f?f[3]:'No such virtual file.';}else answer='Unknown simulated command. Nothing executed.';terminal.push('A:\\> '+raw,answer);}
 terminal=terminal.slice(-80);out.textContent=terminal.join('\n');out.scrollTop=out.scrollHeight;});
 return [heading('Simulated console','A fixed command interpreter for the virtual archive. It never runs operating-system commands, reads your files or connects to a network.'),group('terminal',out,form)];
}
function noteView(){
 const label=el('label','Session scratchpad','field'),area=el('textarea');area.id='note';area.maxLength=20000;area.value=noteText;area.addEventListener('input',()=>{noteText=area.value;});label.append(area);
 const saveBtn=button('Download text','download-note',()=>{const a=el('a'),url=URL.createObjectURL(new Blob([noteText],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='workstation-003-note.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'primary');
 const clear=button('Clear scratchpad','clear-note',()=>{if(!confirm('Clear the session scratchpad?'))return;noteText='';area.value='';announce('Scratchpad cleared.');});
 return [heading('Scratchpad','Write temporary investigation notes. They remain in this tab while navigating, are not written to storage, and disappear when you reload. Download a copy if you want to keep it.'),group('pane',label,group('row',saveBtn,clear),el('p','Avoid entering sensitive information. Downloaded files are ordinary plaintext.','small'))];
}
const views={files:fileView,bbs:boardView,repair:repairView,clock:clockView,terminal:terminalView,notes:noteView};
function render(focus=false,restore=''){
 const hash=location.hash.slice(1),route=routes.includes(hash)?hash:'files';
 $('#window-title').textContent=captions[route][0];$('#window-foot').textContent=captions[route][1];$('#screen').replaceChildren(...views[route]());
 document.querySelectorAll('#apps a').forEach(a=>{if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});update();
 if(focus){$('#main').focus({preventScroll:true});window.scrollTo(0,0);}else if(restore)document.getElementById(restore)?.focus({preventScroll:true});
}
$('#reset').addEventListener('click',()=>{if(!confirm('Reset only workstation puzzle progress? Your scratchpad is separate.'))return;const next=initial();if(!persist(next)){announce('Reset failed. Saved progress may remain.');return;}state=next;sequence=[];feedback='';selected='readme';terminal=['NIGHT SHIFT SYSTEMS / V.003-B','Type help.'];render(false,'reset');announce('Workstation puzzle progress reset.');});
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();$('#main').focus();});
window.addEventListener('hashchange',()=>render(true));render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('../../sw.js').then(()=>navigator.serviceWorker.ready).then(async()=>{if(!navigator.serviceWorker.controller){await new Promise(resolve=>{const timer=setTimeout(resolve,8000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve();},{once:true});});}const response=await caches.match(new URL('desktop.js',location.href).href);$('#offline-status').textContent=response&&navigator.serviceWorker.controller?'OFFLINE CACHE READY':'ONLINE / CACHE UPDATE PENDING';}).catch(()=>{$('#offline-status').textContent='ONLINE / CACHE UNAVAILABLE';});
