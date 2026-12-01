(() => {
 'use strict';
 const {gsap,ScrollTrigger}=window,state=window.NyalaExperience;
 if(!gsap||!state)return;
 const root=document.documentElement,mobile=()=>innerWidth<=1100;
 const timelines=[],observers=[],hero=document.querySelector('.hero'),sheet=document.querySelector('.plate-sheet');
 let uid=0,heroIntro=null,readTimeline=null,startedRead=false,startedHero=false;
 const asset=name=>'assets/'+name;
 const make=(tag,cls,html='')=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el;};
 const decorative=el=>{el.setAttribute('aria-hidden','true');el.setAttribute('inert','');return el;};
 function moth(){const node=document.querySelector('.specimen--three .butterfly');return node?node.cloneNode(true):null;}
 function specimenStage(){
  const n=++uid,wrap=decorative(make('div','scene-stage'));
  const carrier=make('div','scene-carrier');wrap.append(carrier);
  const defs=Array.from({length:16},(_,i)=>'<clipPath id="curl-'+n+'-'+i+'"><rect x="'+i*40+'" y="0" width="41" height="260"/></clipPath>').join('');
  const larva=make('div','scene-object scene-larva','<svg viewBox="0 0 640 260"><defs><image id="larva-'+n+'" href="'+asset('engravings/caterpillar.webp')+'" width="640" height="260"/>'+defs+'</defs>'+Array.from({length:16},(_,i)=>'<g class="curl-segment"><use href="#larva-'+n+'" clip-path="url(#curl-'+n+'-'+i+')"/></g>').join('')+'</svg>');
  const cocoon=make('div','scene-object scene-cocoon','<svg viewBox="0 0 420 600"><defs><image id="shell-'+n+'" href="'+asset('engravings/chrysalis.webp')+'" width="420" height="600"/><clipPath id="shell-left-'+n+'"><rect width="210" height="600"/></clipPath><clipPath id="shell-right-'+n+'"><rect x="210" width="210" height="600"/></clipPath></defs><g class="shell-half shell-half--left"><use href="#shell-'+n+'" clip-path="url(#shell-left-'+n+')"/></g><g class="shell-half shell-half--right"><use href="#shell-'+n+'" clip-path="url(#shell-right-'+n+')"/></g></svg>');
  const silk=make('div','scene-object scene-silk','<svg class="scene-thread" viewBox="0 0 250 250"><path pathLength="1" d="M80 20 C200 38 198 72 72 88 C36 99 200 110 178 128 C165 150 53 133 62 162 C73 193 196 170 170 204 C147 231 106 220 112 239"/></svg>');
  const butterfly=make('div','scene-object scene-moth');butterfly.append(moth());
  carrier.append(larva,butterfly,cocoon,silk);sheet.append(wrap);
  return {wrap,carrier,larva,cocoon,silk,butterfly,segments:[...larva.querySelectorAll('.curl-segment')],halves:[...cocoon.querySelectorAll('.shell-half')]};
 }
 function register(tl,el){const item={tl,el};timelines.push(item);return tl;}
 function removeTimeline(tl){if(!tl)return;tl.kill();const i=timelines.findIndex(item=>item.tl===tl);if(i>=0)timelines.splice(i,1);}
 function visible(el){const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}
 function sync(){
  root.classList.toggle('scene-still',!state.allowsMotion());
  for(const {tl,el} of timelines){if(tl.progress()===1)continue;tl.paused(!state.allowsMotion()||document.hidden||!visible(el));}

 }
 document.addEventListener('nyala-motion-change',sync);document.addEventListener('visibilitychange',sync);addEventListener('scroll',sync,{passive:true});
 let art,heading,outerLetters=[],innerLetters=[];
 if(hero){
  heading=hero.querySelector('h1');heading.setAttribute('aria-label',heading.innerText.replace(/\s+/g,' '));
  for(const node of [...heading.childNodes]){
   if(node.nodeType!==Node.TEXT_NODE)continue;
   const fragment=document.createDocumentFragment();
   for(const word of node.textContent.split(/(\s+)/)){
    if(/^\s+$/.test(word)){fragment.append(word);continue;}
    const span=make('span','hero-word');span.setAttribute('aria-hidden','true');
    for(const char of word){const outer=make('span','hero-glyph'),inner=make('span','hero-glyph-inner');inner.textContent=char;outer.append(inner);span.append(outer);outerLetters.push(outer);innerLetters.push(inner);}
    fragment.append(span);
   }node.replaceWith(fragment);
  }
  art=specimenStage();
 }
 function landing(){
  if(!hero||!visible(hero))return;
  removeTimeline(heroIntro);startedHero=true;
  if(!state.allowsMotion()){gsap.set(innerLetters,{clearProps:'all'});return;}
  document.dispatchEvent(new CustomEvent('paper-scene',{detail:'hero'}));
  heroIntro=register(gsap.timeline(),hero);
  heroIntro.fromTo(innerLetters,{opacity:0,x:i=>Math.cos(i*.8)*80,y:i=>Math.sin(i*.8)*45+24,rotation:i=>i%2?38:-38,scale:.3},{opacity:1,x:0,y:0,rotation:0,scale:1,duration:1.1,stagger:{amount:.85,from:'center'},ease:'power3.out'},.35);
 }
 const clamp=gsap.utils.clamp(0,1);
 function center(el){const r=el.getBoundingClientRect(),s=sheet.getBoundingClientRect();return {x:r.x-s.x+r.width/2,y:r.y-s.y+r.height/2};}
 const originalArts=sheet?[...sheet.querySelectorAll('.specimens .specimen-art')]:[];
 const realWings=originalArts[2]?[...originalArts[2].querySelectorAll('.butterfly-wing')]:[];
 function resetArt(){
  if(!art)return;removeTimeline(readTimeline);gsap.set(originalArts,{opacity:1});gsap.set(art.wrap,{visibility:'hidden'});
  realWings.forEach(wing=>{wing.style.animation='';});
  gsap.set(art.segments,{clearProps:'transform'});gsap.set(art.segments.map(s=>s.firstElementChild),{clearProps:'transform'});
  gsap.set(art.halves,{clearProps:'transform,opacity'});
  gsap.set(art.butterfly.querySelectorAll('.butterfly-wing'),{clearProps:'transform'});
  gsap.set([art.larva,art.cocoon,art.butterfly,art.silk],{clearProps:'transform,opacity,width,height,marginLeft,marginTop'});
  gsap.set(art.silk.querySelector('path'),{strokeDashoffset:1});
 }
 // The metamorphosis, played once when the plate comes into view (smoothed 2026-12-01, user request: the handoffs between
 // the caterpillar, the chrysalis and the butterfly). Stand-ins take over at the real figures' own size and place, so
 // nothing jumps: the caterpillar ripples as it crawls to the chrysalis, curls, is wrapped in silk and becomes the
 // chrysalis in one cross-fade; the chrysalis sways from its twig and splits from the top; the butterfly flaps its way
 // out, flies to its place in one arc, settles its wings flat and lands on the real butterfly, which then flaps on from
 // flat. The real figures fade out and back in. At 1100px and below, where the figures stack, it plays at the chrysalis
 // (inside the paper opening, js/paper-theatre.js), the caterpillar and butterfly kept inside the sheet's edge, and the
 // butterfly flies off as the real chrysalis returns.
 function metamorphosis(){
  if(!art||!state.allowsMotion())return;
  resetArt();startedRead=true;
  const small=mobile(),points=originalArts.map(center),rects=originalArts.map(el=>el.getBoundingClientRect());
  const p2=points[1],p1=small?p2:points[0],p3=small?{x:p2.x+25,y:p2.y-35}:points[2];
  // each stand-in takes its real figure's size (its own proportions kept); where the figures stack, the caterpillar and
  // butterfly are narrowed to stay inside the sheet, since the chrysalis sits near its left edge
  const size=(el,want,cx)=>{const w=small?Math.min(want,2*(cx-8)):want,h=w*el.offsetHeight/el.offsetWidth;gsap.set(el,{width:w,height:h,marginLeft:-w/2,marginTop:-h/2});return w;};
  const larvaWidth=art.larva.offsetWidth,silkScale=size(art.larva,rects[0].width,p1.x)/larvaWidth;
  size(art.cocoon,rects[1].width,Infinity);size(art.butterfly,rects[2].width,p2.x);
  const legs=art.segments.map(s=>s.firstElementChild),left=art.butterfly.querySelector('.butterfly-wing--left'),right=art.butterfly.querySelector('.butterfly-wing--right');
  gsap.set(art.wrap,{visibility:'visible'});gsap.set(art.carrier,p1);
  gsap.set(art.larva,{opacity:1,scale:1});gsap.set(art.silk,{scale:silkScale});
  gsap.set(art.cocoon,{opacity:0,scale:.8,transformOrigin:'65% 21%'}); // it hangs, grows and sways from its twig
  gsap.set(art.butterfly,{opacity:0,scale:.45,y:0});
  // the stand-in caterpillar takes the real one's place in the same frame; where the figures stack, the paper opening
  // covers the chrysalis as the stand-in appears in its place
  gsap.set(small?originalArts[1]:originalArts[0],{opacity:0});
  if(!small)realWings.forEach(wing=>{wing.style.animation='none';}); // held flat until the stand-in lands on it
  document.dispatchEvent(new CustomEvent('paper-scene',{detail:'readings'}));
  const tl=readTimeline=register(gsap.timeline({onComplete(){gsap.set(art.wrap,{visibility:'hidden'});gsap.set(originalArts,{opacity:1});realWings.forEach(wing=>{wing.style.animation='';});}}),small?originalArts[1]:sheet);
  tl.delay(.95);
  // the crawl: a ripple runs from tail to head (twice where it ripples in place, four times as it crosses the plate)
  const A=small?.75:1.55; // when it reaches the chrysalis
  if(!small)tl.to(originalArts.slice(1),{opacity:0,duration:.6,ease:'sine.inOut'},0).to(art.carrier,{x:p2.x,y:p2.y,duration:1.35,ease:'power2.inOut'},.2);
  tl.to(legs,{y:-5,duration:.25,ease:'sine.inOut',yoyo:true,repeat:small?1:3,stagger:{each:.03}},small?0:.15);
  // it curls into a ring as it arrives, is wrapped in silk, and the ring and the chrysalis cross-fade over the same moment
  art.segments.forEach((segment,i)=>{
   const cx=i*40+20,cy=212-.2*cx,a=(-210+i*18)*Math.PI/180,tx=320+105*Math.cos(a),ty=145+105*Math.sin(a);
   tl.to(segment,{x:tx-cx,y:ty-cy,rotation:(-210+i*18)+90,svgOrigin:cx+' '+cy,duration:1.15,ease:'power2.inOut'},A-.25+i*.013);
  });
  tl.to(art.silk.querySelector('path'),{strokeDashoffset:0,duration:.9,ease:'power1.inOut'},A+.35)
   .to(art.larva,{opacity:0,scale:.75,rotation:15,duration:.6,ease:'power1.in'},A+.8)
   .to(art.cocoon,{opacity:1,scale:1,duration:.7,ease:'power2.out'},A+.8)
   .to(art.silk,{opacity:0,duration:.45,ease:'sine.inOut'},A+1.35);
  // the chrysalis sways from its twig in four slow swings, swelling once
  const S=A+1.55,E=S+1.1,F=E+1.05,L=F+1.5; // sway, emerge, fly, land
  tl.to(art.cocoon,{keyframes:[{rotation:3,duration:.28,ease:'sine.inOut'},{rotation:-2.4,duration:.32,ease:'sine.inOut'},{rotation:1.4,duration:.28,ease:'sine.inOut'},{rotation:0,duration:.32,ease:'sine.inOut'}]},S)
   .to(art.cocoon,{scaleX:1.04,duration:.3,yoyo:true,repeat:1,ease:'sine.inOut'},S+.35)
  // it splits from the top and the butterfly flaps its way out, its wings ending flat just before it lands
   .to(art.halves[0],{x:-90,rotation:-28,svgOrigin:'210 80',opacity:0,duration:1.1,ease:'power2.out'},E)
   .to(art.halves[1],{x:95,rotation:30,svgOrigin:'210 80',opacity:0,duration:1.1,ease:'power2.out'},E)
   .to(art.butterfly,{opacity:1,duration:.5,ease:'power1.out'},E)
   .to(art.butterfly,{scale:1,duration:1,ease:'power3.out'},E)
   .fromTo(left,{rotationY:70},{rotationY:-12,duration:.24,repeat:8,yoyo:true,ease:'sine.inOut'},E)
   .fromTo(right,{rotationY:-70},{rotationY:12,duration:.24,repeat:8,yoyo:true,ease:'sine.inOut'},E)
   .to([left,right],{rotationY:0,duration:.3,ease:'sine.out'},E+2.16);
  if(!small){
   // one arc to its place (the carrier glides, the butterfly lifts and comes down within it) as the chrysalis and the
   // caterpillar return; it lands on the real butterfly (same size and place, wings flat), which shows beneath it before
   // the stand-in goes and its wings flap on from flat
   tl.to(art.carrier,{x:p3.x,y:p3.y,duration:1.5,ease:'power2.inOut'},F)
    .to(art.butterfly,{keyframes:[{y:-28,duration:.75,ease:'sine.out'},{y:0,duration:.75,ease:'sine.in'}]},F)
    .to(originalArts[1],{opacity:1,duration:1,ease:'sine.inOut'},F+.1)
    .to(originalArts[0],{opacity:1,duration:1,ease:'sine.inOut'},F+.3)
    .to(originalArts[2],{opacity:1,duration:.4,ease:'sine.inOut'},L)
    .set(art.butterfly,{opacity:0},L+.4)
    .call(()=>realWings.forEach(wing=>{wing.style.animation='';}),[],L+.4);
  }else{
   // it flies off up and to the right, fading, as the real chrysalis returns to its place
   tl.to(art.carrier,{x:p2.x+70,y:p2.y-90,duration:1.6,ease:'power1.in'},F)
    .to(art.butterfly,{opacity:0,scale:.8,duration:.8,ease:'sine.in'},F+.8)
    .to(originalArts[1],{opacity:1,duration:1,ease:'sine.inOut'},F+.6);
  }
 }
 function init(){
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
