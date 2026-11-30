/* Check the animation-only copies against the actual website; optionally record their motion. */
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups','motion','previews');fs.mkdirSync(out,{recursive:true});
const record=process.argv.includes('--record');
const viewerOnly=process.argv.includes('--viewer');
const chrome=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium_headless_shell-1208','chrome-headless-shell-win64','chrome-headless-shell.exe');
const browser=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='',recorder=null,sessionId;
const pending=new Map(),errors=[],badResponses=[];
function call(method,params={},session){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:n,method,params,...(session?{sessionId:session}:{})})+'\0');});}
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const raw=buffer.slice(0,i);buffer=buffer.slice(i+1);if(!raw)continue;const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push({url:m.params.response.url,status:m.params.response.status});else if(m.method==='Page.screencastFrame'){call('Page.screencastFrameAck',{sessionId:m.params.sessionId},sessionId).catch(()=>{});if(recorder){const name='frame-'+String(recorder.frames.length).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(recorder.dir,name),Buffer.from(m.params.data,'base64'));recorder.frames.push({name,time:m.params.metadata.timestamp||Date.now()/1000});}}}});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const deadline=setTimeout(()=>{browser.kill();console.error('Motion review timed out');process.exitCode=1;},record?210000:210000);
(async()=>{
  const target=await call('Target.createTarget',{url:'about:blank'});({sessionId}=await call('Target.attachToTarget',{targetId:target.targetId,flatten:true}));
  const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  await c('Page.enable');await c('Runtime.enable');await c('Network.enable');
  async function media(value){await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});}
  async function size(width,height,mobile=false){await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await c('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});}
  async function navigate(url,preview=true){await c('Page.navigate',{url:'http://localhost:8080/'+url});await sleep(180);const gallery=url.startsWith('mockups/motion/index.html');for(let n=0;n<120;n++){try{if(await evaluate(gallery?'document.getElementById("motion-demo")?.readyState>=1':preview?'!!window.NyalaMotionPreview?.ready':'!!window.NyalaMotion&&document.readyState==="complete"'))break;}catch{}await sleep(100);}await evaluate('document.fonts.ready');}
  async function screenshot(name){const r=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));}
  const geometry=()=>evaluate(`(()=>{const selectors=['.hero','.hero-frame','.hero h1','.hero-lede','.readings','.plate-sheet','.plate-head','.specimen-fig','.specimen-name','.guestbook','.book','.intake-intro','.progress','.sheet','.step:not([hidden])','.contact-form'];return Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s);if(!e)return [s,null];const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return [s,{x:r.x,y:r.y+scrollY,width:r.width,height:r.height,font:cs.fontFamily,size:cs.fontSize,color:cs.color,text:e.textContent.replace(/\\s+/g,' ').trim()}];}));})()`);
  const profiles=['ink','depth','chapters'];
  if(record){
    const recordings=[];
    await size(1440,900);await media('no-preference');
    for(const profile of profiles){
      await navigate('mockups/motion/home.html?motion='+profile);await sleep(300);
      const dir=path.join(root,'mockups','motion','.capture',profile);fs.mkdirSync(dir,{recursive:true});
      recorder={dir,frames:[]};await c('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:1280,maxHeight:800,everyNthFrame:1});
      await evaluate('window.NyalaMotionPreview.replay("landing")');await sleep(2200);
      await evaluate('window.NyalaMotionPreview.go("readings")');await sleep(3700);
      await evaluate('window.NyalaMotionPreview.go("reviews")');await sleep(3900);
      await evaluate('document.querySelector(".book-turn--next").click()');await sleep(1100);
      await evaluate('document.querySelector(".book-turn--back").click()');await sleep(950);
      await evaluate('window.NyalaMotionPreview.go("intake")');await sleep(700);for(let i=0;i<60;i++){try{if(await evaluate('window.NyalaMotionPreview?.page==="intake"&&window.NyalaMotionPreview.ready'))break;}catch{}await sleep(100);}await sleep(1500);
      await evaluate('document.querySelector(".step-next").click()');await sleep(1700);
      await evaluate('window.NyalaMotionPreview.go("contact")');await sleep(700);for(let i=0;i<60;i++){try{if(await evaluate('window.NyalaMotionPreview?.page==="contact"&&window.NyalaMotionPreview.ready'))break;}catch{}await sleep(100);}await sleep(1800);
      await c('Page.stopScreencast');const capture=recorder;recorder=null;
      const lines=['ffconcat version 1.0'];
      for(let i=0;i<capture.frames.length;i++){const frame=capture.frames[i],next=capture.frames[i+1];lines.push("file '"+frame.name+"'",'duration '+(next?Math.max(.001,next.time-frame.time):.04).toFixed(6));}
      lines.push("file '"+capture.frames.at(-1).name+"'");fs.writeFileSync(path.join(dir,'frames.ffconcat'),lines.join('\n')+'\n');
      const video=path.join(out,profile+'.mp4');
      const encoder=path.join(process.env.LOCALAPPDATA,'Microsoft','WinGet','Links','ffmpeg.exe');
      const encoded=spawnSync(encoder,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',path.join(dir,'frames.ffconcat'),'-vf','fps=60,scale=1280:-2,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-movflags','+faststart','-an',video],{windowsHide:true,encoding:'utf8'});
      if(encoded.status!==0)throw new Error(encoded.error?.message||encoded.stderr||'Video encoding failed');
      const info={profile,frames:capture.frames.length,duration:capture.frames.at(-1).time-capture.frames[0].time,origin:'Real browser recording of the animation-only copies of TheNyala. The website layout, fonts, colors, copy and artwork are unchanged. Awwwards references informed motion principles only.',source:'mockups/motion/home.html?motion='+profile,encodedFrameRate:60,createdAt:new Date().toISOString()};
      fs.writeFileSync(video+'.json',JSON.stringify(info,null,2)+'\n');recordings.push(info);console.log('Recorded '+profile+': '+info.duration.toFixed(1)+' seconds, '+info.frames+' browser frames.');
    }
    fs.writeFileSync(path.join(out,'recordings.json'),JSON.stringify(recordings,null,2)+'\n');
  }else{
    const report=[];
    if(!viewerOnly)for(const device of [{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true}]){
      await size(device.width,device.height,device.mobile);await media('reduce');
      const baselines={};
      for(const page of ['index','book','contact']){await navigate(page+'.html'+(page==='book'?'?reading=tarot':''),false);await sleep(650);baselines[page]=await geometry();}
      for(const profile of profiles){
        for(const page of ['home','book','contact']){
          await navigate('mockups/motion/'+page+'.html?motion='+profile+(page==='book'?'&reading=tarot':''));await sleep(700);
          const actual=await geometry(),baseline=baselines[page==='home'?'index':page];
          for(const [selector,b] of Object.entries(baseline)){
            const a=actual[selector];assert.equal(!!a,!!b,profile+' '+page+' '+selector);if(!a)continue;
            for(const key of ['x','y','width','height'])assert.ok(Math.abs(a[key]-b[key])<=1.1,`${profile} ${device.name} ${page} ${selector} ${key}: ${a[key]} vs ${b[key]}`);
            for(const key of ['font','size','color','text'])assert.equal(a[key],b[key],profile+' '+page+' '+selector+' '+key);
          }
          assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
          assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);
          await screenshot(profile+'-'+device.name+'-'+page);
          if(page==='home'){
            assert.equal(await evaluate('[...document.querySelectorAll("video")].every(v=>v.paused)'),true,'Reduced-motion video');
            await evaluate('window.NyalaMotionPreview.go("reviews",{immediate:true})');await sleep(2100);
            const before=await evaluate('document.querySelector(".book-count").textContent');
            await evaluate('document.querySelector(".book-turn--next").click()');await sleep(600);
            assert.notEqual(await evaluate('document.querySelector(".book-count").textContent'),before);
            assert.equal(await evaluate('document.querySelector(".book-cover-ornament").naturalWidth>0'),true);
            await screenshot(profile+'-'+device.name+'-reviews');
            assert.equal(await evaluate('document.querySelector(".specimen .hero-cta").search.includes("motion='+profile+'")'),true);
          }
          if(page==='book'){
            assert.equal(await evaluate('document.querySelector("input[name=reading]:checked").value'),'tarot');
            await evaluate('document.querySelector(".step-next").click()');await sleep(400);
            assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'about');
            await screenshot(profile+'-'+device.name+'-step');
            await evaluate('document.querySelector("input[name=name]").focus()');await c('Input.insertText',{text:'Preview visitor'});
            assert.equal(await evaluate('document.querySelector("input[name=name]").value'),'Preview visitor');
            await evaluate('document.querySelector(".step-back").click()');await sleep(300);
            assert.equal(await evaluate('document.querySelector(".step:not([hidden])").dataset.step'),'reading');
          }
          if(page==='contact'){
            await evaluate('document.querySelector("#contact button[type=submit]").click()');
            assert.equal(await evaluate('document.querySelectorAll("#contact [aria-invalid=true]").length'),3);
          }
          report.push({profile,device:device.name,page,layout:'matches original',copyAndTypography:'match original',controls:'passed'});
        }
      }
    }
    await size(1440,900);await media('no-preference');
    for(const profile of profiles){await navigate('mockups/motion/home.html?motion='+profile);await sleep(1250);await evaluate('window.NyalaMotionPreview.go("readings")');await sleep(1900);assert.equal(await evaluate('window.NyalaMotionPreview.eventLog.some(e=>e.scene==="readings")'),true);await screenshot(profile+'-moving-readings');}
    // Viewer and full-tour control, including navigation back from the intake.
    await navigate('mockups/motion/index.html',false);await sleep(1100);
    await evaluate('document.getElementById("interactive-mode").click()');await sleep(1300);
    for(const profile of profiles){await evaluate(`document.querySelector('[data-profile="${profile}"]').click()`);await sleep(1700);assert.equal(await evaluate('document.getElementById("website-preview").contentWindow.NyalaMotionPreview.profile'),profile);}
    await evaluate('document.querySelector("[data-scene=intake]").click()');await sleep(1900);
    assert.equal(await evaluate('document.getElementById("website-preview").contentWindow.NyalaMotionPreview.page'),'intake');
    await evaluate('document.querySelector("[data-scene=readings]").click()');await sleep(2100);
    assert.equal(await evaluate('document.getElementById("website-preview").contentWindow.location.hash'),'#readings');
    await evaluate('document.querySelector("[data-profile=ink]").click()');await sleep(1600);await screenshot('viewer-desktop');
    const viewerReport={};
    if(viewerOnly){
      await evaluate('document.querySelector("#play-tour").click()');
      let finished=false;const scenes=new Set();
      for(let i=0;i<140;i++){await sleep(250);const state=await evaluate('({status:document.getElementById("preview-status").textContent,page:document.getElementById("website-preview").contentWindow.NyalaMotionPreview?.page})');scenes.add(state.page);if(state.status.startsWith('Tour finished')){finished=true;break;}}
      assert.equal(finished,true,'The full-tour control must finish');
      for(const page of ['home','intake','contact'])assert.equal(scenes.has(page),true);
      viewerReport.fullTour=true;
      viewerReport.recordings=await evaluate('Promise.all([...document.querySelectorAll(".recorded-tours video")].map(v=>new Promise((resolve,reject)=>{v.addEventListener("loadedmetadata",()=>resolve({duration:v.duration,width:v.videoWidth,height:v.videoHeight}),{once:true});v.addEventListener("error",()=>reject(new Error("Recording failed to load")),{once:true});v.load();})))');
      assert.equal(viewerReport.recordings.length,3);assert.equal(viewerReport.recordings.every(v=>v.duration>16&&v.width===1280),true);
      await evaluate('document.getElementById("website-preview").scrollIntoView({block:"start"});document.querySelector("#play-tour").click()');await sleep(1600);
      const point=await evaluate('(()=>{const r=document.getElementById("website-preview").getBoundingClientRect();return {x:r.x+30,y:r.y+30};})()');
      await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});await sleep(100);
      assert.equal(await evaluate('document.getElementById("stop-tour").hidden'),true,'A real interaction stops the tour');viewerReport.interactionStopsTour=true;
      await evaluate('scrollTo(0,0)');await screenshot('viewer-desktop');
    }
    await size(390,844,true);await sleep(350);assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);await screenshot('viewer-phone');
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'mockups/motion/source-manifest.json'),'utf8'));
    for(const [file,hash] of Object.entries(manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Production file changed: '+file);
    assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
    fs.writeFileSync(path.join(out,viewerOnly?'viewer-checks.json':'checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),report,viewerReport,originalFilesUnchanged:true,errors,badResponses},null,2)+'\n');
    for(const file of fs.readdirSync(out).filter(f=>f.endsWith('.png'))){const data=fs.readFileSync(path.join(out,file));fs.writeFileSync(path.join(out,file+'.json'),JSON.stringify({origin:'Browser-rendered TheNyala animation mockup, using the unchanged project UI and assets.',source:'mockups/motion/',width:data.readUInt32BE(16),height:data.readUInt32BE(20),capturedAt:new Date().toISOString()},null,2)+'\n');}
    console.log(JSON.stringify({layoutChecks:report.length,originalFilesUnchanged:true,bookControls:!viewerOnly,intakeControls:!viewerOnly,viewerNavigation:true,...viewerReport,errors,badResponses},null,2));
  }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{clearTimeout(deadline);browser.kill();});
