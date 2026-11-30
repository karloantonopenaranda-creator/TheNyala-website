/* One-time promotion of the selected Paper Theatre changes into the main site.
   Subsequent edits belong directly in index.html, js/ and css/. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),study=path.join(root,'mockups/paper-theatre');
const archive=path.join(root,'_archive/local-consolidation-2026-12-01');
if(fs.existsSync(path.join(archive,'migration.json')))throw new Error('Already consolidated. Edit the main site directly.');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const source=file=>fs.readFileSync(path.join(study,file),'utf8');
const write=(file,text)=>fs.writeFileSync(path.join(root,file),text);
const files=['index.html','book.html','contact.html','js/guestbook.js','js/living-collage.js','js/motion.js','js/cocoon.js','README.md','DESIGN.md','PRODUCT.md','.gitignore'];
fs.mkdirSync(path.join(archive,'main-before'),{recursive:true});
for(const file of files){const dest=path.join(archive,'main-before',file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
const before=Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(read(file)).digest('hex')]));
const promote=text=>text.replaceAll('NyalaCelestialBoot','NyalaExperience').replaceAll('nyala-journey-motion','nyala-motion-change').replaceAll('../../assets/','assets/');
write('js/paper-theatre.js',promote(source('paper.js')));
write('js/book-flight.js',promote(source('book-flight.js')));
write('js/review-page.js',source('review-page.js').replace("new URL('../../assets/engravings/'","new URL('../assets/engravings/'"));
write('js/guestbook.js',promote(source('guestbook.js')).replace(/\/\/ - It keeps[\s\S]*?\/\/ - Real reviews/, '// - The opening flyleaf is followed by one complete long-form reflection per page, with the client details below.\n// - Real reviews'));
write('css/book-interior.css',source('book-interior.css'));
let paperCss=source('paper.css').replaceAll('../../assets/','../assets/');
paperCss=paperCss.replace('.paper-theatre .journey-dock { gap:14px; }','').replace(/@media\(max-width:640px\)\{[\s\S]*$/,'@media(max-width:640px){.paper-panel{box-shadow:4px 5px 15px #2a0c0720}}\n');
let artCss=source('journey.css').split('.journey-flight {')[0];
artCss+='\n.scene-still .caterpillar-crawl,.scene-still .caterpillar-leg,.scene-still .butterfly-wing { animation-play-state:paused!important; }\n@media(max-width:640px){.journey-larva{width:210px;height:85px;margin:-42.5px 0 0 -105px}.journey-cocoon{width:120px;height:171px;margin:-85.5px 0 0 -60px}.journey-moth{width:210px;height:127px;margin:-63.5px 0 0 -105px}}\n';
write('css/paper-theatre.css',(artCss+paperCss).replaceAll('journey-','scene-'));
// Keep the approved choreography, without a mockup dock, guided tour, or alternate-page links.
let scene=source('journey.js');
scene=scene.slice(0,scene.indexOf(' const dock='))+scene.slice(scene.indexOf(' function register('));
const pauseStart=scene.indexOf(' const pause='),headingStart=scene.indexOf(' let art,heading');
scene=scene.slice(0,pauseStart)+scene.slice(headingStart);
scene=scene.replace("let uid=0,tour=null,heroIntro=null,readTimeline=null,reviewTimeline=null,startedRead=false,startedReview=false;","let uid=0,heroIntro=null,readTimeline=null,startedRead=false,startedHero=false;");
scene=scene.replace("const root=document.documentElement,params=new URLSearchParams(location.search),mobile=()=>innerWidth<=1100;","const root=document.documentElement,mobile=()=>innerWidth<=1100;");
scene=scene.replace("  if(tour)tour.paused(!state.allowsMotion()||document.hidden);",'');
scene=scene.replace(/status\('[^']*'\);/g,'');
scene=scene.replace('  if(!hero)return;','  if(!hero||!visible(hero))return;');
scene=scene.replace("  removeTimeline(heroIntro);","  removeTimeline(heroIntro);startedHero=true;");
const flightStart=scene.indexOf(' let flight;');
scene=scene.slice(0,flightStart)+` function init(){
  if(hero){
   if(visible(hero))landing();
   if(ScrollTrigger)ScrollTrigger.create({trigger:hero,start:'top top',end:'bottom 20%',onUpdate(self){
    if(!state.allowsMotion())return;const p=self.progress;
    outerLetters.forEach((el,i)=>{const t=clamp((p-.08)*1.5);gsap.set(el,{x:Math.cos(i*.6)*t*75,y:Math.sin(i*.6)*t*55,rotation:t*(i%2?40:-40),opacity:1-t,scale:1-t*.5});});
   }});
   const observe=(el,callback,threshold)=>{const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))callback();},{threshold});observer.observe(el);observers.push(observer);};
   observe(hero,()=>{if(!startedHero&&state.allowsMotion())landing();},.2);
   observe(mobile()?originalArts[1]:sheet,()=>{if(!startedRead&&state.allowsMotion())metamorphosis();},mobile()?.7:.25);
  }
  window.NyalaScenes={ready:true,landing,metamorphosis,timelines};sync();
 }
 document.fonts.ready.then(init);
 document.addEventListener('nyala-motion-change',()=>{
  if(!state.allowsMotion()&&!state.paused){resetArt();removeTimeline(heroIntro);gsap.set([...innerLetters,...outerLetters],{clearProps:'transform,opacity'});}
 });
 let resizing;
 addEventListener('resize',()=>{clearTimeout(resizing);resizing=setTimeout(()=>{resetArt();ScrollTrigger?.refresh();},200);});
})();
`;
write('js/site-scenes.js',promote(scene).replaceAll('journey-','scene-'));
// Current root metadata, hero behavior, content and form links stay authoritative.
let html=read('index.html'),prototype=source('home.html');
const start=html.indexOf('    <div class="book">'),end=html.indexOf('    <div class="book-turns"',start);
const pstart=prototype.indexOf('    <div class="book book--journal">'),pend=prototype.indexOf('    <div class="book-turns"',pstart);
if([start,end,pstart,pend].some(n=>n<0))throw new Error('Book markup boundaries missing');
const realReviews=html.slice(start,end).match(/<ol class="reviews-list"[\s\S]*?<\/ol>/)[0];
const bookHtml=prototype.slice(pstart,pend).replace(/<ol class="reviews-list"[\s\S]*?<\/ol>/,realReviews);
html=html.slice(0,start)+bookHtml+html.slice(end);
html=html.replace(/<script>document\.documentElement\.classList\.add\('has-living-collage'\);[\s\S]*?<\/script>/,'<script src="js/experience.js?v=20261201-main"></script>');
html=html.replace(/<script src="js\/guestbook\.js[^\"]*" defer><\/script>/,'<script src="js/review-page.js?v=20261201-main" defer></script>\n<script src="js/guestbook.js?v=20261201-main" defer></script>');
html=html.replace('</head>','<link rel="stylesheet" href="css/paper-theatre.css?v=20261201-main">\n<link rel="stylesheet" href="css/book-interior.css?v=20261201-main">\n<script src="js/paper-theatre.js?v=20261201-main" defer></script>\n<script src="js/book-flight.js?v=20261201-main" defer></script>\n<script src="js/site-scenes.js?v=20261201-main" defer></script>\n</head>');
write('index.html',html);
for(const file of ['index.html','book.html','contact.html'])write(file,read(file).replace(/src="js\/living-collage\.js[^\"]*/g,'src="js/living-collage.js?v=20261201-main').replace(/src="js\/motion\.js[^\"]*/g,'src="js/motion.js?v=20261201-main'));
let base=read('js/living-collage.js');
base=base.replace('const allowsMotion=()=>fullDemo||!reduced.matches;','const allowsMotion=()=>window.NyalaExperience?window.NyalaExperience.allowsMotion():fullDemo||!reduced.matches;');
base=base.replace('if(!document.hidden)for(const video of videos){','if(!document.hidden&&!window.NyalaExperience?.paused)for(const video of videos){');
base=base.replace("reduced.addEventListener('change',syncVideos);syncVideos();","reduced.addEventListener('change',syncVideos);document.addEventListener('nyala-motion-change',syncVideos);syncVideos();");
base=base.replace("    if(!el||el.closest('[hidden]'))return;","    if(!el||el.closest('[hidden]'))return;\n    if(window.NyalaExperience&&el.closest('.hero,.readings,.guestbook')){gsap.set(el,{clearProps:'opacity,visibility,transform,filter,clipPath'});return;}");
const tiltStart=base.indexOf("    const shell=document.querySelector('.book-shell');"),tiltEnd=base.indexOf('    return()=>listeners',tiltStart);
if(tiltStart<0||tiltEnd<0)throw new Error('Book tilt block missing');
base=base.slice(0,tiltStart)+base.slice(tiltEnd);
base=base.replace('if(hero)heroArrival();','if(hero&&!window.NyalaExperience)heroArrival();');
write('js/living-collage.js',base);
let motion=read('js/motion.js').replace("lenis.scrollTo(target, { duration: 1.3","lenis.scrollTo(target, { offset: target.id === 'top' ? 0 : -70, duration: 1.3");write('js/motion.js',motion);
let cocoon=read('js/cocoon.js').replace('const active = visible && !document.hidden;','const active = visible && !document.hidden && (!window.NyalaExperience || window.NyalaExperience.allowsMotion());').replace("document.addEventListener('visibilitychange', sync);","document.addEventListener('visibilitychange', sync);\n  document.addEventListener('nyala-motion-change', sync);");write('js/cocoon.js',cocoon);
fs.writeFileSync(path.join(archive,'migration.json'),JSON.stringify({date:'2026-12-01',before,source:'Selected Paper Theatre prototype',main:'index.html'},null,2));
console.log('Approved changes promoted to the main source files. Root metadata and existing review data preserved.');
