'use strict';
// Space opens behind ORIN like an eye. It is not one cut: sheet after sheet of it draws back, each a little later and deeper than the last,
// and inside there is nothing but darkness. Much later his golden circuits draw themselves in it; in the end all their light goes back into him.
// Two canvases lie between the universe and him: below the dark with the circuits, above it space itself as a liquid (rift-skin.js).
// The four torn papers lie in front of both, because only our own universe breaks.
(()=>{
 const space=window.OrinSpace,board=window.OrinBoard,Skin=window.OrinRiftSkin,canvas=document.getElementById('rift');if(!space||!board||!Skin||!canvas)return;
 const cover=document.createElement('canvas');cover.className='rift';cover.hidden=true;cover.setAttribute('aria-hidden','true');canvas.after(cover);
 const g=canvas.getContext('2d'),skin=Skin.open(cover),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=k=>{k=clamp(k);return k*k*(3-2*k);};
 const BLACK_WHITE='grayscale(1) contrast(2.1) brightness(1.12)',CRACK_STAYS=.9,STRIKE=.12,EDGE_STEPS=90;
 /** Seconds since the clap's sound began. wake: the first golden line; full: all of them run; back: the light returns; dark: nothing is left. */
 const T={crack:3.04,through:3.27,blast:3.77,wake:13.2,full:23.5,back:30.2,dark:33};
 // moments without colour, at the beats of the sound; never more than three within a second, so that it does not strobe
 const FLASHES=[[3.27,3.45],[3.77,3.89],[4.16,4.26],[5.7,5.8],[7.35,7.43],[7.56,7.68],[9.3,9.4],[9.56,9.68],[9.84,10.1]];
 // size of every sheet, seconds of delay, strength of its blow
 const SHEETS=[{size:1,late:0,blow:1},{size:.875,late:.75,blow:.55},{size:.765,late:1.5,blow:.6},{size:.665,late:2.25,blow:.65},{size:.575,late:3,blow:.9}];
 let W=0,H=0,dpr=1,skies=null,figures=[];
 const look=t=>FLASHES.some(([from,to])=>t>=from&&t<to)?'plain':'colour';
 /** How far the middle stands open after e seconds, share of the height: a jerk, a long pull, then it never quite stops. */
 const amount=e=>e<=0?0:.022*(1-Math.exp(-e*8))+.205*smooth((e-.6)/4.8)+.055*smooth((e-4.5)/6)+.05*smooth((e-9)/19);
 const opens=e=>SHEETS.map(({size,late})=>amount(e-late)*size);
 /** Will this place be inside the innermost sheet when it is widest? */
 const seenIn=(x,y)=>Math.abs(y/H-Skin.middle(x/W))<Skin.bow(x/W)*.335*SHEETS.at(-1).size;

 // ---------- what is remembered before it breaks ----------
 const blank=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)});
 /** One planet on its own little canvas. */
 function portrait(f,filter){
  const side=Math.ceil(Math.max(...f.layers.map(l=>Math.hypot(l.w,l.h)))),own=blank(side*dpr,side*dpr);
  const c=own.getContext('2d');c.setTransform(dpr,0,0,dpr,own.width/2,own.height/2);c.rotate(f.angle*Math.PI/180);for(const l of f.layers){c.filter=[l.el.style.filter||'',filter].join(' ').trim()||'none';c.drawImage(l.el,-l.w/2,-l.h/2,l.w,l.h);}
  return{own,side};
 }
 function skySheet(filter){
  const sheet=blank(W*dpr,H*dpr),c=sheet.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#000';c.fillRect(0,0,W,H);c.filter=filter;space.paintSky(c);c.filter='none';
  for(const l of space.lights()){if(l.out)continue;const r=l.size*2.2,light=c.createRadialGradient(l.x,l.y,0,l.x,l.y,r);light.addColorStop(0,'#fff');light.addColorStop(.25,'#ffffffaa');light.addColorStop(1,'#fff0');c.fillStyle=light;c.fillRect(l.x-r,l.y-r,r*2,r*2);}
  return sheet;
 }
 /** The sky with those planets that are still there, so that they are bent and swallowed with it. */
 function compose(){
  for(const name of ['colour','plain']){
   const whole=skies.shown[name],c=whole.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(skies[name],0,0,W,H);
   for(const f of figures)if(!f.burst){const p=f[name];c.drawImage(p.own,f.x-p.side/2,f.y-p.side/2,p.side,p.side);}skin?.sky(name,whole);
  }
  skies.left=figures.filter(f=>!f.burst).length;
 }
 function measure(){W=innerWidth;H=innerHeight;dpr=Math.min(1.5,devicePixelRatio||1);const w=Math.round(W*dpr),h=Math.round(H*dpr);for(const c of [canvas,cover])if(c.width!==w||c.height!==h){c.width=w;c.height=h;}}
 function warmUp(){measure();board.prepare(W,H,dpr,seenIn);}
 /** The sky and every planet as they stand at this moment, in colour and in black and white. */
 function take(){
  measure();figures=space.figures().filter(f=>!f.gone).map(f=>({...f,colour:portrait(f,''),plain:portrait(f,'grayscale(1) contrast(1.45) brightness(.92)'),burst:false}));
  skies={colour:skySheet('none'),plain:skySheet(BLACK_WHITE),shown:{colour:blank(W*dpr,H*dpr),plain:blank(W*dpr,H*dpr)}};compose();board.prepare(W,H,dpr,seenIn);
 }

 // ---------- the opening, for everything that must know where it is ----------
 const edgeAt=(x,side,i,e)=>(Skin.middle(x)+side*Skin.gap(x,side,i,opens(e)[i],e))*H;
 function outline(c,i,e){
  const open=opens(e)[i],at=(x,side)=>[x*W,(Skin.middle(x)+side*Skin.gap(x,side,i,open,e))*H];c.moveTo(...at(0,-1));
  for(const side of [-1,1])for(let k=0;k<=EDGE_STEPS;k++)c.lineTo(...at((side<0?k:EDGE_STEPS-k)/EDGE_STEPS,side));c.closePath();return open>0;
 }
 /** The opening as a path on any canvas measured in window pixels. */
 const gapPath=(c,t)=>outline(c,0,t-T.blast);
 /** Where something of the sky has gone: near the cut it is pushed aside, far from it nothing moves. The reverse of the same rule in the shader. */
 function placeOf(f,t){
  const e=t-T.blast,x=clamp(f.x/W),side=f.y/H<Skin.middle(x)?-1:1,own=Math.abs(f.y/H-Skin.middle(x)),away=e>0?Skin.gap(x,side,0,opens(e)[0],e):0;if(away<=0)return{x:f.x,y:f.y,r:f.r,angle:f.angle};
  let low=0,high=own;for(let k=0;k<18;k++){const d=(low+high)/2;if(d+away*(1-Math.exp(-d/Math.max(.02,away*1.5)))<own)low=d;else high=d;}return{x:f.x,y:(Skin.middle(x)+side*(low+away))*H,r:f.r,angle:f.angle};
 }
 /** Places on the outer edge where embers come off. */
 const places=(t,count)=>Array.from({length:count},()=>{const x=.12+.76*Math.random(),side=Math.random()<.5?-1:1;return{x:x*W,y:edgeAt(x,side,0,t-T.blast)+side*4,side};});

 // ---------- one picture for every moment ----------
 /** t: seconds of the scene. fade: 1 fully there, 0 gone. */
 function draw(t,fade=1){
  g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.clearRect(0,0,W,H);canvas.style.opacity=cover.style.opacity=fade;const taken=skies&&t>=T.crack&&t<T.dark;cover.hidden=!taken;
  if(!taken){g.fillStyle=t>=T.dark?'#000':`rgba(0,0,6,${smooth(t/2)*.42})`;g.fillRect(0,0,W,H);return;}
  if(skies.left!==figures.filter(f=>!f.burst).length)compose();
  const e=t-T.blast,name=look(t),back=smooth((t-T.back)/(T.dark-T.back-.25)),warm=smooth((t-T.wake-2)/(T.full-T.wake))*(1-smooth((t-T.back)/1.6)),dim=name==='plain'?0:.42*(1-smooth((t-T.through)/1.2))+.26*smooth((t-9)/6);
  g.fillStyle='#000';g.fillRect(0,0,W,H);if(t>T.wake)board.draw(g,t-T.wake,smooth((t-T.full+2.5)/5)*(1-smooth((t-T.back)/1.2)),1);
  if(!skin){g.save();g.beginPath();g.rect(0,0,W,H);if(outline(g,0,e))g.clip('evenodd');g.drawImage(skies.shown[name],0,0,W,H);g.restore();return;}// without the graphics card the same opening, but still
  const line=t>=T.blast+CRACK_STAYS?0:t<T.crack+STRIKE?((t-T.crack)/STRIKE)**1.4*1.04:1.1;// measured in the sound: audible at 3.04, loudest at 3.15. Struck, not drawn: across the whole sky while the sound still whips
  skin.draw({name,t:Math.max(0,e),open:opens(e),blows:SHEETS.map(s=>[e-s.late,s.blow]),warm,dim,back,line,quiet:1-smooth((t-T.blast)/CRACK_STAYS)});
 }
 /** Hidden, it keeps no large pictures. */
 function show(on){if(on){measure();canvas.style.opacity=cover.style.opacity=1;}canvas.hidden=!on;cover.hidden=true;if(!on){skies=null;figures=[];skin?.forget();board.forget();}}
 window.OrinRift=Object.freeze({T,/** Seconds at which each sheet gives way. */BLOWS:SHEETS.map(s=>T.blast+s.late),take,draw,show,warmUp,gapPath,places,placeOf,figures:()=>figures,/** 0 to 1: how far the light has gone back into him. */returned:t=>smooth((t-T.back)/(T.dark-T.back-.25)),liquid:!!skin});
})();
