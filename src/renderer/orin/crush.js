'use strict';
// Click a planet: ORIN looks at it, reaches out and closes a hand on empty space; the planet is crushed and bursts into threads.
// Later threads gather, wind a ball and become the planet again in another colour; after the globe its ring or its moons are made.
(()=>{
 const S=window.ShatterMath,space=window.OrinSpace,parts=window.OrinParts,figure=window.OrinFigure;if(!space||!parts||!figure)return;
 const REACH=650,HOLD=350,SQUEEZE=1500,COLLAPSE=170,AWAY=20000,REBORN=6800,BURST=3100,MOON=3600,RING_TIME=8400,RING_EARLY=3800,STEPS=22;
 const canvas=document.getElementById('scene'),g=canvas.getContext('2d'),stage=document.getElementById('stage'),clamp=S.clamp;
 const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`,turned=(tones,hues)=>hues.map(hue=>({filter:`hue-rotate(${hue}deg)`,tones:tones.map(([h,s,l])=>hsl(h+hue,s,l))}));
 // hand: -1 left, 1 right. looks: every rebirth takes the next one; tones are the colours of its threads.
 const BODIES={
  kirmizi:{hand:-1,looks:turned([[6,66,62],[350,58,58],[328,50,60],[288,46,66],[18,74,70]],[0,165,275,32,215])},
  halkali:{hand:1,ring:true,looks:turned([[354,66,70],[284,36,64],[142,30,68],[24,44,68],[330,44,64]],[0,190,95,280])},
  // the opal has hardly any colour of its own to turn, so it is tinted first
  opal:{hand:1,looks:[{filter:'none',hue:null},...[[130,168],[215,254],[285,325]].map(([turn,hue])=>({filter:`sepia(.55) saturate(1.5) hue-rotate(${turn}deg) brightness(.9)`,hue}))].map(({filter,hue})=>({filter,tones:(hue===null?[[175,42,80],[262,45,82],[330,48,84],[48,30,86],[205,46,82]]:[[hue,34,72],[hue-24,30,78],[hue+22,32,68],[hue+8,24,86],[hue-10,38,62]]).map(t=>hsl(...t))}))}
 };
 for(const body of Object.values(BODIES))Object.assign(body,{look:0,gone:false,turn:0});
 const lookOf=id=>BODIES[id].looks[BODIES[id].look];
 let mask=null,acting=null,grains=[],flows=[],crack=null,dirty=false,lite=()=>false,rest=AWAY,last=performance.now(),dpr=1;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),rand=(a,b)=>a+Math.random()*(b-a),pick=list=>list[Math.random()*list.length|0];
 const run=(ms,step)=>new Promise(resolve=>{const start=performance.now(),tick=now=>{const t=clamp((now-start)/ms,0,1);step(t);t<1?OrinClock.frame(tick):resolve();};OrinClock.frame(tick);});
 const part=(t,from,long)=>S.smooth(clamp((t-from)/long,0,1));
 function size(){dpr=Math.min(2,devicePixelRatio||1);canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;}addEventListener('resize',size);size();

 // ---------- dust ----------
 function puff(at,count,{speed=[30,260],long=[.9,2.6],size:grain=[.7,3.4],gravity=0,tones=['#fff']}={}){
  for(let i=0;i<count;i++){const a=rand(0,6.283),v=rand(...speed)*Math.random()**.6;grains.push({x:at.x+Math.cos(a)*at.r*.25*Math.random(),y:at.y+Math.sin(a)*at.r*.25*Math.random(),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,r:rand(...grain),long:rand(...long),age:0,tone:pick(tones),gravity});}
  grains=grains.slice(-900);
 }
 function drawDust(dt){
  for(const p of grains){p.age+=dt;const slow=Math.exp(-dt*1.5);p.vx*=slow;p.vy=p.vy*slow+p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=clamp((1-p.age/p.long)*1.6,0,1);g.fillStyle=p.tone;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();}
  g.globalAlpha=1;grains=grains.filter(p=>p.age<p.long);
 }

 // ---------- threads: thrown to all sides when a body dies, wound into a ball when it returns ----------
 /** mode 'burst' flies out, 'gather' comes in and winds up. Distances are in radii of the body. */
 function spin(mode,id,tones,{count=mode==='gather'?210:240,life=mode==='gather'?REBORN:BURST,far=1,at=null}={}){
  const gather=mode==='gather';
  flows.push({mode,id,at,life,age:0,shine:tones[0],list:Array.from({length:count},(_,i)=>{const reach=far*(gather?rand(4,11):1.6+Math.random()**1.7*8.5);
   return{reach,phi:rand(0,6.283),flat:rand(.12,1),turn:(gather?rand(7,13):rand(1.1,4.6)/Math.sqrt(reach/far/2.4))*(Math.random()<.8?1:-1),long:gather?rand(.16,.34):rand(.14,.4),late:gather?i/count*.5+rand(0,.06):rand(0,.13),life:gather?rand(.36,.44):rand(.5,.87),tone:Math.random()<.05?'#ffd98a':pick(tones),alpha:rand(.4,.95),width:rand(.7,1.9)};})});
 }
 /** Point of a thread; u 0 is far away, 1 is on the ball. One winding curve, so a thread never breaks where it touches the ball. */
 function point(t,u,r,ball){
  const away=u<.62?(1-u/.62)**1.5:0,d=r*(ball+(t.reach-ball)*away),flat=t.flat+(.92-t.flat)*Math.min(1,away*1.6),a=t.turn*u,x=Math.cos(a)*d,y=Math.sin(a)*d*flat,c=Math.cos(t.phi),s=Math.sin(t.phi);return[x*c-y*s,x*s+y*c];
 }
 function drawThreads(flow,T){
  const gather=flow.mode==='gather',p=flow.at||space.place(flow.id),r=p.r,ball=gather?.3+.7*part(T,0,.72):.12,fade=gather?1-part(T,.78,.2):1;
  g.save();g.translate(p.x,p.y);g.lineCap='round';g.lineJoin='round';
  const shine=gather?0:1-flow.age/480;if(shine>0){const R=r*(1.1+flow.age/420),light=g.createRadialGradient(0,0,0,0,0,R);light.addColorStop(0,'#ffe3c0');light.addColorStop(.35,flow.shine);light.addColorStop(1,'#0000');g.globalAlpha=shine*.55;g.fillStyle=light;g.beginPath();g.arc(0,0,R,0,7);g.fill();}
  for(const t of flow.list){
   const k=(T-t.late)/t.life;if(k<=0||(!gather&&k>=1))continue;let from,to,alpha;
   if(gather){to=S.smooth(Math.min(1,k));from=Math.max(0,to-t.long);alpha=Math.min(1,k*5)*fade;}
   else{const out=1-(1-k)**3;from=.62*(1-out);to=Math.min(.62,from+t.long*.62);alpha=Math.min(1,k*14)*(1-k)**.75;}
   if(alpha<=.01)continue;g.globalAlpha=t.alpha*alpha;g.strokeStyle=t.tone;g.lineWidth=t.width*(gather?1:1.35-.6*k);g.beginPath();
   for(let i=0;i<=STEPS;i++){const [x,y]=point(t,from+(to-from)*i/STEPS,r,ball);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
  }
  g.restore();
 }
 // ---------- the ring: its own threads fly off in its plane when it dies; later the same ones come back, one after the other, and stay ----------
 function spinRing(mode,id,tones,at=null){
  const build=mode==='ring',own=space.ringThreads;
  flows.push({mode,id,at,life:build?RING_TIME:BURST,age:0,tones,onEnd:build?()=>space.showRing(id,true,tones):null,list:own.map((t,i)=>({...t,far:build?rand(4.5,10):t.q*rand(1.5,4.2),late:build?(i*83%own.length)/own.length*.42:rand(0,.1),life:build?rand(.42,.56):rand(.5,.88)}))});
 }
 function drawRingThreads(flow,T,now){
  const build=flow.mode==='ring',p=flow.at||space.place(flow.id),r=p.r;
  if(T>.985&&flow.onEnd){flow.onEnd();flow.onEnd=null;}
  for(const back of [true,false]){
   // the far half passes behind the globe, as soon as there is one
   g.save();g.beginPath();if(back&&build&&T>.3){g.rect(0,0,innerWidth,innerHeight);g.arc(p.x,p.y,r,0,7);g.clip('evenodd');}
   g.translate(p.x,p.y);g.rotate((space.RING.tilt+p.angle)*Math.PI/180);g.beginPath();g.rect(-9999,back?-9999:0,19998,9999);g.clip();g.lineCap='butt';
   for(const t of flow.list){
    const k=(T-t.late)/t.life;if(build?k<=0:k>=1)continue;let d,flat,alpha;
    if(build){const near=S.smooth(Math.min(1,k));d=t.far+(t.q-t.far)*near;flat=.6+(space.RING.flat-.6)*near;alpha=Math.min(1,k*3);}
    else{const out=1-(1-Math.max(0,k))**3;d=t.q*.86+(t.far-t.q*.86)*out;flat=space.RING.flat;alpha=(1-Math.max(0,k))**.8;}
    g.globalAlpha=t.alpha*alpha;g.strokeStyle=space.toneOf(t,flow.tones);g.lineWidth=t.width;const a=t.at+now/1000*t.speed;g.beginPath();g.ellipse(0,0,d*r,d*r*flat,0,a,a+t.long);g.stroke();
   }
   g.restore();
  }
 }
 function drawCrack(){
  g.save();g.translate(crack.x,crack.y);g.rotate(crack.angle*Math.PI/180);g.scale(crack.sx,crack.sy);g.beginPath();g.arc(0,0,crack.r*.985,0,7);g.clip();g.lineCap='round';
  for(const [width,tone]of [[5,'#ff9b2e66'],[1.7,'#ffe9a8']]){g.lineWidth=width;g.strokeStyle=tone;for(const line of crack.lines){const shown=clamp(crack.grow*1.35-line.late*.35,0,1);if(!shown)continue;g.setLineDash([line.long*shown,line.long*2]);g.beginPath();line.points.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x*crack.r,y*crack.r));g.stroke();}}
  g.restore();
 }
 function draw(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const live=!!(grains.length||flows.length||crack);
  if(live||dirty){
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,innerWidth,innerHeight);dirty=live;
   g.save();if(mask){g.beginPath();g.rect(0,0,innerWidth,innerHeight);if(mask(g))g.clip('evenodd');}
   for(const flow of flows){flow.age+=dt*1000;const T=flow.age/flow.life;if(T<1)(flow.mode.startsWith('ring')?drawRingThreads:drawThreads)(flow,T,now);}flows=flows.filter(f=>f.age<f.life);
   drawDust(dt);if(crack)drawCrack();g.restore();
  }
  OrinClock.frame(draw);
 }
 OrinClock.frame(draw);
 /** Jagged lines from the edge towards the middle, in shares of the radius. */
 function crackLines(radius){
  return Array.from({length:11},(_,i)=>{const a=i/11*6.283+rand(-.2,.2),points=[[Math.cos(a),Math.sin(a)]];let d=1,w=a;while(d>.12){d-=rand(.13,.26);w+=rand(-.34,.34);points.push([Math.cos(w)*Math.max(0,d),Math.sin(w)*Math.max(0,d)]);}
   return{points,late:Math.random(),long:points.reduce((sum,p,k)=>k?sum+Math.hypot(p[0]-points[k-1][0],p[1]-points[k-1][1])*radius:0,0)};});
 }

 // ---------- the end of a planet ----------
 const groan=()=>{const n=window.OrinOpening.noise;n({length:SQUEEZE/1000,from:46,to:170,gain:.55,q:1.1,swell:true});for(let i=0;i<9;i++)n({length:.05+Math.random()*.07,from:rand(700,1900),to:rand(260,600),gain:.09+i*.02,q:4,delay:.25+i*.135});};
 const boom=()=>{const n=window.OrinOpening.noise;n({length:.55,from:300,to:38,gain:.8,q:.8});n({length:1.5,from:2600,to:500,gain:.1,q:.7,delay:.05});};
 const pop=()=>window.OrinOpening.noise({length:.3,from:900,to:140,gain:.3,q:1});
 async function crush(id='kirmizi'){
  const body=BODIES[id];if(acting||!body||body.gone)return false;acting=id;const side=body.hand,{filter,tones}=lookOf(id),at=()=>space.place(id);let p=at();
  if(lite()){await run(400,t=>{space.force(id,{opacity:1-t,filter});space.moons(id).forEach(m=>space.forceMoon(m,{opacity:1-t}));});acting=null;return vanish(id);}
  // eyes first, the body does not move
  figure.lookAt({x:(p.x/innerWidth-.5)*2.6,y:(p.y/innerHeight-.36)*2});await wait(260);
  const hand=parts.handAt(side),dx=p.x-hand.x,dy=p.y-hand.y,aim=clamp(Math.atan2(dy*side,dx*side)*180/Math.PI,-42,42),far=Math.hypot(dx,dy),pull=.075;
  parts.pose(side,'uzan');parts.reach(side,{dx:dx/far*pull,dy:dy/far*pull,angle:aim},6);await wait(REACH+HOLD);
  // the fist and the planet close together
  const lines=crackLines(p.r),angle=rand(-6,6);let shut=false;groan();
  await run(SQUEEZE,t=>{
   p=at();const k=S.smooth(t),shake=k*k*4.5,squash=1-.3*k,wob=Math.sin(t*46)*.02*k;
   if(t>.46&&!shut){shut=true;parts.pose(side,'yumruk');}parts.tremble(side,.25+k*1.1);
   const now={x:rand(-shake,shake),y:rand(-shake,shake),angle:angle*k,sx:squash*(1-.07*k)+wob,sy:squash*(1+.05*k)-wob,filter:`${filter==='none'?'':filter} brightness(${(1+.35*k).toFixed(2)}) contrast(${(1+.2*k).toFixed(2)})`,ring:{sx:1-.1*k+wob*2,sy:1-.1*k-wob*2}};
   space.force(id,now);crack={x:p.x+now.x,y:p.y+now.y,r:p.r,angle:now.angle,sx:now.sx,sy:now.sy,lines,grow:k};
   if(k>.4&&Math.random()<k*.6)puff({...p,r:p.r*3.2*squash},2,{speed:[10,60],long:[.5,1.1],size:[.6,1.8],tones});
  });
  boom();await run(COLLAPSE,t=>{const s=.63*(1-t)**1.6;space.force(id,{sx:s,sy:s,angle,filter:`${filter==='none'?'':filter} brightness(1.9)`,ring:{sx:.9-.04*t,sy:.9-.04*t}});crack={...crack,sx:s,sy:s};});
  crack=null;parts.tremble(side,0);spin('burst',id,tones);if(body.ring){space.showRing(id,false);spinRing('ringburst',id,tones);}puff(p,70,{speed:[60,420],long:[.8,2.2],size:[.5,1.6],tones});space.force(id,{opacity:0});
  // without their planet the moons go too, one after the other
  space.moons(id).forEach((moon,i)=>setTimeout(()=>{pop();space.forceMoon(moon,{opacity:0});spin('burst',moon,tones,{count:56,life:2100,far:1.25});},300+i*260));
  await wait(520);
  // the hand opens, a little dust runs out, and it returns as if nothing had happened
  parts.pose(side,'uzan');const palm=parts.handAt(side);puff({x:palm.x+dx/far*pull*palm.unit+side*palm.unit*.05,y:palm.y+dy/far*pull*palm.unit+palm.unit*.03,r:14},46,{speed:[4,26],long:[.9,1.9],size:[.5,1.5],gravity:95,tones});
  await wait(620);parts.reach(side,{},4);await wait(260);parts.pose(side,'sakin');figure.lookAt(null);acting=null;return vanish(id);
 }
 function vanish(id){const body=BODIES[id];body.gone=true;space.force(id,{opacity:0});space.moons(id).forEach(m=>space.forceMoon(m,{opacity:0}));const turn=++body.turn;setTimeout(()=>{if(body.turn===turn)void rebirth(id);},rest);return true;}

 // ---------- its return: globe first, then ring or moons ----------
 async function rebirth(id){
  const body=BODIES[id];if(!body.gone)return;const turn=++body.turn,off=()=>body.turn!==turn;body.look=(body.look+1)%body.looks.length;const{filter,tones}=lookOf(id),moons=space.moons(id);
  if(lite()){if(body.ring)space.showRing(id,true,tones);await run(600,t=>{space.force(id,{opacity:t,filter});moons.forEach(m=>space.forceMoon(m,{opacity:t}));});}
  else{
   spin('gather',id,tones);if(body.ring)setTimeout(()=>{if(!off())spinRing('ring',id,tones);},RING_EARLY);
   // threads wind a ball; the planet shows through it, grey first, then in colour
   await run(REBORN,t=>{if(off())return;const colour=part(t,.74,.24);space.force(id,{opacity:part(t,.66,.2),angle:(1-S.smooth(t))*-60*(body.ring?0:1),filter:`${filter==='none'?'':filter} grayscale(${(1-colour).toFixed(2)}) brightness(${(.6+.4*colour).toFixed(2)})`});});
   if(off())return;space.force(id,{filter});
   // the threads that went on circling settle one by one and stay as the ring
   if(body.ring)await wait(RING_EARLY+RING_TIME-REBORN+150);
   for(const moon of moons){
    if(off())return;
    spin('gather',moon,tones,{count:64,life:MOON,far:1.9});
    await run(MOON,t=>{if(!off())space.forceMoon(moon,{opacity:part(t,.64,.22),scale:.85+.15*part(t,.6,.3)});});if(off())return;space.forceMoon(moon,null);
   }
  }
  if(off())return;space.force(id,{filter});moons.forEach(m=>space.forceMoon(m,null));body.gone=false;
 }

 // ---------- pointer ----------
 function under(event){
  if(acting||event.target.closest?.('.card,#tune'))return null;
  return Object.keys(BODIES).find(id=>{
   if(BODIES[id].gone)return false;const p=space.place(id),dx=event.clientX-p.x,dy=event.clientY-p.y;if(Math.hypot(dx,dy)<p.r*1.08)return true;if(!BODIES[id].ring)return false;
   const a=space.RING.tilt*Math.PI/180,u=dx*Math.cos(a)+dy*Math.sin(a),v=(-dx*Math.sin(a)+dy*Math.cos(a))/space.RING.flat,q=Math.hypot(u,v)/p.r;return q>space.RING.inner&&q<space.RING.outer;
  })||null;
 }
 const hint=id=>{stage.classList.toggle('on-planet',!!id);for(const key of Object.keys(BODIES))space.warm(key,key===id);};
 stage.addEventListener('pointermove',event=>hint(under(event)));
 stage.addEventListener('click',event=>{const id=under(event);if(id){hint(null);void crush(id);}});
 /** Takes every planet away without a word and stops whatever was on its way back. */
 function takeAll(){for(const [id,body]of Object.entries(BODIES)){body.turn++;body.gone=true;space.force(id,{opacity:0});space.moons(id).forEach(m=>space.forceMoon(m,{opacity:0}));if(body.ring)space.showRing(id,false);}flows=flows.filter(f=>f.mode.endsWith('burst'));}
 /** Everything is simply there again. */
 function putAll(){flows=[];grains=[];for(const [id,body]of Object.entries(BODIES)){body.turn++;body.gone=false;const{filter,tones}=lookOf(id);space.force(id,{filter});space.moons(id).forEach(m=>space.forceMoon(m,null));if(body.ring)space.showRing(id,true,tones);}}
 /** A burst of threads at a fixed place {x,y,r}. */
 const burst=(at,tones,options={})=>spin('burst',null,tones,{...options,at});
 const burstRing=(at,tones)=>spinRing('ringburst',null,tones,at);
 window.OrinCrush=Object.freeze({crush,puff,/** path(canvas) adds a shape to the current path that no thread and no dust may enter; null lifts it. */setMask:path=>{mask=path;},/** All threads and dust are gone at once. */clear(){flows=[];grains=[];},takeAll,putAll,rebirth,burst,burstRing,tones:id=>lookOf(id).tones,setStill:test=>{lite=test;},setRest:ms=>{rest=ms;},
  state:()=>({busy:!!acting,acting,hand:acting?BODIES[acting].hand:0,gone:Object.keys(BODIES).filter(id=>BODIES[id].gone),looks:Object.fromEntries(Object.entries(BODIES).map(([id,b])=>[id,b.look]))})});
})();
