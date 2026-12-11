'use strict';
// Fictional archive; no external APIs, accounts or executable shell.
const KEY='psychkarma.blackarchive03.v1';
const records=[
 ['The clock with thirteen hands','CLOCKMAKER REPORT','The thirteenth hand is painted on the exhibition glass. No new hour was recorded.'],
 ['The empty ticket','STATION LEDGER','The last ticket was printed for a rehearsal. The railway had already closed.'],
 ['The missing spool','SIGNAL INVENTORY','The maintenance volunteer moved one spool from Cabinet B to the listening room at 23:59.'],
 ['A photograph of tomorrow','NEGATIVE INSPECTION','The date was handwritten on its sleeve. The picture shows yesterday’s repaired clock.'],
 ['The impossible receipt','WORKSHOP RECEIPT','The repair bench clock ran five minutes slow. The two timestamps use different clocks.'],
 ['An unlocked door','CARETAKER TESTIMONY','The building was an open workshop. Visitors were allowed to inspect the mechanism.']
];
const story={
 start:['The final committee','The archive offers three ways to handle its strange collection. What should survive the night?'],
 preserve:['Ending I / The Archivist','You preserve the flawed records alongside their corrections. Future visitors see how evidence changes a conclusion.'],
 repair:['Ending II / The Maker','You repair the clocks, document the error and leave a small instruction card. The city gains a useful machine.'],
 release:['Ending III / The Open Door','You open the workshop. The myth belongs in the story; the tools belong to anyone who wants to learn.']
};
const exhibits=[
 ['bbs','Bulletin Board','A fictional electronic noticeboard. Before modern social platforms, people built small communities around discussion, help files and ASCII art.'],
 ['disk','Floppy Cabinet','A fictional removable-media directory: README.TXT, SIGNAL.DAT, MAKE.BAS.'],
 ['dialup','Dial-up Line','Modems converted digital data into tones over telephone lines. The sound was a negotiation between machines.'],
 ['homepage','Handmade Homepages','A small personal web could contain handmade buttons, guestbooks and carefully curated links. No remote site or plug-in is loaded here.']
];
const tracks=[['Red Eclipse','../assets/overload/red-eclipse.mp3'],['Velvet Static','../assets/overload/velvet-static.mp3'],['The Last Train','../edition02/assets/last-train.mp3']];
const pages=[
 ['I / Arrival','The Operator enters the archive beneath a scarlet eclipse. A record stamped tomorrow lies beside an ordinary maintenance receipt.'],
 ['II / Contradiction','The clockmaker turns over the receipt. Two clocks disagree. The mystery is no longer grand, but the mechanism is interesting.'],
 ['III / Open door','The Operator files the correction and leaves the archive open. The next visitor inherits evidence, not a borrowed crown.']
];
const receipts=[['records','Archive reader'],['case','Evidence examiner'],['council','Council witness'],['museum','Museum visitor'],['radio','Record listener'],['cinema','Night Shift reader'],['workshop','Foundry maker']];
const initial=()=>({records:[],solved:false,endings:[],story:'start',exhibits:[],heard:false,pages:[],page:0,track:0,workshop:false});
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const unique=(x,allowed)=>Array.isArray(x)?[...new Set(x.filter(v=>allowed.includes(v)))]:[];
const index=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max?x:0;
function normalize(raw){
 const p=plain(raw)?raw:{},get=k=>Object.hasOwn(p,k)?p[k]:undefined,d=initial();
 d.records=unique(get('records'),[0,1,2,3,4,5]);d.solved=get('solved')===true&&d.records.length===6;
 d.endings=unique(get('endings'),['preserve','repair','release']);d.story=Object.hasOwn(story,get('story'))?get('story'):'start';
 d.exhibits=unique(get('exhibits'),exhibits.map(x=>x[0]));d.heard=get('heard')===true;
 d.pages=unique(get('pages'),[0,1,2]);d.page=index(get('page'),2);d.track=index(get('track'),2);d.workshop=get('workshop')===true;return d;
}
function backup(raw){
 if(!plain(raw)||!Object.hasOwn(raw,'format')||raw.format!==KEY||!Object.hasOwn(raw,'state')||!plain(raw.state))return null;
 const n=normalize(raw.state),s=raw.state;
 return Object.keys(s).length===Object.keys(n).length&&Object.keys(n).every(k=>Object.hasOwn(s,k)&&JSON.stringify(s[k])===JSON.stringify(n[k]))?n:null;
}
const $=s=>document.querySelector(s);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function box(cls,...nodes){const n=el('div',undefined,cls);n.append(...nodes);return n;}
function btn(text,id,fn,cls=''){const b=el('button',text,cls);b.type='button';b.id=id;b.addEventListener('click',fn);return b;}
function link(text,route,cls='btn'){const a=el('a',text,cls);a.href='#'+route;return a;}
function panel(title,...nodes){return box('panel',el('h2',title),...nodes);}
function head(n,title,desc){return box('heading',el('p','BLACK ARCHIVE / DEPARTMENT '+n,'eyebrow'),el('h1',title),el('p',desc,'lede'),el('div',undefined,'rule'));}
let state=initial(),audio=null,current='home',lines=['NODE 000 / ARCHIVE SIMULATION','Type help. No system commands are executed.'];
try{state=normalize(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{}
function notice(s){$('#notice').textContent=s;clearTimeout(notice.timer);notice.timer=setTimeout(()=>{$('#notice').textContent='';},5000);}
const earned=()=>[state.records.length===6,state.solved,state.endings.length>0,state.exhibits.length>=3,state.heard,state.pages.length===3,state.workshop];
function receipt(){ $('#receiptCount').textContent=String(earned().filter(Boolean).length).padStart(2,'0')+' / 07';}
function persist(s){try{const raw=JSON.stringify(s);localStorage.setItem(KEY,raw);return localStorage.getItem(KEY)===raw;}catch{return false;}}
function save(){receipt();if(!persist(state))notice('Local storage unavailable. Export progress before leaving.');}
function add(a,x){if(!a.includes(x))a.push(x);}
function act(id,fn){fn();save();render(false,id);}
function plate(caption){const f=el('figure',undefined,'plate'),i=el('img');i.src='archive.svg';i.alt='An engraved underground archive beneath a scarlet eclipse';i.width=900;i.height=520;f.append(i,el('figcaption',caption));return f;}
function home(){return [head('00','The Black Archive','An underground office for impossible machines, unreliable clocks and the things people forgot to finish.'),plate('PLATE 003 / FICTIONAL SECTIONAL DRAWING / RECORD OFFICE'),box('two',panel('A missing hour',el('p','Six recovered objects appear to contradict each other. Follow the documents, test the explanation, and leave with seven fictional visitor receipts.'),link('Begin investigation','records','btn primary')),panel('The index',el('p','Original fiction, retro-computing exhibits, a record player and a local workshop. No accounts or external scripts.'),box('actions',link('Open museum','museum'),link('Visitor passport','passport')))),el('p','Local progress is plaintext browser data. Do not enter secrets.','meta')];}
function recordView(){const grid=box('two');records.forEach(([title,kind,body],i)=>{const seen=state.records.includes(i),id='read-'+i;grid.append(box('dossier',box('folio',el('span','EXHIBIT 00'+(i+1)),el('span',seen?'READ':'UNOPENED','stamp')),el('h2',title),el('p',kind,'meta'),el('p',seen?body:'Document sealed. Inspect it to record the evidence.',seen?'doc':'sealed'),btn(seen?'Record inspected':'Open record',id,()=>act(id,()=>add(state.records,i)),seen?'':'primary')));});return [head('01','Restricted archive','Six original fictional documents. Inspect every exhibit before deciding what happened.'),el('p',state.records.length+' / 6 records examined','receipt'),grid,box('actions',link('Go to the case','case','btn primary'))];}
function caseView(){const log=el('ul',undefined,'evidence');records.forEach(([title],i)=>log.append(el('li','00'+(i+1)+' / '+title+' · '+(state.records.includes(i)?'inspected':'unread'))));const verdict=el('p',state.solved?'CASE CLOSED / Two clocks were unsynchronized. The evidence documents an ordinary repair error.':'Choose the explanation supported by all six documents.','notice-box');verdict.id='verdict';const options=box('actions');['A secret thirteenth hour','Two unsynchronized clocks','An undocumented railway conspiracy'].forEach((title,i)=>{const b=btn(title,'answer-'+i,()=>{if(state.records.length!==6)return;if(i!==1){verdict.textContent='Not supported. Revisit exhibits 001 and 005.';return;}act('verdict',()=>state.solved=true);},i===1?'primary':'');b.disabled=state.records.length<6||state.solved;options.append(b);});verdict.tabIndex=-1;return [head('02','The missing hour','Case 003 / Compare the evidence. The verdict is gated until all six exhibits are inspected.'),box('two',panel('Evidence docket',log,link('Inspect records','records')),panel('Finding',verdict,options)),el('p','Fictional reasoning exercise. No real investigation or institution is represented.','meta')];}
function council(){const [title,body]=story[state.story],h=el('h2',title);h.id='story-title';h.tabIndex=-1;const options=box('actions');if(state.story==='start'){for(const [id,label] of [['preserve','Preserve the record'],['repair','Repair the mechanism'],['release','Open the workshop']])options.append(btn(label,'choice-'+id,()=>act('story-title',()=>{state.story=id;add(state.endings,id);}), 'primary'));}else options.append(btn('Return to the committee','restart-story',()=>act('story-title',()=>state.story='start')));return [head('03','Council chamber','Three different endings. Choose what should survive the night.'),box('panel',el('p','TRANSCRIPT / NODE 000','eyebrow'),h,el('p',body,'quote'),options,el('p','Endings collected: '+state.endings.length+' / 3','meta'))];}
// A read-only, in-memory museum workstation. No filesystem, network, eval or user-code execution.
function retroDesktop(){
 const apps=[['disk','▤','File Cabinet'],['bbs','▦','Bulletin Board'],['modem','◉','Dial-up Lab'],['basic','>_','BASIC Demo'],['web','⌂','Homepages']];
 const files=[
  ['README.TXT','NODE 003 / VISITOR GUIDE','This is a simulated workstation. The cabinet contains only these fictional files. No disk or network access is available.'],
  ['CLOCK.LOG','WORKSHOP / CLOCK SERVICE','23:54 Bench clock checked.\n23:59 Exhibition clock checked.\nTwo clocks disagree by five minutes. Compare the records before accepting the story.'],
  ['SIGNAL.DAT','SIGNAL CABINET / 003','CHANNEL 01: CARRIER PRESENT\nCHANNEL 02: LOCAL LOOPBACK\nCHANNEL 03: NO REMOTE CONNECTION'],
  ['MAKE.BAS','CURATED BASIC LISTING','10 PRINT "MAKE THE THING"\n20 PRINT "TEST THE THING"\n30 PRINT "LEAVE INSTRUCTIONS"\n40 END'],
  ['GALLERY.NFO','MUSEUM / WORKSHOP COLLECTION','BBS notices, floppy disks, dial-up handshakes and handmade pages. This collection is a fictional museum, not a restored historical computer.']
 ];
 const posts=[
  ['003 / CLOCK REPAIR','From: CLOCKKEEPER','A five-minute discrepancy does not require a new theory of time. Check the other clock.'],
  ['004 / SHAREWARE NIGHT','From: WORKSHOP','Bring a small original utility. Include a README, sample input and honest limitations.'],
  ['005 / THE OLD WEB','From: INDEXER','Handmade pages, small communities and patient correspondence. A link is not an endorsement.']
 ];
 const sites=[
  ['home','NODE 003 HOME','Welcome to the imaginary Midnight District web ring. Choose a local page.'],
  ['makers','MAKER DIRECTORY','The Clockkeeper repairs mechanisms. The Indexer organizes records. The Operator leaves instructions.'],
  ['guestbook','GUESTBOOK / READ ONLY','Visitor 001: Keep the workshop open.\nVisitor 002: Evidence before mythology.\nVisitor 003: A small tool is still a tool.']
 ];
 let active='',minimized=false,connected=false,selectedFile=0,selectedPost=0,selectedSite=0,basicLines=['READY. Type HELP for the available demonstrations.'];
 const root=el('section',undefined,'retrodesk'),bar=box('retro-top',el('span','NODE 003 / WORKSTATION'),el('span','ARCHIVE OS 0.3','retro-version'));
 root.setAttribute('aria-labelledby','retro-label');
 const title=el('h2','Obsolete internet / Workstation','retro-caption');title.id='retro-label';
 const launchers=box('retro-launchers'),work=box('retro-work'),taskbar=box('retro-taskbar'),status=el('p','Local museum simulation. No network or disk access.','retro-status');
 status.setAttribute('role','status');
 function open(id){active=id;minimized=false;paint();document.getElementById('retro-window-title')?.focus({preventScroll:true});}
 for(const [id,icon,name] of apps){
  const b=btn(name,'desk-'+id,()=>open(id),'retro-launch');
  const glyph=el('span',icon,'retro-glyph');glyph.setAttribute('aria-hidden','true');b.prepend(glyph);launchers.append(b);
 }
 function textBlock(id,value){const pre=el('pre',value,'retro-text');pre.id=id;return pre;}
 function cabinet(){
  const label=el('label','Filter fictional files','retro-label'),search=el('input');search.type='search';search.maxLength=64;search.id='retro-search';label.append(search);
  const list=box('retro-list'),viewer=textBlock('retro-file-view','');
  const heading=el('h3','');heading.id='retro-file-title';
  function read(i){selectedFile=i;heading.textContent=files[i][0];viewer.textContent=files[i][1]+'\n\n'+files[i][2];for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id==='retro-file-'+i));}
  function filter(){list.replaceChildren();const q=search.value.trim().toLowerCase();let count=0;files.forEach((f,i)=>{if(!f[0].toLowerCase().includes(q))return;count++;const b=btn(f[0],'retro-file-'+i,()=>read(i),'retro-item');b.setAttribute('aria-pressed',String(i===selectedFile));list.append(b);});if(!count)list.append(el('p','No matching fictional files.','retro-muted'));}
  search.addEventListener('input',filter);filter();read(selectedFile);
  return box('retro-app',el('p','A:\\ARCHIVE / 5 READ-ONLY FILES','retro-small'),label,box('retro-split',list,box('retro-document',heading,viewer)));
 }
 function board(){
  const list=box('retro-list'),subject=el('h3',''),sender=el('p','','retro-small'),body=el('p','');body.id='retro-post-view';
  function read(i){selectedPost=i;subject.textContent=posts[i][0];sender.textContent=posts[i][1];body.textContent=posts[i][2];for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id==='retro-post-'+i));}
  posts.forEach((p,i)=>list.append(btn(p[0],'retro-post-'+i,()=>read(i),'retro-item')));read(selectedPost);
  return box('retro-app',el('p','MIDNIGHT BBS / OFFLINE BULLETINS / READ ONLY','retro-small'),box('retro-split',list,box('retro-document',subject,sender,body)));
 }
 function modem(){
  const indicator=el('p','','retro-small');indicator.id='retro-modem-status';indicator.setAttribute('role','status');
  const output=textBlock('retro-modem-log',''),toggle=btn('','retro-modem-toggle',()=>{connected=!connected;sync();},'retro-item');
  function sync(){indicator.textContent=connected?'VIRTUAL LINK ESTABLISHED / 33.6 kbps (fictional)':'VIRTUAL LINK OFFLINE';output.textContent=connected?'ATZ\nOK\nDIAL: VIRTUAL LOOPBACK\nCARRIER DETECTED\nCONNECT 33600\n\nNo network request was made.':'MODEM READY\nLocal demonstration only.';toggle.textContent=connected?'Disconnect simulation':'Run handshake';toggle.setAttribute('aria-pressed',String(connected));}
  sync();return box('retro-app',indicator,output,toggle,el('p','A deterministic illustration of the connection sequence. No real modem, phone number or external connection is used.','retro-muted'));
 }
 function basic(){
  const output=textBlock('retro-basic-output',basicLines.join('\n'));output.setAttribute('role','log');
  const form=el('form'),label=el('label','Demonstration command','retro-label'),input=el('input');input.id='retro-basic-command';input.maxLength=80;input.autocomplete='off';label.append(input);
  const run=el('button','Enter','retro-item');run.type='submit';form.append(label,run);form.className='retro-form';
  const commands={HELP:'HELP | LIST | RUN | CLEAR',LIST:files[3][2],RUN:'MAKE THE THING\nTEST THE THING\nLEAVE INSTRUCTIONS\nREADY.'};
  function execute(value){const cmd=value.trim().toUpperCase();if(!cmd)return;if(cmd==='CLEAR')basicLines=['READY.'];else basicLines.push('> '+value,Object.hasOwn(commands,cmd)?commands[cmd]:'Only the built-in demonstration commands are available. Nothing executed.');basicLines=basicLines.slice(-30);output.textContent=basicLines.join('\n');output.scrollTop=output.scrollHeight;}
  form.addEventListener('submit',e=>{e.preventDefault();execute(input.value);input.value='';});
  return box('retro-app',el('p','BASIC DEMONSTRATION / FIXED LISTING','retro-small'),output,form,box('retro-actions',btn('List program','retro-basic-list',()=>execute('LIST'),'retro-item'),btn('Run example','retro-basic-run',()=>execute('RUN'),'retro-item'),btn('Clear','retro-basic-clear',()=>execute('CLEAR'),'retro-item')),el('p','The program listing and output are curated text. Arbitrary BASIC, JavaScript and operating-system commands are never executed.','retro-muted'));
 }
 function homepage(){
  const address=el('p','','retro-address');address.id='retro-web-address';
  const heading=el('h3',''),body=el('p','');body.id='retro-web-content';const nav=box('retro-actions');
  function select(i){selectedSite=i;address.textContent='archive://'+sites[i][0];heading.textContent=sites[i][1];body.textContent=sites[i][2];for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id==='retro-site-'+i));}
  ['Home','Directory','Guestbook'].forEach((name,i)=>nav.append(btn(name,'retro-site-'+i,()=>select(i),'retro-item')));select(selectedSite);
  return box('retro-app',address,nav,box('retro-document retro-homepage',el('p','✦  THE HANDMADE WEB  ✦','retro-small'),heading,body,el('p','Local exhibits. No outside navigation.','retro-muted')));
 }
 const builders={disk:cabinet,bbs:board,modem,basic,web:homepage};
 function paint(){
  for(const b of launchers.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id==='desk-'+active&&!minimized));
  work.replaceChildren();taskbar.replaceChildren(el('span','■  ARCHIVE OS','retro-start'));
  if(!active||minimized){
   const splash=box('retro-splash',el('span','III','retro-mark'),el('h3',minimized?'Workstation paused':'A small computer in a large archive'),el('p',minimized?'Restore the running museum application from the taskbar.':'Open a cabinet, read a bulletin, simulate a modem handshake, run the curated BASIC listing or explore the handmade web.'));
   work.append(splash);
  }else{
   const name=apps.find(a=>a[0]===active)[2],h=el('h3',name,'retro-window-title');h.id='retro-window-title';h.tabIndex=-1;
   const mini=btn('Minimize','retro-minimize',()=>{minimized=true;paint();document.getElementById('retro-restore')?.focus();},'retro-chrome');
   const close=btn('Close','retro-close',()=>{const id=active;active='';minimized=false;paint();document.getElementById('desk-'+id)?.focus();},'retro-chrome');
   work.append(box('retro-window',box('retro-titlebar',h,box('retro-controls',mini,close)),builders[active]()));
  }
  if(active){const name=apps.find(a=>a[0]===active)[2];const b=btn(minimized?'Restore '+name:name,'retro-restore',()=>open(active),'retro-task');taskbar.append(b);}
  taskbar.append(el('span','LOCAL / 003','retro-clock'));
  status.textContent=active?(minimized?'Minimized: ':'Open: ')+apps.find(a=>a[0]===active)[2]+'. Local simulation.':'Local museum simulation. No network or disk access.';
 }
 root.append(title,bar,box('retro-workspace',launchers,work),taskbar,status);paint();return root;
}

