/* Isolated asset/motion studies. The selected production site is only read. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups/enhancements');fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sources=['index.html','book.html','contact.html','css/style.css','css/living-collage.css',...fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f)];
const manifest={createdAt:new Date().toISOString(),sources:Object.fromEntries(sources.map(f=>[f,crypto.createHash('sha256').update(read(f)).digest('hex')]))};
for(const page of ['index','book','contact']){
 let html=read(page+'.html').replace(/<script>document\.documentElement\.classList\.add\('has-living-collage'\);[\s\S]*?<\/script>/,'<script src="boot.js"></script>');
 html=html.replace(/\b(src|href|poster)="(assets\/|css\/|js\/)/g,'$1="../../$2');
 html=html.replace(/href="index\.html/g,'href="home.html').replace(/href="reviews\.html/g,'href="home.html#reviews');
 for(const [source,destination] of [['motion','core-motion'],['living-collage','base-motion'],['guestbook','guestbook'],['cocoon','cocoon']])html=html.replace(new RegExp('src="\\.\\./\\.\\./js/'+source+'\\.js[^"\\n]*"','g'),'src="'+destination+'.js"');
 html=html.replace('</head>','<meta name="robots" content="noindex">\n<link rel="stylesheet" href="study.css?v=1">\n<script src="study.js?v=1" defer></script>\n</head>');
 fs.writeFileSync(path.join(out,page==='index'?'home.html':page+'.html'),html);
}
fs.writeFileSync(path.join(out,'core-motion.js'),read('js/motion.js').replaceAll('nyala-sheet','nyala-enhancement-sheet'));
fs.writeFileSync(path.join(out,'guestbook.js'),read('js/guestbook.js').replaceAll('assets/','../../assets/'));
let cocoon=read('js/cocoon.js').replace('const active = visible && !document.hidden;','const active = visible && !document.hidden && window.NyalaStudyBoot.allowsMotion();').replace('const calm = reduced.matches;','const calm = window.NyalaStudyBoot.profile === "ritual";');
cocoon=cocoon.replace('document.addEventListener(\'visibilitychange\', sync);','document.addEventListener(\'visibilitychange\', sync);\n  document.addEventListener(\'nyala-study-motion\', sync);');
fs.writeFileSync(path.join(out,'cocoon.js'),cocoon);
let base=read('js/living-collage.js').replace('const allowsMotion=()=>fullDemo||!reduced.matches;','const allowsMotion=()=>window.NyalaStudyBoot.allowsMotion();');
const start=base.indexOf('  function reveal('),end=base.indexOf('  shared.reveal=reveal;',start);
base=base.slice(0,start)+`  function reveal(el,{art=false,delay=0,duration=.85}={}){
    if(!el||el.closest('[hidden]'))return;
    const profile=window.NyalaStudyBoot.profile,move=allowsMotion();
    let from={opacity:.8},to={opacity:1,y:0,rotation:0,scale:1,filter:'blur(0px)',clipPath:'inset(0% 0% 0% 0%)'};
    if(move&&profile==='ink')from={opacity:.2,clipPath:'inset(0% 100% 0% 0%)',y:0};
    if(move&&profile==='paper')from={opacity:.25,y:art?30:14,rotation:art?-2.4:0,scale:art?.96:1};
    if(move&&profile==='ritual')from={opacity:.25,y:art?8:5,filter:art?'blur(0px)':'blur(3px)',scale:art?.985:1};
    gsap.fromTo(el,from,{...to,duration:move?(profile==='ritual'?1.1:art?1:duration):.12,delay:move?delay:0,ease:'power3.out',overwrite:'auto',clearProps:'opacity,visibility,transform,filter,clipPath'});
  }
`+base.slice(end);
// The preview owns new figure treatments, so remove the original arrival on their parent.
// Individual engraving walking/flapping/stirring loops remain intact.
base=base.replace('reduced.addEventListener(\'change\',syncVideos);syncVideos();','reduced.addEventListener(\'change\',syncVideos);document.addEventListener(\'nyala-study-motion\',syncVideos);syncVideos();');
base=base.replace("video.playbackRate=1;","video.playbackRate=window.NyalaStudyBoot.profile==='ritual'?.8:1;");
// No cursor tilt in these studies; the book itself already has its opening and page turns.
base=base.replace('if(shell&&fine){','if(false&&shell&&fine){');
fs.writeFileSync(path.join(out,'base-motion.js'),base);
fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Built independent home, intake and contact previews; production files unchanged.');
