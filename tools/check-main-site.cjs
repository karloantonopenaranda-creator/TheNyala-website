/* Browser smoke test for the single active site. Requires tools/serve.ps1 on port 8080. */
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/main');
fs.mkdirSync(out,{recursive:true});
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='';const pending=new Map(),errors=[],badResponses=[],checks=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Main site check timed out');process.exitCode=1;},240000);
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
 const c=(method,params)=>call(method,params,sessionId);
 const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 async function ready(expression){for(let i=0;i<160;i++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Timed out: '+expression);}
 async function media(value){await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});}
 async function size(width,height){await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});await c('Emulation.setTouchEmulationEnabled',{enabled:width<600,maxTouchPoints:1});}
 async function navigate(page,main=true){await c('Page.navigate',{url:'http://localhost:8080/'+page});await wait(200);await ready(main?'!!window.NyalaScenes?.ready':'!!window.NyalaMotion?.livingCollage?.ready');await evaluate('document.fonts.ready');}
 async function scroll(selector,offset=-85){await evaluate('NyalaMotion.lenis.scrollTo(document.querySelector('+JSON.stringify(selector)+'),{immediate:true,offset:'+offset+'})');await wait(250);}
 async function screenshot(name){const r=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));}
 async function common(){assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'No horizontal overflow');assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[],'Images loaded');assert.deepEqual(await evaluate('[...document.querySelectorAll("script[src],link[rel=stylesheet],a[href]")].map(e=>e.src||e.href).filter(u=>/mockups|superpowers/.test(u))'),[],'No prototype dependencies');}
 await c('Page.enable');await c('Runtime.enable');await c('Network.enable');
 await c('Network.setCacheDisabled',{cacheDisabled:true});await media('no-preference');
 for(const [name,width,height] of [['desktop',1440,900],['phone',390,844]]){
  await size(width,height);await navigate('');
  await ready('!document.querySelector(".hero").classList.contains("paper-is-folding")');await wait(200);
  assert.equal(await evaluate('document.querySelectorAll(".topbar").length'),1,'Navigation retained');
  assert.equal(await evaluate('document.querySelectorAll(".journey-dock,.scene-dock").length'),0);
  assert.equal(await evaluate('document.querySelector(".hero-video").paused'),false);
  assert.equal(await evaluate('(()=>{const h=document.querySelector(".hero").getBoundingClientRect(),v=document.querySelector(".hero-video").getBoundingClientRect();return v.left<=h.left&&v.right>=h.right&&(innerWidth<=1000?v.height>300:v.top<=h.top&&v.bottom>=h.bottom)})()'),true,'Video fills its responsive artwork area');
  if(width>600){const transform=await evaluate('getComputedStyle(document.querySelector(".hero-video")).transform');for(const x of [150,1200]){await c('Input.dispatchMouseEvent',{type:'mouseMoved',x,y:200});await wait(100);assert.equal(await evaluate('getComputedStyle(document.querySelector(".hero-video")).transform'),transform);}}
  await screenshot(name+'-hero');
  await evaluate('NyalaMotion.lenis.scrollTo(innerHeight*.5,{immediate:true})');await wait(200);
  assert.ok(await evaluate('Number(getComputedStyle(document.querySelector(".hero-glyph")).opacity)<.95'),'Hero morphs away');
  await scroll('.hero',0);assert.equal(await evaluate('Number(getComputedStyle(document.querySelector(".hero-glyph")).opacity)'),1,'Hero reforms');
  await scroll(width>1100?'.readings':'.specimen--two .specimen-art',width>1100?-85:-200);
  await ready('NyalaScenes.timelines.some(i=>i.el!==document.querySelector(".hero"))');
  await ready('getComputedStyle(document.querySelector(".scene-stage")).visibility==="hidden"');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".plate-sheet")).clipPath'),'none');
  assert.equal(await evaluate('[...document.querySelectorAll(".specimens .specimen-art")].every(el=>getComputedStyle(el).opacity==="1")'),true);
  await screenshot(name+'-readings');await scroll('.guestbook');
  await ready('document.querySelectorAll(".book-butterfly").length>0');
  assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),width<600?12:18);
  await ready('!document.querySelector(".book").matches(".is-opening,.is-closed")');
  await ready('document.querySelectorAll(".book-butterfly").length===0');
  assert.equal(await evaluate('document.querySelectorAll(".journal-review .le-sample").length'),4,'Localhost shows labeled layout samples');
  assert.equal(await evaluate('document.querySelectorAll(".book-status,.book-link").length'),0,'Removed intro extras');
  assert.equal(await evaluate('Number(gsap.getProperty(document.querySelector(".book-shell"),"rotationY"))'),0);
  await screenshot(name+'-reviews');await common();checks.push(name+' motion and navigation');console.log('PASS '+checks.at(-1));
 }
 for(const [name,width,height] of [['desktop',1440,900],['phone',390,844],['small',320,740],['tablet',1024,768]]){
  await size(width,height);await media('reduce');await navigate('?preview&full-motion=0#reviews');
  await ready('!document.querySelector(".book").matches(".is-opening,.is-closed")');
  assert.equal(await evaluate('document.querySelectorAll(".journal-review .ledger-entry").length'),4);
  assert.equal(await evaluate('[...document.querySelectorAll(".journal-review")].every(p=>p.querySelectorAll(".ledger-entry").length===1&&p.querySelector(".le-sample"))'),true);
  if(width<=820){await evaluate('document.querySelector(".book-turn--next").click()');await wait(800);}
  const quote='[...document.querySelectorAll(".journal-review .le-text")].find(el=>!el.closest("[inert]"))';
  assert.equal(await evaluate('(()=>{const q='+quote+';const f=q.parentElement.querySelector(".review-page-signature"),p=q.closest(".book-page"),r=f.getBoundingClientRect(),b=p.getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom&&getComputedStyle(f).borderTopWidth==="0px"})()'),true,'Attribution stays inside leaf without divider');
  const overflows=await evaluate('('+quote+').scrollHeight>('+quote+').clientHeight');
  if(width!==1024)assert.ok(overflows,'Long text scrolls on constrained leaves');
  const count=await evaluate('document.querySelector(".book-count").textContent');
  await evaluate('('+quote+').click();('+quote+').focus();('+quote+').scrollTop=80');
  assert.equal(await evaluate('document.querySelector(".book-count").textContent'),count,'Reading text does not turn leaf');
  if(overflows)assert.ok(await evaluate('('+quote+').scrollTop')>0);await screenshot(name+'-long-reflection');
  await evaluate('document.querySelector(".book-turn--next").click()');await ready('document.querySelector(".book-count").textContent!=='+JSON.stringify(count));await wait(700);
  await evaluate('document.querySelector(".book-turn--back").click()');await ready('document.querySelector(".book-count").textContent==='+JSON.stringify(count));
  await common();checks.push(name+' reflection pages');console.log('PASS '+checks.at(-1));
 }
 await size(1440,900);await media('reduce');await navigate('?full-motion=0&preview=0');await wait(900);
 assert.equal(await evaluate('document.querySelectorAll(".journal-review").length'),0,'Public-style visit has no sample reviews');
 assert.equal(await evaluate('document.querySelector(".hero-video").paused'),false,'Latest requested reduced-motion hero playback retained');
 assert.equal(await evaluate('NyalaExperience.allowsMotion()'),false);assert.equal(await evaluate('document.querySelectorAll(".paper-panel").length'),0);
 await media('no-preference');await scroll('.guestbook');await ready('document.querySelectorAll(".book-butterfly").length>0');await media('reduce');await wait(150);
 assert.equal(await evaluate('document.querySelector(".book").matches(".is-opening,.is-closed")'),false,'Preference change finishes interrupted opening');
 assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),0);checks.push('reduced motion and interrupted opening');
 for(const width of [1440,390]){
  await size(width,width===390?844:900);
  for(const reading of ['tarot','chart','combo']){await navigate('book.html?reading='+reading,false);await wait(450);assert.equal(await evaluate('document.querySelector("input[name=reading]:checked").value'),reading);await evaluate('document.querySelector(".step-next").click()');await wait(250);assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'about');await common();}
  await navigate('contact.html',false);await wait(450);await evaluate('document.querySelector("#contact button[type=submit]").click()');assert.equal(await evaluate('document.querySelectorAll("#contact [aria-invalid=true]").length'),3);await common();
 }
 checks.push('intake choices and contact validation on desktop and phone');
 const archived=JSON.parse(fs.readFileSync(path.join(root,'_archive/local-consolidation-2026-12-01/metadata-before.json'),'utf8'));
 for(const file of ['index.html','book.html','contact.html']){const meta=s=>(s.match(/<title>[\s\S]*?<\/title>|<meta[^>]+>|<link rel="canonical"[^>]+>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g)||[]);assert.deepEqual(meta(fs.readFileSync(path.join(root,file),'utf8')),archived[file]);}
 checks.push('search and sharing metadata preserved');
 if(process.argv.includes('--redirects')){
  for(const [old,target,query,hash] of [['mockups/paper-theatre/home.html?full-motion=1&mode=tour','/index.html','full-motion=1',''],['mockups/paper-theatre/book.html?reading=combo','/book.html','reading=combo',''],['mockups/paper-theatre/review-pages.html','/index.html','preview=1','#reviews'],['mockups/motion/home.html','/index.html','',''],['mockups/celestial/contact.html','/contact.html','',''],['mockups/book-covers.html','/index.html','','#reviews']]){
   await navigate(old,target==='/index.html');assert.equal(await evaluate('location.pathname'),target);
   const expected=new URLSearchParams(query);if(target==='/index.html')for(const key of ['full-motion','preview'])if(!expected.has(key))expected.set(key,'1');
   const actual=new URLSearchParams(await evaluate('location.search'));actual.sort();expected.sort();assert.equal(actual.toString(),expected.toString());
   assert.equal(await evaluate('location.hash'),hash);await common();
  }checks.push('old entrypoints redirect to main site');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),checks,errors,badResponses},null,2)+'\n');
 console.log(JSON.stringify({checks,errors,badResponses},null,2));
})().catch(e=>{console.error(e);console.error({errors,badResponses});process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
