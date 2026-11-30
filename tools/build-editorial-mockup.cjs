/* Generate an isolated layout study using the current site's actual content and artwork. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'mockups/editorial');
fs.mkdirSync(out,{recursive:true});
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const relocate=s=>s.replace(/\b(src|href|poster)="(assets\/|css\/|js\/)/g,'$1="../../$2');
const source=read('index.html');
const specimens=source.match(/<ol class="specimens">[\s\S]*?<\/ol>/)?.[0];
const reviews=source.match(/<section class="guestbook"[\s\S]*?<\/section>/)?.[0];
if(!specimens||!reviews)throw new Error('The current specimens or review book could not be found.');
let offers=relocate(specimens).replace('class="specimens"','class="specimens folio-offers"');
['tarot','chart','combo'].forEach((id,i)=>{offers=offers.replace('class="specimen specimen--'+['one','two','three'][i]+'"','class="specimen specimen--'+['one','two','three'][i]+'" id="reading-'+id+'"');});
let book=relocate(reviews).replace(/<div class="ambient-paper[\s\S]*?<\/div>/,'');
book=book.replace('class="guestbook"','class="guestbook folio-guestbook"').replace('id="reviews"','id="review-book"').replace('aria-labelledby="reviews-title"','aria-labelledby="book-title"').replace('id="reviews-title"','id="book-title"');
// Sample testimonial markup stays out of the concept; the honest empty book is the preview.
book=book.replace(/<template id="review-samples">[\s\S]*?<\/template>/,'');
let html=read('mockups/editorial/index.template.html').replace('<!-- OFFERINGS -->',offers).replace('<!-- REVIEW BOOK -->',book);
fs.writeFileSync(path.join(out,'index.html'),html);
for(const page of ['book','contact']){
  let copy=relocate(read(page+'.html'));
  copy=copy.replace(/<script>document\.documentElement\.classList\.add\('has-living-collage'\);[\s\S]*?<\/script>/,'<script src="boot.js"></script>');
  copy=copy.replace(/<script src="\.\.\/\.\.\/js\/living-collage\.js[^\n]*<\/script>/,'');
  copy=copy.replace(/<link rel="stylesheet" href="\.\.\/\.\.\/css\/living-collage\.css[^\n]*>/,'');
  copy=copy.replace(/src="\.\.\/\.\.\/js\/motion\.js"/g,'src="core-motion.js"');
  copy=copy.replace('</head>','<meta name="robots" content="noindex">\n<link rel="stylesheet" href="editorial.css?v=1">\n<script src="editorial.js?v=1" defer></script>\n</head>');
  copy=copy.replace('<body','<body data-folio-page="'+page+'"');
  copy=copy.replace('<title>','<title>Design preview · ');
  copy=copy.replace('</body>','<div class="preview-return"><a href="index.html">Back to the mockup</a><button type="button" data-motion-toggle aria-pressed="false">Pause motion</button></div>\n</body>');
  fs.writeFileSync(path.join(out,page+'.html'),copy);
}
let core=read('js/motion.js').replaceAll('nyala-sheet','nyala-editorial-sheet').replace("const reduced = matchMedia('(prefers-reduced-motion: reduce)');","const reduced = window.NyalaFolioPreferences.reduced;");
core=core.replace('new Lenis({ allowNestedScroll: true })','new Lenis({ allowNestedScroll: true, smoothWheel: !reduced.matches, respectReducedMotion: false })');
core=core.replace("lenis.on('scroll', ScrollTrigger.update);","lenis.on('scroll', ScrollTrigger.update);\n    reduced.addEventListener('change', () => {\n      lenis.options.smoothWheel = !reduced.matches;\n      if (reduced.matches) lenis.scrollTo(lenis.actualScroll, { immediate: true });\n    });");
core=core.replace("{ duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4) }","{ immediate: reduced.matches, duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4) }");
fs.writeFileSync(path.join(out,'core-motion.js'),core);
fs.writeFileSync(path.join(out,'guestbook.js'),read('js/guestbook.js').replaceAll('assets/','../../assets/'));
fs.writeFileSync(path.join(out,'cocoon.js'),read('js/cocoon.js').replace("const reduced = matchMedia('(prefers-reduced-motion: reduce)');",'const reduced = window.NyalaFolioPreferences.reduced;').replace('const active = visible && !document.hidden;','const active = visible && !document.hidden && !reduced.matches;'));
const originals=['index.html','book.html','contact.html','css/style.css','css/living-collage.css',...fs.readdirSync(path.join(root,'js')).filter(p=>p.endsWith('.js')).map(p=>'js/'+p)];
fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify({generatedAt:new Date().toISOString(),sources:Object.fromEntries(originals.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')]))},null,2)+'\n');
console.log('Built isolated editorial home, intake, and contact. Production source files untouched.');