function museum(){const grid=box('two');for(const [id,title,body] of exhibits){const seen=state.exhibits.includes(id);grid.append(box('dossier',el('p','MUSEUM / '+id.toUpperCase(),'eyebrow'),el('h2',title),el('p',seen?body:'Open the exhibit to inspect its archive label.'),btn(seen?'Exhibit opened':'Inspect exhibit','exhibit-'+id,()=>act('exhibit-'+id,()=>add(state.exhibits,id)))));}
 const out=el('pre',lines.join('\n'));out.id='console-output';out.setAttribute('role','log');const form=el('form'),label=el('label','SIMULATED COMMAND','field'),input=el('input');input.id='command';input.maxLength=160;input.autocomplete='off';label.append(input);const submit=el('button','EXEC');submit.type='submit';form.append(label,submit);form.addEventListener('submit',e=>{e.preventDefault();const raw=input.value.trim();input.value='';if(!raw)return;const cmd=raw.toLowerCase(),answers={help:'help | dir | status | clear',dir:'README.TXT\nCLOCK.LOG\nSIGNAL.DAT\nMAKE.BAS',status:'LOCAL SIMULATION / NO SHELL / NO NETWORK COMMANDS'};if(cmd==='clear')lines=[];else lines.push('NODE:~$ '+raw,Object.hasOwn(answers,cmd)?answers[cmd]:'Unknown simulated command. Nothing executed.');lines=lines.slice(-80);out.textContent=lines.join('\n');out.scrollTop=out.scrollHeight;});return [head('04','Obsolete internet','Explore the playable local workstation and four preserved retro-computing exhibits. Inspect three exhibits for the museum receipt.'),retroDesktop(),grid,el('div',undefined,'rule'),box('terminal',el('p','TERMINAL 003 / SIMULATION ONLY','eyebrow'),out,form)];}
