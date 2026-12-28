/* Main Reviews book: one source review per leaf, with a fixed attribution. */
(() => {
 'use strict';
 const assets=new URL('../assets/engravings/',document.currentScript.src);
 const illustrations={tarot:'caterpillar.webp',chart:'chrysalis.webp',combo:'butterfly.webp'};
 function field(cls,label,text){
  const p=document.createElement('p');p.className=cls;
  const prefix=document.createElement('span');prefix.className='sr-only';prefix.textContent=label+': ';
  p.append(prefix,text);return p;
 }
 function engraving(type){
  const art=document.createElement('img');art.className='review-page-engraving';art.dataset.reading=type;
  art.src=new URL(illustrations[type]||illustrations.tarot,assets).href;art.alt='';art.width=120;art.height=62;art.decoding='async';
  return art;
 }
 // A page with no review takes the same form, with no ruled lines or heading (2026-12-01): the reading's engraving
 // above one line where the words will go, or with neither, plain paper.
 function blank(page,type,line){
  page.classList.add('journal-review','journal-review--blank');
  const entry=document.createElement('div');entry.className='ledger-entry';
  if(type)entry.append(engraving(type));
  if(line){
   const p=document.createElement('p');p.className='review-blank-line';p.textContent=line;entry.append(p);
   page.removeAttribute('aria-hidden');
  }
  page.querySelector('.ledger-lines').replaceChildren(entry);
  return page;
 }
 function fill(page,source,index,total){
  page.classList.add('journal-review','journal-review--long');page.removeAttribute('aria-hidden');
  const type=source.dataset.reading||'tarot',entry=document.createElement('article');
  entry.className='ledger-entry';entry.setAttribute('aria-label','Review '+(index+1)+' of '+total);
  const sample=source.querySelector('.review-sample-note');
  if(sample){const note=sample.cloneNode(true);note.className='le-sample';entry.append(note);entry.classList.add('is-sample');}
  // Sample text remains visible and labeled, but is excluded from Google snippets.
  if(sample){page.setAttribute('data-nosnippet','');}
  entry.append(engraving(type));
  const quote=document.createElement('blockquote'),words=document.createElement('div');quote.className='le-text';words.className='review-words';
  for(const child of source.querySelector('blockquote')?.childNodes||[])words.append(child.cloneNode(true));
  quote.append(words);quote.tabIndex=0;quote.setAttribute('aria-label','Review text');entry.append(quote);
  // Selecting or scrolling a review must not turn the desktop leaf.
  quote.addEventListener('click',event=>event.stopPropagation());
  const by=source.querySelector('.review-by'),name=by?.querySelector('b')?.textContent.trim()||'';
  const [reading='',date='']=(by?.querySelector('span')?.textContent||'').split('·').map(text=>text.trim());
  const signature=document.createElement('footer');signature.className='review-page-signature';
  if(name)signature.append(field('le-name','Name',name));
  if(reading)signature.append(field('le-reading','Reading',reading));
  if(date)signature.append(field('le-date','Date',date));
  entry.append(signature);page.querySelector('.ledger-lines').replaceChildren(entry);
  return page;
 }
 window.NyalaReviewPage={fill,blank};
})();
