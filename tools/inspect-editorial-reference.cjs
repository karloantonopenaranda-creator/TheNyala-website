/* Read-only browser captures for the requested Miranda-inspired Nyala mockup. */
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/editorial');
fs.mkdirSync(out,{recursive:true});
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let seq=0,buffer='';const pending=new Map();
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});browser.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Reference capture timed out');process.exitCode=1;},55000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>(await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value;
  await c('Page.enable');await c('Runtime.enable');
  await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  for(const [name,url] of [['reference','https://www.niccolomiranda.com/'],['incumbent','http://localhost:8080/?full-motion=1']]){
    const navigation=await c('Page.navigate',{url});
    await wait(name==='reference'?11000:3000);
    const state=await evaluate('({url:location.href,title:document.title,text:document.body.innerText.slice(0,1100),width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,animations:document.getAnimations().map(a=>({name:a.animationName,state:a.playState})),images:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length})');
    console.log(JSON.stringify({name,navigation,state}));
    const shot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(shot.data,'base64'));
    if(name==='reference'){
      await c('Input.dispatchMouseEvent',{type:'mouseWheel',x:1100,y:650,deltaX:0,deltaY:800});await wait(2200);
      const second=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'reference-scroll.png'),Buffer.from(second.data,'base64'));
      fs.writeFileSync(path.join(out,'reference-notes.json'),JSON.stringify({url,capturedAt:new Date().toISOString(),state},null,2));
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
