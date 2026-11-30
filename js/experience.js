/* Shared state for the selected site animations. The main site owns the experience. */
(() => {
 'use strict';
 const root=document.documentElement,query=new URLSearchParams(location.search),preference=matchMedia('(prefers-reduced-motion: reduce)');
 // Localhost is the owner's working preview. Show the approved motion and labeled
 // sample leaves by default; public hosts continue to use visitor preferences.
 // Explicit zero values let local checks reproduce the public experience.
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 if(local){
  for(const key of ['full-motion','preview'])if(!query.has(key))query.set(key,'1');
  const next=new URL(location.href);next.search=query.toString();
  if(next.href!==location.href)history.replaceState(history.state,'',next.href);
 }
 const state=window.NyalaExperience={paused:false,fullMotion:query.get('full-motion')==='1',allowsMotion:()=>!state.paused&&(state.fullMotion||!preference.matches)};
 function sync(){root.classList.toggle('scene-still',!state.allowsMotion());document.dispatchEvent(new Event('nyala-motion-change'));}
 state.setPaused=value=>{state.paused=Boolean(value);sync();};
 root.classList.add('has-living-collage','has-site-scenes','paper-theatre');
 root.classList.toggle('is-motion-demo',state.fullMotion);root.classList.toggle('scene-still',!state.allowsMotion());
 try{if(sessionStorage.getItem('nyala-sheet')){sessionStorage.removeItem('nyala-sheet');root.classList.add('is-arriving');}}catch{}
 preference.addEventListener('change',sync);
})();
