/* One isolated hybrid study; never writes to the production pages. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups/celestial');
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sources=['index.html','book.html','contact.html','css/style.css','css/living-collage.css',...fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f)];
fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify({sources:Object.fromEntries(sources.map(f=>[f,crypto.createHash('sha256').update(read(f)).digest('hex')]))},null,2));
for(const page of ['index','book','contact']){
 let html=read(page+'.html').replace(/<script>document\.documentElement\.classList\.add\('has-living-collage'\);[\s\S]*?<\/script>/,'<script src="boot.js"></script>');
 html=html.replace(/\b(src|href|poster)="(assets\/|css\/|js\/)/g,'$1="../../$2').replace(/href="index\.html/g,'href="home.html');
 for(const [src,dst] of [['motion','core-motion'],['living-collage','base-motion'],['guestbook','guestbook'],['cocoon','cocoon']])html=html.replace(new RegExp('src="\\.\\./\\.\\./js/'+src+'\\.js[^"\\n]*"','g'),'src="'+dst+'.js"');
 html=html.replace('</head>','<meta name="robots" content="noindex">\n<link rel="stylesheet" href="journey.css?v=2-no-circles">\n<script src="journey.js?v=2-no-circles" defer></script>\n</head>');
 fs.writeFileSync(path.join(out,page==='index'?'home.html':page+'.html'),html);
}
fs.writeFileSync(path.join(out,'core-motion.js'),read('js/motion.js').replaceAll('nyala-sheet','nyala-celestial-sheet'));
let base=read('js/living-collage.js').replace('const allowsMotion=()=>fullDemo||!reduced.matches;','const allowsMotion=()=>window.NyalaCelestialBoot.allowsMotion();').replace('if(shell&&fine){','if(false&&shell&&fine){');
const from=base.indexOf('  function reveal('),to=base.indexOf('  shared.reveal=reveal;',from);
base=base.slice(0,from)+`  function reveal(el){if(el)gsap.set(el,{clearProps:'opacity,visibility,transform,filter,clipPath'});}\n`+base.slice(to);
base=base.replace('if(hero)heroArrival();','').replace("reduced.addEventListener('change',syncVideos);syncVideos();","reduced.addEventListener('change',syncVideos);document.addEventListener('nyala-journey-motion',syncVideos);syncVideos();");
fs.writeFileSync(path.join(out,'base-motion.js'),base);
let book=read('js/guestbook.js').replaceAll('assets/','../../assets/').replace('const one = single.matches, calm = reduced.matches;','const one = single.matches, calm = !window.NyalaCelestialBoot.allowsMotion();');
book=book.replace("ScrollTrigger.create({ trigger: book, start: 'center 65%', end: 'max', once: true, onEnter: open });","window.NyalaGuestbook.open = open;\n  window.NyalaGuestbook.close = close;");
fs.writeFileSync(path.join(out,'guestbook.js'),book);
let cocoon=read('js/cocoon.js').replace('const active = visible && !document.hidden;','const active = visible && !document.hidden && window.NyalaCelestialBoot.allowsMotion();').replace("document.addEventListener('visibilitychange', sync);","document.addEventListener('visibilitychange', sync);document.addEventListener('nyala-journey-motion',sync);");
fs.writeFileSync(path.join(out,'cocoon.js'),cocoon);
console.log('Built celestial/metamorphosis preview copies; production untouched.');