function radio(){const list=box('tracks');tracks.forEach(([title],i)=>{const b=btn(title,'track-'+i,()=>act('track-'+i,()=>state.track=i));b.setAttribute('aria-pressed',String(i===state.track));list.append(b);});audio=el('audio');audio.id='recordPlayer';audio.controls=true;audio.preload='none';audio.src=tracks[state.track][1];audio.setAttribute('aria-label',tracks[state.track][0]);audio.addEventListener('playing',()=>{if(!state.heard){state.heard=true;save();notice('Listener receipt recorded.');}});const play=btn('Play / pause','play-track',()=>{if(audio.paused)audio.play().catch(()=>notice('Audio unavailable in this browser.'));else audio.pause();},'primary');const download=el('a','Download original track','btn');download.href=tracks[state.track][1];download.download='';return [head('05','Last Call Records','Three original tracks preserved from earlier editions. Audio starts only when you press play.'),box('two',panel(tracks[state.track][0],box('disc',el('span','003')),audio,box('actions',play,download)),panel('Catalogue',list,el('p','Archival music, not a newly recorded album.','meta')))];}
function cinema(){const i=state.page,h=el('h2',pages[i][0]);h.id='page-title';h.tabIndex=-1;const previous=btn('Previous page','previous-page',()=>act('page-title',()=>state.page=Math.max(0,i-1))),next=btn('Next page','next-page',()=>act('page-title',()=>state.page=Math.min(2,i+1)));previous.disabled=i===0;next.disabled=i===2;return [head('06','Night Shift Studio','An original three-part prose vignette with a recurring architectural engraving, not a fully illustrated new comic issue.'),box('panel vignette',el('p','ISSUE 03 / PAGE 0'+(i+1)+' / 03','folio'),h,plate('ARCHIVE SKETCHBOOK / PLATE 003'),el('p',pages[i][1],'quote'),box('actions',previous,btn(state.pages.includes(i)?'Page recorded':'Record this page','read-page',()=>act('read-page',()=>add(state.pages,i)),'primary'),next)),el('p','Pages recorded: '+state.pages.length+' / 3','receipt')];}
function workshop(){const label=el('label','TEXT OR JSON INPUT','field'),input=el('textarea');input.id='tool-input';input.maxLength=50000;input.value='{"node":0,"archive":"open"}';label.append(input);const out=el('pre','Ready.','result');out.id='tool-output';out.setAttribute('aria-live','polite');async function run(kind){try{const value=input.value;if(value.length>50000)throw Error('Input too large.');if(kind==='json')out.textContent=JSON.stringify(JSON.parse(value),null,2);else if(kind==='hash'){if(!crypto.subtle)throw Error('Use HTTPS or localhost.');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));out.textContent=Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}else out.textContent=[...value].length+' Unicode code points\n'+new TextEncoder().encode(value).length+' UTF-8 bytes';state.workshop=true;save();}catch(e){out.textContent='Error: '+e.message;}}return [head('07','Black Foundry','Real local text, JSON and hashing utilities. Input is not stored. Hashing is not encryption.'),box('panel',label,box('actions',btn('Format JSON','json',()=>run('json'),'primary'),btn('SHA-256','hash',()=>run('hash')),btn('Count text','count',()=>run('count'))),out)];}
function passport(){const flags=earned(),count=flags.filter(Boolean).length,grid=box('three'),progress=el('progress');progress.max=7;progress.value=count;progress.setAttribute('aria-label','Receipts collected');receipts.forEach(([route,title],i)=>grid.append(box('ticket'+(flags[i]?'':' locked'),el('p',flags[i]?'RECORDED':'AWAITING VISIT','stamp'),el('h3',title),link('Open department',route,''))));
 const upload=el('input');upload.type='file';upload.id='import-file';upload.accept='.json,application/json';upload.hidden=true;
 upload.addEventListener('change',async()=>{const f=upload.files?.[0];upload.value='';if(!f)return;if(f.size>100000){notice('Backup too large.');return;}try{const next=backup(JSON.parse(await f.text()));if(!next)throw Error('Invalid backup');if(!confirm('Replace only Black Archive progress?'))return;if(!persist(next)){notice('Restore failed. Existing data may remain.');return;}state=next;render(false,'restore');notice('Black Archive progress restored.');}catch{notice('Invalid Black Archive backup. Nothing replaced.');}});
 const exportBtn=btn('Export progress','export',()=>{const a=el('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,state},null,2)],{type:'application/json'}));a.href=url;a.download='psychkarma-black-archive03.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'primary');
 const reset=btn('Reset this edition','reset',()=>{if(!confirm('Reset only Black Archive progress?'))return;const next=initial();if(!persist(next)){notice('Reset failed. Existing data may remain.');return;}state=next;lines=['NODE 000 / ARCHIVE SIMULATION','Type help.'];render(false,'reset');notice('Edition 03 progress reset.');});
 return [head('08','Visitor passport','Seven fictional receipts. Progress is plaintext browser data, not secure storage or a professional credential.'),box('passport',el('strong',count+' / 7'),progress),grid,el('div',undefined,'rule'),panel(count===7?'Final transmission unlocked':'Final transmission sealed',el('p',count===7?'You preserved the record, tested the mechanism and left the workshop open. The city belongs to its makers.':'Complete an activity in each of the seven departments.','quote')),el('div',undefined,'rule'),panel('Local controls',el('p','Backups contain only this edition’s progress. Reset does not affect older editions.'),box('actions',exportBtn,btn('Restore progress','restore',()=>upload.click()),reset,upload))];}
const views={home,records:recordView,case:caseView,council,museum,radio,cinema,workshop,passport};
function render(focus=false,restore=''){const route=location.hash.slice(1);current=Object.hasOwn(views,route)?route:'home';if(audio){audio.pause();audio=null;}$('#screen').replaceChildren(...views[current]());document.querySelectorAll('#nav a').forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});receipt();if(focus){$('#main').focus({preventScroll:true});window.scrollTo(0,0);}else if(restore)document.getElementById(restore)?.focus({preventScroll:true});}
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus();});window.addEventListener('hashchange',()=>render(true));window.addEventListener('pagehide',()=>audio?.pause());render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('../sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('#offlineStatus').textContent='OFFLINE CACHE READY';}).catch(()=>{$('#offlineStatus').textContent='ONLINE MODE / CACHE UNAVAILABLE';});
