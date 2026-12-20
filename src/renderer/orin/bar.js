'use strict';
// The icons of the desk, the panels that grow out of two of them, and the short notes.
// Every icon can be dragged anywhere; a place is remembered from the nearest edges, so it survives another window size.
(()=>{
 const KEY='orin.desk.icons.v1',SIZE=40,STEP=44,DRAG_START=6,EDGE=6,NOTE_MS=4200,GLIDE_MS=520,ERROR_MS=9000;
 const T=window.OrinText.t,$=id=>document.getElementById(id),icons=[...document.querySelectorAll('.bar-icon')],note=$('actionStatus');
 const clamp=(v,a,b)=>Math.min(Math.max(a,b),Math.max(a,v));
 let places=(()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'?v:{};}catch{return{};}})(),drag=null,swallow=false;
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(places));}catch{say(T('note.placesNotSaved'),true);}};

 // ---------- places ----------
 /** The row at the top right, in the order of the page; data-gap opens a little room before an icon. */
 function usual(){let x=innerWidth-10;const at=new Map();for(const el of [...icons].reverse()){x-=STEP;at.set(el.id,{x,y:9});if(el.hasAttribute('data-gap'))x-=14;}return at;}
 function spot(el,fallback){
  const p=places[el.id];if(!p||![p.x,p.y].every(Number.isFinite))return fallback.get(el.id);
  return{x:clamp(p.right?innerWidth-SIZE-p.x:p.x,EDGE,innerWidth-SIZE-EDGE),y:clamp(p.bottom?innerHeight-SIZE-p.y:p.y,EDGE,innerHeight-SIZE-EDGE)};
 }
 const put=(el,{x,y})=>{el.at={x,y};el.style.left=x+'px';el.style.top=y+'px';};
 function arrange(){const fallback=usual();for(const el of icons)put(el,spot(el,fallback));for(const pop of document.querySelectorAll('.pop[data-open="true"]'))seat(pop);}
 /** Two icons never lie on top of each other: the dropped one moves to the nearest free place. */
 function settle(el,x,y){
  const busy=(a,b)=>icons.some(o=>o!==el&&Math.abs(o.at.x-a)<SIZE-4&&Math.abs(o.at.y-b)<SIZE-4),inside=(a,b)=>a>=EDGE&&b>=EDGE&&a<=innerWidth-SIZE-EDGE&&b<=innerHeight-SIZE-EDGE;
  if(!busy(x,y))return{x,y};
  for(let r=STEP;r<STEP*9;r+=STEP/2)for(let k=0;k<16;k++){const a=x+Math.cos(k/8*Math.PI)*r,b=y+Math.sin(k/8*Math.PI)*r;if(inside(a,b)&&!busy(a,b))return{x:Math.round(a),y:Math.round(b)};}
  return{x,y};
 }
 for(const el of icons){
  el.addEventListener('pointerdown',event=>{if(event.button!==0)return;swallow=false;drag={el,id:event.pointerId,x:event.clientX,y:event.clientY,from:el.at,moved:false};el.setPointerCapture(event.pointerId);});
  el.addEventListener('pointermove',event=>{
   if(!drag||drag.el!==el||event.pointerId!==drag.id)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   if(!drag.moved){if(Math.hypot(dx,dy)<DRAG_START)return;drag.moved=true;el.classList.add('is-held');closeAll();}
   put(el,{x:clamp(drag.from.x+dx,EDGE,innerWidth-SIZE-EDGE),y:clamp(drag.from.y+dy,EDGE,innerHeight-SIZE-EDGE)});
  });
  const end=event=>{
   if(!drag||drag.el!==el||event.pointerId!==drag.id)return;const {moved}=drag;drag=null;el.classList.remove('is-held');if(!moved)return;
   swallow=event.type==='pointerup';const at=settle(el,el.at.x,el.at.y);put(el,at);
   const right=at.x+SIZE/2>innerWidth/2,bottom=at.y+SIZE/2>innerHeight/2;places={...places,[el.id]:{right,bottom,x:Math.round(right?innerWidth-SIZE-at.x:at.x),y:Math.round(bottom?innerHeight-SIZE-at.y:at.y)}};keep();
  };
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  // the click that ends a drag must not open anything; this listener is the first on the icon
  el.addEventListener('click',event=>{if(!swallow)return;swallow=false;event.stopImmediatePropagation();event.preventDefault();},true);
 }
 /** Back to the row at the top right; they glide there. */
 let gliding=0;function resetIcons(){if(drag){drag.el.classList.remove('is-held');drag=null;}closeAll();places={};keep();for(const el of icons)el.classList.add('is-gliding');arrange();clearTimeout(gliding);gliding=setTimeout(()=>icons.forEach(el=>el.classList.remove('is-gliding')),GLIDE_MS);}
 addEventListener('resize',arrange);arrange();

 // ---------- panels ----------
 const panels=icons.filter(el=>el.hasAttribute('aria-controls')).map(el=>({el,pop:$(el.getAttribute('aria-controls'))}));
 function seat(pop){
  const {el}=panels.find(p=>p.pop===pop),w=pop.offsetWidth,h=pop.offsetHeight,cx=el.at.x+SIZE/2,below=el.at.y+SIZE/2<innerHeight/2;
  const left=clamp(cx-w/2,12,innerWidth-w-12),top=below?el.at.y+SIZE+8:el.at.y-h-8;pop.style.left=left+'px';pop.style.top=clamp(top,8,innerHeight-h-8)+'px';pop.style.transformOrigin=`${cx-left}px ${below?-28:h+28}px`;
 }
 function toggle(one,open=one.pop.dataset.open!=='true'){
  for(const p of panels)if(p!==one||!open){p.pop.dataset.open='false';p.pop.inert=true;p.el.setAttribute('aria-expanded','false');}
  if(!open)return;seat(one.pop);one.pop.inert=false;one.pop.dataset.open='true';one.el.setAttribute('aria-expanded','true');
 }
 const closeAll=()=>{if(panels[0])toggle(panels[0],false);};
 for(const one of panels){one.el.addEventListener('click',()=>toggle(one));new ResizeObserver(()=>{if(one.pop.dataset.open==='true')seat(one.pop);}).observe(one.pop);}
 document.addEventListener('pointerdown',event=>{if(!event.target.closest?.('.pop,.bar-icon,.activity-panel'))closeAll();},true);
 document.addEventListener('keydown',event=>{const open=panels.find(p=>p.pop.dataset.open==='true');if(event.key==='Escape'&&open){toggle(open,false);open.el.focus();event.stopPropagation();}},true);

 // ---------- notes ----------
 let timer=0;
 /** A short note at the top left; it leaves by itself. */
 function say(text,error=false){clearTimeout(timer);if(!text){note.classList.remove('is-on');return;}note.textContent=text;note.classList.toggle('error',error);note.classList.add('is-on');timer=setTimeout(()=>note.classList.remove('is-on'),error?ERROR_MS:NOTE_MS);}
 window.orinHost?.onResetIcons?.(()=>{resetIcons();say(T('note.iconsBack'));});
 window.OrinBar=Object.freeze({say,resetIcons,closeAll});
})();
