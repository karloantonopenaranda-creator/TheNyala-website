/* Verify the selected motion on the real website, against its captured pre-change layout. */
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/living-collage');fs.mkdirSync(out,{recursive:true});
const baselineOnly=process.argv.includes('--baseline');
const navigationOnly=process.argv.includes('--navigation');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='';const pending=new Map(),errors=[],badResponses=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Living collage check timed out');process.exitCode=1;},170000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  async function ready(expression){for(let n=0;n<110;n++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Timed out: '+expression);}
  async function navigate(url){await c('Page.navigate',{url:'http://localhost:8080/'+url});await wait(150);await ready(baselineOnly?'!!window.NyalaMotion':'!!window.NyalaMotion?.livingCollage?.ready');await evaluate('document.fonts.ready');await wait(baselineOnly?250:1050);}
  async function media(value){await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});}
  async function size(device){await c('Emulation.setDeviceMetricsOverride',{width:device.width,height:device.height,deviceScaleFactor:1,mobile:device.mobile});await c('Emulation.setTouchEmulationEnabled',{enabled:device.mobile,maxTouchPoints:1});}
  async function scrollTo(selector){await evaluate('window.NyalaMotion.lenis.scrollTo(document.querySelector('+JSON.stringify(selector)+'),{immediate:true,offset:-85})');await wait(1100);}
  const geometry=()=>evaluate('(()=>{const selectors=[".hero",".hero-copy",".hero h1",".hero-lede",".hero-act",".readings",".plate-sheet",".specimen-name",".guestbook",".book",".intake-intro",".progress",".sheet",".step:not([hidden])",".contact-form"];return Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s);if(!e)return [s,null];const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,{x:r.x,y:r.y+scrollY,width:r.width,height:r.height,font:c.fontFamily,size:c.fontSize,color:c.color,text:e.textContent.replace(/\\s+/g," ").trim()}];}));})()');
  async function screenshot(name){const r=await c('Page.captureScreenshot',{format:'png'}),data=Buffer.from(r.data,'base64'),file=path.join(out,name+'.png');fs.writeFileSync(file,data);fs.writeFileSync(file+'.json',JSON.stringify({origin:'Browser-rendered production TheNyala website with selected Living Collage motion.',source:'index.html / book.html / contact.html',width:data.readUInt32BE(16),height:data.readUInt32BE(20)},null,2)+'\n');}
  await c('Page.enable');await c('Runtime.enable');await c('Network.enable');
  const devices=[{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true}];
  if(baselineOnly){
    const baseline={};await media('reduce');
    for(const device of devices){await size(device);baseline[device.name]={};for(const page of ['index','book','contact']){await navigate(page+'.html'+(page==='book'?'?reading=tarot':''));baseline[device.name][page]=await geometry();}}
    fs.writeFileSync(path.join(out,'before.json'),JSON.stringify(baseline,null,2)+'\n');console.log('Captured original layout, typography, colors and copy for six page/viewports.');return;
  }
  const baseline=JSON.parse(fs.readFileSync(path.join(out,'before.json'),'utf8')),report=[];
  if(!navigationOnly)for(const device of devices){
    await size(device);
    for(const setting of [{name:'normal',media:'no-preference',force:false},{name:'reduced',media:'reduce',force:false},{name:'explicit',media:'reduce',force:true}]){
      await media(setting.media);
      for(const page of ['index','book','contact']){
        const params=new URLSearchParams();if(page==='book')params.set('reading','tarot');if(setting.force)params.set('full-motion','1');
        await navigate(page+'.html'+(params.size?'?'+params:''));
        const current=await geometry(),previous=baseline[device.name][page];
        for(const [selector,b] of Object.entries(previous)){const a=current[selector];assert.equal(!!a,!!b,selector);if(!a)continue;for(const key of ['x','y','width','height'])assert.ok(Math.abs(a[key]-b[key])<=1.1,`${device.name} ${setting.name} ${page} ${selector} ${key}: ${a[key]} vs ${b[key]}`);for(const key of ['font','size','color','text'])assert.equal(a[key],b[key],page+' '+selector+' '+key);}
        assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
        assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);
        const moving=setting.name!=='reduced';assert.equal(await evaluate('window.NyalaMotion.livingCollage.allowsMotion()'),moving);
        if(setting.name==='normal')await screenshot(device.name+'-'+page);
        if(page==='index'){
          if(moving){assert.ok(+(await evaluate('gsap.getProperty(document.querySelector(".hero-video"),"scaleX")'))>1);}
          else{assert.equal(await evaluate('document.querySelector(".hero-video").style.transform'),'');assert.equal(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'),true);}
          if(!device.mobile&&moving){
            const h=await evaluate('document.querySelector(".hero h1").getBoundingClientRect().x');
            const transform=await evaluate('getComputedStyle(document.querySelector(".hero-video")).transform');
            const time=await evaluate('document.querySelector(".hero-video").currentTime');
            for(const fraction of [.2,.8]){
              await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:device.width*fraction,y:device.height*fraction});await wait(450);
              assert.equal(await evaluate('getComputedStyle(document.querySelector(".hero-video")).transform'),transform,'Pointer must not move the landing video');
            }
            assert.ok(await evaluate('document.querySelector(".hero-video").currentTime')>time,'Video keeps playing independently of pointer movement');
            assert.equal(await evaluate('document.querySelector(".hero h1").getBoundingClientRect().x'),h);
            assert.equal(await evaluate('(()=>{const h=document.querySelector(".hero").getBoundingClientRect(),v=document.querySelector(".hero-video").getBoundingClientRect();return v.left<=h.left&&v.right>=h.right&&v.top<=h.top&&v.bottom>=h.bottom;})()'),true,'Hero media must cover every edge');
          }
          await scrollTo('.readings');assert.ok(await evaluate('document.querySelectorAll("video:not([data-ignore])").length>0'));
          assert.ok((await evaluate('[...document.querySelectorAll("video")].filter(v=>!v.paused).length'))<=1,'At most one background video plays');
          if(setting.name==='normal')await screenshot(device.name+'-readings');
          await scrollTo('.guestbook');await ready('!document.querySelector(".book").matches(".is-opening,.is-closed")');
          const before=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await ready('document.querySelector(".book-count").textContent!=='+JSON.stringify(before));
          await evaluate('document.querySelector(".book-turn--back").click()');await ready('document.querySelector(".book-count").textContent==='+JSON.stringify(before));
          if(!device.mobile&&moving){const point=await evaluate('(()=>{const r=document.querySelector(".book-shell").getBoundingClientRect();return {x:r.left+r.width*.7,y:r.top+r.height*.3};})()');await c('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await wait(450);assert.notEqual(+(await evaluate('gsap.getProperty(document.querySelector(".book-shell"),"rotationY")')),0);await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});await wait(650);}
          if(setting.name==='normal')await screenshot(device.name+'-reviews');
          assert.equal(await evaluate('document.querySelector(".specimen .hero-cta").search.includes("full-motion=1")'),setting.force);
        }
        if(page==='book'){
          assert.equal(await evaluate('document.querySelector("input[name=reading]:checked").value'),'tarot');await evaluate('document.querySelector(".step-next").click()');await wait(450);assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'about');
          await evaluate('document.querySelector("input[name=name]").focus()');await c('Input.insertText',{text:'Preview visitor'});assert.equal(await evaluate('document.querySelector("input[name=name]").value'),'Preview visitor');
          await evaluate('document.querySelector(".step-back").click()');await wait(400);assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'reading');
        }
        if(page==='contact'){await evaluate('document.querySelector("#contact button[type=submit]").click()');assert.equal(await evaluate('document.querySelectorAll("#contact [aria-invalid=true]").length'),3);}
        report.push({device:device.name,page,setting:setting.name,layout:'unchanged',controls:'passed'});
      }
    }
  }
  // Preference changes clean up active art transforms without reloading the page.
  await size(devices[0]);await media('no-preference');await navigate('index.html');await media('reduce');await wait(350);
  assert.equal(await evaluate('document.querySelector(".hero-video").style.transform'),'');
  assert.equal(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'),true);
  // Exercise the real page handoff, its paper fade and the explicit-motion URL continuity.
  await media('no-preference');await navigate('index.html?full-motion=1');await scrollTo('.readings');
  await evaluate('document.querySelector(".specimen .hero-cta").click()');await wait(160);
  assert.equal(await evaluate('document.documentElement.classList.contains("is-leaving")'),true);
  assert.match(await evaluate('getComputedStyle(document.body,"::after").backgroundImage'),/paper\.webp/);
  await ready('location.pathname.endsWith("/book.html")&&!!window.NyalaMotion?.livingCollage?.ready');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("full-motion")'),'1');
  assert.equal(await evaluate('document.querySelector("input[name=reading]:checked").value'),'tarot');
  await evaluate('document.querySelector(".book-compare").click()');
  await ready('location.pathname.endsWith("/index.html")&&!!window.NyalaMotion?.livingCollage?.ready');
  assert.equal(await evaluate('location.hash'),'#readings');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("full-motion")'),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  fs.writeFileSync(path.join(out,navigationOnly?'navigation-checks.json':'checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),report,preferenceChange:true,pageNavigation:true,errors,badResponses},null,2)+'\n');
  console.log(JSON.stringify({pageViewportChecks:report.length,...(!navigationOnly?{layoutUnchanged:true,heroPointerStable:true,heroPlayback:true,heroEdgesCovered:true,bookControls:true,intakeAndContact:true,reducedMotion:true}:{}),pageNavigation:true,explicitDemo:true,preferenceChange:true,errors,badResponses},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
