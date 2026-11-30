/* Browser-based visual and interaction review of the isolated editorial concept. */
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/editorial');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='';const pending=new Map(),errors=[],badResponses=[],report=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Editorial check timed out');process.exitCode=1;},170000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  async function ready(expression){for(let n=0;n<140;n++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Timed out: '+expression+' / '+JSON.stringify(errors));}
  async function go(page='index.html?full-motion=1'){await c('Page.navigate',{url:'http://localhost:8080/mockups/editorial/'+page});await wait(120);await ready('!!window.NyalaEditorial?.ready');await wait(1500);}
  async function shot(name){const r=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));fs.writeFileSync(path.join(out,name+'.png.json'),JSON.stringify({origin:'Browser-rendered Nyala editorial mockup. Original Nyala assets; no reference website imagery.',source:'mockups/editorial/index.html',capturedAt:new Date().toISOString()},null,2));}
  async function scroll(selector){await evaluate('window.NyalaEditorial.scrollTo('+JSON.stringify(selector)+')');await wait(850);}
  await c('Page.enable');await c('Runtime.enable');await c('Network.enable');
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  if(process.argv.includes('--motion')){
    await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
    for(const system of ['no-preference','reduce']){
      await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:system}]});await go();
      assert.equal(await evaluate('window.NyalaMotion.lenis.options.respectReducedMotion'),false);
      assert.equal(await evaluate('window.NyalaMotion.lenis.options.smoothWheel'),true);
      await c('Input.dispatchMouseEvent',{type:'mouseWheel',x:1200,y:700,deltaY:500,deltaX:0});await wait(100);
      assert.equal(await evaluate('window.NyalaMotion.lenis.isScrolling'),'smooth','Explicit full motion overrides '+system);
      await evaluate('document.querySelector("[data-motion-toggle]").click()');
      assert.equal(await evaluate('window.NyalaMotion.lenis.options.smoothWheel'),false);
      assert.equal(await evaluate('window.NyalaMotion.lenis.isScrolling'),false);
      await evaluate('document.querySelector(".folio-header nav a").click()');await wait(50);
      assert.equal(await evaluate('window.NyalaMotion.lenis.isScrolling'),false,'Paused anchor jump is immediate');
      assert.ok(await evaluate('Math.abs(document.querySelector("#readings").getBoundingClientRect().top-88)<2'));
      await shot('motion-'+system+'-paused');
      await evaluate('document.querySelector("[data-motion-toggle]").click()');assert.equal(await evaluate('window.NyalaMotion.lenis.options.smoothWheel'),true);
      report.push({system,fullOverride:true,pauseStopsScroll:true,anchorImmediate:true,resume:true});
    }
    await go('index.html');assert.equal(await evaluate('window.NyalaMotion.lenis.options.smoothWheel'),false,'Plain URL respects system reduction');
    assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);const result={report,systemDefault:true,errors,badResponses};fs.writeFileSync(path.join(out,'motion-checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));return;
  }
  if(process.argv.includes('--edges')){
    for(const d of [{name:'small-phone',width:320,height:568,mobile:true},{name:'tablet',width:768,height:1024,mobile:true}]){
      await c('Emulation.setDeviceMetricsOverride',{...d,deviceScaleFactor:1});await c('Emulation.setTouchEmulationEnabled',{enabled:true});await go();
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
      assert.equal(await evaluate('(()=>{const r=document.querySelector(".folio-header nav").getBoundingClientRect();const b=document.querySelector(".folio-header .folio-brand").getBoundingClientRect();return r.left>=b.right&&r.right<=innerWidth;})()'),true,'Header fits '+d.name);
      await shot(d.name+'-top');
      await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      assert.equal(await evaluate('document.activeElement.classList.contains("folio-skip")'),true);
      await scroll('#readings');await shot(d.name+'-readings');
      assert.equal(await evaluate('document.querySelector(".specimen-cta").getBoundingClientRect().right<=innerWidth'),true);
      await evaluate('document.querySelector("[data-motion-toggle]").click()');await wait(350);
      assert.equal(await evaluate('[...document.getAnimations()].filter(a=>a.playState==="running"&&a.effect?.target.closest?.(".butterfly,.caterpillar")).length'),0);
      report.push({viewport:d.name,headerFits:true,keyboard:true,readingsFit:true,pause:true});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);const result={report,errors,badResponses};fs.writeFileSync(path.join(out,'edge-checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));return;
  }
  for(const d of [{name:'desktop',width:1440,height:900,mobile:false},{name:'mobile',width:390,height:844,mobile:true},{name:'wide',width:1920,height:913,mobile:false}]){
    await c('Emulation.setDeviceMetricsOverride',{...d,deviceScaleFactor:1});await c('Emulation.setTouchEmulationEnabled',{enabled:d.mobile});
    await go();assert.equal(await evaluate('window.NyalaEditorial.moving()'),true);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'No overflow '+d.name);
    await shot(d.name+'-top');
    await scroll('#introduction');await shot(d.name+'-intro');
    const time=await evaluate('document.querySelector("video").currentTime');await wait(350);assert.ok(await evaluate('document.querySelector("video").currentTime')>time,'Video visibly progresses');
    const bounds=await evaluate('(()=>{const r=document.querySelector("#intro-title").getBoundingClientRect();return {top:r.top+scrollY,height:r.height};})()');
    const position=bounds.top+Math.min(70,bounds.height*.2);
    await evaluate('window.NyalaMotion.lenis.scrollTo('+position+',{immediate:true})');await wait(100);const morph=await evaluate('document.querySelector("#intro-title").dataset.morph');
    await scroll('#readings');await shot(d.name+'-readings');
    await scroll('#reading-tarot');assert.equal(await evaluate('document.querySelector("video").paused'),true);
    await evaluate('window.NyalaMotion.lenis.scrollTo('+position+',{immediate:true})');await wait(150);assert.equal(await evaluate('document.querySelector("#intro-title").dataset.morph'),morph,'Scroll morph is reversible');
    await scroll('#readings');await evaluate('document.querySelector(".specimen-notes").open=true');assert.equal(await evaluate('document.querySelector(".specimen-notes").open'),true);await evaluate('document.querySelector(".specimen-notes").open=false');
    await scroll('#review-book');await ready('!document.querySelector(".book").matches(".is-closed,.is-opening")');await shot(d.name+'-reviews');
    const before=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await ready('document.querySelector(".book-count").textContent!=='+JSON.stringify(before));await evaluate('document.querySelector(".book-turn--back").click()');await ready('document.querySelector(".book-count").textContent==='+JSON.stringify(before));
    assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);
    await evaluate('document.querySelector("[data-motion-toggle]").click()');assert.equal(await evaluate('window.NyalaEditorial.moving()'),false);assert.equal(await evaluate('document.querySelector("#intro-title .morph-word").style.transform'),'');
    report.push({viewport:d.name,layout:true,morph:true,video:true,book:true,motionToggle:true});
  }
  await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await go('index.html');assert.equal(await evaluate('window.NyalaEditorial.moving()'),false);await scroll('#introduction');assert.equal(await evaluate('document.querySelector("video").paused'),true);assert.equal(await evaluate('document.querySelector(".morph-word").style.filter'),'');
  await go();await scroll('#readings');await evaluate('document.querySelector(".specimen-cta").click()');await ready('location.pathname.endsWith("/book.html")&&!!window.NyalaEditorial?.ready');await wait(650);await shot('mobile-book');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("full-motion")'),'1');assert.equal(await evaluate('document.querySelector("input[name=reading]:checked").value'),'tarot');await evaluate('document.querySelector(".step-next").click()');await wait(500);assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'about');
  await evaluate('document.querySelector(".book-compare").click()');await ready('location.pathname.endsWith("/index.html")&&!!window.NyalaEditorial?.ready');
  await go('contact.html?full-motion=1');await evaluate('document.querySelector("#contact button[type=submit]").click()');assert.equal(await evaluate('document.querySelectorAll("#contact [aria-invalid=true]").length'),3);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'mockups/editorial/source-manifest.json'),'utf8'));
  for(const [p,hash]of Object.entries(manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),hash,p+' production unchanged');
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  const result={report,reducedMotion:true,localBookingFlow:true,contactValidation:true,productionUnchanged:true,errors,badResponses};fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);console.error(JSON.stringify({errors,badResponses}));process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
