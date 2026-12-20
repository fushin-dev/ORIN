'use strict';
// The card row: an endless leaning row at the bottom edge. Pull a card up to set it free, drop it back to return it, double-click to open.
// It knows nothing about projects by itself: the desk hands them over with OrinDesk.sync and says what opening means with OrinDesk.handle.
(()=>{
 const M=window.DeckMath,{iconOf,colorOf}=window.OrinIcons,clock=window.OrinClock;
 const T=window.OrinText.t,LANG=window.OrinText.lang,$=id=>document.getElementById(id),stage=$('stage'),orin=$('orin');
 const LAYOUT_KEY='orin.desk.layout.v1',PREFS_KEY='orin.desk.prefs.v1',REST_MS=1500,DEEP_MS=8000,DRAG_START=7,CARD={w:184,h:248};
 const read=(key,fallback)=>{try{return{...fallback,...JSON.parse(localStorage.getItem(key))};}catch{return{...fallback};}};
 const prefs=read(PREFS_KEY,{sound:true,lite:false,volume:.5}),places=read(LAYOUT_KEY,{}),tune={curve:110,spacing:92,lift:1,restMs:REST_MS};
 const hooks={launch:()=>null,say:()=>{}},say=(text,error=false)=>hooks.say(text,error);
 // Only the person's own Light mode stops the motion, not the Windows animation setting.
 const lite=()=>prefs.lite===true;
 let W=innerWidth,H=innerHeight,cards=[],row=[],gap=-1,size=0,first=true;
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{say(T('note.placesNotSaved'));}};
 const store=()=>save(LAYOUT_KEY,Object.fromEntries(cards.filter(c=>c.free).map(c=>[c.project.id,c.free])));

 // ---------- cards ----------
 /** Engraved traces around the logo, like those on ORIN's body; mirrored and shifted so no two cards are the same. */
 function circuit(i){
  const traces=['M0 26H30L46 42V54','M0 104H24L44 84','M184 20H150L136 34V46','M184 98H162L146 82','M62 0V16L72 26','M120 130V116L112 106','M30 130V112L46 98','M152 0V10L140 22'];
  const picked=traces.filter((_,k)=>(k+i)%4!==1),ends=picked.map(d=>{const nums=d.match(/-?\d+/g).map(Number),last=d.match(/[VHL][^VHL]*$/)[0];return last[0]==='V'?[+d.match(/L(\d+) \d+V/)?.[1]||nums.at(-2),nums.at(-1)]:nums.slice(-2);});
  return `<g transform="${['','translate(184 0) scale(-1 1)','translate(0 130) scale(1 -1)','translate(184 130) scale(-1 -1)'][i%4]}">${picked.map(d=>`<path d="${d}"/>`).join('')}${ends.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`;
 }
 const FACE='<span class="face"><span class="head"><svg class="icon" viewBox="0 0 32 32" aria-hidden="true"></svg><i class="led"></i><span class="name"></span></span><span class="art"><svg class="circuit" viewBox="0 0 184 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><svg class="mark" viewBox="0 0 32 32" aria-hidden="true"></svg></span><span class="sub"></span><span class="state"></span></span>';
 function build(project,i){
  const el=document.createElement('button');el.type='button';el.className='card cartridge';el.dataset.id=el.dataset.project=project.id;el.innerHTML=FACE;el.querySelector('.circuit').innerHTML=circuit(i);
  const card={project,el,slot:i,index:i,free:null,hover:0,phase:i*1.7,off:{x:0,y:0,angle:0,scale:0},now:{x:W/2,y:H*1.2,angle:0,scale:1},look:''};
  el.addEventListener('pointerenter',()=>{card.hover=1;});el.addEventListener('pointerleave',()=>{card.hover=0;});
  stage.append(el);return card;
 }
 /** Name, icon, colour and state of a card; only touched when something really changed. */
 function dress(card,project){
  card.project=project;const {el}=card,look=JSON.stringify([project.name,project.subtitle,project.icon,project.color,project.broken]);
  if(look!==card.look){
   card.look=look;el.style.setProperty('--c',project.broken?'#8d6a62':colorOf(project));el.classList.toggle('is-faulty',!!project.broken);
   // Three strokes of the same drawing make the relief: shadow below, light above, metal on top. No filters, so pieces stay cheap to move.
   const drawing=iconOf(project),relief=`<g class="low" transform="translate(.55 .8)">${drawing}</g><g class="high" transform="translate(-.4 -.55)">${drawing}</g><g class="metal" stroke="url(#orin-gold)">${drawing}</g>`;
   for(const svg of el.querySelectorAll('.icon,.art .mark'))svg.innerHTML=relief;
   el.querySelector('.name').textContent=project.name;el.querySelector('.sub').textContent=project.subtitle||'';
  }
  el.title=project.title||'';el.setAttribute('aria-label',T('card.hint',{name:project.name,state:project.stateLabel}));
  if(!card.act){el.dataset.state=project.state;el.querySelector('.state').textContent=project.stateLabel;}
 }
 /** The projects as they are now: [{id,name,subtitle,icon,color,state,stateLabel,title,broken}]. Cards keep their places. */
 function sync(rows){
  const known=new Map(cards.map(c=>[c.project.id,c])),next=[];
  rows.forEach((project,i)=>{
   let card=known.get(project.id);if(!card){card=build(project,i);const at=places[project.id];if(at&&Number.isFinite(at.x)&&Number.isFinite(at.y)){card.free={x:M.clamp(at.x,.05,.95),y:M.clamp(at.y,.14,.7)};card.el.classList.add('is-free');}else if(!first)card.slot=size;}
   dress(card,project);next.push(card);
  });
  const gone=cards.filter(c=>!next.includes(c)),added=next.filter(c=>!cards.includes(c));cards=next;
  for(const card of gone)if(card.act)cards.push(card);else card.el.remove();// a card in the middle of its opening goes with the next round
  if(!gone.length&&!added.length)return;
  const inRow=cards.filter(c=>!c.free&&!c.act);
  if(first){first=false;row=inRow;row.forEach((card,i)=>{card.index=card.slot=i;});size=row.length;scroll=target=Math.floor(size/2);}else renumber([...row.filter(c=>inRow.includes(c)),...added.filter(c=>!c.free)]);
 }

 // ---------- row state ----------
 let scroll=0,target=0,levelName='rest',level={...M.LEVELS.rest},lastTouch=performance.now(),near=false,drag=null;
 const options=()=>({n:size,spacing:tune.spacing,height:CARD.h,curve:tune.curve,lift:tune.lift,level});
 const touch=()=>{lastTouch=performance.now();};
 const centre=()=>row.length?row.reduce((a,b)=>Math.abs(M.wrap(a.slot-target,size))<=Math.abs(M.wrap(b.slot-target,size))?a:b):null;
 const tell=card=>say(`${card.project.name} · ${card.project.stateLabel}`);
 function go(i){if(!row.length)return;target=M.nearest(i,target,size);touch();const card=centre();if(card)tell(card);}
 /** Gives the cards fresh numbers in their visible order, so adding or removing one never makes the row jump. */
 function renumber(next){
  const n=Math.max(1,size),order=next.map(card=>({card,p:M.wrap(card.slot-scroll,n)})).sort((a,b)=>a.p-b.p);
  let middle=0;order.forEach((o,i)=>{if(Math.abs(o.p)<Math.abs(order[middle].p))middle=i;});
  const shift=target-scroll;scroll=order.length?middle-order[middle].p:0;
  order.forEach(({card,p},i)=>{card.index=i;card.slot=p+scroll;});
  row=order.map(o=>o.card);size=row.length;target=Math.round(scroll+shift*.2);
 }
 /** Lets a card travel from where it is now to its new place instead of jumping there. */
 function carry(card,place){for(const key of ['x','y','angle','scale'])card.off[key]=card.now[key]-place[key];}
 function setFree(card,x,y){row=row.filter(c=>c!==card);renumber(row);card.free={x:x/W,y:y/H};card.el.classList.add('is-free');}
 function dock(card){
  const at=gap<0?M.slotAt(card.free.x*W-W/2,{scroll,spacing:tune.spacing,count:row.length}):gap;
  gap=-1;const next=[...row];next.splice(at,0,card);next.forEach((c,i)=>{c.index=i;});card.slot=at;card.free=null;row=next;size=next.length;card.el.classList.remove('is-free');
  target=M.nearest(at,scroll,size);carry(card,placeInRow(card));store();say(T('note.cardBack',{name:card.project.name}));
 }
 function resetLayout(){for(const card of cards.filter(c=>c.free&&!c.act))dock(card);store();}

 // ---------- pointer ----------
 const dockTop=()=>H-CARD.h*(levelName==='active'?1.1:.62);
 const cardAt=event=>{const el=event.target.closest?.('.card');return el?cards.find(c=>c.el===el):null;};
 stage.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;const card=cardAt(event);if(card?.act||(!card&&event.clientY<dockTop()))return;
  event.preventDefault();card?.el.focus({preventScroll:true});stage.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,card,mode:card?.free?'free':'wait',x:event.clientX,y:event.clientY,scroll,trail:[{t:event.timeStamp,x:event.clientX}],dx:card?event.clientX-card.now.x:0,dy:card?event.clientY-card.now.y:0,moved:false};touch();
 });
 addEventListener('pointermove',event=>{
  near=event.clientY>dockTop()&&(event.target===document||stage.contains(event.target));if(near)touch();
  if(!drag||event.pointerId!==drag.id)return;touch();
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<DRAG_START)return;
  if(!drag.moved){drag.moved=true;stage.classList.add('is-dragging');}
  // Sideways turns the row; upwards takes the card out of it, also in the middle of a sideways pull.
  if(drag.mode==='wait')drag.mode=drag.card&&dy<0&&-dy>Math.abs(dx)*1.2?'lift':'turn';
  if(drag.mode==='turn'&&drag.card&&drag.card.now.y-dy>0&&event.clientY<H-CARD.h*1.25)drag.mode='lift';
  if(drag.mode==='lift'){setFree(drag.card,drag.card.now.x,drag.card.now.y);drag.dx=event.clientX-drag.card.now.x;drag.dy=event.clientY-drag.card.now.y;drag.mode='free';drag.card.el.classList.add('is-held');}
  if(drag.mode==='turn'){scroll=target=drag.scroll-dx/tune.spacing;drag.trail=[...drag.trail.filter(s=>event.timeStamp-s.t<90),{t:event.timeStamp,x:event.clientX}];}
  if(drag.mode==='free'){
   const card=drag.card;card.el.classList.add('is-held');card.free={x:(event.clientX-drag.dx)/W,y:(event.clientY-drag.dy)/H};
   gap=event.clientY>H-CARD.h*1.02?M.slotAt(event.clientX-W/2,{scroll,spacing:tune.spacing,count:row.length}):-1;
  }
 });
 function release(event){
  if(!drag||event.pointerId!==drag.id)return;const {card,mode,moved,trail}=drag;drag=null;stage.classList.remove('is-dragging');touch();
  if(mode==='turn'&&moved){
   const start=trail[0],end=trail.at(-1),speed=end.t>start.t&&event.timeStamp-end.t<60?-(end.x-start.x)/(end.t-start.t)/tune.spacing:0;// cards per ms
   go(Math.round(scroll+M.clamp(speed*260,-4,4)));return;
  }
  if(mode==='free'&&card){
   card.el.classList.remove('is-held');if(gap>=0){dock(card);return;}
   card.free={x:M.clamp(card.free.x,CARD.w/2/W,1-CARD.w/2/W),y:M.clamp(card.free.y,.14,.66)};store();if(moved)return;
  }
  if(moved||!card)return;if(card.free)tell(card);else go(card.index);
 }
 addEventListener('pointerup',release);addEventListener('pointercancel',release);
 // while the pointer is held the stage gets its events, so the pressed card is remembered
 let pressed=null;stage.addEventListener('pointerdown',event=>{pressed=cardAt(event);},true);
 stage.addEventListener('dblclick',event=>{const card=cardAt(event)||pressed;if(card&&(card.free||card===centre()))open(card);});
 // a click without a pointer comes from the keyboard, a screen reader or a check
 stage.addEventListener('click',event=>{if(event.detail===0){const card=cardAt(event);if(card)open(card);}});

 // ---------- opening a project ----------
 const CRACK_AT=[.553,.318],ECLIPSE_AT=[.504,.224];
 function orinPlaces(){const r=orin.getBoundingClientRect(),at=([u,v])=>({x:r.left+r.width*u,y:r.top+r.height*v});return{crack:at(CRACK_AT),hold:{x:W/2,y:Math.min(H*.56,r.top+r.height*.74)},around:{...at([.505,.52]),rx:r.width*.37,ry:r.height*.12}};}
 const scene={
  layer:$('shards'),farLayer:$('shardsFar'),orin:orinPlaces,speak:(text,error)=>{if(text)say(text,error);},
  pulse(colour){const light=$('pulse'),r=orin.getBoundingClientRect();light.style.setProperty('--c',colour);light.style.left=r.left+r.width*ECLIPSE_AT[0]+'px';light.style.top=r.top+r.height*ECLIPSE_AT[1]+'px';light.classList.remove('is-on');void light.offsetWidth;light.classList.add('is-on');window.OrinFigure.flare();},
  leave(card){if(card.free)return;const order=[...row].sort((a,b)=>a.index-b.index);card.after=order[(card.index-1+order.length)%order.length];card.leftAt=performance.now();row=row.filter(c=>c!==card);renumber(row);touch();},
  comeBack(card,formed){
   if(!card.free){
    const left=row.includes(card.after)?card.after:null;card.slot=left?left.slot+.5:scroll;renumber([...row,card]);
    if(lastTouch-card.leftAt<250)target=M.nearest(card.index,scroll,size);touch();
   }
   const at=card.free?{x:card.free.x*W,y:card.free.y*H,angle:0,scale:1}:placeInRow(card);
   if(formed){card.off={x:0,y:0,angle:0,scale:0};card.now={...at};card.shown={...at};}else{card.now={...card.act};carry(card,at);}
   card.act=null;
  }
 };
 function open(card){
  if(card.act||card.el.classList.contains('is-busy'))return;touch();
  if(card.project.broken){card.nudge=performance.now();say(card.project.title||card.project.name,true);return;}
  const open=card.el.dataset.state==='running',ready=hooks.launch(card.project);if(!ready)return;// the desk is busy with another one
  if(open){card.nudge=performance.now();return;}
  clock.hold(true);void window.OrinOpening.open(card,ready,scene,lite()).finally(()=>clock.hold(false));
 }
 const away=()=>{near=false;};document.documentElement.addEventListener('pointerleave',away);addEventListener('blur',away);
 let wheel=0;
 stage.addEventListener('wheel',event=>{if(event.clientY<dockTop())return;event.preventDefault();touch();wheel+=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;if(Math.abs(wheel)>=60){go(Math.round(target)+Math.sign(wheel));wheel=0;}},{passive:false});
 /** Keys belong to the row only while no dialog is open and nothing else has them. */
 const taken=event=>event.ctrlKey||event.altKey||event.metaKey||document.querySelector('.app-shell')?.inert||!!document.querySelector('[role="dialog"]')?.checkVisibility?.()||!!event.target.closest?.('input,select,textarea,summary,button:not(.card),[data-panel]');
 addEventListener('keydown',event=>{
  if(event.defaultPrevented||taken(event))return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();go(Math.round(target)+(event.key==='ArrowRight'?1:-1));centre()?.el.focus({preventScroll:true});return;}
  if(event.key==='Enter'){const card=cards.find(c=>c.el===document.activeElement)||centre();if(card){event.preventDefault();card.free||card===centre()?open(card):go(card.index);}return;}
  const letter=event.key.toLocaleLowerCase(LANG);if(letter.length!==1||letter===' ')return;
  const from=centre()?.index??0,hit=[...row.slice(from+1),...row.slice(0,from+1)].find(c=>c.project.name.toLocaleLowerCase(LANG).startsWith(letter));if(hit){go(hit.index);hit.el.focus({preventScroll:true});}
 });

 // Tab moves the browser's own focus; the row follows, so the focused card is always the one in the middle.
 let tabbed=false;
 addEventListener('keydown',event=>{tabbed=event.key==='Tab'&&!event.altKey&&!event.ctrlKey;},true);addEventListener('pointerdown',()=>{tabbed=false;},true);
 stage.addEventListener('focusin',event=>{if(!tabbed||drag)return;const card=cards.find(c=>c.el===event.target);if(card&&!card.act)card.free?tell(card):go(card.index);});

 // ---------- animation ----------
 const placeInRow=card=>{const at=M.place(M.wrap(card.slot-scroll,size),options());return{x:W/2+at.x,y:H-at.y,angle:at.angle,scale:at.scale,up:at.up};};
 function placeOf(card,now){
  if(card.act)return[{...card.act,up:1},300];
  if(card.free){const held=drag?.card===card,still=held||lite();return[{x:card.free.x*W,y:card.free.y*H+(still?0:Math.sin(now/1000*.8+card.phase)*7),angle:still?0:Math.sin(now/1000*.5+card.phase)*1.6,scale:held?1.06:1,up:1},held?400:200];}
  const at=placeInRow(card);if(card.hover&&!drag)at.y-=(1-at.up)*26;return[at,100+Math.round((M.wrap(card.slot-scroll,size)+size/2)*10)];
 }
 let last=performance.now();
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const ease=rate=>lite()?1:1-Math.exp(-dt*rate);
  const idle=now-lastTouch,held=drag||(near&&document.hasFocus());
  levelName=held||idle<tune.restMs?'active':idle<tune.restMs+DEEP_MS?'rest':'deep';
  const want=M.LEVELS[levelName],k=ease(levelName==='active'?9:levelName==='rest'?4:1.6);level={row:level.row+(want.row-level.row)*k,centre:level.centre+(want.centre-level.centre)*k};
  if(stage.dataset.level!==levelName)stage.dataset.level=levelName;
  const wantSize=row.length+(gap>=0?1:0);size+=(wantSize-size)*ease(12);if(Math.abs(size-wantSize)<.002)size=wantSize;
  if(drag?.mode!=='turn')scroll+=(target-scroll)*ease(8);
  for(const card of row){const index=card.index+(gap>=0&&card.index>=gap?1:0);card.slot+=(index-card.slot)*ease(12);}
  for(const card of cards){
   const [at,z]=placeOf(card,now);if(card.z!==z){card.z=z;card.el.style.zIndex=z;}
   if(card.nudge){const t=(now-card.nudge)/420;if(t<1)at.y-=Math.sin(Math.max(0,t)*Math.PI)*46;else card.nudge=0;}
   for(const key of ['x','y','angle','scale']){if(card.act)card.off[key]=0;card.off[key]*=1-ease(9);card.now[key]=at[key]+card.off[key];}
   // hover and level changes glide: the shown value follows the wanted one
   const shown=card.shown||(card.shown={...card.now}),follow=drag||card.act?1:ease(22);for(const key of ['x','y','angle','scale'])shown[key]+=(card.now[key]-shown[key])*follow;
   if(Math.abs(card.now.x-shown.x)>tune.spacing*2.5)Object.assign(shown,card.now);// wrapped around below the edge
   const style=`translate3d(${(shown.x-CARD.w/2).toFixed(2)}px,${(shown.y-CARD.h/2).toFixed(2)}px,0) rotate(${shown.angle.toFixed(2)}deg) scale(${shown.scale.toFixed(3)})`,up=at.up.toFixed(3);
   if(card.style!==style)card.el.style.transform=card.style=style;if(card.up!==up)card.el.style.setProperty('--up',card.up=up);
  }
  clock.frame(frame);
 }
 addEventListener('resize',()=>{W=innerWidth;H=innerHeight;});

 // ---------- settings ----------
 let muted=false;const loud=()=>window.OrinOpening.setVolume(prefs.sound&&!muted?prefs.volume:0);
 /** Everything is silent, whatever the sound settings say. */
 function setMuted(on){muted=on===true;loud();document.body.classList.toggle('is-muted',muted);}
 function setPref(key,value){
  if(key==='volume')prefs.volume=M.clamp(Number(value)||0,0,1);else if(key==='sound'||key==='lite')prefs[key]=!!value;else return;
  save(PREFS_KEY,prefs);loud();document.body.classList.toggle('is-lite',lite());touch();
 }
 loud();document.body.classList.toggle('is-lite',lite());
 for(const part of ['OrinSpace','OrinFigure','OrinVeins','OrinParts','OrinCrush','OrinLights','OrinFinale','OrinLaugh','OrinPaper'])window[part].setStill(lite);
 for(const id of ['stage','shards','shardsFar'])$(id).dataset.skin='gold';
 addEventListener('orin:wake',touch);clock.frame(frame);
 window.OrinDesk=Object.freeze({sync,resetLayout,setPref,setMuted,tune,prefs:()=>({...prefs}),/** {launch(project) -> promise of {ok,message}, or null when it cannot start now; say(text)} */handle(given){Object.assign(hooks,given);}});
 window.deckState=()=>({behind:document.querySelectorAll('#shardsFar .shard').length,shards:document.querySelectorAll('.shard').length,busy:cards.filter(c=>c.act).map(c=>c.project.id),states:Object.fromEntries(cards.map(c=>[c.project.id,c.el.dataset.state||'stopped'])),level:levelName,centre:centre()?.project.id,target,scroll,size,gap,row:row.map(c=>c.project.id),free:cards.filter(c=>c.free).map(c=>c.project.id),cards:cards.map(c=>({id:c.project.id,x:c.now.x,y:c.now.y,top:c.now.y-CARD.h/2,angle:c.now.angle,z:Number(c.el.style.zIndex)}))});
})();
