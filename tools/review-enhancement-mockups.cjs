/* Browser review and actual motion recordings for the three unapproved studies. */
const {spawn,spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'mockups/enhancements'),out=path.join(folder,'previews');fs.mkdirSync(out,{recursive:true});
const record=process.argv.includes('--record'),galleryOnly=process.argv.includes('--gallery');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='',recorder=null,sessionId;const pending=new Map(),errors=[],badResponses=[];
const call=(method,params={},session=sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(session?{sessionId:session}:{})})+'\0');});
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);else if(m.method==='Page.screencastFrame'){call('Page.screencastFrameAck',{sessionId:m.params.sessionId}).catch(()=>{});if(recorder){const name='frame-'+String(recorder.frames.length).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(recorder.dir,name),Buffer.from(m.params.data,'base64'));recorder.frames.push({name,time:m.params.metadata.timestamp||Date.now()/1000});}}}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Preview review timed out');process.exitCode=1;},240000);
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'},null);({sessionId}=await call('Target.attachToTarget',{targetId,flatten:true},null));
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 async function ready(expression){for(let n=0;n<100;n++){try{if(await evaluate(expression))return;}catch{}await wait(100);}throw new Error('Not ready: '+expression);}
 async function go(url,preview=true){await call('Page.navigate',{url:'http://localhost:8080/'+url});await wait(100);await ready(preview?'!!window.NyalaStudy?.ready&&!!window.NyalaMotion?.livingCollage?.ready':'!!window.NyalaMotion?.livingCollage?.ready');await evaluate('document.fonts.ready');await wait(450);}
 const size=(width,height,mobile=false)=>Promise.all([call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile}),call('Emulation.setTouchEmulationEnabled',{enabled:mobile})]);
 const media=value=>call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
 async function shot(name){const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));}
 const geometry=()=>evaluate('(()=>{const names=[".hero",".hero h1",".hero-lede",".plate-sheet",".plate-head",".specimen-name",".intake-intro",".progress",".sheet",".step:not([hidden])",".contact-form"];return Object.fromEntries(names.map(s=>{const e=document.querySelector(s);if(!e)return [s,null];const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,{x:r.x,y:r.y+scrollY,width:r.width,height:r.height,font:c.fontFamily,size:c.fontSize,text:e.textContent.replace(/\\s+/g," ").trim()}]}));})()');
 const profiles=['ink','paper','ritual'],report=[];
 if(record){
  await size(1440,900);await media('reduce');
  for(const profile of profiles){
   await go('mockups/enhancements/home.html?study='+profile+'&full-motion=1&capture=1');await wait(300);
   const dir=path.join(folder,'.capture',profile);fs.mkdirSync(dir,{recursive:true});recorder={dir,frames:[]};await call('Page.startScreencast',{format:'jpeg',quality:84,maxWidth:1280,maxHeight:800,everyNthFrame:1});
   await evaluate('NyalaStudy.replay()');await wait(2000);await evaluate('NyalaStudy.go("readings")');await wait(3400);
   await shot(profile+'-readings');const poster=await call('Page.captureScreenshot',{format:'jpeg',quality:88});fs.writeFileSync(path.join(out,profile+'.jpg'),Buffer.from(poster.data,'base64'));
   await evaluate('NyalaStudy.go("reviews")');await wait(4600);await evaluate('document.querySelector(".book-turn--next").click()');await wait(900);
   await evaluate('NyalaStudy.go("intake")');await wait(250);await ready('NyalaStudy?.page==="book.html"&&NyalaMotion.livingCollage.ready');await wait(1100);await evaluate('document.querySelector(".step-next").click()');await wait(1200);
   await evaluate('NyalaStudy.go("contact")');await wait(250);await ready('NyalaStudy?.page==="contact.html"&&NyalaMotion.livingCollage.ready');await wait(1200);
   await call('Page.stopScreencast');const capture=recorder;recorder=null;assert.ok(capture.frames.length>50,'Enough browser frames');
   const list=['ffconcat version 1.0'];for(let i=0;i<capture.frames.length;i++){const frame=capture.frames[i],next=capture.frames[i+1];list.push("file '"+frame.name+"'",'duration '+(next?Math.max(.001,next.time-frame.time):.034).toFixed(6));}list.push("file '"+capture.frames.at(-1).name+"'");fs.writeFileSync(path.join(dir,'frames.ffconcat'),list.join('\n')+'\n');
   const ffmpeg=path.join(process.env.LOCALAPPDATA,'Microsoft/WinGet/Links/ffmpeg.exe'),video=path.join(out,profile+'.mp4');
   const encoded=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',path.join(dir,'frames.ffconcat'),'-vf','fps=30,scale=1280:-2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-movflags','+faststart','-an',video],{windowsHide:true,encoding:'utf8'});if(encoded.status!==0)throw new Error(encoded.stderr||String(encoded.error));
   const item={profile,frames:capture.frames.length,duration:capture.frames.at(-1).time-capture.frames[0].time,origin:'Actual browser walkthrough of isolated Nyala asset/motion study.',source:'mockups/enhancements/home.html?study='+profile+'&full-motion=1',encodedFps:30};fs.writeFileSync(video+'.json',JSON.stringify(item,null,2));report.push(item);console.log('Recorded '+profile+' ('+item.duration.toFixed(1)+' seconds).');
  }
 }else if(galleryOnly){
  await media('reduce');
  for(const device of [{name:'desktop',width:1440,height:1000,mobile:false},{name:'phone',width:390,height:844,mobile:true}]){
   await size(device.width,device.height,device.mobile);await call('Page.navigate',{url:'http://localhost:8080/mockups/enhancements/index.html'});await ready('document.querySelector("video")?.readyState>=2');await evaluate('document.fonts.ready');
   for(const profile of profiles){await evaluate('document.querySelector("[data-study='+profile+']").click()');await ready('document.querySelector("video").readyState>=2');await wait(500);const before=await evaluate('document.querySelector("video").currentTime');await wait(500);assert.ok(await evaluate('document.querySelector("video").currentTime')>before,'Visible recording plays');assert.ok(await evaluate('document.querySelector("#live-link").href.includes("study='+profile+'")'));}
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);await shot('gallery-'+device.name);report.push({device:device.name,threeRecordingsPlay:true,links:true,noOverflow:true});
  }
 }else{
  for(const device of [{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true}]){
   await size(device.width,device.height,device.mobile);await media('reduce');const baseline={};
   for(const page of ['index','book','contact']){await go(page+'.html'+(page==='book'?'?reading=tarot':''),false);baseline[page]=await geometry();}
   for(const profile of profiles){
    for(const page of ['home','book','contact']){
     await go('mockups/enhancements/'+page+'.html?study='+profile+(page==='book'?'&reading=tarot':''));const actual=await geometry(),original=baseline[page==='home'?'index':page];
     for(const [selector,b] of Object.entries(original)){const a=actual[selector];assert.equal(!!a,!!b);if(!b)continue;for(const key of ['x','y','width','height'])assert.ok(Math.abs(a[key]-b[key])<=1.2,profile+' '+device.name+' '+page+' '+selector+' '+key+': '+a[key]+' vs '+b[key]);for(const key of ['font','size','text'])assert.equal(a[key],b[key]);}
     assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);assert.equal(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'),true);
     if(page==='home'){assert.equal(await evaluate('document.querySelectorAll(".study-art-detail").length'),3);assert.ok(await evaluate('document.querySelector(".specimen-cta").href.includes("study='+profile+'")'));}
     if(page==='book'){await evaluate('document.querySelector(".step-next").click()');await wait(450);assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'about');await evaluate('document.querySelector("input[name=name]").focus()');await call('Input.insertText',{text:'Preview visitor'});assert.equal(await evaluate('document.querySelector("input[name=name]").value'),'Preview visitor');}
     if(page==='contact'){await evaluate('document.querySelector(".step-send").click()');assert.equal(await evaluate('document.querySelectorAll("[aria-invalid=true]").length'),3);}
     report.push({device:device.name,profile,page,layoutPreserved:true,controls:true,reducedMotion:true});
    }
    await go('mockups/enhancements/home.html?study='+profile+'&full-motion=1');await wait(700);assert.equal(await evaluate('document.querySelector(".hero-video").paused'),false);await shot(device.name+'-'+profile+'-hero');await evaluate('NyalaStudy.go("readings")');await wait(1700);await shot(device.name+'-'+profile+'-readings');
    await evaluate('document.querySelector("[data-action=pause]").click()');await wait(200);assert.equal(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'),true);assert.equal(await evaluate('NyalaStudy.loops.every(i=>!i.loop||i.loop.paused())'),true);await evaluate('document.querySelector("[data-action=pause]").click()');
    await evaluate('NyalaStudy.go("reviews")');await ready('!document.querySelector(".book").matches(".is-opening,.is-closed")');const count=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await ready('document.querySelector(".book-count").textContent!=='+JSON.stringify(count));
   }
  }
 }
 const manifest=JSON.parse(fs.readFileSync(path.join(folder,'source-manifest.json'),'utf8'));for(const [file,hash] of Object.entries(manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Production unchanged: '+file);
 assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);fs.writeFileSync(path.join(out,record?'recordings.json':galleryOnly?'gallery-checks.json':'checks.json'),JSON.stringify({report,productionUnchanged:true,errors,badResponses},null,2));console.log(JSON.stringify({checks:report.length,productionUnchanged:true,errors,badResponses}));
})().catch(e=>{console.error(e);console.error(JSON.stringify({errors,badResponses}));process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
