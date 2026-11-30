const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.impeccable/review/buttons');fs.mkdirSync(out,{recursive:true});
const browser=spawn(path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-pipe'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buffer='';const pending=new Map(),errors=[],badResponses=[];
browser.stdio[4].on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(new Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.url.startsWith('http://localhost:8080/')&&m.params.response.status>=400)badResponses.push(m.params.response.url);}});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:next,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const wait=ms=>new Promise(r=>setTimeout(r,ms));const timer=setTimeout(()=>{browser.kill();process.exitCode=1;},90000);
(async()=>{
  const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});const c=(m,p)=>call(m,p,sessionId);
  const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
  async function go(page){await c('Page.navigate',{url:'http://localhost:8080/mockups/buttons/'+page});await wait(650);await evaluate('document.fonts.ready');await wait(100);}
  async function shot(name,full=false){const metrics=await c('Page.getLayoutMetrics');const screenshot=await c('Page.captureScreenshot',{format:'png',...(full?{captureBeyondViewport:true,clip:{x:0,y:0,width:metrics.cssContentSize.width,height:metrics.cssContentSize.height,scale:1}}:{})});const file=path.join(out,name+'.png');fs.writeFileSync(file,Buffer.from(screenshot.data,'base64'));fs.writeFileSync(file+'.json',JSON.stringify({origin:'Actual browser render of isolated TheNyala button mockups; original client artwork and font.',source:'mockups/buttons/',capturedAt:new Date().toISOString()},null,2));}
  await c('Page.enable');await c('Runtime.enable');await c('Network.enable');await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const report=[];
  for(const d of [{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:844,mobile:true},{name:'small-phone',width:320,height:568,mobile:true}]){
    await c('Emulation.setDeviceMetricsOverride',{...d,deviceScaleFactor:1});await c('Emulation.setTouchEmulationEnabled',{enabled:d.mobile});await go('index.html');
    assert.equal(await evaluate('document.querySelectorAll(".option").length'),3);assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,d.name+' gallery overflow');
    await shot(d.name+'-comparison',true);
    for(const state of ['hover','pressed','rest']){await evaluate('Array.from(document.querySelectorAll("[data-state]")).find(b=>b.dataset.state==='+JSON.stringify(state)+').click()');assert.equal(await evaluate('document.body.dataset.previewState'),state);}
    for(const style of ['ink','seal','flourish']){
      await go('home.html?style='+style+'&full-motion=1');
      assert.equal(await evaluate('document.querySelector(".nyala-button").classList.contains("concept-'+style+'")'),true);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
      assert.ok(await evaluate('document.querySelector(".nyala-button").getBoundingClientRect().height')>=44);
      assert.equal(await evaluate('(()=>{const b=document.querySelector(".nyala-button").getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;})()'),true,d.name+' button fits');
      assert.match(await evaluate('getComputedStyle(document.querySelector(".nyala-button")).fontFamily'),/Anaktoria/);
      await shot(d.name+'-'+style);
      const next=style==='ink'?'seal':'ink';await evaluate('document.querySelector("select").value="'+next+'";document.querySelector("select").dispatchEvent(new Event("change"))');assert.equal(await evaluate('document.querySelector(".nyala-button").classList.contains("concept-'+next+'")'),true);
      assert.deepEqual(await evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)'),[]);
    }
    report.push({viewport:d.name,threeVariants:true,states:true,inContext:true,selector:true,noOverflow:true,touchTarget:true});
  }
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'mockups/buttons/source-manifest.json'),'utf8'));for(const [p,h] of Object.entries(manifest.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),h,'Production source unchanged: '+p);
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({report,productionUnchanged:true,errors,badResponses},null,2));console.log(JSON.stringify({report,productionUnchanged:true,errors,badResponses},null,2));
})().catch(e=>{console.error(e);console.error(JSON.stringify({errors,badResponses}));process.exitCode=1;}).finally(()=>{clearTimeout(timer);browser.kill();});
