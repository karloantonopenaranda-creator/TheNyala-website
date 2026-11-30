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

 await size(1440,900);
 for(const page of ['', '?full-motion=1']){
 await navigate(page);await wait(3500);
 console.log(JSON.stringify(await evaluate('({url:location.href,reduced:matchMedia("(prefers-reduced-motion:reduce)").matches,allows:NyalaExperience.allowsMotion(),scripts:[...document.scripts].filter(s=>s.src).map(s=>s.src),title:document.title,book:document.querySelector(".book").className,panels:document.querySelectorAll(".paper-panel").length})')));
 await scroll('.guestbook');await wait(5500);await screenshot(page?'diagnostic-motion':'diagnostic-plain');
 console.log(JSON.stringify(await evaluate('({book:document.querySelector(".book").className,intro:document.querySelector(".book-page--left").innerText,oldIntro:!!document.querySelector(".book-status"),reviewCSS:[...document.styleSheets].map(s=>s.href).filter(Boolean)})')));
 }
 console.log({errors,badResponses});
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
