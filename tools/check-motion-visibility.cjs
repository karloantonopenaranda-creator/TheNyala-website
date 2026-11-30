/* Regression: the animation viewer must show moving frames, including on a reduced-motion system. */
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups/motion/previews');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let n=0,buffer='';const pending=new Map(),errors=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++n;pending.set(id,{resolve,reject});browser.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();process.exitCode=1;},95000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const ready=async expression=>{for(let i=0;i<100;i++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Timed out: '+expression);};
  await c('Page.enable');await c('Runtime.enable');
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await c('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await c('Page.navigate',{url:'http://localhost:8080/mockups/motion/index.html?watch=1'});await wait(600);
  assert.equal(await evaluate('!!document.getElementById("motion-demo")'),true,'The full animation must be in the main preview, rather than hidden below the live iframe');
  const results=[];
  const snapshot=()=>evaluate('(()=>{const v=document.getElementById("motion-demo"),r=v.getBoundingClientRect();return {time:v.currentTime,paused:v.paused,width:v.videoWidth,height:v.videoHeight,top:r.top,bottom:r.bottom,viewport:innerHeight,visible:r.top>=0&&r.bottom<=innerHeight+2,overflow:document.documentElement.scrollWidth>innerWidth,source:v.currentSrc};})()');
  for(const profile of ['ink','depth','chapters']){
    if(profile!=='ink')await evaluate(`document.querySelector('[data-profile="${profile}"]').click()`);
    await ready('document.getElementById("motion-demo").readyState>=2&&!document.getElementById("motion-demo").paused');
    const before=await snapshot();await wait(850);const after=await snapshot();
    assert.ok(after.time>before.time+.35,'Animation frames must advance for '+profile);assert.equal(after.visible,true,'Whole animation player is visible');assert.equal(after.overflow,false);assert.equal(after.width,1280);
    results.push({profile,preference:'reduce',playing:true,fullyVisible:true,advanced:after.time-before.time});
  }
  await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(350);
  const phone=await snapshot();assert.equal(phone.visible,true);assert.equal(phone.overflow,false);
  let shot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'visible-player-phone.png'),Buffer.from(shot.data,'base64'));
  // Without a watch request, reduced motion gets an obvious manual play control.
  await c('Page.navigate',{url:'http://localhost:8080/mockups/motion/index.html'});await ready('document.getElementById("motion-demo")?.readyState>=1');
  assert.equal(await evaluate('document.getElementById("motion-demo").paused'),true);assert.equal(await evaluate('document.getElementById("play-recording").hidden'),false);
  await evaluate('document.getElementById("play-recording").click()');await ready('!document.getElementById("motion-demo").paused');await wait(700);
  assert.ok((await snapshot()).time>.2);results.push({manualPlay:true,reducedMotionRespected:true,phone:true});
  await evaluate('document.getElementById("interactive-mode").click()');await ready('document.getElementById("website-preview").contentWindow.NyalaMotionPreview?.ready');
  assert.equal(await evaluate('document.getElementById("website-preview").hidden'),false);assert.equal(await evaluate('document.getElementById("motion-demo").paused'),true);
  await evaluate('document.querySelector("[data-scene=readings]").click()');await wait(500);assert.equal(await evaluate('document.getElementById("website-preview").contentWindow.location.hash'),'#readings');
  await evaluate('document.getElementById("recording-mode").click()');await ready('!document.getElementById("motion-demo").paused');
  await c('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await evaluate('scrollTo(0,0)');await wait(300);
  shot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'visible-player-desktop.png'),Buffer.from(shot.data,'base64'));
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'visibility-checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),results,interactivePreview:true,errors},null,2)+'\n');
  for(const name of ['visible-player-desktop','visible-player-phone']){const file=path.join(out,name+'.png'),data=fs.readFileSync(file);fs.writeFileSync(file+'.json',JSON.stringify({origin:'Browser-rendered animation viewer showing the original TheNyala website recording.',source:'mockups/motion/index.html?watch=1',width:data.readUInt32BE(16),height:data.readUInt32BE(20)},null,2)+'\n');}
  console.log(JSON.stringify({visibleAnimation:true,profiles:3,desktop:true,phone:true,reducedMotion:true,manualPlay:true,interactivePreview:true,errors},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
