(() => {
'use strict';
const one = (s,n=document)=>n.querySelector(s), all=(s,n=document)=>[...n.querySelectorAll(s)];
const menu=one('.nav-toggle'), nav=one('#main-nav'), drop=one('.services-menu');
const mobile=window.matchMedia('(max-width: 1090px)');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
  nav.classList.toggle('is-open',open);
  if (!open) drop.open=false;
}
menu.hidden=false;
menu.onclick=()=>toggleMenu(!nav.classList.contains('is-open'));
mobile.addEventListener('change',()=>toggleMenu(false));
document.addEventListener('keydown',e=>{
  if (e.key !=='Escape') return;
  if(drop.open){drop.open=false;one('summary',drop).focus()}
  else if(nav.classList.contains('is-open')){toggleMenu(false);menu.focus()}
});
document.addEventListener('click',e=>{
  if(!e.target.closest('.header-shell') || e.target.closest('a'))toggleMenu(false);
  else if (!e.target.closest('.services-menu'))drop.open=false;
});
document.addEventListener('focusin',e=>{
 if(!e.target.closest('.header-shell'))toggleMenu(false);
 if(!e.target.closest('.services-menu'))drop.open=false;
});
document.documentElement.classList.add('js');
function stepper(el, onMove){
  one('.next',el).onclick=()=>onMove(1);
  one('.prev',el).onclick=()=>onMove(-1);
  el.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault(); onMove(e.key==='ArrowRight'?1:-1);
    }
  });
  let x=0,y=0;
  el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchend',e=>{
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
   if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.7)onMove(dx<0?1:-1);
  },{passive:true});
}
const radiator=one('.radiator-show');
if(radiator){
 let pos=0;const choices=all('img',radiator);
 stepper(radiator,dir=>{
  pos=(pos+dir+choices.length)%choices.length;
  choices.forEach((img,i)=>img.hidden=i!==pos);
  one('[aria-live]',radiator).textContent=choices[pos].dataset.finish;
 })
}
const form=one('#quote-form');
if(form){
 const service=one('#enquiry-service'),hint=one('#enquiry-hint'),copyBtn=one('#copy-enquiry');
 const details={
 repair:'Include the boiler make, model, fault code and whether you have heating or hot water.',
 servicing:'Include the boiler make, model and last service date if you know it.',
 installation:'Tell us about your existing boiler, the property and how many bathrooms you have.',
 plumbing:'Tell us where the problem is and whether water is leaking now. For urgent leaks, call us directly.',
 heating:'Tell us which rooms are affected and what you would like to change.',
 bathroom:'Include approximate room dimensions and your preferred fittings. You can email photos separately.',
 landlord:'Include the appliance types, preferred dates and who will provide access.',
 commercial:'Include the site area, scope of work and planned start date.'
 };
 function help(){hint.textContent=details[service.value]||'';hint.hidden=!hint.textContent}
 help();service.addEventListener('change',help);
 if(navigator.clipboard && navigator.clipboard.writeText){
  copyBtn.hidden=false;
  copyBtn.onclick=async()=>{
   if(!form.reportValidity())return;
   const data=new FormData(form),status=one('#enquiry-status');
   const lines=['Hello P&H,','',service.selectedOptions[0].text,data.get('name'),data.get('phone'),data.get('email')||'',data.get('postcode'),'',data.get('details')];
   try{await navigator.clipboard.writeText(lines.join('\n'));if(copyBtn.disabled)return;status.textContent='Details copied. Paste them into your message to Morgan or Liam.'}
   catch{if(copyBtn.disabled)return;status.textContent='Copying is unavailable here. You can send the form or call us directly.'}
  }
 }
}
const stage=one('.showcase');
if(stage){
 const slides=all('.slide',stage);let pos=0;
 stepper(stage,dir=>{
  pos=(pos+dir+slides.length)%slides.length;
  slides.forEach((slide,i)=>{slide.classList.toggle('active',i===pos);slide.setAttribute('aria-hidden',i===pos?'false':'true')});
  one('.photo-link',stage).textContent=slides[pos].dataset.label;
 });
}
const reviews=one('.premium-reviews');
if(reviews){
 const items=all('.review-card',reviews);let pos=0;
 one('.review-grid',reviews).setAttribute('aria-live','polite');
 function show(dir){
   pos=(pos+dir+items.length)%items.length;
   items.forEach((el,i)=>{el.hidden=pos!==i});
 }
 show(0);stepper(reviews,show)
}
const copy=one('[data-sync-home-reviews]');
if(copy){
 fetch('./',{credentials:'same-origin'}).then(r=>r.ok?r.text():'').then(s=>{
 const source=(new DOMParser()).parseFromString(s,'text/html');
 const cards=one('#reviews .review-grid',source);
 if(cards && one('.review-card',cards))one('.review-grid',copy).replaceWith(document.importNode(cards,true));
 }).catch(()=>{});
}
const dialog=one('.gallery-dialog');
if(dialog){
 const projects=all('.project-card'), filter=all('.filter button');
 let active=projects,index=0;
 function change(group){
   filter.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===group)));
   projects.forEach(p=>{p.hidden=group!=='All work'&&p.dataset.category!==group});
   active=projects.filter(p=>!p.hidden)
 }
 function photo(step){
   index=(index+step+active.length)%active.length;
   const card=active[index],img=one('img',card).cloneNode(false);
   img.loading='eager';one('.big-photo',dialog).replaceChildren(img);
   one('.gallery-meta div',dialog).replaceChildren(...all('figcaption>strong,figcaption>span',card).map(el=>el.cloneNode(true)));
 }
 filter.forEach(b=>b.onclick=()=>change(b.textContent));
 const initial=new URLSearchParams(location.search).get('show');
 if(filter.some(b=>b.textContent===initial))change(initial);
 projects.forEach(p=>one('button',p).onclick=()=>{index=active.indexOf(p);photo(0);dialog.showModal()});
 stepper(dialog,photo);one('.close',dialog).onclick=()=>dialog.close();
 dialog.addEventListener('click',evt=>{if(evt.target===dialog)dialog.close()});
}
})();
