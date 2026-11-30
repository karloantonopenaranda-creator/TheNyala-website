/* Rebuild animation-only previews from the actual website. No production file is written. */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'mockups','motion');
fs.mkdirSync(out,{recursive:true});
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const sources=['index.html','book.html','contact.html','css/style.css',...fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f)];
const manifest={generatedAt:new Date().toISOString(),sources:Object.fromEntries(sources.map(f=>[f,hash(f)]))};
const removed=['ink','section-transitions','booking-motion','hero-video','ambient-paper','living-collage'];
for(const [source,destination] of [['index.html','home.html'],['book.html','book.html'],['contact.html','contact.html']]) {
  let html=fs.readFileSync(path.join(root,source),'utf8');
  html=html.replace(/<script>document\.documentElement\.classList\.add\('(?:ink-pending|has-living-collage)'\);[\s\S]*?<\/script>/,'<script src="boot.js"></script>');
  html=html.replace(/<link rel="stylesheet" href="css\/living-collage\.css[^"]*"[^>]*>\s*/,'');
  for(const name of removed)html=html.replace(new RegExp('<script src="js/'+name+'\\.js[^"\\n]*"[^>]*><\\/script>\\s*','g'),'');
  html=html.replace(/\b(src|href|poster)="(assets\/|css\/|js\/)/g,'$1="../../$2');
  html=html.replace(/href="index\.html([?#][^"]*)?"/g,'href="home.html$1"');
  html=html.replace(/href="reviews\.html"/g,'href="home.html#reviews"');
  html=html.replace(/src="\.\.\/\.\.\/js\/motion\.js"/g,'src="core-motion.js"');
  html=html.replace(/src="\.\.\/\.\.\/js\/guestbook\.js[^"\n]*"/g,'src="guestbook.js"');
  html=html.replace(/src="\.\.\/\.\.\/js\/contact\.js"/g,'src="contact.js"');
  html=html.replace('</head>','<meta name="robots" content="noindex">\n<link rel="stylesheet" href="motion.css">\n<script src="motion.js" defer></script>\n</head>');
  // Baseline comparisons use this exact original UI; these copies change motion only.
  fs.writeFileSync(path.join(out,destination),html);
}
fs.writeFileSync(path.join(out,'core-motion.js'),fs.readFileSync(path.join(root,'js/motion.js'),'utf8').replaceAll('nyala-sheet','nyala-motion-preview-sheet'));
fs.writeFileSync(path.join(out,'guestbook.js'),fs.readFileSync(path.join(root,'js/guestbook.js'),'utf8').replaceAll('assets/','../../assets/'));
// The contact behavior calls the old Ink helper during setup and on confirmation.
// Redirect those two animation calls; keep validation and form behavior verbatim.
let contact=fs.readFileSync(path.join(root,'js/contact.js'),'utf8');
contact=contact.replace(/if \(gsap && Ink && intro\) \{[^\n]+\}\r?\n  else ready\(\);/,'ready();');
contact=contact.replace('if (gsap && Ink) Ink.write(thanks).play();','window.NyalaMotionPreview?.reveal(thanks);');
contact=contact.replace('window.NyalaMotion?.reveal?.(thanks);','window.NyalaMotionPreview?.reveal(thanks);');
fs.writeFileSync(path.join(out,'contact.js'),contact);
// A live scroll experiment on the same home UI; the main motion studies stay separate.
let morph=fs.readFileSync(path.join(out,'home.html'),'utf8');
morph=morph.replace('<script src="motion.js" defer></script>','<script src="morph.js?v=20261128-scroll-morph-1" defer></script>');
morph=morph.replace('</head>','<link rel="stylesheet" href="morph.css?v=20261128-scroll-morph-1">\n</head>');
morph=morph.replace('<title>TheNyala', '<title>Scroll morph test · TheNyala');
fs.writeFileSync(path.join(out,'morph.html'),morph);
fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Built animation-only copies of home, intake and contact. Production files untouched.');
