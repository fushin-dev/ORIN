'use strict';
// Four torn sheets lean in the lower corners, each with another universe printed on it. Every one can be taken alone and pulled up:
// the further it comes the harder it resists; let go, it springs back, swings past its place a few times and comes to rest.
// A double click raises a sheet in front of everything until it covers most of the window; another one, Escape or a click beside it lowers it.
(()=>{
 const space=window.OrinSpace,figure=window.OrinFigure,stage=document.getElementById('stage');if(!space||!stage)return;
 // share of the window's height it can come up at most; pixels it can give sideways
 const MOST=.2,SIDE=34;
 // a soft spring: it swings about four times before it is still
 const STIFF=150,DAMP=6.4,CALM=.25;
 // raising: heavier, swings only a little past its height. RAISED: share of the window it covers then
 const LIFT=58,LIFT_DAMP=10.5,RAISED=.6;
 // a raised sheet pulled down this far (share of the height) goes back to its corner; clicks right after lowering are not for what lies behind
 const DROP=.13,SWALLOW_MS=380;
 const papers=space.papers().map(()=>({x:0,y:0,vx:0,vy:0,toX:0,toY:0,held:false,rise:0,speed:0,to:0,share:RAISED,moving:false}));
 let grab=null,lite=()=>false,last=0,loweredAt=-1e9;
 const up=()=>papers.findIndex(p=>p.to===1);
 /** Follows the hand at first and gives less and less; never beyond the limit. */
 const resist=(pull,most)=>Math.sign(pull)*most*(1-Math.exp(-Math.abs(pull)/most));
 const rustle=(gain,from,to,length)=>window.OrinOpening.noise({length,from,to,gain,q:.8});
 function swing(p,dt){
  if(p.held){const k=1-Math.exp(-dt*26);p.vx=(p.toX-p.x)*k/Math.max(dt,.001);p.vy=(p.toY-p.y)*k/Math.max(dt,.001);p.x+=(p.toX-p.x)*k;p.y+=(p.toY-p.y)*k;}
  else if(lite()){p.x=p.y=p.vx=p.vy=0;}
  else for(let step=0;step<2;step++){const h=dt/2;for(const [at,speed]of [['x','vx'],['y','vy']]){p[speed]+=(-STIFF*p[at]-DAMP*p[speed])*h;p[at]+=p[speed]*h;}}
  if(lite()){p.rise=p.to;p.speed=0;}
  else for(let step=0;step<2;step++){const h=dt/2;p.speed+=(LIFT*(p.to-p.rise)-LIFT_DAMP*p.speed)*h;p.rise+=p.speed*h;}
 }
 const still=p=>!p.held&&Math.abs(p.x)+Math.abs(p.y)<CALM&&Math.abs(p.vx)+Math.abs(p.vy)<4&&Math.abs(p.to-p.rise)<.0006&&Math.abs(p.speed)<.004;
 function frame(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;let busy=false;
  papers.forEach((p,i)=>{
   if(!p.moving)return;swing(p,dt);
   if(still(p)){Object.assign(p,{x:0,y:0,vx:0,vy:0,rise:p.to,speed:0,moving:false});if(!p.to)space.setFront(i,false);}
   space.setPull(i,{x:p.x,y:-p.y});space.setRise(i,p.rise,p.share);busy||=p.moving;
  });
  if(busy)OrinClock.frame(frame);else OrinClock.hold(false);
 }
 function wake(p){if(p.moving)return;const idle=papers.every(o=>!o.moving);p.moving=true;if(idle){last=performance.now();OrinClock.hold(true);OrinClock.frame(frame);}}
 /** A short look at the sheet, then he goes on with what he did. */
 let looking=0;function glance(at){figure.lookAt(at);clearTimeout(looking);looking=setTimeout(()=>figure.lookAt(null),900);}
 function lower(){const i=up();if(i<0)return false;const p=papers[i];p.to=0;stage.classList.remove('has-raised');wake(p);rustle(.07,1300,380,.4);return true;}
 /** Brings a sheet up until its picture covers `share` of the window; 1 is all of it. */
 function raise(i,share=RAISED){
  if(!papers[i]||!space.paperReady())return false;lower();const p=papers[i];p.to=1;p.share=share;space.setFront(i,true);stage.classList.add('has-raised');stage.classList.remove('on-planet','on-light','on-hole');space.point(-1);for(const id of space.ids())space.warm(id,false);wake(p);
  rustle(.12,520,2100,.5);glance({x:space.papers()[i].right?.8:-.8,y:.9});return true;
 }
 // during the end of the universe the sheets are out of sight or part of the scene; nobody takes them then
 const under=event=>up()<0&&(event.target.closest?.('.card')||!space.paperReady())?-1:space.paperAt(event.clientX,event.clientY);
 /** What lies under a raised sheet must not light up, but his eyes and the depth of the sky still follow the pointer. */
 const forward=({clientX,clientY})=>document.documentElement.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX,clientY}));
 const recent=()=>performance.now()-loweredAt<SWALLOW_MS;
 /** The click that follows belongs to the paper, not to a light or planet behind it. */
 function swallowClick(){const swallow=e=>{if(stage.contains(e.target))e.stopImmediatePropagation();};addEventListener('click',swallow,{capture:true,once:true});setTimeout(()=>removeEventListener('click',swallow,true),60);}
 // listens before the card row, which would take an empty place for a sideways pull of the cards
 stage.addEventListener('pointerdown',event=>{
  if(event.button!==0||grab)return;const i=under(event),top=up();
  if(top>=0&&i!==top){event.stopImmediatePropagation();event.preventDefault();lower();loweredAt=performance.now();addEventListener('pointerup',swallowClick,{capture:true,once:true});return;}
  if(i<0)return;event.stopImmediatePropagation();event.preventDefault();
  const p=papers[i];grab={id:event.pointerId,i,x:event.clientX,y:event.clientY,fromX:p.x,fromY:p.y};p.toX=p.x;p.toY=p.y;p.held=true;wake(p);stage.setPointerCapture(event.pointerId);stage.classList.add('is-pulling');rustle(.05,2600,1100,.14);
 },true);
 stage.addEventListener('pointermove',event=>{
  if(!grab){stage.classList.toggle('on-paper',!event.buttons&&under(event)>=0);if(up()>=0){event.stopImmediatePropagation();forward(event);}return;}
  if(event.pointerId!==grab.id)return;event.stopImmediatePropagation();const p=papers[grab.i],pull=grab.y-event.clientY+grab.fromY;
  p.toY=p.to?(pull>0?resist(pull,innerHeight*.06):resist(pull,innerHeight*.5)):pull>0?resist(pull,innerHeight*MOST):resist(pull,18);
  p.toX=resist(event.clientX-grab.x+grab.fromX,SIDE);if(!p.to)figure.lookAt({x:space.papers()[grab.i].right?.9:-.9,y:.9});
 },true);
 const letGo=event=>{
  if(!grab||event.pointerId!==grab.id)return;event.stopImmediatePropagation();const p=papers[grab.i];grab=null;p.held=false;stage.classList.remove('is-pulling');if(!p.to)figure.lookAt(null);
  if(p.to&&p.y<-innerHeight*DROP)lower();else if(p.y>12)rustle(Math.min(.14,.04+p.y/innerHeight*.5),1500,420,.26);
  swallowClick();
 };
 stage.addEventListener('pointerup',letGo,true);stage.addEventListener('pointercancel',letGo,true);
 stage.addEventListener('dblclick',event=>{
  const i=under(event),top=up();if(i<0&&top<0&&!recent())return;event.stopImmediatePropagation();
  if(top>=0)lower();else if(i>=0&&!recent())raise(i);
 },true);
 stage.addEventListener('wheel',event=>{if(up()>=0){event.stopImmediatePropagation();event.preventDefault();}},{capture:true,passive:false});
 const asking=()=>!!document.querySelector('[role="dialog"]')?.checkVisibility?.()||!!document.querySelector('.pop[data-open="true"]');
 // keys for the cards bring the cards back into sight; Enter only that, so that no unseen project opens
 addEventListener('keydown',event=>{
  if(up()<0||asking())return;if(event.key==='Escape'||event.key==='Enter'&&!event.target.closest?.('button:not(.card),input,select,textarea')){lower();event.stopImmediatePropagation();}else if(['ArrowLeft','ArrowRight'].includes(event.key)&&!event.target.closest?.('button:not(.card),input,select,textarea'))lower();
 },true);
 window.OrinPaper=Object.freeze({setStill:test=>{lite=test;},raise,lower,state:()=>papers.map(({x,y,held,moving,rise,to})=>({x,y,held,moving,rise,raised:to===1}))});
})();
