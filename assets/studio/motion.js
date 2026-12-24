/* Keep every page readable before the deferred library arrives, or if it fails. */
(() => {
  'use strict';
  const {gsap,ScrollTrigger}=window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  const all=gsap.utils.toArray;
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
    const mast=document.querySelector('.intro,.mast-copy');
    const observers=[];
    const tidy=[];
    if(mast){
      const tl=gsap.timeline({defaults:{ease:'power3.out'}});
      if(!location.hash){
        tl.from(mast.querySelector('h1'),{y:15,opacity:.78,duration:.72,clearProps:'transform,opacity'},0);
        const context=all('.hero-lead,.lead',mast);
        if(context.length)tl.from(context,{y:10,opacity:.75,duration:.65,clearProps:'transform,opacity'},.09);
      }
      const paths=all('.pipework path');
      if(paths.length)tl.fromTo(paths,{strokeDasharray:430,strokeDashoffset:430},{strokeDashoffset:0,duration:1.55,stagger:.07,ease:'power2.inOut'},.05);
    }
    const detail=all('.scene .active img,.mast-picture:not(.radiator-show)>img:first-child,.backdrop img');
    if(detail.length && !location.hash){
      gsap.from(detail,{scale:1.06,duration:1.15,ease:'power3.out',clearProps:'transform'});
    }
    // Motion follows normal scrolling. No blocking overlays and no invisible sections.
    all('[data-reveal]').forEach(section=>{
      const heading=section.querySelector('h2') || section.querySelector('.trust-row,.badge-grid,.promise-grid');
      if(!heading)return;
      gsap.from(heading,{y:18,opacity:.76,duration:.68,ease:'power3.out',clearProps:'transform,opacity',
        scrollTrigger:{trigger:heading,start:'top 94%',once:true}});
    });
    all('.room-frame,.work-frame,.editorial-image,.premium-service-image,.split .photo-card').forEach(frame=>{
      const img=frame.querySelector('img');
      if(!img)return;
      gsap.fromTo(img,{scale:1.09},{scale:1,ease:'none',scrollTrigger:{
        trigger:frame,start:'clamp(top bottom)',end:'clamp(center 46%)',scrub:.38,invalidateOnRefresh:true}});
    });
    // Hooks are scoped to each gallery. The existing buttons, swipe and keys all use the same path.
    function observe(selector,options,resolve,offset=12){
      const region=document.querySelector(selector);
      if(!region)return;
      const watcher=new MutationObserver(()=>{
        const el=region.querySelector(resolve);
        if(el)gsap.fromTo(el,{x:offset,opacity:.67},{x:0,opacity:1,duration:.52,ease:'power3.out',overwrite:'auto',clearProps:'transform,opacity'});
      });
      watcher.observe(region,options);
      observers.push(watcher);
    }
    observe('.scene',{subtree:true,attributes:true,attributeFilter:['aria-hidden']},'.active img',0);
    observe('.premium-reviews .review-grid',{subtree:true,attributes:true,attributeFilter:['hidden']},'.review-card:not([hidden])');
    observe('.big-photo',{childList:true},'img',0);
    observe('.radiator-show',{attributes:true,subtree:true,attributeFilter:['hidden']},'img:not([hidden])',0);
    all('.filter button').forEach(b=>{
      const refresh=()=>{
        const visible=all('.project-card:not([hidden])');
        gsap.fromTo(visible.slice(0,4),{opacity:.7,y:16},{opacity:1,y:0,duration:.5,stagger:.065,ease:'power3.out',clearProps:'opacity,transform',overwrite:true});
      };
      b.addEventListener('click',refresh);
      tidy.push(()=>b.removeEventListener('click',refresh));
    });
    all('.faq-item').forEach(el=>{
      const expand=()=>{
        const body=el.querySelector('p');
        if(el.open && body)gsap.fromTo(body,{opacity:.55,y:-7},{y:0,opacity:1,duration:.38,ease:'power2.out',overwrite:true,clearProps:'opacity,transform'});
        ScrollTrigger.refresh();
      };
      el.addEventListener('toggle',expand);
      tidy.push(()=>el.removeEventListener('toggle',expand));
    });
    const first=document.querySelector('.terms-box');
    if(first){
      const progress=document.createElement('div');
      progress.className='reading-progress';
      document.querySelector('.site-header').append(progress);
      gsap.fromTo(progress,{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{trigger:first,start:'top 25%',end:'bottom 75%',scrub:true}});
      tidy.push(()=>progress.remove());
    }
    return ()=>{observers.forEach(o=>o.disconnect());tidy.forEach(fn=>fn())};
  });
  document.fonts?.ready.then(()=>ScrollTrigger.refresh());
})();
