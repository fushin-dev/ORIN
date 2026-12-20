'use strict';
// Now and then electricity runs along the circuit lines of ORIN's body: from the fire down into his screen, out of the screen
// again to the sides, and over the side wall to the base; his writing flickers with it. Calm, it is rare; straining, it does not stop.
(()=>{
 const figure=document.getElementById('orin'),body=figure?.querySelector('.govde'),map=window.ORIN_VEINS;if(!body||!map)return;
 // the body picture measures 674 x 1600 here; lengths and speeds are in these units
 const W=674,H=1600,SPEED=[620,980],TAIL=[150,270],AFTERGLOW=.8,STEP=1000/61;
 // seconds between two discharges while he is calm, and how many of them run through the whole body
 const PAUSE=[2.4,6.2],GREAT=.45,DIM=.6,GLYPH_SECONDS=.95,RESTLESS_GAP=.22;
 const rand=(a,z)=>a+Math.random()*(z-a),some=(list,n)=>[...list].sort(()=>Math.random()-.5).slice(0,n);
 const ways=map.map(({run,at})=>{const points=at.map(([x,y])=>[x*W,y*H]),reach=[0];for(let i=1;i<points.length;i++)reach.push(reach[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));return{run,points,reach,long:reach.at(-1)};});
 const of=run=>ways.filter(w=>w.run===run);
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');canvas.className='govde veins';body.after(canvas);
 const writing=new Image();writing.src='orin/parts/yazit.webp';
 let bolts=[],waiting=[],glyphs=0,next=3,clock=0,last=performance.now(),drawn=0,empty=true,still=()=>false,before=1,count=0;

 function layout(){const dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.max(1,Math.round(body.offsetWidth*dpr));canvas.height=Math.max(1,Math.round(body.offsetHeight*dpr));}
 const start=(way,delay=0,strength=1)=>{waiting=[...waiting,{way,at:clock+delay,strength}];};
 /** Through the whole body: in at the top, out of the screen, over the side. */
 function surge(strength=1){
  count++;some(of(0),2+Math.random()*3|0).forEach((w,i)=>start(w,i*rand(.03,.13),strength));
  some(of(1),2+Math.random()*2|0).forEach(w=>start(w,rand(.42,.6),strength));some(of(2),2+Math.random()*3|0).forEach(w=>start(w,rand(.75,1.15),strength*.9));glyphs=1;
 }
 /** One or two lines only. */
 const flicker=()=>{count++;some(ways,1+Math.random()*2|0).forEach((w,i)=>start(w,i*.12,.85));if(Math.random()<.3)glyphs=Math.max(glyphs,.5);};

 function place(way,s){const {points,reach}=way;let i=1;while(i<reach.length-1&&reach[i]<s)i++;const k=Math.min(1,Math.max(0,(s-reach[i-1])/Math.max(.01,reach[i]-reach[i-1])));return[points[i-1][0]+(points[i][0]-points[i-1][0])*k,points[i-1][1]+(points[i][1]-points[i-1][1])*k];}
 /** The line between two lengths; wild: how far it may leave the middle, like a spark that does not quite follow the metal. */
 function trace(way,from,to,wild=0){
  from=Math.max(0,from);to=Math.min(way.long,to);if(to-from<1)return false;const steps=Math.max(2,Math.ceil((to-from)/(wild?13:8)));g.beginPath();
  for(let i=0;i<=steps;i++){const [x,y]=place(way,from+(to-from)*i/steps),off=wild&&i&&i<steps?wild:0;g[i?'lineTo':'moveTo'](x+rand(-off,off),y+rand(-off,off));}
  return true;
 }
 function spot(x,y,r,alpha){const light=g.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,`rgba(255,246,208,${alpha})`);light.addColorStop(.3,`rgba(255,190,84,${alpha*.55})`);light.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);}
 const line=(width,colour,alpha)=>{g.lineWidth=width;g.strokeStyle=colour;g.globalAlpha=Math.min(1,alpha);g.stroke();};
 function drawBolt(b){
  const {way,head,tail,strength,cool}=b;
  // the metal it has passed stays warm for a moment
  if(trace(way,0,head)){line(26,'#ff8f24',.16*cool*strength);line(7,'#ffca62',.62*cool*strength);}
  if(head<way.long+tail){
   for(const [share,light]of [[1,.45],[.6,.75],[.28,1]])if(trace(way,head-tail*share,head)){line(30,'#ff9a2c',.14*light*strength);line(13,'#ffb443',.24*light*strength);line(6.5,'#ffe09a',.7*light*strength);line(3.4,'#fffdf0',light*strength);}
   if(trace(way,head-tail*.85,head+10,7.5))line(1.7,'#fff6da',rand(.35,1)*strength);
   g.globalAlpha=1;if(head<way.long){const [x,y]=place(way,head);spot(x,y,rand(44,66),strength);}
  }
  // where it ends it bursts once
  if(head>=way.long&&b.burst>0){g.globalAlpha=1;const [x,y]=way.points.at(-1);spot(x,y,26+34*(1-b.burst),.9*b.burst*strength);}
 }
 function step(dt){
  clock+=dt;const power=window.OrinFigure?.power()??1;
  if(power-before>.35&&clock-restless>RESTLESS_GAP){restless=clock;surge(1.1);}before+=(power-before)*Math.min(1,dt*5);
  next-=dt*(power>1.25?power*power*2.2:1);if(next<=0){next=rand(...PAUSE);if(power>=DIM)Math.random()<GREAT||power>1.25?surge():flicker();}
  const due=waiting.filter(w=>w.at<=clock);if(due.length){waiting=waiting.filter(w=>w.at>clock);bolts=[...bolts,...due.map(({way,strength})=>({way,strength,head:0,tail:rand(...TAIL),speed:rand(...SPEED),cool:1,burst:1}))];}
  bolts=bolts.map(b=>{const done=b.head>=b.way.long;return{...b,head:b.head+b.speed*dt,cool:done?b.cool-dt/AFTERGLOW:1,burst:done?b.burst-dt/.28:1};}).filter(b=>b.cool>0);
  glyphs=Math.max(0,glyphs-dt/GLYPH_SECONDS);
 }
 let restless=-9;
 function frame(now){
  OrinClock.frame(frame);if(now-drawn<STEP-1.5)return;const dt=Math.min(.05,(now-last)/1000);last=drawn=now;
  if(still()){bolts=[];waiting=[];glyphs=0;}else step(dt);
  const busy=bolts.length>0||glyphs>0;if(!busy&&empty)return;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,canvas.width,canvas.height);empty=!busy;if(!busy)return;
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  if(glyphs>0&&writing.naturalWidth){g.globalAlpha=Math.sin(Math.min(1,glyphs*1.15)*Math.PI*.5)*(Math.random()<.14?.25:rand(.7,.95));g.drawImage(writing,0,0,W,H);}
  for(const b of bolts)drawBolt(b);
 }
 addEventListener('resize',layout);if(body.complete)layout();else body.addEventListener('load',layout,{once:true});OrinClock.frame(frame);
 window.OrinVeins=Object.freeze({surge,setStill:test=>{still=test;},state:()=>({running:bolts.length,waiting:waiting.length,glyphs,count,width:canvas.width})});
})();
