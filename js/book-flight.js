/* A finite flock released by the book's own opening timeline. */
(() => {
 'use strict';
 const {gsap}=window,state=window.NyalaExperience;
 const book=document.querySelector('.book'),shell=document.querySelector('.book-shell');
 if(!gsap||!state||!book||!shell)return;
 const layer=document.createElement('div');layer.className='book-butterfly-flock';
 layer.setAttribute('aria-hidden','true');layer.inert=true;shell.append(layer);
 const timelines=new Map();let flock;
 const visible=()=>{const r=book.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight;};
 function sync(){
  if(!state.allowsMotion()&&!state.paused){
   clearFlock();
   // Finish a partially opened book when reduced motion is enabled during the flight.
   for(const tl of timelines.values())tl.progress(1);
   timelines.clear();return;
  }
  const pause=!state.allowsMotion()||document.hidden||!visible();
  for(const tl of timelines.values())if(tl.progress()<1)tl.paused(pause);
 }
 function track(name,tl){
  timelines.get(name)?.kill();timelines.set(name,tl);sync();
 }
 function clearFlock(){flock?.kill();flock=null;timelines.delete('flock');layer.replaceChildren();layer.style.visibility='hidden';}
 function clear(){clearFlock();for(const tl of timelines.values())tl.kill();timelines.clear();}
 function release(one){
  clearFlock();if(!state.allowsMotion())return;
  const original=document.querySelector('.specimen--three .butterfly');if(!original)return;
  const b=book.getBoundingClientRect(),s=shell.getBoundingClientRect(),small=innerWidth<=640;
  const origin={x:b.left-s.left+b.width*(one?.44:.51),y:b.top-s.top+b.height*.59};
  const count=small?12:18,spread=[-.88,.72,-.32,.94,-.62,.24,-.96,.48,-.12,.82,-.46,.08,-.76,.58,-.22,.36,-.54,.98];
  const clamp=(min,max,value)=>Math.max(min,Math.min(max,value));
  layer.style.visibility='visible';
  flock=gsap.timeline({onComplete(){layer.replaceChildren();layer.style.visibility='hidden';timelines.delete('flock');flock=null;}});
  for(let i=0;i<count;i++){
   const side=spread[i],variation=(i*7%11)/10,size=(small?36:48)+variation*(small?25:42);
   const carrier=document.createElement('div');carrier.className='book-butterfly';carrier.style.width=size+'px';
   const art=original.cloneNode(true);art.removeAttribute('aria-label');art.classList.remove('is-flapping');
   for(const img of art.querySelectorAll('img')){img.loading='eager';img.alt='';}
   carrier.append(art);layer.append(carrier);
   const p0={x:origin.x+(i%3-1)*12,y:origin.y+(i%4-1.5)*15};
   const p3={x:clamp(-s.left+size*.6+10,innerWidth-s.left-size*.6-10,origin.x+side*b.width*(small?.6:.76)),y:b.top-s.top-85-variation*130+Math.abs(side)*175};
   const p1={x:p0.x+side*35,y:p0.y-b.height*.34};
   const p2={x:p3.x-side*(small?55:100),y:p3.y+55+variation*80};
   const at=(one?.48:.62)+i*.075+Math.floor(i/6)*.12,duration=3.05+variation*.8;
   const position={t:0};carrier.dataset.originX=p0.x;carrier.dataset.originY=p0.y;
   gsap.set(carrier,{x:p0.x,y:p0.y,xPercent:-50,yPercent:-50,opacity:0});
   gsap.set(art,{scale:.28,rotation:side*16});
   flock.to(position,{t:1,duration,ease:'none',onUpdate(){
    const t=position.t,u=1-t;
    gsap.set(carrier,{x:u*u*u*p0.x+3*u*u*t*p1.x+3*u*t*t*p2.x+t*t*t*p3.x,y:u*u*u*p0.y+3*u*u*t*p1.y+3*u*t*t*p2.y+t*t*t*p3.y+Math.sin(t*Math.PI*4+i)*5*Math.sin(t*Math.PI)});
   }},at)
    .to(carrier,{opacity:1,duration:.12},at)
    .to(art,{scale:1,duration:.65,ease:'power2.out'},at)
    .to(art,{rotation:side*38,duration,ease:'sine.inOut'},at)
    .to(carrier,{opacity:0,duration:.65,ease:'power1.in'},at+duration-.65);
   const beat=.12+(i%5)*.017,repeats=Math.ceil(duration/beat);
   flock.fromTo(art.querySelector('.butterfly-wing--left'),{rotationY:12},{rotationY:76,duration:beat,repeat:repeats,yoyo:true,ease:'sine.inOut'},at)
    .fromTo(art.querySelector('.butterfly-wing--right'),{rotationY:-12},{rotationY:-76,duration:beat,repeat:repeats,yoyo:true,ease:'sine.inOut'},at+.025);
  }
  track('flock',flock);
 }
 function opening(tl,one){if(state.allowsMotion()){track('cover',tl);release(one);}}
 function settling(tl){if(state.allowsMotion())track('pages',tl);else if(!state.paused)tl.progress(1);}
 function open(){
  if(!book.classList.contains('is-closed'))window.NyalaGuestbook.close();
  window.NyalaGuestbook.open();
 }
 document.addEventListener('nyala-motion-change',sync);document.addEventListener('visibilitychange',sync);
 addEventListener('scroll',sync,{passive:true});addEventListener('resize',clearFlock);
 window.NyalaBookFlight={open,opening,settling,clear,timelines,get flock(){return flock;}};
 const arrival=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){arrival.disconnect();open();}
 },{threshold:.35});
 arrival.observe(book);
})();
