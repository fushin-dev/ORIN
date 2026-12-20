'use strict';
// What lies behind space: ORIN's own black stone with his golden circuits, huge and still. Every line starts behind him.
// Out of complete darkness the lines draw themselves, the first one alone; then electricity runs outwards along them, as on his body.
(()=>{
 const SEED=77,CELL=.03,TURN=.36,DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 // seconds until the last line has started; how fast a line grows (cells per second)
 const STARTS=8.4,GROWS=[7,12],FIRST=5,RUNS=[24,42];
 const METAL=[[.48,'#050406',.95],[.26,'#8d5a22',1],[.185,'#c98a3a',1],[.06,'#ffdf9c',.75]];
 const SIGNS=[[[0,24],[0,0],[16,0],[16,14]],[[0,0],[16,0],[16,24],[5,24]],[[9,0],[18,24],[0,24],[9,0]],[[0,0],[0,24],[16,24],[16,10]],[[0,0],[16,0],[0,24],[16,24]]];
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=k=>{k=clamp(k);return k*k*(3-2*k);},loose=(a,b)=>a+Math.random()*(b-a);
 function seeded(seed){const next=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};return{next,real:(a,b)=>a+next()*(b-a),int:(a,b)=>a+Math.floor(next()*(b-a+1))};}
 let made=null;

 // ---------- the plan of the lines ----------
 function route(W,H,S,r,seen){
  const cx=W/2,cy=H*TURN,columns=Math.ceil(W/S)+2,rows=Math.ceil(H/S)+2,c0=Math.floor(cx/S),r0=Math.floor(cy/S),used=new Set(),key=(x,y)=>x+','+y,place=([x,y])=>[x*S+cx%S,y*S+cy%S];
  const free=(x,y)=>x>=-1&&y>=-1&&x<=columns&&y<=rows&&!used.has(key(x,y)),found=[];
  const walk=(x,y,dir,plan)=>{const points=[[x,y]];for(const [turn,length]of plan){dir=(dir+turn+8)%8;for(let i=0;i<length;i++){const a=x+DIRS[dir][0],b=y+DIRS[dir][1];if(!free(a,b))return points;x=a;y=b;used.add(key(x,y));points.push([x,y]);}}return points;};
  /** Lines side by side that bend together. */
  function bundle(starts,dir,first){
   const side=r.next()<.5?1:-1,late=r.next()<.5?side:-side,plan=[[0,first],[side,r.int(1,4)],[-side,r.int(2,6)],[late,r.int(1,4)],[-late,r.int(2,6)],[r.next()<.5?1:-1,r.int(1,3)],[0,r.int(2,9)]];
   starts.forEach(([x,y],k)=>{if(!free(x,y))return;used.add(key(x,y));const own=plan.map(([turn,length],i)=>[turn,i?length:Math.max(1,length+(side>0?starts.length-k:k))]),points=walk(x,y,dir,own);if(points.length>4)found.push(points);});
  }
  for(const [dir,x]of [[0,c0+3],[4,c0-3]])for(let y=r0-9;y<r0+14;y+=r.int(4,5))bundle(Array.from({length:r.int(3,4)},(_,i)=>[x,y+i]),dir,r.int(1,6));
  for(const [dir,y]of [[6,r0-8],[2,r0+13]])for(let x=c0-6;x<c0+6;x+=4)bundle(Array.from({length:3},(_,i)=>[x+i,y]),dir,r.int(1,4));
  // chips and signs first, so that the lines have to go round them
  const chips=[],signs=[],room=(x,y,w,h)=>{for(let a=-1;a<=w;a++)for(let b=-1;b<=h;b++)if(used.has(key(x+a,y+b)))return false;return true;},hold=(x,y,w,h)=>{for(let a=-1;a<=w;a++)for(let b=-1;b<=h;b++)used.add(key(x+a,y+b));};
  for(let k=0;k<400&&chips.length<7;k++){const w=r.int(3,5),h=r.int(2,4),x=r.int(1,columns-6),y=r.int(3,rows-8),[px,py]=place([x+w/2,y+h/2]);if(Math.abs(px-cx)<W*.11||!seen(px,py)||!room(x,y,w,h))continue;hold(x,y,w,h);const [a,b]=place([x,y]);chips.push({x:a,y:b,w:(w-1)*S,h:(h-1)*S,sign:SIGNS[r.int(0,4)]});}
  for(let k=0;k<500&&signs.length<13;k++){const x=r.int(1,columns-3),y=r.int(3,rows-6),[px,py]=place([x,y]);if(!seen(px+S*.5,py+S*.5)||!room(x,y,2,2))continue;hold(x,y,2,2);const size=S/27;signs.push(SIGNS[r.int(0,4)].map(([a,b])=>[px+(a+4)*size,py+(b+2)*size]));}
  for(let k=0;k<170;k++){const x=r.int(1,columns-2),y=r.int(4,rows-6),out=x>c0?0:4;bundle(Array.from({length:r.int(2,3)},(_,i)=>[x,y+i]),out,r.int(2,6));}
  const corners=points=>points.filter((p,i)=>!i||i===points.length-1||p[0]-points[i-1][0]!==points[i+1][0]-p[0]||p[1]-points[i-1][1]!==points[i+1][1]-p[1]);
  // what nobody will ever see is not drawn
  return{ways:found.map(points=>measure(corners(points).map(place))).filter(w=>w.points.some(([x,y])=>seen(x,y))||seen((w.points[0][0]+w.points.at(-1)[0])/2,(w.points[0][1]+w.points.at(-1)[1])/2)),signs:signs.map(measure),chips};
 }
 function measure(points){const reach=[0];for(let i=1;i<points.length;i++)reach.push(reach[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));return{points,reach,long:reach.at(-1)};}
 const at=(way,s)=>{const {points,reach}=way;let i=1;while(i<reach.length-1&&reach[i]<s)i++;const k=clamp((s-reach[i-1])/Math.max(.01,reach[i]-reach[i-1]));return[points[i-1][0]+(points[i][0]-points[i-1][0])*k,points[i-1][1]+(points[i][1]-points[i-1][1])*k];};
 /** The piece of a line between two lengths, with its corners. */
 function trace(g,way,from,to){from=Math.max(0,from);to=Math.min(way.long,to);if(to-from<.5)return false;g.beginPath();g.moveTo(...at(way,from));way.reach.forEach((s,i)=>{if(s>from&&s<to)g.lineTo(...way.points[i]);});g.lineTo(...at(way,to));return true;}

 // ---------- stone ----------
 function stone(W,H,dpr,r){
  const c=document.createElement('canvas');c.width=W*dpr;c.height=H*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);const light=g.createRadialGradient(W/2,H*TURN,60,W/2,H*TURN,W*.62);light.addColorStop(0,'#28232e');light.addColorStop(.45,'#131118');light.addColorStop(1,'#060509');g.fillStyle=light;g.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){const x=r.real(0,W),y=r.real(0,H);g.globalAlpha=r.real(.15,.5);g.strokeStyle=r.next()<.5?'#000':'#4a414c';g.lineWidth=r.real(.6,1.6);g.beginPath();g.moveTo(x,y);const a=x+r.real(-70,70),b=y+r.real(-50,50);g.lineTo(a,b);g.lineTo(a+r.real(-40,40),b+r.real(-30,30));g.stroke();}
  return c;
 }
 function metal(g,way,S,to=way.long){for(const [width,tone,alpha]of METAL)if(trace(g,way,0,to)){g.lineWidth=width*S;g.strokeStyle=tone;g.globalAlpha=alpha;g.stroke();}g.globalAlpha=1;}
 function node(g,way,S,full){const [x,y]=way.points.at(-1);for(const [r,tone]of [[.44,'#050406'],[.32,'#c98a3a'],[.15,full?'#ffd98f':'#131118']]){g.fillStyle=tone;g.beginPath();g.arc(x,y,r*S,0,7);g.fill();}}
 const soft=g=>{g.lineJoin=g.lineCap='round';return g;};

 /** Made once for a window size, before it is needed. */
 function prepare(W,H,dpr,seen=()=>true){
  if(made&&made.W===W&&made.H===H&&made.dpr===dpr){reset();return;}
  const r=seeded(SEED),S=H*CELL,plan=route(W,H,S,r,seen),mid=[W/2,H*TURN],near=w=>Math.hypot(w.points[0][0]-mid[0],(w.points[0][1]-mid[1])*1.4);
  // the first line begins right behind him; the farther a line begins, the later it comes
  const order=[...plan.ways].sort((a,b)=>near(a)-near(b)||b.long-a.long),first=order.find(w=>w.long>S*9)||order[0],rest=order.filter(w=>w!==first);
  const ways=[{...first,from:0,pace:FIRST*S},...rest.map((w,i)=>({...w,from:2.3+(STARTS-2.3)*(i/rest.length)**.62+r.real(-.12,.12),pace:r.real(...GROWS)*S}))].map((w,i)=>({...w,full:i%3===0}));
  const done=document.createElement('canvas');done.width=W*dpr;done.height=H*dpr;const d=soft(done.getContext('2d'));d.scale(dpr,dpr);
  made={W,H,dpr,S,ways,chips:plan.chips.map((c,i)=>({...c,from:5+i*.75,flicker:loose(0,9)})),signs:plan.signs.map((s,i)=>({...s,from:4.5+i/plan.signs.length*5.5})),stone:stone(W,H,dpr,r),done,d};reset();
 }
 function reset(){if(!made)return;made.d.save();made.d.setTransform(1,0,0,1,0,0);made.d.clearRect(0,0,made.done.width,made.done.height);made.d.restore();for(const w of made.ways)w.ready=false;Object.assign(made,{bolts:[],next:0,last:0});}
 /** Gives the large pictures back. */
 function forget(){made=null;}

 // ---------- electricity ----------
 function glow(g,x,y,r,alpha){const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(255,246,208,${alpha})`);l.addColorStop(.3,`rgba(255,190,84,${alpha*.55})`);l.addColorStop(1,'rgba(255,140,40,0)');g.globalAlpha=1;g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);}
 function bolt(g,S,way,head,tail,warm,strength=1){
  const line=(w,tone,a)=>{g.lineWidth=w*S;g.strokeStyle=tone;g.globalAlpha=clamp(a*strength);g.stroke();};
  if(warm>0&&trace(g,way,0,head)){line(1.15,'#ff8f24',.11*warm);line(.28,'#ffca62',.5*warm);}
  if(head-tail<way.long){if(trace(g,way,head-tail,head)){line(1.15,'#ff9a2c',.2);line(.28,'#ffe09a',.8);}if(trace(g,way,head-tail*.45,head))line(.14,'#fffdf0',1);if(head<way.long)glow(g,...at(way,head),S*loose(1.5,2.2),.95*strength);}
 }
 /**
  * e: seconds since the first line began; charge: 0 quiet, 1 everything runs; light: how bright all of it is.
  * g is measured in window pixels.
  */
 function draw(g,e,charge,light=1){
  if(!made||e<=0||light<=.002)return;const {W,H,S,ways,signs,chips,d}=made,dt=clamp(e-made.last,0,.05);made.last=e;soft(g);g.save();
  g.globalAlpha=light*.95*smooth((e-1.5)/8);g.drawImage(made.stone,0,0,W,H);
  for(const w of ways)if(!w.ready&&(e-w.from)*w.pace>=w.long){metal(d,w,S);node(d,w,S,w.full);w.ready=true;}
  g.globalAlpha=light;g.drawImage(made.done,0,0,W,H);
  for(const w of ways)if(!w.ready&&e>w.from)metal(g,w,S,(e-w.from)*w.pace);
  for(const c of chips)drawChip(g,S,c,smooth((e-c.from)/1.6)*light,e,charge);
  for(const s of signs){const k=smooth((e-s.from)/1.4);if(k<=0)continue;g.save();g.beginPath();for(const [width,tone]of [[.33,'#050406'],[.17,'#c98a3a'],[.052,'#ffe3a6']]){trace(g,s,0,s.long);g.lineWidth=width*S;g.strokeStyle=tone;g.globalAlpha=k*light;g.stroke();}g.restore();}
  g.globalCompositeOperation='lighter';
  // the burning tip of every line that is still being drawn
  for(const w of ways)if(!w.ready&&e>w.from)bolt(g,S,w,(e-w.from)*w.pace,S*4.5,.35,light);
  made.next-=dt*(.8+charge*17);if(charge>0&&made.next<=0){made.next=loose(.5,1.3);const ready=ways.filter(w=>w.ready&&w.long>S*4);if(ready.length)made.bolts=[...made.bolts.slice(-30),{way:ready[Math.random()*ready.length|0],head:0,tail:S*loose(5,9),pace:S*loose(...RUNS),warm:1}];}
  made.bolts=made.bolts.map(b=>({...b,head:b.head+b.pace*dt,warm:b.head>=b.way.long?b.warm-dt/.8:1})).filter(b=>b.warm>0);for(const b of made.bolts)bolt(g,S,b.way,b.head,b.tail,b.warm,light);
  const sun=g.createRadialGradient(W/2,H*TURN,H*.04,W/2,H*TURN,H*.6),power=light*(.10*smooth((e-2)/7)+.26*charge);sun.addColorStop(0,`rgba(255,160,60,${power})`);sun.addColorStop(1,'rgba(255,120,30,0)');g.globalAlpha=1;g.fillStyle=sun;g.fillRect(0,0,W,H);
  g.restore();
 }
 /** A dark stone set into the board, with gold legs and one of his signs, which flickers once everything runs. */
 function drawChip(g,S,c,k,e,charge){
  if(k<=0)return;const p=S*.36,x=c.x-p,y=c.y-p,w=c.w+p*2,h=c.h+p*2;g.save();g.globalAlpha=k;g.strokeStyle='#050406';g.lineWidth=S*.3;g.strokeRect(x,y,w,h);g.fillStyle='#c98a3a';for(let a=S*.3;a<w-S*.1;a+=S*.5){g.fillRect(x+a,y-S*.34,S*.17,S*.34);g.fillRect(x+a,y+h,S*.17,S*.34);}for(let b=S*.3;b<h-S*.1;b+=S*.5){g.fillRect(x-S*.34,y+b,S*.34,S*.17);g.fillRect(x+w,y+b,S*.34,S*.17);}
  const face=g.createLinearGradient(x,y,x,y+h);face.addColorStop(0,'#302a38');face.addColorStop(1,'#0c0a10');g.fillStyle=face;g.fillRect(x,y,w,h);g.strokeStyle='#c98a3a';g.lineWidth=S*.13;g.strokeRect(x,y,w,h);g.strokeStyle='#ffdf9c';g.globalAlpha=k*.6;g.lineWidth=S*.035;g.strokeRect(x,y,w,h);
  const size=S/27*1.15,ox=x+w/2-8*size,oy=y+h/2-12*size,hot=charge*(.55+.45*Math.sin(e*3.1+c.flicker)*Math.sin(e*7.7+c.flicker*2));for(const [width,tone,alpha]of [[.16,'#c98a3a',1],[.05,'#ffe3a6',1],[.55,'#ff9a2c',.3*Math.max(0,hot)],[.1,'#fff6d8',Math.max(0,hot)]]){g.globalAlpha=k*alpha;g.lineWidth=width*S;g.strokeStyle=tone;g.beginPath();c.sign.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](ox+a*size,oy+b*size));g.stroke();}
  g.restore();
 }
 window.OrinBoard=Object.freeze({prepare,reset,forget,draw,TURN,state:()=>made&&{ways:made.ways.length,ready:made.ways.filter(w=>w.ready).length,bolts:made.bolts.length}});
})();
