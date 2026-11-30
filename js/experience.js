/* Shared state for the selected site animations. The main site owns the experience. */
(() => {
 'use strict';
 const root=document.documentElement,query=new URLSearchParams(location.search),preference=matchMedia('(prefers-reduced-motion: reduce)');
 // Full motion for every visitor, on every host (user decision 2026-12-01), even when a computer asks for reduced
 // motion; ?full-motion=0 turns it off for a check. Localhost is also the owner's working preview, so it shows the
 // labeled sample leaves by default (?preview=0 shows the public guest book); public hosts never do unless asked.
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 if(local&&!query.has('preview')){
  query.set('preview','1');
  const next=new URL(location.href);next.search=query.toString();
  if(next.href!==location.href)history.replaceState(history.state,'',next.href);
 }
 const state=window.NyalaExperience={paused:false,fullMotion:query.get('full-motion')!=='0',allowsMotion:()=>!state.paused&&(state.fullMotion||!preference.matches)};
 function sync(){root.classList.toggle('scene-still',!state.allowsMotion());document.dispatchEvent(new Event('nyala-motion-change'));}
 state.setPaused=value=>{state.paused=Boolean(value);sync();};
 root.classList.add('has-living-collage','has-site-scenes','paper-theatre');
 root.classList.toggle('is-motion-demo',state.fullMotion);root.classList.toggle('scene-still',!state.allowsMotion());
 try{if(sessionStorage.getItem('nyala-sheet')){sessionStorage.removeItem('nyala-sheet');root.classList.add('is-arriving');}}catch{}
 preference.addEventListener('change',sync);
})();
