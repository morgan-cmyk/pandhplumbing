/* Progressive interactions. Keep navigation, project selection and quotes independent of the animation engine. */
(() => {
  'use strict';
  const one = (sel, scope=document) => scope.querySelector(sel);
  const items = (sel, scope=document) => Array.from(scope.querySelectorAll(sel));
  const hero=one('.showcase');
  if (hero) {
    const slides=items('.slide', hero);
    const current=()=>{
      const next=one('.slide.active',hero);
      one('.photo-link',hero).href='work.html?show='+next.dataset.show+'#projects';
      one('.meter i',hero).style.transform='translateX('+(100*slides.indexOf(next))+'%)';
    };
    new MutationObserver(current).observe(one('.scene',hero),{attributes:true,subtree:true,attributeFilter:['aria-hidden']});
    current();
  }
  const projects=window.phProjects || {};
  const dialog=one('.gallery-dialog');
  if (dialog) {
    const details=one('.dialog-action a',dialog);
    const link=()=>{
      const photo=one('.big-photo img',dialog);
      const project=photo && Object.values(projects).find(p=>p.src===photo.getAttribute('src'));
      if (project) {
        details.textContent=project.label;
        details.href=project.url;
      }
    };
    new MutationObserver(link).observe(one('.big-photo',dialog),{childList:true});
    items('.filter button').forEach(button=>button.addEventListener('click',()=>{
      if(dialog.open) dialog.close();
      const url=new URL(location.href);
      if(button.textContent==='All work')url.searchParams.delete('show');
      else url.searchParams.set('show',button.textContent);
      url.hash='projects';
      try{history.replaceState(null,'',url);}catch{}
      window.ScrollTrigger?.refresh();
    }));
  }
  const form=one('#quote-form');
  if(form){
    const key=new URLSearchParams(location.search).get('project');
    const chosen=Object.hasOwn(projects,key) && projects[key];
    const service=one('#enquiry-service');
    const note=one('#enquiry-details');
    const panel=one('#inspiration');
    if(chosen && service.value===chosen.service && !note.value.trim()){
      const cue='I’m interested in a project like your '+chosen.title.toLowerCase()+'.';
      note.value=cue+'\n';
      panel.hidden=false;
      one('#selected-photo').textContent=chosen.title;
      const shot=new Image();
      shot.alt='';
      shot.src=chosen.src;
      panel.prepend(shot);
      // A selected photo remains part of the enquiry even if the opening sentence is edited.
      // Both the existing submission and Copy details use the native FormData constructor.
      const limit=note.maxLength;
      const needsReference=()=>!panel.hidden && !note.value.toLowerCase().includes(chosen.title.toLowerCase());
      const budget=()=>{
        note.maxLength=needsReference()?limit-cue.length-1:limit;
        note.setCustomValidity(note.value.length>note.maxLength?'Please shorten the message slightly to include this project.':'');
      };
      note.addEventListener('input',budget);
      form.addEventListener('formdata',event=>{
        if(needsReference())event.formData.set('details',cue+'\n'+note.value.trim());
      });
      const drop=()=>{
        if(panel.hidden)return;
        panel.hidden=true;
        if(note.value.startsWith(cue))note.value=note.value.slice(cue.length).trimStart();
        budget();
        const url=new URL(location.href);
        url.searchParams.delete('project');
        if(service.value)url.searchParams.set('service',service.value);
        else url.searchParams.delete('service');
        try{history.replaceState(null,'',url);}catch{}
      };
      one('.remove-choice',panel).onclick=()=>{drop();note.focus()};
      service.addEventListener('change',()=>{if(service.value!==chosen.service)drop()});
      form.addEventListener('reset',()=>{panel.hidden=true;budget()});
    }
  }
  // Restore a deep link if the first ScrollTrigger refresh interrupted native anchor scrolling.
  if(location.hash && performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    const hash=location.hash;
    addEventListener('load',()=>requestAnimationFrame(()=>{
      if(!window.scrollY && hash===location.hash){
        document.getElementById(hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'});
      }
    }),{once:true});
  }
  // Keep the current reading position visible on the terms page without changing its anchors.
  const sections=items('.terms-box h2[id]');
  if(sections.length){
    const links=items('.term-links a');
    let waiting=false;
    const mark=()=>{
      waiting=false;
      const active=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.45).pop() || sections[0];
      links.forEach(l=>{if(l.hash==='#'+active.id)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')});
    };
    addEventListener('scroll',()=>{if(!waiting){waiting=true;requestAnimationFrame(mark)}},{passive:true});
    mark();
  }
})();
