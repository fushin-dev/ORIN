'use strict';
// ORIN put together from clean cut-outs; every light is drawn here: rays, black sun, escaping energy, sparks.
// Nothing glows in the pictures themselves, so the light can breathe, flare up and go out with the scene.
(()=>{
 const figure=document.getElementById('orin');if(!figure)return;
 const back=document.getElementById('orinBack'),front=document.getElementById('orinFront'),b=back.getContext('2d'),f=front.getContext('2d');
 // places as shares of the figure square, measured on the approved 4K picture
 const SUN={x:.504,y:.224,r:.124},EYES=[[.4872,.4905],[.5722,.4925]],
  // front edge of the hollow top: light is drawn only above it, so it rises from inside the stone
  RIM=[[.5051,.272],[.5089,.2925],[.525,.2998],[.5304,.3257],[.5486,.3383],[.557,.3684],[.5584,.3414],[.5631,.321],[.575,.3067],[.585,.2903]];
 const GOLD=['#fff6cf','#ffdf7c','#ffb938','#f08a1d'];
 const clamp=(v,a,z)=>Math.min(z,Math.max(a,v)),rand=(a,z)=>a+Math.random()*(z-a);
 let pointer={x:0,y:0},size=0,dpr=1,power=1,wanted=1,still=()=>false,last=performance.now(),drawn=0;

 /** Smooth wandering value in about -1..1, different for every seed. */
 const wander=(seed,t)=>Math.sin(t*1.3+seed*7.1)*.5+Math.sin(t*2.7+seed*3.3)*.3+Math.sin(t*5.1+seed*11.7)*.2;
 const rays=Array.from({length:22},(_,i)=>({angle:i/22*Math.PI*2+rand(-.08,.08),wide:rand(.018,.055),long:rand(.62,1),seed:rand(0,9)}));
 // Energy escapes along the whole broken top. x: where it leaves the stone, tall: height; the taller, the more it curls.
 // Left ones rise behind the slab (back canvas), right ones out of the hollow (front canvas).
 const thread=(x,tall,lean,inHollow)=>({x,tall,lean,inHollow,seed:rand(0,20),life:rand(0,1),pace:rand(.6,1.15),waves:.35+tall*1.75,swing:.006+tall*.021});
 const threads=[[.392,.3,-.5],[.408,.82,-.75],[.424,.45,-.2],[.437,1.12,-.35],[.452,.24,.1],[.463,.66,-.15],[.478,.95,.2],[.493,.38,.3]].map(([x,tall,lean])=>thread(x,tall,lean,false))
  .concat([[.517,.55,-.4],[.529,1.18,-.25],[.541,.32,-.1],[.552,.86,.15],[.561,.48,.35],[.57,1.02,.6],[.58,.28,.5]].map(([x,tall,lean])=>thread(x,tall,lean,true)));
 // Faint wisps around the rim of the black sun, all the way round except where the body stands. Always weaker than the top.
 const wisps=Array.from({length:26},(_,i)=>{const angle=Math.PI*(.72+i/25*1.56)+rand(-.07,.07),tall=[.3,.75,.45,1,.35,.6][i%6]*rand(.85,1.15);return{angle,tall,waves:.3+tall*1.1,swing:.003+tall*.007,seed:rand(0,20),life:rand(0,1),pace:rand(.5,1),lean:rand(-.5,.5)};});
 // Grains of light circling the black sun like small planets: three tilted orbits, the nearer the faster (Kepler).
 const ORBITS=[{tilt:-.3,flat:.3},{tilt:.42,flat:.36},{tilt:-1.05,flat:.4}];
 const ringMotes=Array.from({length:30},(_,i)=>{const far=1.22+(i%10)/9*.95+rand(-.05,.05);return{orbit:ORBITS[i%3],far,angle:rand(0,6.283),r:rand(.0015,.0042),speed:.95/far**1.5*(i%7===3?-1:1),seed:rand(0,30)};});
 /** One soft orange glow, painted once and stamped many times. */
 const glow=document.createElement('canvas');{glow.width=glow.height=64;const x=glow.getContext('2d'),light=x.createRadialGradient(32,32,0,32,32,32);light.addColorStop(0,'rgba(255,240,180,1)');light.addColorStop(.22,'rgba(255,172,52,.78)');light.addColorStop(.5,'rgba(240,112,20,.26)');light.addColorStop(1,'rgba(220,80,10,0)');x.fillStyle=light;x.fillRect(0,0,64,64);}
 const stamp=(g,x,y,radius,alpha)=>{g.globalAlpha=clamp(alpha,0,1);g.drawImage(glow,x-radius,y-radius,radius*2,radius*2);};
 /** Height of the broken edge at x, a little inside the stone so no thread seems to float. */
 const edgeY=x=>x<.44?.262-(x-.385)*.35:.243+(x-.44)*.55;
 const motes=Array.from({length:34},()=>({x:rand(.36,.65),y:rand(.1,.33),r:rand(.0016,.0058),vx:rand(-.004,.004),vy:rand(-.011,-.003),seed:rand(0,30),warm:Math.random()}));
 let sparks=[],ringsOff=0;

 function layout(){
  const box=figure.getBoundingClientRect();size=box.width;dpr=Math.min(2,devicePixelRatio||1);
  for(const canvas of [back,front]){canvas.width=canvas.height=Math.round(size*dpr*1.5);canvas.style.width=canvas.style.height=size*1.5+'px';}
 }
 /** Both canvases reach a quarter of the figure beyond it on each side, so the rays are never cut. */
 const begin=g=>{g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,size*1.5,size*1.5);g.translate(size*.25,size*.25);g.scale(size,size);g.globalCompositeOperation='source-over';g.globalAlpha=1;};

 let shining=1,raysWanted=1;
 function drawRays(t){shining+=(raysWanted-shining)*.16;
  const {x,y,r}=SUN,breath=.86+.14*Math.sin(t*.7);
  b.save();b.translate(x,y);b.rotate(t*.012);b.globalCompositeOperation='lighter';
  for(const ray of rays){
   const reach=(.34+.3*ray.long*(1+.06*wander(ray.seed,t*.5)))*(.75+.25*power),light=b.createRadialGradient(0,0,r*.9,0,0,reach);
   light.addColorStop(0,`rgba(255,196,96,${.2*breath*power*shining})`);light.addColorStop(1,'rgba(255,170,60,0)');b.fillStyle=light;
   b.beginPath();b.moveTo(0,0);b.lineTo(Math.cos(ray.angle-ray.wide)*reach,Math.sin(ray.angle-ray.wide)*reach);b.lineTo(Math.cos(ray.angle+ray.wide)*reach,Math.sin(ray.angle+ray.wide)*reach);b.fill();
  }
  b.restore();
  const aura=b.createRadialGradient(x,y,r,x,y,r*3);aura.addColorStop(0,`rgba(255,176,70,${.42*breath*power*(.3+.7*shining)})`);aura.addColorStop(.35,`rgba(226,120,50,${.15*power*shining})`);aura.addColorStop(1,'rgba(160,70,60,0)');b.fillStyle=aura;b.fillRect(-.25,-.25,1.5,1.5);
 }
 /** Warm light of the wrist rings. */
 function drawRingLight(t){b.save();b.globalCompositeOperation='lighter';for(const x of [.3125,.6895]){const light=b.createRadialGradient(x,.6775,.01,x,.6775,.1);light.addColorStop(0,`rgba(255,180,70,${(.3+.06*Math.sin(t*1.3+x*9))*power*(1-arms)*(1-ringsOff)})`);light.addColorStop(1,'rgba(255,150,40,0)');b.fillStyle=light;b.fillRect(x-.1,.5775,.2,.2);}b.restore();}
 function drawSun(t){
  const {x,y,r}=SUN;
  // uneven burning rim: several rings of slightly different shape
  b.save();b.globalCompositeOperation='lighter';
  for(let k=0;k<4;k++){b.beginPath();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,rr=r*(1.015+.012*k+.018*(1+wander(k+Math.cos(a)*1.4,t*1.2+Math.sin(a)*2))*power);b[i?'lineTo':'moveTo'](x+Math.cos(a)*rr,y+Math.sin(a)*rr);}b.closePath();b.strokeStyle=['#fff7d8','#ffd873','#ffb13a','#e9781c'][k];b.globalAlpha=[.95,.6,.4,.25][k];b.lineWidth=[.007,.014,.026,.045][k]*(.6+.4*power);b.stroke();}
  b.restore();b.fillStyle='#000';b.beginPath();b.arc(x,y,r,0,7);b.fill();
 }
 /** One curling thread of light from the broken edge up into the black sun. */
 function threadPath(g,one,t){
  const y0=one.inHollow?.335-Math.abs(one.x-.55)*.5:edgeY(one.x)+.02,steps=Math.round(16+one.tall*44),v=t*one.pace*.8,height=.2*one.tall+(one.inHollow?.035:.02);g.beginPath();
  for(let i=0;i<=steps;i++){
   const k=i/steps,turn=k*Math.PI*2*one.waves,curl=Math.sin(turn-v+one.seed)*.68+Math.sin(turn*1.9-v*1.4+one.seed*2.3)*.32;
   g[i?'lineTo':'moveTo'](one.x+one.lean*.075*one.tall*k*k+curl*one.swing*Math.sqrt(k)*(1+.35*power),y0-k*height);
  }
 }
 function drawThreads(g,t,inHollow){
  g.save();g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  for(const thread of threads){
   if(thread.inHollow!==inHollow)continue;
   const cycle=(t*.13*thread.pace+thread.life)%1,shown=Math.max(0,Math.sin(cycle*Math.PI)*1.55-.38*(2-clamp(power,0,2)))*clamp(power,0,1.6);// calm: only some are out at a time
   if(shown<.06)continue;
   for(const [width,colour,alpha]of [[.0105,'#ff9a2a',.13],[.0036,'#ffbe48',.5],[.0013,'#ffedb0',.95]]){threadPath(g,thread,t);g.lineWidth=width;g.strokeStyle=colour;g.globalAlpha=clamp(alpha*shown,0,1);g.setLineDash([.34*clamp(cycle*2.4,0,1),1]);g.stroke();}
  }
  g.restore();
 }
 /** Painted flame in the break: flat tongues with hard edges, like the rest of the drawing. */
 function drawFire(g,t){
  g.save();g.globalCompositeOperation='source-over';
  [[1,'#e8741a',.8],[.76,'#ffae2f',.95],[.5,'#ffe07a',1],[.27,'#fffbe0',1]].forEach(([scale,colour,alpha],layer)=>{
   g.globalAlpha=alpha;g.fillStyle=colour;g.beginPath();const cx=.5525,base=.347,w=.036*scale,h=.066*scale*(.75+.45*power),flick=k=>1+.3*wander(k+layer*.6,t*2.6);
   g.moveTo(cx,base);g.bezierCurveTo(cx-w*.9,base-h*.25,cx-w*1.05,base-h*.6,cx-w*.62,base-h*flick(1));g.quadraticCurveTo(cx-w*.38,base-h*.72,cx-w*.16,base-h*1.25*flick(2));g.quadraticCurveTo(cx+w*.12,base-h*.8,cx+w*.36,base-h*1.05*flick(3));g.quadraticCurveTo(cx+w*.5,base-h*.66,cx+w*.86,base-h*.84*flick(4));g.bezierCurveTo(cx+w*.95,base-h*.4,cx+w*.5,base-h*.2,cx,base);g.fill();
  });
  g.restore();
 }
 function drawSparks(g,dt,t){
  if(!still()&&Math.random()<dt*9*power)sparks=[...sparks.slice(-70),{x:rand(.515,.59),y:rand(.3,.335),vx:rand(-.018,.018),vy:rand(-.055,-.11),age:0,long:rand(1.2,2.8),r:rand(.0012,.0034),seed:rand(0,9),colour:GOLD[Math.random()*3|0]}];
  sparks=sparks.filter(s=>s.age<s.long);g.save();g.globalCompositeOperation='lighter';
  for(const s of sparks){s.age+=dt;s.x+=(s.vx+wander(s.seed,t)*.02)*dt;s.y+=s.vy*dt;const k=1-s.age/s.long;g.globalAlpha=k;g.fillStyle=s.colour;g.beginPath();g.ellipse(s.x,s.y,s.r*(.5+k),s.r*(1+k),0,0,7);g.fill();}
  g.restore();
 }
 function drawWisps(g,t){
  g.save();g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  for(const w of wisps){
   const cycle=(t*.11*w.pace+w.life)%1,shown=Math.max(0,Math.sin(cycle*Math.PI)*1.4-.5)*clamp(power,0,1.5)*.5;if(shown<.04)continue;
   const steps=20,v=t*w.pace*.7,long=.075*w.tall,path=()=>{g.beginPath();for(let i=0;i<=steps;i++){const k=i/steps,turn=k*Math.PI*2*w.waves,side=(Math.sin(turn-v+w.seed)*w.swing+w.lean*.03*k*k)*Math.sqrt(k),out=SUN.r*1.02+k*long,c=Math.cos(w.angle),n=Math.sin(w.angle);g[i?'lineTo':'moveTo'](SUN.x+c*out-n*side,SUN.y+n*out+c*side);}};
   for(const [width,colour,alpha]of [[.007,'#ff9a2a',.16],[.0024,'#ffbe48',.5],[.001,'#ffedb0',.8]]){path();g.lineWidth=width;g.strokeStyle=colour;g.globalAlpha=alpha*shown;g.setLineDash([long*1.25*clamp(cycle*2.4,0,1),1]);g.stroke();}
  }
  g.restore();
 }
 /** near: the half of every orbit that passes in front; the other half is drawn before the sun and so disappears behind it. */
 function drawRingMotes(g,t,near){
  g.save();g.globalCompositeOperation='lighter';
  for(const m of ringMotes){
   // a short tail of fading stamps shows which way it travels
   for(let k=0;k<5;k++){
    const a=m.angle+t*m.speed-k*.055*Math.sign(m.speed),depth=Math.sin(a);if(depth>0!==near)continue;
    const x0=Math.cos(a)*SUN.r*m.far,y0=depth*SUN.r*m.far*m.orbit.flat,c=Math.cos(m.orbit.tilt),n=Math.sin(m.orbit.tilt);
    stamp(g,SUN.x+x0*c-y0*n,SUN.y+x0*n+y0*c,m.r*3.6*(1+depth*.22)*(1-k*.13),(.62+.2*Math.sin(t*1.1+m.seed))*(near?1:.65)*(1-k/5)**1.6*clamp(power,0,1.4)*.85);
   }
  }
  g.restore();
 }
 /** Soft glowing grains hanging in the dark of the sun and around the break. */
 function drawMotes(g,dt,t,part){
  g.save();g.globalCompositeOperation='lighter';
  motes.forEach((m,i)=>{
   if(i%3===0!==part)return;m.x+=(m.vx+wander(m.seed,t*.35)*.004)*dt;m.y+=m.vy*dt*(.6+.6*power);if(m.y<.075){m.y=rand(.3,.34);m.x=rand(.38,.62);}
   const shine=(.35+.65*Math.max(0,Math.sin(t*(.7+m.warm*.8)+m.seed)))*clamp(power,0,1.4)*clamp((m.y-.075)*18,0,1),halo=m.r*3.4;stamp(g,m.x,m.y,halo,shine);
  });g.restore();
 }
 /** Light the fire throws on the stone around the break. */
 function drawWarmth(g,t){const light=g.createRadialGradient(.553,.335,.004,.553,.335,.1);light.addColorStop(0,`rgba(255,190,80,${(.5+.12*wander(3,t*2))*power})`);light.addColorStop(1,'rgba(255,140,40,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=light;g.fillRect(.4,.2,.3,.26);g.restore();}

 const insideStone=g=>{g.beginPath();g.moveTo(.2,-.25);g.lineTo(.2,RIM[0][1]-.004);RIM.forEach(([x,y])=>g.lineTo(x,y));g.lineTo(.9,RIM.at(-1)[1]-.004);g.lineTo(.9,-.25);g.closePath();g.clip();};
 // ---------- eyes: heavy-lidded light on the empty screen (drawn here until the final eye pictures are made) ----------
 // One blink is slow and heavy: falls, rests shut, rises. Now and then he leaves the pointer and looks straight at whoever sits there.
 const BLINK={fall:270,shut:90,rise:430},EVERY=[5200,11500],CONTACT={every:[13000,28000],hold:[2800,4600]},BLINK_LONG=BLINK.fall+BLINK.shut+BLINK.rise;
 const ease=k=>k*k*(3-2*k);let gaze={x:0,y:0},look=null,blinkAt=performance.now()+3000,contact=0,contactAt=performance.now()+9000,contactEnd=0,closed=false,shut=0;
 function stare(now,long=rand(...CONTACT.hold)){contactAt=now;contactEnd=now+long;blinkAt=Math.max(blinkAt,contactEnd+rand(200,900));}
 function lidAt(now){
  if(now>blinkAt+BLINK_LONG)blinkAt=now+rand(...EVERY);const t=now-blinkAt;if(t<=0)return 1;
  return t<BLINK.fall?1-ease(t/BLINK.fall):t<BLINK.fall+BLINK.shut?0:ease((t-BLINK.fall-BLINK.shut)/BLINK.rise);
 }
 // open: below the lid, lift: above it, core: size of the burning middle, heavy: how much the lids follow eye contact. Left eye, right eye.
 const eye=(open,lift,extra={})=>({open,lift,tilt:0,core:1,heavy:1,drop:0,brow:0,browTilt:0,...extra});
 const MOODS={
  calm:[eye(.0155,0),eye(.0155,0)],
  strain:[eye(.0082,0,{tilt:.17,heavy:.2}),eye(.0082,0,{tilt:-.17,heavy:.2})],
  // pressed lids, one eye almost shut, a frown: something heavy is being lifted
  effort:[eye(.0062,-.0005,{tilt:.2,heavy:0,drop:.003,brow:.75,browTilt:.2}),eye(.0088,0,{tilt:-.17,heavy:0,drop:.002,brow:.6,browTilt:-.2})],
  // squeezed from below, slanting inwards under a frown
  laugh:[eye(.0045,.0105,{tilt:.24,heavy:0,brow:.75,browTilt:.3}),eye(.0045,.0105,{tilt:-.24,heavy:0,brow:.75,browTilt:-.3})],
  wide:[eye(.0215,.0195,{core:.5,heavy:0,drop:-.001}),eye(.0215,.0195,{core:.5,heavy:0,drop:-.001})],
  // one brow up, but both lids stay heavy: he judges, he is not surprised
  doubt:[eye(.0098,-.0012,{tilt:.1,core:.64,heavy:0,drop:.003}),eye(.0158,.0052,{tilt:-.05,core:.66,heavy:0,drop:.002,brow:1.15,browTilt:-.2})],
  // looking down, inner corners up: he wishes he had not
  regret:[eye(.0078,-.0012,{tilt:-.17,core:.6,heavy:0,drop:.0065,brow:.5,browTilt:-.34}),eye(.0078,-.0012,{tilt:.17,core:.6,heavy:0,drop:.0065,brow:.5,browTilt:.34})],
  scorn:[eye(.0125,-.001,{tilt:.03,core:.66,heavy:0,drop:.002}),eye(.0135,.0015,{tilt:-.03,core:.66,heavy:0,drop:.002,brow:.55,browTilt:-.1})]
 };
 let mood='calm',moodPace=.06;const faces=[{...MOODS.calm[0]},{...MOODS.calm[1]}];
 function drawEyes(g,now){
  if(look)contactEnd=0;else if(now>=contactAt&&!contactEnd&&now<blinkAt)stare(now);
  if(contactEnd&&now>contactEnd||look&&now>=contactAt){contactEnd=0;contactAt=now+rand(...CONTACT.every);}
  const staring=mood==='wide'||mood==='doubt'||mood==='scorn',meets=staring||!!contactEnd&&!look,aim=staring?{x:0,y:0}:look||(meets?{x:0,y:0}:pointer),pace=meets?.045:.07;contact+=((meets?1:0)-contact)*.05;
  gaze.x+=(clamp(aim.x,-1,1)-gaze.x)*pace;gaze.y+=(clamp(aim.y,-1,1)-gaze.y)*pace;
  // looking at you: the heavy lids lift a little, the eyes turn in towards each other and their cores burn in the middle
  shut+=((closed?1:0)-shut)*.045;const lid=lidAt(now)*(1-shut),w=.0262;
  g.save();g.globalAlpha=1;
  EYES.forEach(([x,y],i)=>{
   const m=faces[i],goal=MOODS[mood][i];for(const key of Object.keys(m))m[key]+=(goal[key]-m[key])*moodPace;
   const open=(m.open+.0035*contact*m.heavy)*lid,lift=(m.lift+.0042*contact*m.heavy)*lid,inward=(i?-1:1)*.0022*contact;
   g.save();g.translate(x+gaze.x*.0105+inward,y+gaze.y*.006+m.drop+(mood==='effort'?(Math.random()-.5)*.0012:0));g.rotate(.018);
   const glow=g.createRadialGradient(0,.004,0,0,.004,.05);glow.addColorStop(0,`rgba(255,224,110,${.5+.16*contact})`);glow.addColorStop(1,'rgba(255,180,50,0)');g.fillStyle=glow;g.fillRect(-.05,-.05,.1,.1);
   g.save();g.rotate(m.tilt*(lid*.7+.3));
   g.fillStyle='#ffe98c';g.beginPath();g.moveTo(-w,0);g.bezierCurveTo(-w*.8,-lift*1.35,w*.8,-lift*1.35,w,0);g.bezierCurveTo(w*.92,open*1.3,-w*.78,open*1.34,-w*.93,0);g.closePath();g.fill();
   // the hot core shows where he looks; wide eyes have a small, piercing one
   g.save();g.clip();const cx=gaze.x*w*.5+inward*1.5,cy=open*(.42+.22*gaze.y)-lift*.45,reach=w*(.62-.1*contact)*m.core,core=g.createRadialGradient(cx,cy,0,cx,cy,reach);core.addColorStop(0,'#fffef2');core.addColorStop(.45,`rgba(255,252,226,${.85+.15*contact})`);core.addColorStop(1,'rgba(255,243,166,0)');
   if(m.core<.95){g.fillStyle=`rgba(236,150,40,${(.95-m.core)*1.5})`;g.beginPath();g.arc(cx,cy,reach*1.05,0,7);g.fill();}
   g.fillStyle=core;g.fillRect(-w*1.2,-.05,w*2.4,.1);g.restore();
   g.fillStyle='#fff3a6';g.beginPath();const l=i?-w*.98:-w*1.14,r=l+w*2.12;g.moveTo(l,-.0021);g.bezierCurveTo(l+w*.35,-.0021-lift*1.35,r-w*.35,-.0021-lift*1.35,r,-.0021);g.lineTo(r,.0022);g.bezierCurveTo(r-w*.35,.0022-lift*1.35,l+w*.35,.0022-lift*1.35,l,.0022);g.closePath();g.fill();g.restore();
   // a raised bar of light over the eye asks the question
   if(m.brow>.02){g.save();g.globalAlpha=Math.min(1,m.brow);g.translate(0,-.0155-.0125*m.brow);g.rotate(m.browTilt);g.fillStyle='#fff3a6';g.beginPath();g.roundRect(-w*.92,-.0024,w*1.84,.0048,.0024);g.fill();g.restore();}
   g.restore();
  });
  g.restore();
 }
 // ---------- light out of the wrists, when his hands are on his hips: short, frayed, cut off like the top of his head ----------
 const WRISTS=[{x:.2685,y:.6175,dx:-.52,dy:-.854},{x:.7445,y:.6175,dx:.52,dy:-.854}];
 const frays=WRISTS.flatMap((wrist,side)=>[.058,.1,.04,.118,.072,.05,.088].map((tall,i)=>({wrist,tall,off:(i-3)*.0052,fan:(i-3)*.1+rand(-.05,.05),waves:.5+tall*11,swing:.0025+tall*.075,seed:side*9+i*2.3,life:rand(0,1),pace:rand(.7,1.2)})));
 let arms=0,armsWanted=0;
 function drawArms(g,t){
  arms+=(armsWanted-arms)*.06;if(arms<.01)return;g.save();g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  for(const f of frays){
   const {x,y,dx,dy}=f.wrist,c=Math.cos(f.fan),s=Math.sin(f.fan),ux=dx*c-dy*s,uy=dx*s+dy*c,breath=.72+.28*Math.sin((t*.5*f.pace+f.life)*6.283),long=f.tall*arms*breath,bx=x-dy*f.off,by=y+dx*f.off;
   for(const [width,colour,alpha]of [[.0105,'255,154,42',.16],[.0038,'255,190,72',.6],[.0014,'255,237,176',1]]){
    const fade=g.createLinearGradient(bx,by,bx+ux*long,by+uy*long);fade.addColorStop(0,`rgba(${colour},${alpha*arms})`);fade.addColorStop(.55,`rgba(${colour},${alpha*arms*.85})`);fade.addColorStop(1,`rgba(${colour},0)`);g.strokeStyle=fade;g.lineWidth=width;g.beginPath();
    for(let i=0;i<=16;i++){const k=i/16,sway=(Math.sin(k*f.waves*6.283-t*2.2*f.pace+f.seed)*.6+wander(f.seed+k,t*.8)*.6)*f.swing*k;g[i?'lineTo':'moveTo'](bx+ux*long*k-uy*sway,by+uy*long*k+ux*sway);}
    g.stroke();
   }
  }
  for(const w of WRISTS)stamp(g,w.x,w.y,.03,.5*arms);g.restore();
 }
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;power+=(wanted-power)*(1-Math.exp(-dt*3));
  if(now-drawn>=1000/61&&size){const t=still()?0:now/1000,step=Math.min(.06,(now-drawn)/1000);drawn=now;begin(b);drawRays(t);drawRingLight(t);drawRingMotes(b,t,false);drawSun(t);drawWisps(b,t);drawArms(b,t);drawThreads(b,t,false);drawMotes(b,step,t,false);begin(f);drawEyes(f,now);drawWarmth(f,t);f.save();insideStone(f);drawFire(f,t);drawThreads(f,t,true);f.restore();drawMotes(f,step,t,true);drawRingMotes(f,t,true);drawSparks(f,step,t);}
  OrinClock.frame(frame);
 }
 addEventListener('pointermove',e=>{const r=figure.getBoundingClientRect();pointer={x:(e.clientX-r.left-r.width*.53)/(innerWidth*.4),y:(e.clientY-r.top-r.height*.49)/(innerHeight*.5)};});
 addEventListener('resize',layout);layout();OrinClock.frame(frame);
 /** power: 0 out, 1 calm, above 1 straining; it glides there by itself. */
 window.OrinFigure=Object.freeze({setPower:value=>{wanted=clamp(value,0,2);},flare(){power=Math.min(2,power+.8);},lookAt(point){look=point;},closeEyes:on=>{closed=on;},/** calm, strain, wide, doubt, scorn */setMood:(name,pace=.06)=>{mood=name;moodPace=pace;if(name==='wide')blinkAt=performance.now()+3600;},mood:()=>mood,/** Frayed light out of the wrists, for the hands on the hips. */setArms:on=>{armsWanted=on?1:0;},/** The rays around the black sun. */setRays:on=>{raysWanted=on?1:0;},setRingLight:on=>{ringsOff=on?0:1;},/** He looks straight at the person for a moment. */meetEyes:ms=>stare(performance.now(),ms),power:()=>power,setStill:test=>{still=test;},SUN});
})();
