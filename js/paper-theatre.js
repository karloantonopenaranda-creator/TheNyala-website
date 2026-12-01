(() => {
 'use strict';
 const {gsap}=window,state=window.NyalaExperience;if(!gsap||!state)return;
 document.documentElement.classList.add('paper-theatre');
 const hero=document.querySelector('.hero'),sheet=document.querySelector('.plate-sheet'),timelines=new Map();
 const make=(cls,html='')=>{const el=document.createElement('div');el.className=cls;el.innerHTML=html;el.setAttribute('aria-hidden','true');el.inert=true;return el;};
 let stage,panels=[],local;
 if(hero){
  stage=make('paper-hero-stage');hero.append(stage);
  local=make('paper-local-stage','<div class="paper-local-leaf"><img src="assets/engravings/chrysalis.webp" alt=""></div><div class="paper-local-leaf"><img src="assets/engravings/chrysalis.webp" alt=""></div>');sheet.append(local);
 }
 const visible=el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;};
 function clear(scene){const previous=timelines.get(scene);previous?.tl.kill();timelines.delete(scene);}
 function add(scene,el,complete){clear(scene);const tl=gsap.timeline({onComplete:complete});timelines.set(scene,{tl,el});return tl;}
 function cancel(){for(const scene of timelines.keys())clear(scene);hero?.classList.remove('paper-is-folding');if(stage)gsap.set([stage,local],{visibility:'hidden'});if(sheet)gsap.set(sheet,{clearProps:'transform,clipPath'});}
 function sync(){if(!state.allowsMotion()&&!state.paused){cancel();return;}for(const {tl,el} of timelines.values())if(tl.progress()<1)tl.paused(!state.allowsMotion()||document.hidden||!visible(el));}
 document.addEventListener('nyala-motion-change',sync);document.addEventListener('visibilitychange',sync);addEventListener('scroll',sync,{passive:true});
 function layoutPanels(){
  const video=hero.querySelector('video'),box=video.getBoundingClientRect(),parent=hero.getBoundingClientRect(),count=innerWidth<641?4:6;
  gsap.set(stage,{left:box.left-parent.left,top:box.top-parent.top,width:box.width,height:box.height});
  stage.replaceChildren();panels=[];
  // Phones unfold their own still (the first frame of nyala-hero-phone.mp4, the tall cut that fills the phone hero), so
  // the paper matches the video beneath.
  const phone=count===4,art=phone?{src:'nyala-hero-phone.webp?v=20261201-fill',w:1080,h:2600}:{src:'the-nyala-collage.webp',w:1920,h:1080};
  const scale=Math.max(box.width/art.w,box.height/art.h),bgWidth=art.w*scale,bgHeight=art.h*scale,offset=innerWidth>1000||phone?(box.width-bgWidth)/2:0;
  for(let i=0;i<count;i++){
   const panel=make('paper-panel');panel.style.cssText='left:'+i*100/count+'%;width:calc('+100/count+'% + 1px);background-image:url("assets/Background/'+art.src+'");background-size:'+bgWidth+'px '+bgHeight+'px;background-position:'+(offset-i*box.width/count)+'px 0;transform-origin:'+(i%2?'left':'right')+' center';stage.append(panel);panels.push(panel);
  }
 }
 function landing(){
  if(!hero||!state.allowsMotion())return;clear('hero');layoutPanels();
  gsap.set(stage,{visibility:'visible',opacity:1});hero.classList.add('paper-is-folding');
  const width=stage.getBoundingClientRect().width/panels.length;
  add('hero',hero,()=>{hero.classList.remove('paper-is-folding');gsap.set(stage,{visibility:'hidden'});})
   .fromTo(panels,{rotationY:i=>i%2?-76:76,x:i=>(panels.length/2-.5-i)*width*.55,z:i=>i%2?35:0,'--crease':.3},{rotationY:0,x:0,z:0,'--crease':0,duration:2.1,stagger:{amount:.42,from:'center'},ease:'power3.out'},0)
   .to(panels,{boxShadow:'0px 0px 0px rgba(42,12,7,0)',duration:.65},1.9)
   .call(()=>hero.classList.remove('paper-is-folding'),[],2.5)
   .to(stage,{opacity:0,duration:.45},2.5);
 }
 function readings(){
  if(!sheet||!state.allowsMotion())return;clear('readings');
  if(innerWidth<=1100){
   // The paper opens on the chrysalis itself, where the metamorphosis plays (js/site-scenes.js): centred on it, narrowed
   // on phones to stay inside the sheet, and its print the chrysalis's own size, so the figure doesn't jump as it closes.
   const figure=sheet.querySelector('.specimen--two .specimen-art'),r=figure.getBoundingClientRect(),s=sheet.getBoundingClientRect(),cx=r.left-s.left+r.width/2;
   const w=Math.min(260,s.width-40,innerWidth<=640?2*(cx-8):260),h=Math.max(210,r.height+24);
   gsap.set(local,{left:cx-w/2,top:r.top-s.top+r.height/2-h/2,width:w,height:h,opacity:1,visibility:'visible'});
   local.querySelectorAll('img').forEach((img,i)=>Object.assign(img.style,{width:r.width+'px',height:r.height+'px',top:(h-r.height)/2+'px',[i?'left':'right']:-r.width/2+'px'}));
   add('readings',figure,()=>gsap.set(local,{visibility:'hidden'}))
    .fromTo(local.children,{rotationY:0},{rotationY:i=>i?88:-88,duration:1.1,stagger:.1,ease:'power2.inOut'},0)
    .to(local,{opacity:0,duration:.3},.9);
  }else{
   // Keep the paper, border and text visible throughout the entrance.
   // A short settling movement replaces the mask that cut through the sheet.
   gsap.set(sheet,{clearProps:'transform,clipPath'});
   add('readings',sheet,()=>gsap.set(sheet,{clearProps:'transform'}))
    .fromTo(sheet,{rotationX:-4,y:12},{rotationX:0,y:0,duration:.9,ease:'power3.out'},0);
  }
 }
 const actions={hero:landing,readings};
 document.addEventListener('paper-scene',event=>actions[event.detail]?.());
 let resize;
 addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(cancel,180);});
 window.NyalaPaper={timelines,landing,readings};
})();
