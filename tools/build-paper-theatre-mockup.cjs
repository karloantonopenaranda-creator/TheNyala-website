/* Add a second, isolated direction on top of the current no-circle study. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=path.join(root,'mockups/celestial'),out=path.join(root,'mockups/paper-theatre');
fs.mkdirSync(out,{recursive:true});
const read=file=>fs.readFileSync(path.join(source,file),'utf8');
for(const file of ['home.html','book.html','contact.html','core-motion.js','base-motion.js','guestbook.js','cocoon.js','boot.js','journey.css','source-manifest.json']){
 let text=read(file).replaceAll('nyala-celestial-sheet','nyala-paper-theatre-sheet');
 if(file.endsWith('.html'))text=text.replace('journey.css?v=2-no-circles','journey.css?v=paper-4').replace('src="guestbook.js"','src="guestbook.js?v=4-book-butterflies"').replace('<script src="journey.js?v=2-no-circles" defer></script>','<link rel="stylesheet" href="paper.css?v=4-book-butterflies">\n<script src="paper.js?v=3-whole-sheet" defer></script>\n<script src="book-flight.js?v=4-book-butterflies" defer></script>\n<script src="journey.js?v=paper-4-book-butterflies" defer></script>');
 if(file==='guestbook.js'){
  const hook=(from,to)=>{if(!text.includes(from))throw new Error('Book hook missing: '+from);text=text.replace(from,to);};
  hook('  function close() {','  let openingTimeline, settlingTimeline;\n  function close() {\n    openingTimeline?.kill(); settlingTimeline?.kill();\n    stage.querySelectorAll(".is-flurry").forEach(el => el.remove());\n    window.NyalaBookFlight?.clear();');
  hook('const tl = gsap.timeline({ onComplete: () => settle(flurry, one) });','const tl = openingTimeline = gsap.timeline({ onComplete: () => settle(flurry, one) });');
  hook('    });\n  }\n\n  // hand over from the flurry','    });\n    window.NyalaBookFlight?.opening(tl, one);\n  }\n\n  // hand over from the flurry');
  hook("    book.classList.remove('is-bare');\n    gsap.timeline({","    book.classList.remove('is-bare');\n    settlingTimeline = gsap.timeline({");
  hook(".to(turns, { autoAlpha: 1, duration: .5, ease: 'power1.out' }, .15);",".to(turns, { autoAlpha: 1, duration: .5, ease: 'power1.out' }, .15);\n    window.NyalaBookFlight?.settling(settlingTimeline);");
 }
 fs.writeFileSync(path.join(out,file),text);
}
let journey=read('journey.js').replaceAll('/mockups/celestial/','/mockups/paper-theatre/').replaceAll('Celestial Metamorphosis','Paper Theatre');
const replace=(from,to)=>{if(!journey.includes(from))throw new Error('Preview hook missing: '+from);journey=journey.replace(from,to);};
replace("status('The stars align');","status('The paper unfolds');document.dispatchEvent(new CustomEvent('paper-scene',{detail:'hero'}));");
replace('  readTimeline=register(',"  document.dispatchEvent(new CustomEvent('paper-scene',{detail:'readings'}));\n  readTimeline=register(");
replace('  const tl=readTimeline;','  const tl=readTimeline;tl.delay(.95);');
// The actual cover opening releases the flock from between the pages.
const reviewsStart=journey.indexOf(' function reviews(){'),reviewsEnd=journey.indexOf(' function go(',reviewsStart);
if(reviewsStart<0||reviewsEnd<0)throw new Error('Reviews scene missing');
journey=journey.slice(0,reviewsStart)+` function reviews(){
  if(!flight)return;removeTimeline(reviewTimeline);startedReview=true;
  gsap.set(flight,{visibility:'hidden'});status('Stories take flight');
  window.NyalaBookFlight.open();
 }
`+journey.slice(reviewsEnd);
replace("[],12.4).call(reviews,[],13.65).call(()=>status('Preview complete'),[],18.8)","[],13.5).call(reviews,[],14.75).call(()=>status('Preview complete'),[],20.2)");
replace("<a href=\"index.html\">The concept</a>","<a href=\"index.html\">Compare directions</a>");
fs.writeFileSync(path.join(out,'journey.js'),journey);
console.log('Built independent Paper Theatre preview. Existing study and production remain unchanged.');
