'use strict';
// The collage universe behind ORIN: printed cobalt sky, far lights and a turning thread black hole drawn in code,
// planets as cut-out pictures (samples cut from a draft until the final ones are made).
(()=>{
 const sky=document.getElementById('sky'),g=sky.getContext('2d'),dust=document.getElementById('dust'),near=document.getElementById('near'),hole=document.getElementById('hole'),holeGl=window.OrinThreads?.open(hole),h=holeGl?null:hole.getContext('2d'),bodies=document.getElementById('bodies');
 // positions are shares of the window; size is a share of its height.
 // Parallax has two halves: reach = how far it slides (near things more), mass = how slowly it answers (seconds; heavy things lag and glide on).
 const PARTS=[
  {id:'halkali',picture:'halkali-kure',x:.865,y:.66,size:.2,globe:.84,wide:2.2,reach:22,mass:1.2,drift:5,ring:{}},
  {id:'opal',x:.845,y:.25,size:.165,reach:15,mass:1.1,drift:4,wide:2.6,moons:[{id:'uydu-1',size:.03,rx:.15,ry:.045,speed:.11,at:2.6},{id:'uydu-2',size:.04,rx:.19,ry:.06,speed:.075,at:.6}]},
  {id:'kirmizi',x:.135,y:.745,size:.135,reach:34,mass:.85,drift:4},
  // far away, small and scattered
  {id:'uzak-1',x:.715,y:.335,size:.034,reach:15,mass:.3,drift:1},{id:'uzak-2',x:.3,y:.565,size:.018,reach:9,mass:.3,drift:1},{id:'uzak-3',x:.775,y:.815,size:.022,reach:12,mass:.3,drift:1},{id:'uzak-4',x:.365,y:.06,size:.019,reach:7,mass:.3,drift:1}
 ];
 const HOLE={x:.168,y:.315,size:.585,tilt:-17,reach:11,mass:2.2};
 // the ring is made of turning threads, like the black hole; tilt and flatness lay it down. Sizes in radii of the globe.
 const RING={tilt:-27.4,flat:.248,inner:1.2,outer:2.24};
 // layers that are not single bodies
 const LAYERS={sky:{reach:11,mass:1.4},dust:{reach:6,mass:1},near:{reach:18,mass:.7},clouds:{reach:62,mass:.5}},MARGIN=44;
 // the far lights that can be put out later: plain soft points, share of window and size in pixels
 const LIGHTS=[[.052,.075,7],[.338,.13,5],[.425,.5,4],[.655,.1,5],[.735,.055,4],[.947,.06,7],[.958,.43,6],[.63,.46,4],[.332,.62,5],[.052,.57,6],[.29,.815,5],[.702,.735,5],[.762,.5,4]];
 // the torn sheets, the ones behind first. from: height of the torn line at the window's side, to: where it meets the lower edge; skip: share of the sheet beyond the side
 const SHEETS=[{id:'evren-3',from:.772,to:.345,skip:.05,reach:.6},{id:'evren-1',from:.897,to:.265,skip:.09,reach:1},{id:'evren-4',right:true,from:.77,to:.335,skip:.05,reach:.6},{id:'evren-2',right:true,from:.893,to:.27,skip:.07,reach:1}];
 const P=window.OrinPaperMath,front=document.getElementById('sheets'),papers=document.getElementById('papers'),torn=[];const random=(seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;})(20261216);
 let W=0,H=0,dpr=1,pointer={x:0,y:0},still=()=>false,starlight=1;

 // ---------- printed sky ----------
 // the milky way is one picture; its stars are drawn here, thickest along the same band, at three depths
 const BAND={angle:-.36,middle:.46,wide:.23},galaxy=new Image();galaxy.src='orin/parts/galaksi.webp';galaxy.decode().then(()=>{if(W)drawSky();}).catch(()=>{});
 const STARS=['#ffffff','#dfe8ff','#b9ccff','#ffe9c9','#ffd2b0','#d9c8ff'];
 /** share: how many of them keep to the band. */
 function sow(c,count,share,least,most,power){
  const {angle,middle,wide}=BAND,cos=Math.cos(angle),sin=Math.sin(angle),far=MARGIN;
  for(let i=0;i<count;i++){
   let x=random()*(W+far*2)-far,y=random()*(H+far*2)-far;if(random()<share){const along=(random()*2-1)*(W/H)*.62,across=(random()+random()+random()-1.5)*wide*1.15;x=W*.5+(along*cos-across*sin)*H;y=H*middle+(along*sin+across*cos)*H;}
   c.globalAlpha=.22+random()**2*.78;c.fillStyle=STARS[random()**1.5*STARS.length|0];c.beginPath();c.arc(x,y,least+random()**power*(most-least),0,7);c.fill();
  }
  c.globalAlpha=1;
 }
 /** Small suns with a halo and, now and then, a cross of light. They stay well below the lights that can be put out. */
 function suns(c,count,least,most){
  for(let i=0;i<count;i++){
   const x=random()*W,y=random()*H,r=least+random()**2*(most-least),tone=STARS[random()*STARS.length|0],l=c.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'#fff');l.addColorStop(.2,tone);l.addColorStop(1,'#0000');c.globalAlpha=.3+random()*.5;c.fillStyle=l;c.fillRect(x-r,y-r,r*2,r*2);
   if(random()<.2){c.globalAlpha=.4;c.strokeStyle=tone;c.lineWidth=.6;c.beginPath();c.moveTo(x-r*1.7,y);c.lineTo(x+r*1.7,y);c.moveTo(x,y-r*1.7);c.lineTo(x,y+r*1.7);c.stroke();}
  }
  c.globalAlpha=1;
 }
 /** Other galaxies, very far away. */
 function islands(c,count){
  for(let k=0;k<count;k++){
   c.save();c.translate((.05+.9*random())*W,(.07+.55*random())*H);c.rotate(random()*3);const r=(.008+.016*random())*H,core=c.createRadialGradient(0,0,0,0,0,r*.5);c.scale(1,.3+.45*random());core.addColorStop(0,'#fff0d0b0');core.addColorStop(1,'#ffd9a000');c.fillStyle=core;c.fillRect(-r,-r,r*2,r*2);
   for(let i=0;i<260;i++){const a=random()*9.5,b=a*.75+i%2*Math.PI+(random()-.5)*.5,d=r*a/9.5;c.globalAlpha=.55*(1-a/10.5);c.fillStyle=a<2?'#fff0d0':'#b9ccff';c.fillRect(Math.cos(b)*d,Math.sin(b)*d,1,1.2);}c.restore();
  }
 }
 function drawSky(){
  W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);for(const c of [sky,dust,near]){c.width=(W+MARGIN*2)*dpr;c.height=(H+MARGIN*2)*dpr;c.style.width=W+MARGIN*2+'px';c.style.height=H+MARGIN*2+'px';}g.setTransform(dpr,0,0,dpr,MARGIN*dpr,MARGIN*dpr);const all=[-MARGIN,-MARGIN,W+MARGIN*2,H+MARGIN*2];
  const base=g.createRadialGradient(W*.5,H*.4,0,W*.5,H*.45,Math.hypot(W,H)*.62);base.addColorStop(0,'#05246a');base.addColorStop(.55,'#041c58');base.addColorStop(1,'#020b2b');g.fillStyle=base;g.fillRect(...all);
  const cloud=(x,y,r,colour)=>{const c=g.createRadialGradient(x*W,y*H,0,x*W,y*H,r*W);c.addColorStop(0,colour);c.addColorStop(1,'transparent');g.fillStyle=c;g.fillRect(...all);};
  cloud(.67,.12,.17,'#6b3a2c80');cloud(.9,.34,.19,'#5b2f8270');cloud(.79,.06,.13,'#4d2c7a60');cloud(.06,.72,.22,'#6a352b78');cloud(.25,.9,.2,'#54307a80');cloud(.4,.82,.12,'#5a332a55');cloud(.2,.3,.22,'#3b237070');
  if(galaxy.naturalWidth){const k=Math.max((W+MARGIN*2)/galaxy.naturalWidth,(H+MARGIN*2)/galaxy.naturalHeight),w=galaxy.naturalWidth*k,h=galaxy.naturalHeight*k;g.imageSmoothingQuality='high';g.globalCompositeOperation='screen';g.drawImage(galaxy,(W-w)/2,(H-h)/2,w,h);g.globalCompositeOperation='source-over';}
  const room=W*H/1296000;sow(g,8200*room,.72,.22,1.05,5);islands(g,6);
  // a little prismatic light leak in two corners
  for(const x of [0,1]){
   const w=Math.ceil(W*.34+MARGIN),tall=Math.ceil(H*.56+MARGIN),leak=document.createElement('canvas');leak.width=w;leak.height=tall;const l=leak.getContext('2d'),r=l.createLinearGradient(x?w:0,0,x?w*.36:w*.64,tall*.66),colours=['#0000','#2a7f6a55','#8a7f3a4d','#8d3a3a52','#5b2f8a4a','#0000'];
   colours.forEach((c,i)=>r.addColorStop(.18+i*.11,c));l.fillStyle=r;l.fillRect(0,0,w,tall);
   l.globalCompositeOperation='destination-in';const fade=l.createRadialGradient(x?w:0,0,0,x?w:0,0,Math.min(w,tall));fade.addColorStop(.45,'#000');fade.addColorStop(1,'#0000');l.fillStyle=fade;l.fillRect(0,0,w,tall);g.drawImage(leak,x?W+MARGIN-w:-MARGIN,-MARGIN);
  }
  // two depths of star dust: many tiny ones far away, fewer and larger ones nearer
  for(const [canvas,count,least,most]of [[dust,230,.4,1.1],[near,46,1,2.9]]){const d=canvas.getContext('2d');d.setTransform(dpr,0,0,dpr,MARGIN*dpr,MARGIN*dpr);d.clearRect(...all);if(canvas===dust){sow(d,4200*room,.66,.3,1.5,6);suns(d,70*room,2,5.5);}else{sow(d,420*room,.4,.5,1.7,4);suns(d,26*room,3,7.5);}for(let i=0;i<count;i++){d.globalAlpha=.35+random()*.6;d.fillStyle=random()<.2?'#f0d9a8':'#f2efe4';d.beginPath();d.arc(random()*(W+MARGIN*2)-MARGIN,random()*(H+MARGIN*2)-MARGIN,least+random()**2*(most-least),0,7);d.fill();}}
  // print grain
  const tile=document.createElement('canvas');tile.width=tile.height=200;const t=tile.getContext('2d'),data=t.createImageData(200,200);for(let i=0;i<data.data.length;i+=4){const v=random()<.5?0:255;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=random()*26;}t.putImageData(data,0,0);
  g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(...all);
 }
 const TINTS=['#cfe0ff','#fff1cf','#e6d4ff'],spots=LIGHTS.map(([x,y,size])=>({x,y,size,out:false,doomed:false}));
 /** A far light: a small bright point with a soft halo, cool or warm. */
 function farLight(size,i){const el=document.createElement('i');el.className='far-light';el.style.width=el.style.height=size*6+'px';el.style.setProperty('--tint',TINTS[i%3]);el.append(document.createElement('b'));return el;}

 // ---------- black hole: threads that run faster the nearer they are ----------
 const COLOURS=['#b79cf2','#8f6fe0','#d79ae6','#6fa9ee','#e9dcff','#c765c9','#4b62cf'];
 const threads=Array.from({length:230},()=>{const r=1.22+random()**1.6*1.85;return{r,flat:.27+random()*.05,at:random()*6.283,long:.7+random()*3.4,speed:.5/r**1.5,colour:COLOURS[random()*COLOURS.length|0],alpha:.25+random()*.65,width:.5+random()*1.3};});
 const rings=Array.from({length:46},()=>({r:1.03+random()**2*.36,at:random()*6.283,long:2+random()*4,speed:.22+random()*.2,colour:COLOURS[random()*COLOURS.length|0],alpha:.3+random()*.6,width:.5+random()*1.4,off:(random()-.5)*.05}));
 // the same threads for the graphics card
 const {rgb}=window.OrinThreads||{},discLines=holeGl&&threads.map((t,i)=>({rx:t.r*1.12,ry:t.r*t.flat,at:t.at,long:t.long,speed:t.speed,colour:rgb(t.colour),alpha:t.alpha,width:t.width,delay:i%23/23*.55,lasts:.4,push:.75}));
 const rimLines=holeGl&&rings.map((t,i)=>({rx:t.r,ry:t.r,off:t.off,at:t.at,long:t.long,speed:t.speed,colour:rgb(t.colour),alpha:t.alpha,width:t.width,delay:.35+i%9/9*.3,lasts:.3,push:.8})),GLOW=holeGl&&rgb('#7a4fd0');
 function drawHoleGl(seconds){
  const R=holeSize*.118,view={unit:R,dpr,tilt:HOLE.tilt,made};holeGl.clear();if(made<=0)return;
  holeGl.disc(R*2.6*dpr,GLOW,.3*made,R*.9*dpr);holeGl.threads(discLines,seconds,view);holeGl.disc(R*grow(made,.5,.4)*dpr,[0,0,0],1);holeGl.threads(rimLines,seconds,view);holeGl.threads(discLines,seconds,{...view,half:1,at:.06});
 }
 let holeSize=0,made=1,held=false,paperUp=1;const grow=(v,from,long)=>{const k=Math.min(1,Math.max(0,(v-from)/long));return k*k*(3-2*k);};
 function drawHole(seconds){
  if(holeGl){drawHoleGl(seconds);return;}
  const R=holeSize*.118,core=R*grow(made,.5,.4);h.setTransform(dpr,0,0,dpr,0,0);h.clearRect(0,0,holeSize,holeSize*.7);if(made<=0)return;h.translate(holeSize/2,holeSize*.35);h.rotate(HOLE.tilt*Math.PI/180);h.lineCap='round';
  const glow=h.createRadialGradient(0,0,R*.9,0,0,R*2.6);glow.addColorStop(0,'#7a4fd04d');glow.addColorStop(1,'#0000');h.globalAlpha=made;h.fillStyle=glow;h.fillRect(-holeSize/2,-holeSize/2,holeSize,holeSize);
  // while it is being made the threads come in from outside, one after the other
  const disc=()=>{threads.forEach((t,i)=>{const k=made>=1?1:grow(made,i%23/23*.55,.4);if(!k)return;const far=1+(1-k)*.75;h.strokeStyle=t.colour;h.globalAlpha=t.alpha*k;h.lineWidth=t.width;const a=t.at+seconds*t.speed;h.beginPath();h.ellipse(0,0,t.r*R*1.12*far,t.r*R*t.flat*far,0,a,a+t.long);h.stroke();});};
  disc();
  h.globalAlpha=1;h.fillStyle='#000';h.beginPath();h.arc(0,0,core,0,7);h.fill();
  rings.forEach((r,i)=>{const k=made>=1?1:grow(made,.35+i%9/9*.3,.3);if(!k)return;h.strokeStyle=r.colour;h.globalAlpha=r.alpha*k;h.lineWidth=r.width;const a=r.at+seconds*r.speed;h.beginPath();h.arc(r.off*R,r.off*R,r.r*R*(1+(1-k)*.8),a,a+r.long);h.stroke();});
  h.save();h.beginPath();h.rect(-holeSize,R*.06,holeSize*2,holeSize);h.clip();disc();h.restore();h.globalAlpha=1;
 }

 // ---------- cut-outs ----------
 const picture=(id,size)=>{const el=document.createElement('img');el.src='orin/parts/'+id+'.webp';el.alt='';el.draggable=false;el.className='body';el.dataset.size=size;bodies.append(el);return el;};
 const ringCanvas=()=>{const el=document.createElement('canvas');el.className='body ring-half';bodies.append(el);return el;};
 // bands from the globe outwards: from, to, threads, main tone; between the third and the fourth there is a gap
 const BANDS=[[1.2,1.42,34,1],[1.42,1.6,44,0],[1.6,1.84,52,2],[1.91,2.1,46,3],[2.1,2.24,34,4]];
 const ringThreads=BANDS.flatMap(([from,to,count,main])=>Array.from({length:count},()=>{const q=from+random()*(to-from);return{q,at:random()*6.283,long:1+random()*3.8,speed:.95/q**1.5,tone:random()<.72?main:random()*5|0,light:random()<.14,alpha:.45+random()*.55,width:.7+random()*1.2};}));
 const RING_TONES=['hsl(354 66% 70%)','hsl(284 36% 64%)','hsl(142 30% 68%)','hsl(24 44% 68%)','hsl(330 44% 64%)'];
 const toneOf=(thread,tones)=>thread.light?'#f4e9d6':tones[thread.tone%tones.length];
 function drawRingGl(ring,R,side,tones,seconds){
  if(ring.lineTones!==tones){if(ring.lines)ring.gl.forEach(g=>g.forget(ring.lines));ring.lineTones=tones;ring.lines=ringThreads.map(t=>({rx:t.q,ry:t.q*RING.flat,at:t.at,long:t.long,speed:t.speed,colour:rgb(toneOf(t,tones)),alpha:t.alpha,width:t.width}));}
  ring.gl.forEach((g,i)=>{const el=ring[i?'front':'back'],px=Math.round(side*dpr);if(el.width!==px){el.width=el.height=px;el.style.height=el.style.width=side+'px';}g.clear();if(!ring.hidden)g.threads(ring.lines,seconds,{unit:R,dpr,tilt:RING.tilt,half:i?1:-1});});
 }
 /** The half behind the globe and the half in front. */
 function drawRing(part,seconds){
  const R=part.size*H/2*part.globe,side=R*RING.outer*2.06,tones=part.ring.tones||RING_TONES;
  if(part.ring.gl===undefined){const pair=['back','front'].map(half=>window.OrinThreads?.open(part.ring[half]));part.ring.gl=pair.every(Boolean)?pair:null;}
  if(part.ring.gl){drawRingGl(part.ring,R,side,tones,seconds);return;}
  for(const half of ['back','front']){
   const el=part.ring[half],px=Math.round(side*dpr);if(el.width!==px){el.width=el.height=px;el.style.height=el.style.width=side+'px';}
   const c=el.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);if(part.ring.hidden)continue;
   c.save();c.setTransform(dpr,0,0,dpr,px/2,px/2);c.rotate(RING.tilt*Math.PI/180);c.beginPath();c.rect(-side,half==='back'?-side:0,side*2,side);c.clip();
   for(const t of ringThreads){c.strokeStyle=toneOf(t,tones);c.globalAlpha=t.alpha;c.lineWidth=t.width;const a=t.at+seconds*t.speed;c.beginPath();c.ellipse(0,0,t.q*R,t.q*R*RING.flat,0,a,a+t.long);c.stroke();}
   c.restore();
  }
 }
 for(const part of PARTS){for(const moon of part.moons||[])moon.el=picture(moon.id,moon.size);if(part.ring)part.ring.back=ringCanvas();part.el=picture(part.picture||part.id,part.size);if(part.ring)part.ring.front=ringCanvas();}
 for(const sheet of SHEETS){const el=document.createElement('img');el.src='orin/parts/'+sheet.id+'.webp';el.alt='';el.draggable=false;el.decoding='sync';el.className='torn';el.style.transformOrigin=`50% ${P.TEAR*100}%`;papers.append(el);torn.push(Object.assign(el,{sheet,pull:{x:0,y:0},rise:0,share:0,seat:null}));}
 let lights=[];
 function layout(){
  drawSky();lights.forEach(el=>el.remove());lights=[];
  spots.forEach(({x,y,size,out},i)=>{const el=farLight(size*Math.max(.8,H/900),i);el.style.left=x*100+'%';el.style.top=y*100+'%';el.classList.toggle('is-out',out);el.beat={at:i*1.73,long:5+i%5*1.4};el.slide={reach:12+i%3*3,mass:.5};lights.push(el);bodies.prepend(el);});
  bodies.querySelectorAll('.body').forEach(el=>{el.style.height=Number(el.dataset.size)*H+'px';});
  for(const el of torn)el.style.width=P.size(W,H).w+'px';
  holeSize=HOLE.size*H*1.5;hole.width=holeSize*dpr;hole.height=holeSize*.7*dpr;hole.style.width=holeSize+'px';hole.style.height=holeSize*.7+'px';drawHole(0);
 }
 const put=(el,x,y,turn=0,scale=1)=>{el.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)})`;};
 /** Where a layer stands now: it heads for its share of the pointer, the heavier the slower. */
 function slide(layer,dt){
  const at=layer.now||(layer.now={x:0,y:0}),k=still()?1:1-Math.exp(-dt/layer.mass),to=still()?{x:0,y:0}:pointer;
  at.x+=(-to.x*layer.reach-at.x)*k;at.y+=(-to.y*layer.reach*.55-at.y)*k;return at;
 }
 const shift=(el,at)=>{el.style.transform=`translate3d(${at.x.toFixed(2)}px,${at.y.toFixed(2)}px,0)`;};
 /** Mostly dim, then one slow swell; the last lights beat faster and the one under the pointer stays bright. Drawn here, not by CSS, so that it costs nothing extra on fast screens. */
 function twinkle(el,seconds){
  if(el.classList.contains('is-out'))return;const near=el.classList.contains('is-near'),long=el.classList.contains('is-last')?2.4:el.beat.long,k=(seconds+el.beat.at)%long/long,swell=near?1:still()?.3:Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(k-.55)/.45))))**1.6;
  const level=swell.toFixed(2);if(el.level===level)return;el.level=level;el.firstChild.style.opacity=.5+.5*swell;el.firstChild.style.scale=(.8+.45*swell).toFixed(3);
 }
 const THREADS_MS=1000/31;let drawn=0,last=performance.now();
 function frame(now){
  if(held){last=now;OrinClock.frame(frame);return;}
  const s=still()?0:now/1000,dt=Math.min(.05,(now-last)/1000);last=now;
  shift(sky,slide(LAYERS.sky,dt));shift(dust,slide(LAYERS.dust,dt));shift(near,slide(LAYERS.near,dt));
  for(const el of lights){twinkle(el,now/1000);el.style.translate=`calc(-50% + ${slide(el.slide,dt).x.toFixed(2)}px) calc(-50% + ${el.slide.now.y.toFixed(2)}px)`;}
  const pull=slide(HOLE,dt);put(hole,HOLE.x*W+pull.x,HOLE.y*H+pull.y);
  // threads glide along themselves, so half the frames are enough; the ring is drawn in the frames between
  const holeTurn=!still()&&now-drawn>=THREADS_MS-1.5;if(holeTurn){drawn=now;drawHole(s);}
  for(const part of PARTS){
   const at=slide(part,dt),x=part.x*W+at.x+(part.nudge?.x||0),y=part.y*H+at.y+Math.sin(s*.35+part.x*9)*part.drift+(part.nudge?.y||0);part.place={x,y,r:part.size*H/2*(part.globe||1),angle:0};
   const f=part.force,sway=Math.sin(s*.16+part.y*7)*1.4;part.place.angle=sway;part.grown=(part.grown||1)+((part.warm?1.05:1)-(part.grown||1))*Math.min(1,dt*9);
   if(part.ring&&(!still()||part.ring.late!==true)){if(still()||now-(part.ring.drawn||0)>=(holeTurn?THREADS_MS*1.6:THREADS_MS-1.5)){part.ring.late=still();part.ring.drawn=now;drawRing(part,s);}}
   for(const el of part.ring?[part.ring.back,part.el,part.ring.front]:[part.el]){
    if(!f){put(el,x,y,sway,part.grown);continue;}const own=el===part.el?f:{...f,filter:'',...f.ring};
    el.style.opacity=own.opacity;el.style.filter=own.filter;el.style.transform=`translate3d(${(x+f.x).toFixed(2)}px,${(y+f.y).toFixed(2)}px,0) translate(-50%,-50%) rotate(${(sway+f.angle).toFixed(2)}deg) scale(${(own.sx*part.grown).toFixed(3)},${(own.sy*part.grown).toFixed(3)})`;
   }
   for(const moon of part.moons||[]){const a=moon.at+s*moon.speed*6.283*.35,mx=x+Math.cos(a)*moon.rx*H,my=y+Math.sin(a)*moon.ry*H-Math.cos(a)*.03*H,m=moon.force;moon.place={x:mx,y:my,r:moon.size*H/2};put(moon.el,mx,my,0,(1+Math.sin(a)*.16)*(m?m.scale:1));moon.el.style.opacity=m?m.opacity:'';moon.el.style.zIndex=Math.sin(a)>0?4:1;}
  }
  // torn paper is nearest of all; a raised sheet stands straight and answers the pointer less
  const paper=slide(LAYERS.clouds,dt),{w,h:tall}=P.size(W,H);
  for(const el of torn){
   const calm=1-.65*Math.min(1,Math.max(0,el.rise)),rest=P.rest(el.sheet,W,H),at=P.mix({...rest,y:rest.y+(1-paperUp)*H*.55},P.raised(el.share,W,H),el.rise);
   el.seat={x:at.x+paper.x*el.sheet.reach*calm+el.pull.x,y:at.y+paper.y*.35*calm+el.pull.y,angle:at.angle+el.pull.x*.00087*calm};
   el.style.transform=`translate3d(${(el.seat.x-w/2).toFixed(2)}px,${(el.seat.y-tall*P.TEAR).toFixed(2)}px,0) rotate(${el.seat.angle.toFixed(5)}rad)`;
  }
  OrinClock.frame(frame);
 }
 addEventListener('pointermove',e=>{pointer={x:e.clientX/innerWidth*2-1,y:e.clientY/innerHeight*2-1};});
 let timer=0;addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(layout,120);});
 layout();OrinClock.frame(frame);
 // ---------- what stands in front of a far light ----------
 const skylines=new Map(),COLUMNS=120,ROWS=160;
 /** The torn edge of a sheet: for every column the share of its height where the paper begins; its soft shadow does not count. */
 function skyline(el){
  if(skylines.has(el)||!el.complete||!el.naturalWidth)return skylines.get(el);const c=document.createElement('canvas'),deep=.14;c.width=COLUMNS;c.height=ROWS;const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(el,0,0,el.naturalWidth,el.naturalHeight*deep,0,0,COLUMNS,ROWS);const data=p.getImageData(0,0,COLUMNS,ROWS).data;
  const tops=Array.from({length:COLUMNS},(_,x)=>{for(let y=0;y<ROWS;y++)if(data[(y*COLUMNS+x)*4+3]>170)return y/ROWS*deep;return deep;});skylines.set(el,tops);return tops;
 }
 /** Does the sheet cover this place? room: pixels around its torn edge that count too. */
 function on(el,seat,x,y,room=0){
  const {u,v}=P.inside(seat,x,y,W,H),tops=skyline(el);if(u<0||u>=1||v>1)return false;if(!tops)return v>P.TEAR;const {w,h:tall}=P.size(W,H),reach=Math.ceil(room*3/w*COLUMNS),k=Math.floor(u*COLUMNS);
  return v>Math.min(...tops.slice(Math.max(0,k-reach),k+reach+1))-room/tall;
 }
 /** Is this place hidden by ORIN, his hands, the torn paper or the row of cards? Measured with room for everything that sways. */
 function covered(x,y){
  if(y<(document.querySelector('.topbar')?.offsetHeight||0)+16)return true;
  const size=H*.71,fx=(x-(W-size)/2)/size,fy=(y-H*.005)/size;
  if(fx>.335&&fx<.675&&fy>.15&&fy<.93)return true;if(fy>.5&&fy<.8&&(fx>.05&&fx<.37||fx>.63&&fx<.97))return true;if(Math.hypot(fx-.504,fy-.224)<.3)return true;
  if(y>H*.8&&Math.abs(x/W-.5)<.37)return true;
  return torn.some(el=>on(el,P.rest(el.sheet,W,H),x,y,46));
 }
 const partOf=id=>PARTS.find(p=>p.id===id),moonOf=id=>PARTS.flatMap(p=>p.moons||[]).find(m=>m.id===id);
 window.OrinSpace=Object.freeze({
  /** Middle and radius of a body in window pixels, as drawn now. */
  /** Under the pointer a body grows a little around its own middle, ring and all. */
  warm:(id,on)=>{partOf(id).warm=on;},place:id=>({...(partOf(id)||moonOf(id)).place}),hole:()=>({x:HOLE.x*W+HOLE.now.x,y:HOLE.y*H+HOLE.now.y,r:holeSize*.118}),RING,
  moons:id=>(partOf(id).moons||[]).map(m=>m.id),
  /** {scale,opacity} while a moon is being made or is gone; null gives it back. */
  forceMoon(id,value){moonOf(id).force=value&&{scale:1,opacity:1,...value};},
  /** The threads of the ring, so that a scene can throw them away and bring the very same ones back. */
  ringThreads,toneOf,showRing(id,on,tones){const ring=partOf(id).ring;ring.hidden=!on;ring.late=false;ring.drawn=0;if(tones)ring.tones=tones;},
  /** While set, a body is drawn with these values: {x,y,angle,sx,sy,opacity,filter} and ring:{sx,sy,opacity,filter}; null gives it back. */
  force(id,value){const p=partOf(id);p.force=value&&{x:0,y:0,angle:0,sx:1,sy:1,opacity:1,filter:'',...value};if(!value)for(const el of p.ring?[p.ring.back,p.el,p.ring.front]:[p.el]){el.style.opacity='';el.style.filter='';}},
  /** The far lights: where each one is now, in window pixels, and whether it is out. */
  lights:()=>spots.map((s,i)=>({i,size:s.size,out:s.out,doomed:s.doomed,tint:TINTS[i%3],x:s.x*W+(lights[i].slide.now?.x||0),y:s.y*H+(lights[i].slide.now?.y||0)})),
  /** The sheets in drawing order; right: which side they lean on. */
  papers:()=>SHEETS.map(({id,right})=>({id,right:!!right})),
  /** Which sheet lies at this place, the topmost one; -1 none. */
  paperAt(x,y){const order=torn.map((_,i)=>i).sort((a,b)=>(torn[b].parentElement===front)-(torn[a].parentElement===front)||b-a);return order.find(i=>torn[i].seat&&on(torn[i],torn[i].seat,x,y))??-1;},
  /** Sheets can be raised only while the universe is whole. */
  paperReady:()=>paperUp===1&&!held&&!window.OrinFinale?.state().running,
  /** How far a paper is pulled out of its place, in pixels. */
  setPull(i,at){torn[i].pull=at;},
  /** 0 leaning in its corner, 1 standing straight with its picture over `share` of the window. */
  setRise(i,k,share){torn[i].rise=k;torn[i].share=share;},
  /** In front of ORIN and the cards, or back among the others in its old order. */
  setFront(i,yes){const el=torn[i];if(yes)front.append(el);else if(el.parentElement===front)papers.insertBefore(el,torn.slice(i+1).find(o=>o.parentElement===papers)||null);},
  covered,/** Puts a light somewhere else at once. */move(i,at){Object.assign(spots[i],at);lights[i].style.left=at.x*100+'%';lights[i].style.top=at.y*100+'%';},
  /** The last ones burn brighter, so that none is overlooked. */beckon(on){lights.forEach((el,i)=>el.classList.toggle('is-last',on&&!spots[i].out));},
  solids:()=>[...PARTS.map(p=>({...p.place,r:p.place.r*(p.wide||1)})),{x:HOLE.x*W,y:HOLE.y*H,r:HOLE.size*H*.42}],
  doom(i){spots[i].doomed=true;},
  snuff(i){Object.assign(spots[i],{out:true,doomed:false});lights[i].style.setProperty('--turn','.42s');lights[i].classList.add('is-out');},
  /** Born again, slowly; at: {x,y} shares of the window, or null for the old place. */
  relight(i,at,ms){const s=spots[i],el=lights[i];if(at)Object.assign(s,at);el.style.left=s.x*100+'%';el.style.top=s.y*100+'%';el.style.setProperty('--turn',ms/1000+'s');void el.offsetWidth;s.out=false;el.classList.remove('is-out');},
  point(i){lights.forEach((el,k)=>el.classList.toggle('is-near',k===i));},
  /** Everything stops where it is. */
  hold(on){held=on;},
  /** 0 no black hole, 1 finished; between them its threads are gathering. */
  setHole(share){made=share;if(still())drawHole(0);},
  /** Torn paper at the bottom: 0 sunk out of sight, 1 in its place. */
  setPaper(share){paperUp=share;},
  /** The other universes: 1 there, 0 gone into the dark. */
  showPapers(share){papers.style.opacity=share<1?share:'';papers.style.visibility=share<=0?'hidden':'';},
  /** The stars that cannot be put out grow faint with the others: 1 bright, 0 gone. */
  dimStars(share,ms=900){starlight=share;for(const c of [dust,near]){c.style.transition=`opacity ${ms}ms ease`;c.style.opacity=share<1?share:'';}},
  /** The black hole is elsewhere, or no more. */
  hideHole(yes){hole.style.visibility=yes?'hidden':'';},
  /** A planet trembles or is drawn aside, {x,y} in pixels; null lets go. The far ones too. */
  nudge(id,at){partOf(id).nudge=at;},
  ids:()=>PARTS.map(p=>p.id),
  /** The sky with its dust, without planets and papers, on a canvas measured in window pixels. */
  paintSky(c){for(const [el,layer]of [[sky,LAYERS.sky],[dust,LAYERS.dust],[near,LAYERS.near]]){c.globalAlpha=el===sky?1:starlight;c.drawImage(el,layer.now.x-MARGIN,layer.now.y-MARGIN,W+MARGIN*2,H+MARGIN*2);}c.globalAlpha=1;},
  /** Black hole, planets and moons as they stand now: {id,x,y,r,angle,layers:[{el,w,h}]}. */
  figures(){
   const list=[{id:'kara',...window.OrinSpace.hole(),angle:0,gone:hole.style.visibility==='hidden',layers:[{el:hole,w:holeSize,h:holeSize*.7}]}];
   for(const p of PARTS){const els=p.ring?[p.ring.back,p.el,p.ring.front]:[p.el];list.push({id:p.id,...p.place,gone:p.force?.opacity===0,layers:els.map(el=>({el,w:el.offsetWidth,h:el.offsetHeight}))});for(const m of p.moons||[])list.push({id:m.id,...m.place,angle:0,gone:m.force?.opacity===0,layers:[{el:m.el,w:m.el.offsetWidth,h:m.el.offsetHeight}]});}
   return list;
  },
  setStill:test=>{still=test;}});
})();
