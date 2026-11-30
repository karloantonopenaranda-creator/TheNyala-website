/* Real-browser review and recording of the isolated hybrid study. */
const {spawn,spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const paper=process.argv.includes('--paper'),study=paper?'paper-theatre':'celestial';
const root=path.resolve(__dirname,'..'),folder=path.join(root,'mockups',study),out=path.join(folder,'previews');fs.mkdirSync(out,{recursive:true});
const record=process.argv.includes('--record'),gallery=process.argv.includes('--gallery'),phoneOnly=process.argv.includes('--phone'),paperControls=paper&&process.argv.includes('--controls'),reviewsOnly=paper&&process.argv.includes('--reviews'),readingsOnly=paper&&process.argv.includes('--readings'),interiorOnly=paper&&process.argv.includes('--interior'),layoutsOnly=paper&&process.argv.includes('--layouts');
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='',sessionId,recorder=null;const pending=new Map(),errors=[],badResponses=[];
const call=(method,params={},session=sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(session?{sessionId:session}:{})})+'\0');});
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);else if(m.method==='Page.screencastFrame'){call('Page.screencastFrameAck',{sessionId:m.params.sessionId}).catch(()=>{});if(recorder){const name='frame-'+String(recorder.frames.length).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(recorder.dir,name),Buffer.from(m.params.data,'base64'));recorder.frames.push({name,time:m.params.metadata.timestamp||Date.now()/1000});}}}});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),deadline=setTimeout(()=>{browser.kill();console.error('Timed out');process.exitCode=1;},240000);
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'},null);({sessionId}=await call('Target.attachToTarget',{targetId,flatten:true},null));
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 async function ready(expression){for(let n=0;n<120;n++){if(await evaluate(expression))return;await wait(100);}throw new Error('Not ready: '+expression);}
 async function go(query='?full-motion=1',page='home.html'){await call('Page.navigate',{url:'http://localhost:8080/mockups/'+study+'/'+page+query});await ready(page==='review-pages.html'?'document.documentElement?.dataset.layoutsReady==="true"':page==='index.html'?'document.querySelector("video")?.readyState>=2':'!!window.NyalaJourney?.ready&&!!window.NyalaMotion?.livingCollage?.ready');await evaluate('document.fonts.ready');}
 const size=async(w,h,mobile=false)=>{await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});await call('Emulation.setTouchEmulationEnabled',{enabled:mobile});};
 async function shot(name){const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));}
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const report=[];
 if(record){
  await size(1440,900);await go('?full-motion=1&capture=1');await wait(3500);
  const poster=await call('Page.captureScreenshot',{format:'jpeg',quality:90});fs.writeFileSync(path.join(out,'poster.jpg'),Buffer.from(poster.data,'base64'));
  const dir=path.join(folder,'.capture');fs.mkdirSync(dir,{recursive:true});recorder={dir,frames:[]};await call('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:1440,maxHeight:900,everyNthFrame:1});await evaluate('NyalaJourney.playTour()');await wait(paper?21800:20200);await call('Page.stopScreencast');const capture=recorder;recorder=null;
  assert.ok(capture.frames.length>80);const list=['ffconcat version 1.0'];for(let i=0;i<capture.frames.length;i++){const f=capture.frames[i],next=capture.frames[i+1];list.push("file '"+f.name+"'",'duration '+(next?Math.max(.001,next.time-f.time):.034).toFixed(6));}list.push("file '"+capture.frames.at(-1).name+"'");fs.writeFileSync(path.join(dir,'frames.ffconcat'),list.join('\n')+'\n');
  const encoded=spawnSync(path.join(process.env.LOCALAPPDATA,'Microsoft/WinGet/Links/ffmpeg.exe'),['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',path.join(dir,'frames.ffconcat'),'-vf','fps=30,scale=1440:-2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','19','-movflags','+faststart','-an',path.join(out,'journey.mp4')],{windowsHide:true,encoding:'utf8'});if(encoded.status!==0)throw new Error(encoded.stderr||String(encoded.error));
  report.push({actualBrowserRecording:true,frames:capture.frames.length,duration:capture.frames.at(-1).time-capture.frames[0].time,encodedFps:30});
 }else if(layoutsOnly){
  for(const [name,w,h,mobile] of [['desktop',1440,1000,false],['phone',390,844,true],['small-phone',320,740,true]]){
   await size(w,h,mobile);await go('','review-pages.html');await ready('[...document.images].every(i=>i.complete&&i.naturalWidth>0)');
   assert.equal(await evaluate('document.querySelectorAll(".journal-review").length'),4);
   assert.ok(await evaluate('[...document.querySelectorAll(".journal-review")].every(p=>p.querySelectorAll(".ledger-entry").length===1)'),'One review per page');
   assert.ok(await evaluate('[...document.querySelectorAll(".review-page-signature")].every(el=>{const p=el.closest(".book-page").getBoundingClientRect(),r=el.getBoundingClientRect();return r.top>p.top&&r.bottom<p.bottom-12&&r.left>=p.left+12&&r.right<=p.right-12;})'),'Attribution stays inside each page');
   assert.ok(await evaluate('[...document.querySelectorAll(".le-text")].every(el=>el.clientHeight>60&&el.tabIndex===0)'),'Review text remains readable and keyboard scrollable');assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   await shot(name+'-review-layouts');
   for(const id of ['tarot-page','chart-page','combo-page','long-page']){await evaluate('document.getElementById('+JSON.stringify(id)+').scrollIntoView({block:"start"})');await wait(200);await shot(name+'-'+id);}
   const signature=await evaluate('document.querySelector("#long-page .review-page-signature").getBoundingClientRect().y');await evaluate('document.querySelector("#long-page .le-text").scrollTop=10000');assert.equal(await evaluate('document.querySelector("#long-page .review-page-signature").getBoundingClientRect().y'),signature,'Long-review scroll keeps attribution visible');
   await go('?preview#reviews');await wait(3200);assert.ok(await evaluate('document.querySelector(".book").getBoundingClientRect().top<innerHeight'),'Direct book link opens at reviews');
   assert.equal(await evaluate('document.querySelectorAll(".book .journal-review").length'),4);assert.equal(await evaluate('document.querySelectorAll(".book-status,.book-link").length'),0);
   if(mobile){await evaluate('document.querySelector(".book-turn--next").click()');await wait(1100);}
   let count=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".journal-review .le-text").click()');await wait(100);assert.equal(await evaluate('document.querySelector(".book-count").textContent'),count,'Reading the review does not turn the page');
   await shot(name+'-review-in-book');await evaluate('document.querySelector(".book-turn--next").click()');await wait(1100);assert.notEqual(await evaluate('document.querySelector(".book-count").textContent'),count);await shot(name+'-review-next-in-book');
   report.push({name,fourLayouts:true,oneReviewPerPage:true,visibleAttribution:true,longReviewScroll:true,keyboardScroll:true,bookTurns:true,directBookLink:true,noOverflow:true});
  }
 }else if(interiorOnly){
  for(const [name,w,h,mobile] of [['desktop',1440,900,false],['tablet',820,1180,true],['phone',390,844,true],['small-phone',320,740,true]]){
   await size(w,h,mobile);await go('');await evaluate('NyalaJourney.go("reviews")');await wait(3200);
   assert.equal(await evaluate('document.querySelector(".book").matches(".is-closed,.is-opening")'),false);
   assert.equal(await evaluate('document.querySelector(".book-status,.book-link")'),null);
   assert.equal(await evaluate('document.querySelector(".ledger-head").textContent'),'Reflections');
   const contained=await evaluate('(()=>{const p=document.querySelector(".book-page--left"),r=p.getBoundingClientRect();return [...p.querySelectorAll("h2,.book-lede,.book-intro-signature")].every(el=>{const q=el.getBoundingClientRect();return q.left>=r.left+12&&q.right<=r.right-12&&q.top>=r.top+12&&q.bottom<=r.bottom-12;});})()');assert.ok(contained,'Title-page text fits within the paper');
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));await shot(name+'-interior');
   const count=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await wait(1100);assert.notEqual(await evaluate('document.querySelector(".book-count").textContent'),count);await shot(name+'-interior-next');
   await go('?preview');await evaluate('NyalaJourney.go("reviews")');await wait(3200);if(mobile){await evaluate('document.querySelector(".book-turn--next").click()');await wait(1100);}
   assert.ok(await evaluate('document.querySelector(".ledger-entry .le-text").getBoundingClientRect().width>170'),'Reflection has a full-width reading measure');
   assert.equal(await evaluate('document.querySelector(".ledger-entry").firstElementChild.className'),'le-sample');assert.ok(await evaluate('document.querySelector(".ledger-entry .le-sample").textContent.includes("not a real review")'),'Sample labels remain explicit');await shot(name+'-interior-sample');
   report.push({name,removedNoticeAndLink:true,titleContained:true,fullWidthReflections:true,pageTurns:true,noOverflow:true});
  }
 }else if(readingsOnly){
  for(const [name,w,h,mobile] of [['desktop',1440,900,false],['phone',390,844,true]]){
   await size(w,h,mobile);await go();await evaluate('NyalaJourney.go("readings")');await wait(1800);await evaluate('NyalaJourney.metamorphosis()');
   const samples=[];
   for(const delay of [100,200,300,500]){
    await wait(delay);const sample=await evaluate('(()=>{const sheet=document.querySelector(".plate-sheet"),r=sheet.getBoundingClientRect(),x=r.left+r.width/2,y=Math.min(innerHeight-100,r.bottom-25),hit=document.elementFromPoint(x,y);return {clip:getComputedStyle(sheet).clipPath,curl:!!document.querySelector(".paper-sheet-curl"),lowerPaperVisible:sheet.contains(hit),overflow:document.documentElement.scrollWidth>innerWidth};})()');
    assert.equal(sample.clip,'none','The complete sheet stays unmasked');assert.equal(sample.curl,false);assert.equal(sample.lowerPaperVisible,true,'Paper remains visible below the old reveal edge');assert.equal(sample.overflow,false);samples.push(sample);
    if(samples.length===1)await shot(name+'-readings-entrance');
   }
   if(!mobile)assert.equal(await evaluate('document.querySelector(".plate-sheet").style.transform'),'','Sheet settles back to its original geometry');
   await shot(name+'-readings-settled');
   await go('');await evaluate('NyalaJourney.go("readings")');await wait(1800);assert.equal(await evaluate('NyalaPaper.timelines.size'),0);assert.equal(await evaluate('getComputedStyle(document.querySelector(".plate-sheet")).clipPath'),'none');
   report.push({name,wholeSheetThroughoutEntrance:true,samples:samples.length,noOverflow:true,reducedMotion:true});
  }
 }else if(reviewsOnly){
  for(const [name,w,h,mobile] of [['desktop',1440,900,false],['phone',390,844,true]]){
   await size(w,h,mobile);await go();await evaluate('NyalaJourney.go("reviews")');await wait(6500);await evaluate('NyalaJourney.reviews()');
   const bounds=()=>evaluate('(()=>{const r=document.querySelector(".book-shell").getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})()'),initial=await bounds();
   assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),mobile?12:18);
   assert.ok(await evaluate('(()=>{const b=document.querySelector(".book").getBoundingClientRect(),s=document.querySelector(".book-shell").getBoundingClientRect();return [...document.querySelectorAll(".book-butterfly")].every(el=>{const x=+el.dataset.originX+s.left,y=+el.dataset.originY+s.top;return x>b.left&&x<b.right&&y>b.top&&y<b.bottom;});})()'),'Every butterfly starts inside the book');
   await wait(250);assert.ok(await evaluate('[...document.querySelectorAll(".book-butterfly")].every(el=>+getComputedStyle(el).opacity===0)'),'Butterflies wait for the cover to part');
   await wait(850);await shot(name+'-reviews-arrival');assert.deepEqual(await bounds(),initial,'Book stays grounded during arrival');assert.equal(await evaluate('document.querySelectorAll(".paper-book-wing,.paper-book-wings").length'),0);
   await wait(500);await shot(name+'-reviews-opening');assert.ok(await evaluate('[...document.querySelectorAll(".book-butterfly")].filter(el=>+getComputedStyle(el).opacity>.1).length>=6'),'A visible flock emerges');
   const wing=await evaluate('document.querySelector(".book-butterfly .butterfly-wing").style.transform');await wait(90);assert.notEqual(await evaluate('document.querySelector(".book-butterfly .butterfly-wing").style.transform'),wing,'Wings flap');
   await evaluate('document.querySelector("[data-action=pause]").click()');const times=await evaluate('[...NyalaBookFlight.timelines.values()].map(t=>t.time())');await wait(400);assert.deepEqual(await evaluate('[...NyalaBookFlight.timelines.values()].map(t=>t.time())'),times,'Book and flock pause together');await evaluate('document.querySelector("[data-action=pause]").click()');
   await wait(850);await shot(name+'-reviews-flock');assert.deepEqual(await bounds(),initial);assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   await wait(3800);await shot(name+'-reviews-open');assert.equal(await evaluate('document.querySelector(".book").matches(".is-closed,.is-opening")'),false);assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),0,'Flock is removed after flying away');
   const count=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await wait(1200);assert.notEqual(await evaluate('document.querySelector(".book-count").textContent'),count);assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   await evaluate('NyalaJourney.reviews()');await wait(800);await evaluate('NyalaJourney.reviews()');assert.equal(await evaluate('document.querySelectorAll(".book-butterfly-flock").length'),1);assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),mobile?12:18);assert.equal(await evaluate('document.querySelectorAll(".book .is-flurry").length'),mobile?3:5,'Replay replaces previous turning leaves');
   await go('');await evaluate('NyalaJourney.go("reviews")');await wait(3200);assert.equal(await evaluate('document.querySelector(".book").matches(".is-closed,.is-opening")'),false);assert.equal(await evaluate('document.querySelectorAll(".book-butterfly").length'),0);assert.ok(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'));report.push({name,flockSize:mobile?12:18,startsInsideBook:true,waitsForOpening:true,flappingWings:true,pauseResume:true,replay:true,cleanup:true,steadyBook:true,pageTurns:true,reducedMotion:true,noOverflow:true});
  }
 }else if(paperControls){
  for(const [name,w,h,mobile] of [['desktop',1440,900,false],['phone',390,844,true]]){
   await size(w,h,mobile);await go();await evaluate('NyalaJourney.landing()');await wait(450);
   await evaluate('document.querySelector("[data-action=pause]").click()');const at=await evaluate('NyalaPaper.timelines.get("hero").tl.time()');await wait(450);assert.equal(await evaluate('NyalaPaper.timelines.get("hero").tl.time()'),at);
   await evaluate('document.querySelector("[data-action=pause]").click()');await wait(300);assert.ok(await evaluate('NyalaPaper.timelines.get("hero").tl.time()')>at);await wait(2600);
   assert.equal(await evaluate('document.querySelector(".hero").classList.contains("paper-is-folding")'),false);assert.equal(await evaluate('getComputedStyle(document.querySelector(".paper-hero-stage")).visibility'),'hidden');
   await evaluate('NyalaJourney.landing()');await wait(350);assert.equal(await evaluate('document.querySelectorAll(".paper-hero-stage").length'),1);assert.equal(await evaluate('getComputedStyle(document.querySelector(".paper-hero-stage")).visibility'),'visible');
   report.push({name,paperPauseResume:true,paperSettles:true,paperReplay:true});
  }
 }else if(gallery){
  for(const [name,w,h,mobile] of [['desktop',1440,1000,false],['phone',390,844,true]]){
   await size(w,h,mobile);await go('','index.html');const t=await evaluate('document.querySelector("video").currentTime');await wait(700);assert.ok(await evaluate('document.querySelector("video").currentTime')>t);assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));await shot('gallery-'+name);report.push({name,videoPlays:true,noOverflow:true});
   if(paper)for(const key of ['metamorphosis','paper']){await evaluate('document.querySelector("[data-study='+key+']").click()');await ready('document.querySelector("video").readyState>=2');const before=await evaluate('document.querySelector("video").currentTime');await wait(600);assert.ok(await evaluate('document.querySelector("video").currentTime')>before);assert.ok(await evaluate('document.querySelector("#live-link").href.includes("full-motion=1")'));}
  }
 }else{
  for(const [name,w,h,mobile] of [['desktop',1440,900,false],['phone',390,844,true]]){
   if(phoneOnly&&!mobile)continue;
   await size(w,h,mobile);await go();await evaluate('NyalaJourney.landing()');await wait(500);const transform=await evaluate('document.querySelector(".hero-glyph-inner").style.transform');const fold=paper?await evaluate('document.querySelector(".paper-panel").style.transform'):null;await shot(name+'-arrival');await wait(900);assert.notEqual(await evaluate('document.querySelector(".hero-glyph-inner").style.transform'),transform);if(paper)assert.notEqual(await evaluate('document.querySelector(".paper-panel").style.transform'),fold);await wait(1800);await shot(name+'-hero');
   assert.equal(await evaluate('document.querySelectorAll(".hero-mechanism,.celestial-wheel,.journey-halo").length'),0,'Added circles removed from every scene');
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   await evaluate('NyalaJourney.go("readings")');await wait(1450);await evaluate('NyalaJourney.metamorphosis()');if(paper){await wait(500);await shot(name+'-paper-unfurl');await wait(2950);}else await wait(2500);await shot(name+'-cocoon');
   await evaluate('document.querySelector("[data-action=pause]").click()');await wait(100);const times=await evaluate('NyalaJourney.timelines.map(x=>x.tl.time())');await wait(500);assert.deepEqual(await evaluate('NyalaJourney.timelines.map(x=>x.tl.time())'),times,'Pause freezes custom scenes');assert.ok(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'));await evaluate('document.querySelector("[data-action=pause]").click()');await wait(1650);await shot(name+'-emergence');
   assert.ok(await evaluate('(()=>{const el=document.querySelector(".journey-stage .journey-moth .butterfly"),r=el.getBoundingClientRect();return +getComputedStyle(el).opacity>.9&&+getComputedStyle(el.parentElement).opacity>.5&&r.width>100&&r.bottom>0&&r.top<innerHeight&&r.left>=0&&r.right<=innerWidth;})()'),'Emerging butterfly is visible and contained');await wait(3500);
   assert.ok(await evaluate('[...document.querySelectorAll(".specimens>.specimen>.specimen-fig>.specimen-art")].every(el=>getComputedStyle(el).opacity==="1")'));
   await evaluate('NyalaJourney.go("reviews")');await wait(1450);await evaluate('NyalaJourney.reviews()');if(paper){await wait(500);await shot(name+'-paper-book');await wait(1100);}else await wait(1600);await shot(name+'-flight');await wait(4200);await shot(name+'-book');assert.ok(await evaluate('!document.querySelector(".book").matches(".is-closed,.is-opening")'));
   const count=await evaluate('document.querySelector(".book-count").textContent');await evaluate('document.querySelector(".book-turn--next").click()');await wait(1300);assert.notEqual(await evaluate('document.querySelector(".book-count").textContent'),count);
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);
   await go('');await wait(300);assert.equal(await evaluate('NyalaJourney.timelines.length'),0);if(paper)assert.equal(await evaluate('NyalaPaper.timelines.size'),0);assert.ok(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'));report.push({name,paperTheatre:paper,addedCirclesRemoved:true,headlineMoves:true,metamorphosis:true,pauseWorks:true,bookTurns:true,reducedMotion:true,noOverflow:true});
  }
 }
 const manifest=JSON.parse(fs.readFileSync(path.join(folder,'source-manifest.json'),'utf8'));for(const [file,hash] of Object.entries(manifest.runtimeSources||manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Production unchanged since preview build: '+file);
 assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);fs.writeFileSync(path.join(out,record?'recording.json':gallery?'gallery-checks.json':layoutsOnly?'layouts-checks.json':interiorOnly?'interior-checks.json':readingsOnly?'readings-checks.json':reviewsOnly?'reviews-checks.json':paperControls?'controls-checks.json':phoneOnly?'phone-checks.json':'checks.json'),JSON.stringify({report,productionUnchanged:true,errors,badResponses},null,2));console.log(JSON.stringify({report,productionUnchanged:true,errors,badResponses}));
})().catch(e=>{console.error(e);console.error(JSON.stringify({errors,badResponses}));process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
