/* Living Collage: shallow artwork depth, soft arrivals, and short form-state transitions. */
(() => {
  'use strict';
  const root=document.documentElement;
  root.classList.remove('ink-pending');root.classList.add('has-living-collage');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fullDemo=new URLSearchParams(location.search).get('full-motion')==='1';
  root.classList.toggle('is-motion-demo',fullDemo);
  const allowsMotion=()=>fullDemo||!reduced.matches;
  const shared=window.NyalaMotion ||= {};
  const controller=shared.livingCollage={ready:false,allowsMotion};
  const {gsap,ScrollTrigger}=window;

  // A full-motion test link is local to this visit; it never changes system preferences.
  if(fullDemo)document.querySelectorAll('a[href]').forEach(a=>{
    if(a.getAttribute('href').startsWith('#'))return;
    const url=new URL(a.href,location.href);
    if(url.origin!==location.origin||!/(?:\/|\/(?:index|book|contact|reviews)\.html)$/.test(url.pathname))return;
    url.searchParams.set('full-motion','1');a.href=url.href;
  });

  // The most visible background is the only one decoding. Still posters serve reduced motion, except the landing
  // video, which always plays (user decision 2026-11-30: it's the collage itself, a calm loop, not a moving effect).
  const videos=[...document.querySelectorAll('video')];
  const alwaysPlays=video=>video.classList.contains('hero-video');
  let videoFrame=0;
  function syncVideos(){
    videoFrame=0;let active=null,most=100;
    if(!document.hidden)for(const video of videos){
      if(!allowsMotion()&&!alwaysPlays(video))continue;
      const r=(video.closest('section')||video).getBoundingClientRect();
      const visible=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));
      if(visible>most){most=visible;active=video;}
    }
    for(const video of videos){video.muted=true;video.playbackRate=1;if(video===active)video.play().catch(()=>{});else video.pause();}
  }
  function scheduleVideos(){if(!videoFrame)videoFrame=requestAnimationFrame(syncVideos);}
  addEventListener('scroll',scheduleVideos,{passive:true});addEventListener('resize',scheduleVideos);
  document.addEventListener('visibilitychange',syncVideos);reduced.addEventListener('change',syncVideos);syncVideos();
  if(!gsap){controller.ready=true;return;}

  function reveal(el,{art=false,delay=0,duration=.85}={}){
    if(!el||el.closest('[hidden]'))return;
    const move=allowsMotion();
    gsap.fromTo(el,move?{opacity:.2,y:art?20:12,rotation:art?-.8:0}:{opacity:.8},{
      opacity:1,y:0,rotation:0,duration:move?duration:.16,delay:move?delay:0,ease:'power3.out',
      overwrite:'auto',clearProps:'opacity,visibility,transform,filter,clipPath',
    });
  }
  shared.reveal=reveal;
  function observe(el,play){
    if(!el)return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();play();}},
      {rootMargin:'0px 0px -7% 0px',threshold:.06});observer.observe(el);
  }
  const hero=document.querySelector('.hero--collage');
  function heroArrival(){
    const delay=Math.min(shared.arrivalDelay||0,.35);
    reveal(hero.querySelector('h1'),{delay});reveal(hero.querySelector('.hero-lede'),{delay:delay+.16});
    const action=hero.querySelector('.hero-act');
    if(action)gsap.fromTo(action,{opacity:allowsMotion()?.3:.8},{opacity:1,duration:allowsMotion()?.4:.16,delay:allowsMotion()?delay+.3:0,clearProps:'opacity'});
  }
  observe(document.querySelector('.plate-head'),()=>reveal(document.querySelector('.plate-head')));
  document.querySelectorAll('.specimen').forEach((specimen,index)=>observe(specimen,()=>{
    const figure=specimen.querySelector('.specimen-fig');reveal(figure,{art:true,delay:index*.055});
    [...specimen.children].filter(el=>el!==figure&&el.tagName!=='DETAILS').forEach((el,i)=>reveal(el,{delay:Math.min(.3,.12+i*.045)}));
  }));
  const note=document.querySelector('.plate-note');observe(note,()=>reveal(note));
  const closing=document.querySelector('.close');
  observe(closing,()=>{reveal(closing.querySelector('h2')||closing.querySelector('p'));reveal(closing.querySelector('.close-act'),{delay:.12});});
  // The chosen cover, walnut boards, flurry and page turns retain their original mechanics.
  (window.NyalaGuestbook?.opened||Promise.resolve()).then(()=>{
    const intro=document.querySelector('.book-page--left');if(!intro)return;
    [...intro.children].filter(el=>!el.classList.contains('leaf-shade')).forEach((el,i)=>reveal(el,{delay:Math.min(.25,i*.06)}));
  });

  // Form state stays owned by booking.js/contact.js. Motion watches their existing changes.
  const intro=document.querySelector('.intake-intro');if(intro)reveal(intro,{delay:Math.min(shared.arrivalDelay||0,.35)});
  const form=document.getElementById('intake');
  if(form){
    reveal(form.querySelector('.step:not([hidden])'),{duration:.32});
    new MutationObserver(records=>{
      const shown=[...new Set(records.filter(r=>r.oldValue!==null&&!r.target.hidden).map(r=>r.target))];
      const outer=shown.filter(el=>!el.closest('[hidden]')&&!el.closest('.step-nav')&&!shown.some(other=>other!==el&&other.contains(el)));
      outer.forEach(el=>reveal(el,{duration:.32}));
    }).observe(form,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
    const sub=document.getElementById('pane-sub');if(sub)new MutationObserver(()=>reveal(sub,{duration:.3})).observe(sub,{childList:true});
    for(const panel of document.querySelectorAll('.datepick-show'))new MutationObserver(()=>reveal(panel,{duration:.3})).observe(panel.querySelector('.datepick-num'),{childList:true});
    const thanks=document.getElementById('thanks');if(thanks)new MutationObserver(()=>{if(!thanks.hidden)reveal(thanks);}).observe(thanks,{attributes:true,attributeFilter:['hidden']});
  }
  const contact=document.getElementById('contact');if(contact)reveal(contact,{delay:.12,duration:.5});

  // Responsive contexts remove their transforms/listeners when pointer or motion preference changes.
  gsap.matchMedia().add({normal:'(prefers-reduced-motion: no-preference)',fine:'(hover:hover) and (pointer:fine)',always:'all'},context=>{
    if(!fullDemo&&!context.conditions.normal)return;
    const fine=context.conditions.fine,video=hero?.querySelector('.hero-video'),listeners=[];
    const listen=(el,event,fn)=>{el.addEventListener(event,fn);listeners.push(()=>el.removeEventListener(event,fn));};
    if(video&&ScrollTrigger){
      const overscan=()=>{
        const h=video.offsetHeight||innerHeight,w=video.offsetWidth||innerWidth;
        return 1+Math.max(.025,2*(h*.008+2)/h,4/w);
      };
      gsap.fromTo(video,{scale:overscan,yPercent:.6},{scale:overscan,yPercent:-.8,ease:'none',
        scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:.8,invalidateOnRefresh:true}});
    }
    const shell=document.querySelector('.book-shell');
    if(shell&&fine){
      const rx=gsap.quickTo(shell,'rotationX',{duration:.65,ease:'power3.out'}),ry=gsap.quickTo(shell,'rotationY',{duration:.65,ease:'power3.out'});
      listen(shell,'pointermove',e=>{if(e.pointerType!=='mouse'||!allowsMotion())return;const r=shell.getBoundingClientRect();rx(-(e.clientY-r.top-r.height/2)/r.height*1.5);ry((e.clientX-r.left-r.width/2)/r.width*2);});
      listen(shell,'pointerleave',()=>{rx(0);ry(0);});
    }
    return()=>listeners.forEach(remove=>remove());
  });

  // Preserve the specimen plate's connecting line and calculate it from the unchanged artwork.
  const sheet=document.querySelector('.plate-sheet'),pathSvg=sheet?.querySelector('.plate-path');
  let growth;
  function drawGrowth(){
    if(!pathSvg||!ScrollTrigger)return;growth?.scrollTrigger?.kill();growth?.kill();pathSvg.replaceChildren();
    if(innerWidth<1101)return;
    const box=sheet.getBoundingClientRect();
    const figures=[...sheet.querySelectorAll('.specimen-art')].map(el=>{const r=el.getBoundingClientRect();return {l:r.left-box.left,r:r.right-box.left,y:r.top-box.top+r.height/2};});
    if(figures.length<3)return;
    const points=[[figures[0].l-70,figures[0].y+46,figures[0].l-16,figures[0].y]];
    for(let i=0;i<2;i++)points.push([figures[i].r+16,figures[i].y,figures[i+1].l-16,figures[i+1].y]);
    points.push([figures[2].r+16,figures[2].y,figures[2].r+74,figures[2].y-52]);
    pathSvg.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
    const ns='http://www.w3.org/2000/svg',defs=document.createElementNS(ns,'defs'),lines=[];
    points.forEach(([x1,y1,x2,y2],i)=>{
      const dx=(x2-x1)*.55,d='M'+x1+' '+y1+' C'+(x1+dx)+' '+y1+' '+(x2-dx)+' '+y2+' '+x2+' '+y2;
      const mask=document.createElementNS(ns,'mask');mask.id='collage-growth-'+i;mask.setAttribute('maskUnits','userSpaceOnUse');
      const line=document.createElementNS(ns,'path');line.setAttribute('d',d);line.setAttribute('pathLength','1');line.setAttribute('class','plate-path-mask');mask.append(line);defs.append(mask);lines.push(line);
      const dots=document.createElementNS(ns,'path');dots.setAttribute('d',d);dots.setAttribute('class','plate-path-line');dots.setAttribute('mask','url(#'+mask.id+')');pathSvg.append(dots);
    });pathSvg.prepend(defs);
    if(allowsMotion()){gsap.set(lines,{strokeDasharray:'1 1',strokeDashoffset:1});growth=gsap.timeline({scrollTrigger:{trigger:sheet,start:'top 75%',end:'bottom 85%',scrub:.8}}).to(lines,{strokeDashoffset:0,ease:'none',duration:1,stagger:1});}
  }
  let growthFrame=0;
  function redraw(){cancelAnimationFrame(growthFrame);growthFrame=requestAnimationFrame(drawGrowth);}
  if(sheet)new ResizeObserver(redraw).observe(sheet);
  reduced.addEventListener('change',redraw);
  document.fonts.ready.then(()=>{if(hero)heroArrival();drawGrowth();ScrollTrigger?.refresh();controller.ready=true;});
})();
