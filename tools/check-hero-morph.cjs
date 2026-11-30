/* Verify the landing text morphs out and back in with real scroll on desktop and phones. */
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups/motion/previews');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let sequence=0,buffer='';const pending=new Map(),errors=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});browser.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();process.exitCode=1;},110000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  async function ready(expression){for(let i=0;i<100;i++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Timed out: '+expression);}
  async function navigate(url,study=false){await c('Page.navigate',{url:'http://localhost:8080/'+url});await wait(150);await ready(study?'!!window.NyalaHeroMorph':'!!window.NyalaMotion');await evaluate('document.fonts.ready');await wait(150);}
  async function scroll(y){await evaluate('window.NyalaMotion.lenis.scrollTo('+Math.max(0,y)+',{immediate:true})');await wait(110);}
  const geometry=()=>evaluate('(()=>{return Object.fromEntries([".hero-copy",".hero h1",".hero-lede",".hero-act"].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),cs=getComputedStyle(e);return [s,{x:r.x,y:r.y+scrollY,width:r.width,height:r.height,font:cs.fontFamily,size:cs.fontSize,color:cs.color,text:e.textContent.replace(/\\s+/g," ").trim()}];}));})()');
  const state=()=>evaluate('(()=>{const copy=document.querySelector(".hero-copy"),h=copy.querySelector("h1"),w=copy.querySelector(".morph-word"),button=document.querySelector(".hero-act"),b=getComputedStyle(button);return {...window.NyalaHeroMorph.getState(),blur:getComputedStyle(h).filter,wordOpacity:+getComputedStyle(w).opacity,wordTransform:getComputedStyle(w).transform,button:{opacity:b.opacity,filter:b.filter,transform:b.transform},width:innerWidth,scrollWidth:document.documentElement.scrollWidth,scrollY};})()');
  async function screenshot(name){const r=await c('Page.captureScreenshot',{format:'png'});const file=path.join(out,name+'.png'),data=Buffer.from(r.data,'base64');fs.writeFileSync(file,data);fs.writeFileSync(file+'.json',JSON.stringify({origin:'Browser-rendered live scroll morph test on the original TheNyala landing UI.',source:'mockups/motion/morph.html?full-motion=1',width:data.readUInt32BE(16),height:data.readUInt32BE(20)},null,2)+'\n');}
  await c('Page.enable');await c('Runtime.enable');
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const results=[];
  for(const device of [{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true},{name:'short-phone',width:390,height:568,mobile:true}]){
    await c('Emulation.setDeviceMetricsOverride',{width:device.width,height:device.height,deviceScaleFactor:1,mobile:device.mobile});
    await c('Emulation.setTouchEmulationEnabled',{enabled:device.mobile,maxTouchPoints:1});
    await navigate('index.html');const original=await geometry();
    await navigate('mockups/motion/morph.html?full-motion=1',true);const actual=await geometry();
    for(const [selector,b] of Object.entries(original))for(const key of ['x','y','width','height'])assert.ok(Math.abs(b[key]-actual[selector][key])<=1.1,device.name+' '+selector+' '+key+': '+b[key]+' vs '+actual[selector][key]);
    for(const selector of Object.keys(original))for(const key of ['font','size','color','text'])assert.equal(actual[selector][key],original[selector][key]);
    const bounds=(await state()).bounds;
    const clearY=Math.max(0,(Math.max(0,bounds.enterEnd)+bounds.exitStart)/2);
    await scroll(clearY);const clear=await state();assert.ok(clear.amount<.001);assert.equal(clear.wordOpacity,1);assert.equal(clear.blur,'none');
    if(device.name!=='short-phone')await screenshot('morph-'+device.name+'-clear');
    const middleY=(bounds.exitStart+bounds.exitEnd)/2;
    await scroll(middleY);const middle=await state();assert.ok(middle.amount>.4&&middle.amount<.6);assert.ok(middle.wordOpacity<.6&&middle.wordOpacity>0);assert.match(middle.blur,/blur\(/);assert.notEqual(middle.wordTransform,'none');
    if(device.name!=='short-phone')await screenshot('morph-'+device.name+'-mid');
    await scroll(bounds.exitEnd+16);const outState=await state();assert.ok(outState.amount>.999);assert.equal(outState.wordOpacity,0);assert.equal(outState.button.opacity,'1');assert.equal(outState.button.filter,'none');
    await scroll(middleY);const returned=await state();assert.ok(Math.abs(returned.amount-middle.amount)<.01,'Reversing to the same scroll position must restore the same morph');
    await scroll(clearY);const rebuilt=await state();assert.equal(rebuilt.wordOpacity,1);assert.equal(rebuilt.blur,'none');
    assert.equal(rebuilt.width,rebuilt.scrollWidth);
    if(device.name==='short-phone'){
      await scroll(0);const before=await state();assert.ok(before.amount>.01,'Short screens start with text entering at the fold');await scroll(clearY);assert.ok((await state()).amount<before.amount,'Scrolling toward the text reforms it');
    }
    results.push({device:device.name,layoutMatchesOriginal:true,progressAtMid:middle.amount,reversible:true,clearOnReturn:true,buttonStable:true});
  }
  // Reduced motion stays a gentle fade unless the live test is explicitly requested.
  await navigate('mockups/motion/morph.html',true);const reducedBounds=(await state()).bounds;await scroll((reducedBounds.exitStart+reducedBounds.exitEnd)/2);const calm=await state();assert.equal(calm.fullMotion,false);assert.equal(calm.blur,'none');assert.equal(calm.wordTransform,'none');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'mockups/motion/source-manifest.json'),'utf8'));
  for(const [file,hash] of Object.entries(manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Original site changed: '+file);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'morph-checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),results,reducedMotion:true,originalSiteUnchanged:true,errors},null,2)+'\n');
  console.log(JSON.stringify({viewports:results.length,layoutMatchesOriginal:true,morphOutAndIn:true,reversible:true,buttonStable:true,reducedMotion:true,originalSiteUnchanged:true,errors},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
