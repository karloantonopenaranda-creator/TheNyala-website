/* Render and exercise the three isolated UI/UX concepts with the locally installed Chromium. */
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'mockups','ui-ux','previews');
fs.mkdirSync(output,{recursive:true});
const chrome=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium_headless_shell-1208','chrome-headless-shell-win64','chrome-headless-shell.exe');
const browser=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let sequence=0,buffer='';
const pending=new Map(),errors=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))!==-1){const raw=buffer.slice(0,i);buffer=buffer.slice(i+1);if(!raw)continue;const message=JSON.parse(raw);if(message.id){const p=pending.get(message.id);if(p){pending.delete(message.id);message.error?p.reject(new Error(JSON.stringify(message.error))):p.resolve(message.result);}}else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.text+': '+(message.params.exceptionDetails.exception?.description||''));}});
function call(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});browser.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Capture timed out.');process.exitCode=1;},150000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(method,params)=>call(method,params,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  await c('Page.enable');await c('Runtime.enable');
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  let shouldCapture=false;
  async function screenshot(name,clip){
    if(!shouldCapture)return;
    const image=await c('Page.captureScreenshot',{format:'png',captureBeyondViewport:!!clip,...(clip?{clip}:{})});
    fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.data,'base64'));
  }
  const report=[];
  for(const concept of ['journal','desk','folio']) {
    for(const device of [{name:'desktop',width:1440,height:1000,mobile:false,capture:true},{name:'mobile',width:390,height:844,mobile:true,capture:true},{name:'small-phone',width:320,height:760,mobile:true},{name:'tablet',width:768,height:1024,mobile:true},{name:'small-desktop',width:1024,height:768,mobile:false},{name:'wide',width:1920,height:1080,mobile:false}]) {
      shouldCapture=!!device.capture;
      await c('Emulation.setDeviceMetricsOverride',{width:device.width,height:device.height,deviceScaleFactor:1,mobile:device.mobile});
      if(device.mobile)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});else await c('Emulation.setTouchEmulationEnabled',{enabled:false});
      await c('Page.navigate',{url:'http://localhost:8080/mockups/ui-ux/'+concept+'.html'});
      await sleep(250);
      for(let i=0;i<50;i++){if(await evaluate('!!document.querySelector(".reviews-section")'))break;await sleep(100);}
      await evaluate('document.fonts.ready');
      await evaluate('Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))');
      await sleep(300);
      const audit=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,heading:document.querySelectorAll('h1').length,brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash),overflow:[...document.querySelectorAll('h1,h2,h3,.framed-action,.need-choice')].filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2).map(e=>e.className||e.tagName)})`);
      assert.equal(audit.width,audit.scrollWidth,concept+' '+device.name+' horizontal overflow');
      assert.equal(audit.heading,1);assert.deepEqual(audit.brokenImages,[]);assert.deepEqual(audit.brokenAnchors,[]);assert.deepEqual(audit.overflow,[]);
      await screenshot(concept+'-'+device.name);
      const height=await evaluate('document.documentElement.scrollHeight');
      await screenshot(concept+'-'+device.name+'-full',{x:0,y:0,width:device.width,height,scale:1});
      await evaluate('document.getElementById("readings").scrollIntoView()');await sleep(150);
      await screenshot(concept+'-'+device.name+'-readings');
      await evaluate('document.getElementById("reviews").scrollIntoView()');await sleep(100);
      await screenshot(concept+'-'+device.name+'-reviews');
      await evaluate('document.querySelector(".open-book").click()');
      assert.equal(await evaluate('document.querySelector(".book-cover").getAttribute("aria-expanded")'),'true');
      assert.equal(await evaluate('document.getElementById("reviews-pages").hidden'),false);
      assert.equal(await evaluate('document.activeElement.classList.contains("close-book")'),true);
      await screenshot(concept+'-'+device.name+'-book-open');
      await evaluate('document.querySelector(".close-book").click()');
      assert.equal(await evaluate('document.querySelector(".book-cover").hidden'),false);
      if(concept==='desk') {
        for(const id of ['tarot','chart','combo']) {
          await evaluate(`document.querySelector('input[value="${id}"]').click()`);
          assert.equal(await evaluate('document.querySelector(".suggested-link").hash'),'#reading-'+id);
        }
      }
      if(concept==='folio') {
        await evaluate('document.querySelector(".folio-index a:last-child").click()');
        assert.equal(await evaluate('document.getElementById("reading-combo").open'),true);
      }
      const links=await evaluate('[...document.querySelectorAll("a")].filter(a=>a.pathname.endsWith("/book.html")&&a.search).map(a=>a.search)');
      assert.equal(new Set(links).size,3);
      report.push({concept,device:device.name,...audit,documentHeight:height});
    }
  }
  const gallery=[];
  for(const width of [1440,390,320]) {
    await c('Emulation.setDeviceMetricsOverride',{width,height:width===1440?1200:844,deviceScaleFactor:1,mobile:width<700});
    await c('Page.navigate',{url:'http://localhost:8080/mockups/ui-ux/index.html'});await sleep(300);
    await evaluate('document.fonts.ready');
    for(const device of ['desktop','mobile'])for(const view of ['','-readings','-reviews']) {
      await evaluate(`document.querySelector('input[name="device"][value="${device}"]').click();document.querySelector('input[name="view"][value="${view}"]').click();`);
      await evaluate('Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))');
      const result=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,images:[...document.images].map(i=>({loaded:i.complete&&i.naturalWidth>0,src:i.getAttribute('src')})),hashes:[...document.querySelectorAll('.preview')].map(a=>a.hash)})`);
      assert.equal(result.width,result.scrollWidth,'Gallery overflow at '+width);
      assert.equal(result.images.every(i=>i.loaded&&i.src.endsWith('${device}${view}.png'.replace('${device}',device).replace('${view}',view))),true);
      assert.equal(result.hashes.every(hash=>hash===({'':'','-readings':'#readings','-reviews':'#reviews'}[view])),true);
      gallery.push({width,device,view,overflow:false,imagesLoaded:true,sectionLinksCorrect:true});
    }
    await evaluate('document.querySelectorAll(".preview-controls input")[0].click();document.querySelectorAll(".preview-controls input")[2].click()');
    await evaluate('Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))');
    shouldCapture=width!==320;
    await screenshot(width===1440?'comparison':'comparison-mobile');
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,'checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),report,gallery,errors},null,2)+'\n');
  for(const file of fs.readdirSync(output).filter(f=>f.endsWith('.png'))) {
    const data=fs.readFileSync(path.join(output,file));
    const concept=file.replace(/\.png$/,'').split('-')[0];
    const metadata={origin:'Browser-rendered original TheNyala UI/UX mockup. Existing project artwork and Anaktoria font; no image model or third-party site assets.',source:concept==='comparison'?'mockups/ui-ux/index.html':'mockups/ui-ux/'+concept+'.html',width:data.readUInt32BE(16),height:data.readUInt32BE(20),capturedAt:new Date().toISOString()};
    fs.writeFileSync(path.join(output,file+'.json'),JSON.stringify(metadata,null,2)+'\n');
  }
  console.log(JSON.stringify({conceptViewportChecks:report.length,galleryViewChecks:gallery.length,checks:'layout, image loading, anchors, booking choices, reading guide, folio deep links, review controls, focus, gallery settings and links, runtime errors',errors},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
