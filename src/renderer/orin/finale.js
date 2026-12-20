'use strict';
// The black hole. First click: he asks whether you are sure. Second click: ORIN strains both hands together, claps, and the universe is over.
// He stays alone, hands on his hips, looking at you as if asking whether that was necessary; then, with some effort, he makes it again. Any key brings the cards back at once.
(()=>{
 const space=window.OrinSpace,parts=window.OrinParts,figure=window.OrinFigure,crush=window.OrinCrush,lights=window.OrinLights,rift=window.OrinRift,hole=window.OrinCollapse,sound=window.OrinOpening;if(!rift||!lights)return;
 const stage=document.getElementById('stage'),universe=document.getElementById('universe'),orin=document.getElementById('orin'),veil=document.getElementById('rift');
 const SOUND='tear.ogg',RISING='rising.ogg',WAKING='waking.ogg',DEATH='death.ogg',CUT=2.6,AGAIN=2.9,ASKED=9000,BUILD=9,STILL=8,GAZE=2500,GLARE=620,JUDGE=4600,AFTER_LAUGH=2400,LIFT=2300,PULL=4200,CLAP=1.97,GOLD=['#fff6cf','#ffd46e','#ff9b2e'],VIOLET=['#b79cf2','#8f6fe0','#d79ae6','#6fa9ee','#e9dcff','#c765c9'];
 const WILD=[['#ff8f7a','#ffb59a','#f0667c','#ffd1b0'],['#7fe0c4','#4fb8c9','#b9f0d2','#8fd0f0'],['#c99cf5','#8f7bf0','#f0a6e6','#e6d4ff'],['#8fb4ff','#5f8cf0','#b7e0ff','#d6c8ff'],['#ff9fcb','#f27aa8','#ffd0de','#d08af0']];
 const SMALL=['uydu-1','uydu-2','uzak-1','uzak-2','uzak-3','uzak-4'];
 let asked=0,running=false,turn=0,now=0,lite=()=>false,stopSound=()=>{},stopSecond=()=>{},phase='',began=0,regretting=false,touched=null,beating=false;
 const world=orin.closest('.orin-world'),beat=on=>{if(on===beating)return;beating=on;OrinClock.hold(on);};
 const rand=(a,b)=>a+Math.random()*(b-a),pick=list=>list[Math.random()*list.length|0],clamp=k=>Math.min(1,Math.max(0,k)),smooth=k=>{k=clamp(k);return k*k*(3-2*k);};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const run=(ms,step)=>new Promise(resolve=>{const start=performance.now(),tick=at=>{const t=clamp((at-start)/ms);step(t);t<1?OrinClock.frame(tick):resolve();};OrinClock.frame(tick);});
 const both=act=>{act(-1);act(1);},farBodies=()=>space.ids().filter(id=>id.startsWith('uzak'));

 // ---------- where the hands go, measured from their resting places ----------
 const PALMS={'-1':.2172,1:-.2277},HIPS={'-1':{dx:.1012,dy:.056},1:{dx:-.1116,dy:.056}};
 const palms=(gap,speed)=>both(side=>parts.reach(side,{dx:PALMS[side]+side*gap,dy:.004,angle:side*gap*55},speed));
 const joinHands=()=>both(side=>parts.pose(side,'avuc'));
 const toHips=()=>{both(side=>{parts.pose(side,'bel');parts.reach(side,HIPS[side],5);});figure.setArms(true);figure.setRingLight(false);};
 const toRest=()=>{both(side=>{parts.pose(side,'sakin');parts.reach(side,{},4);parts.tremble(side,0);});figure.setArms(false);figure.setRingLight(true);};
 const middle=()=>{const r=orin.getBoundingClientRect();return{x:r.left+r.width*.505,y:r.top+r.width*.62,r:r.width*.05};};

 // ---------- the end; every step has its second in the sound ----------
 function ask(){asked=performance.now();rift.warmUp();hole?.prepare();figure.meetEyes(3600);lights.say('sure',2700);}
 const blow=(id,tones,options)=>()=>{const f=rift.figures().find(one=>one.id===id);if(!f)return;f.burst=true;const at={get x(){return rift.placeOf(f,now).x;},get y(){return rift.placeOf(f,now).y;},r:f.r,angle:f.angle};crush.burst(at,tones,options);if(id==='halkali')crush.burstRing(at,tones);};
 function steps(){
  const b=rift.T.blast,plan=[
   [0,()=>{lights.say('enough',1500);figure.setMood('strain');figure.setPower(2);figure.setRingLight(false);joinHands();palms(.17,4);rift.show(true);}],
   [CLAP,()=>{palms(0,60);both(side=>parts.tremble(side,0));crush.puff(middle(),46,{speed:[60,420],long:[.25,.9],size:[.6,1.9],tones:GOLD});}],
   [CLAP+.09,()=>{universe.style.translate='';space.hold(true);figure.setPower(.75);stage.classList.remove('on-planet','on-light');}],
   [3.45,()=>{universe.style.visibility='hidden';}],
   [b,()=>{stage.classList.add('is-away');figure.setRays(false);crush.setMask(c=>rift.gapPath(c,now));figure.setPower(1.7);figure.setMood('calm');figure.lookAt({x:0,y:.15});}],
   [5.6,()=>{both(side=>{parts.pose(side,'sakin');parts.reach(side,{},5);});}],
   [6.6,()=>figure.setPower(1)],
   [rift.T.dark,()=>{crush.clear();figure.setPower(.7);space.showPapers(0);}],
   // each sheet of space that gives way is felt in his stone too
  ...rift.BLOWS.map((at,i)=>[at,()=>{figure.flare();sound.noise({length:.9,from:i?150-i*14:210,to:38,gain:.34-.04*i,q:.9});sound.noise({length:.35,from:5200-700*i,to:900,gain:.05,q:1.4});
    // embers come off the edge and are carried away
    for(const p of rift.places(now+.05,i?9:16))crush.puff({x:p.x,y:p.y,r:7},i?5:9,{speed:[14,170],long:[.7,2.4],size:[.5,1.7],gravity:-14,tones:GOLD});}]),
   ...Array.from({length:26},(_,i)=>[b+1.2+i*.33,()=>{for(const p of rift.places(now,2))crush.puff({x:p.x,y:p.y,r:5},2,{speed:[6,50],long:[1,2.8],size:[.4,1.3],gravity:-18,tones:GOLD});}]),
   // silence and darkness; then the second sound begins under it
   [10.6,()=>{figure.setPower(.5);figure.lookAt(null);}],[rift.T.wake-1.6,()=>{void sound.clip(WAKING).then(stop=>{if(running&&phase==='end')stopSecond=stop;else stop(.05);});}],[rift.T.wake-.5,()=>figure.meetEyes(2600)],[rift.T.back,()=>{figure.flare();sound.noise({length:2.6,from:2400,to:60,gain:.16,q:.8,swell:true});}],
   // the planets go first, then threads burst all over the broken sky
   [b+.16,blow('kirmizi',crush.tones('kirmizi'))],[b+.42,blow('halkali',crush.tones('halkali'))],[b+.75,blow('opal',crush.tones('opal'))],
   ...SMALL.map((id,i)=>[b+.95+i*.3,blow(id,pick(WILD),{count:44,far:1.5,life:2100})])
  ];
  for(let t=b+2.4;t<9.2;t+=rand(.95,1.5))plan.push([t,()=>crush.burst({x:rand(.04,.96)*innerWidth,y:(Math.random()<.5?rand(.05,.22):rand(.82,.95))*innerHeight,r:rand(.018,.05)*innerHeight},pick(WILD),{count:Math.round(rand(60,90)),life:rand(1900,2600),far:rand(.8,1.3)})]);
  return plan.sort((x,y)=>x[0]-y[0]);
 }
 function strain(){const k=now/CLAP,shake=k*k*2.6;universe.style.translate=`${rand(-shake,shake)}px ${rand(-shake,shake)}px`;palms(.17-.125*smooth(k*1.05),9);both(side=>parts.tremble(side,.2+k*1.5));}
 /** His own light follows what wakes up behind him, and takes all of it back at the end. */
 function rouse(){
  const {wake,full,back,dark}=rift.T;if(now<wake||now>=dark)return;const k=(now-wake)/(full-wake);figure.setPower(now<back?.5+1.25*smooth(k):2);
  if(now>=back)space.showPapers(1-smooth(rift.returned(now)*1.35));
 }
 /** Nothing but the black hole. He fades away with everything else, and comes back with its last threads, which light him again: first the burning ring, then his eyes, then he himself. */
 async function act(off){
  if(!hole)return;phase='hole';const {T}=hole,at=space.hole(),fade=(share,seconds)=>{orin.style.setProperty('--fade',seconds+'s');orin.classList.add('is-fading');orin.style.opacity=share<1?share:'';},boom=(gain,from,length)=>sound.noise({length,from,to:28,gain,q:.7});stage.classList.add('is-away');
  const whole=await hole.play({from:at,off,at:[
   [0,()=>{space.hideHole(true);void sound.clip(DEATH).then(stop=>{if(phase==='hole'&&!off())stopSecond=stop;else stop(.05);});figure.setRays(false);figure.setPower(.5);fade(0,3);}],
   [3.4,()=>{both(side=>{parts.pose(side,'sakin');parts.reach(side,{},9);parts.tremble(side,0);});figure.setMood('calm');figure.closeEyes(true);figure.lookAt(null);}],
   [T.burst,()=>boom(.5,260,2.6)],[T.ring,()=>boom(.34,190,1.8)],[T.spiral,()=>boom(.24,150,1.6)],
   [T.home-.9,()=>{orin.classList.add('is-ghost');figure.setPower(.3);fade(1,1.6);}],[T.home+.6,()=>{figure.setPower(1.3);figure.flare();}],[T.home+1.6,()=>{figure.closeEyes(false);figure.meetEyes(2600);}],
   [T.home+2.5,()=>{orin.classList.remove('is-ghost');window.OrinVeins?.surge(1.2);}],[T.home+3.1,()=>window.OrinVeins?.surge(1)]
  ],each:t=>{if(t<3.4)space.showPapers(1-smooth(t/3));else if(t>T.gather+3)space.showPapers(smooth((t-T.gather-3)/3));}});
  if(!whole&&off())return;phase='end';restore();space.hideHole(true);space.dimStars(.75,0);
 }
 function restore(){orin.classList.remove('is-fading','is-ghost');orin.style.opacity='';orin.style.removeProperty('--fade');space.showPapers(1);}
 /** Before anything breaks: the lights go out, the planets tremble and lean towards him, his hands come closer; then, for a second, nothing at all. */
 async function build(off){
  phase='build';const started=performance.now(),ids=space.ids();stopSound=await sound.clip(RISING);if(off())return;void lights.dim(6100,off);figure.closeEyes(true);figure.setPower(.55);let step=0;
  const plan=[[2.6,()=>{joinHands();palms(.42,1.6);}],[5.3,()=>{figure.closeEyes(false);figure.setMood('strain');figure.lookAt({x:0,y:.1});}],[STILL,()=>{ids.forEach(id=>space.nudge(id,null));universe.style.translate='';both(side=>parts.tremble(side,0));palms(.19,4);figure.setPower(1);}]];
  await new Promise(resolve=>{const frame=()=>{
   if(off())return resolve();const t=(performance.now()-started)/1000;while(step<plan.length&&plan[step][0]<=t)plan[step++][1]();
   if(t<STILL){
    const k=smooth((t-1)/(STILL-1.2)),shake=k*k*4.2,sun={x:innerWidth/2,y:innerHeight*.36};
    for(const id of ids){const at=space.place(id),dx=sun.x-at.x,dy=sun.y-at.y,far=Math.hypot(dx,dy)||1;space.nudge(id,{x:dx/far*30*k+rand(-shake,shake),y:dy/far*30*k+rand(-shake,shake)});}
    universe.style.translate=`${rand(-1,1)*k*k*1.3}px ${rand(-1,1)*k*k*1.3}px`;figure.setPower(.55+1.25*k);if(t>2.8){palms(.42-.2*smooth((t-2.8)/4.6),5);both(side=>parts.tremble(side,.03+.3*k*k));}
   }
   t<BUILD?OrinClock.frame(frame):resolve();
  };OrinClock.frame(frame);});
 }
 async function end(){
  if(running)return;running=true;beat(true);document.body.classList.add('is-scene');asked=0;const mine=++turn,off=()=>turn!==mine;began=performance.now();stage.classList.remove('on-hole');
  if(lite())return calmEnd(off);
  rift.warmUp();await build(off);if(off())return;phase='end';stopSound=await sound.clip(SOUND);if(off())return;
  const plan=steps();let next=0;
  // the clap; then the black hole dies first, and space tears along its last thread
  await playTo(CUT,0);if(off())return;stopSound(.15);await act(off);if(off())return;rift.take();stopSound=await sound.clip(SOUND,AGAIN);if(off())return;await playTo(rift.T.dark+.7,AGAIN);
  function playTo(last,from){const start=performance.now()-from*1000;return new Promise(resolve=>{const frame=()=>{
   if(off())return resolve();now=(performance.now()-start)/1000;while(next<plan.length&&plan[next][0]<=now)plan[next++][1]();
   if(now<CLAP)strain();rift.draw(now);rouse();now<last?OrinClock.frame(frame):resolve();
  };OrinClock.frame(frame);});}
  if(off())return;
  space.hideHole(false);space.dimStars(1,0);crush.takeAll();lights.take();crush.setMask(null);figure.setRays(true);farBodies().forEach(id=>space.force(id,{opacity:0}));space.setHole(0);space.setPaper(0);await aftermath(off);
 }
 // ---------- alone in the dark ----------
 async function aftermath(off){
  figure.lookAt(null);toHips();figure.setPower(.8);await wait(900);if(off())return;
  // one short glare, no more: being startled does not suit him. Then the raised brow, and he lets you stand under it
  figure.setMood('wide',.16);await wait(GLARE);if(off())return;
  figure.setMood('doubt',.09);orin.style.rotate='-2.4deg';await wait(JUDGE);if(off())return;
  // he is amused first, then he says why
  await window.OrinLaugh?.roar(off,'chuckle');if(off())return;figure.setMood('doubt',.12);await wait(650);if(off())return;
  lights.say('crowded',3000);await wait(3300);if(off())return;
  await window.OrinLaugh?.roar(off);if(off())return;
  figure.setMood('doubt',.1);await wait(AFTER_LAUGH);if(off())return;
  figure.setMood('scorn');await wait(1900);if(off())return;await untilTouched(off);if(!off())await remake(off);
 }
 /** Now and then it comes over him what he has done: he looks down, sinks a little, sighs; then he pulls himself together and it never happened. */
 async function regret(left){
  regretting=true;const ease='transform 2.6s cubic-bezier(.45,0,.25,1),rotate 2.6s cubic-bezier(.45,0,.25,1)';
  figure.setMood('regret',.03);figure.lookAt({x:-.35,y:1});figure.setPower(.32);if(!lite()){orin.style.transition=ease;orin.style.transform='translateY(1.7vh)';orin.style.rotate='1.7deg';both(side=>parts.reach(side,{...HIPS[side],dy:HIPS[side].dy+.028},1.2));}
  await wait(2500);if(left())return;if(document.hasFocus())void sound.clip('sigh.ogg').then(stop=>left()?stop(.02):stopSecond=stop);
  await wait(4200);if(left())return;figure.lookAt({x:.2,y:.95});await wait(1700);if(left())return;
  figure.closeEyes(true);await wait(1300);if(left())return;recover();figure.closeEyes(false);await wait(1500);if(left())return;
  figure.setMood('doubt',.08);await wait(2300);if(!left())figure.setMood('calm');
 }
 function recover(){regretting=false;figure.setMood('calm');figure.lookAt(null);figure.setPower(.85);if(lite())return;orin.style.transform='';orin.style.rotate='-2.4deg';both(side=>parts.reach(side,HIPS[side],2.5));}
 /** Until you touch him nothing happens but him: a look, a brow, and that regret which he does not want to show. */
 async function untilTouched(off){
  phase='wait';beat(false);figure.setMood('calm');figure.lookAt(null);figure.setPower(.85);let done=false;const touch=new Promise(resolve=>{touched=()=>{done=true;resolve();};}),left=()=>done||off();
  void (async()=>{await wait(rand(4500,7000));while(!left()){await regret(left);await wait(rand(6000,9000));if(left())return;figure.meetEyes(3000);await wait(rand(7000,12000));}})();
  await touch;touched=null;world.classList.remove('on-orin');figure.closeEyes(false);if(off())return;if(regretting)recover();setTimeout(()=>{orin.style.transition='';},2700);phase='remake';beat(true);figure.flare();
 }
 /** Is the pointer on his body, his eclipse or his hands? */
 const onOrin=event=>{const r=orin.getBoundingClientRect(),u=(event.clientX-r.left)/r.width,v=(event.clientY-r.top)/r.height;return u>.34&&u<.67&&v>.08&&v<.95||u>.18&&u<.83&&v>.52&&v<.86;};
 // ---------- made again, slowly ----------
 async function remake(off){
  // it costs him something: eyes pressed, hands shaking, until the first small stars are there
  figure.setMood('effort');figure.setArms(false);joinHands();palms(0,6);await wait(700);if(off())return;
  figure.setPower(1.7);for(let i=0;i<16;i++){both(side=>parts.tremble(side,.15+i*.05));crush.puff(middle(),5,{speed:[6,46],long:[.5,1.3],size:[.6,1.7],tones:GOLD});await wait(140);if(off())return;}
  both(side=>parts.tremble(side,0));palms(.13,3);crush.puff(middle(),300,{speed:[60,1150],long:[1.8,4.6],size:[.5,2.1],tones:['#ffffff','#ffe9b8','#cfe0ff','#ffd46e','#e6d4ff']});
  space.showPapers(1);universe.style.visibility='';space.hold(false);void run(7000,t=>{if(!off())rift.draw(99,1-smooth(t));}).then(()=>{if(!off())rift.show(false);});
  void lights.give(430,off);await wait(1300);if(off())return;
  // the stars are coming: back to his usual calm
  figure.setMood('calm');figure.setPower(1);figure.lookAt(null);orin.style.rotate='';toRest();
  farBodies().forEach((id,i)=>void wait(i*700).then(()=>run(1800,t=>{if(!off())space.force(id,t<1?{opacity:smooth(t),sx:.3+.7*smooth(t),sy:.3+.7*smooth(t)}:null);})));
  // the great ones one by one: he looks where it shall be, snaps, and only then its threads begin to gather
  await wait(1500);if(off())return;
  const call=async(place,begin)=>{const p=place();lookTo(p);await wait(750);if(off())return;await lights.gesture(p.x<innerWidth/2?-1:1,off);if(off())return;begin();await wait(GAZE);};
  await call(()=>space.place('kirmizi'),()=>void crush.rebirth('kirmizi'));if(off())return;
  await call(()=>space.place('opal'),()=>void crush.rebirth('opal'));if(off())return;
  await pullHole(off);if(off())return;
  await call(()=>space.place('halkali'),()=>void crush.rebirth('halkali'));if(off())return;
  // the nearest things last: he lifts them out of the depth on his open palms, first the torn paper, then the cards
  await lift(k=>space.setPaper(.56+.44*k),off);if(off())return;
  // the cards start just under the edge, however high the highest one lies, and follow the palms exactly
  dispatchEvent(new Event('orin:wake'));await wait(500);if(off())return;const away=innerHeight*.7,highest=Math.min(innerHeight,...[...stage.querySelectorAll('.card')].map(card=>card.getBoundingClientRect().top-away)),depth=innerHeight-highest+12;
  await lift((k,first)=>{if(first){stage.classList.add('is-lifted');stage.classList.remove('is-away');}stage.style.translate=`0 ${((1-k)*depth).toFixed(1)}px`;},off);if(off())return;
  dispatchEvent(new Event('orin:wake'));stage.style.translate='';stage.classList.remove('is-lifted');toRest();figure.lookAt(null);
  // the ring is the last to be finished
  while(!off()&&crush.state().gone.length)await wait(200);if(!off())finish();
 }
 const lookTo=p=>figure.lookAt({x:(p.x/innerWidth-.5)*2.6,y:(p.y/innerHeight-.36)*2});
 /** The black hole does not come for a snap: a few threads stir and slip away. He has to pull it out of nothing with his hand, and it is heavy. */
 async function pullHole(off){
  const p=space.hole(),side=p.x<innerWidth/2?-1:1;lookTo(p);await wait(750);if(off())return;
  await lights.gesture(side,off);if(off())return;
  await run(1000,t=>{if(!off())space.setHole(.24*Math.sin(Math.PI*t)*(1-.35*t));});if(off())return;space.setHole(0);sound.noise({length:.35,from:420,to:110,gain:.12,q:1.4});
  await wait(650);if(off())return;
  // he looks at you as if you had done it
  figure.setMood('doubt');await wait(1500);if(off())return;
  figure.setMood('effort');lookTo(p);figure.setPower(1.8);figure.setRingLight(false);
  const hand=parts.handAt(side),dx=p.x-hand.x,dy=p.y-hand.y,far=Math.hypot(dx,dy),angle=Math.max(-42,Math.min(42,Math.atan2(dy*side,dx*side)*180/Math.PI)),reach=(out,speed)=>parts.reach(side,{dx:dx/far*out,dy:dy/far*out,angle},speed);
  parts.pose(side,'uzan');reach(.11,5);await wait(700);if(off())return;
  sound.noise({length:PULL/1000,from:48,to:190,gain:.4,q:1.1,swell:true});
  // it comes in jerks, slips back a little, and comes again
  await run(PULL,t=>{if(off())return;const k=smooth(t),slip=Math.sin(t*19)*.028*(1-t);space.setHole(Math.max(0,.62*k+slip));parts.tremble(side,.35+k*1.1);reach(.11-.12*k+slip*.5,18);});if(off())return;
  parts.pose(side,'yumruk');parts.tremble(side,.5);sound.noise({length:.5,from:260,to:44,gain:.5,q:.9});figure.flare();
  await run(1500,t=>{if(off())return;space.setHole(.62+.38*smooth(t));parts.tremble(side,.5*(1-t));});if(off())return;
  // and at once he is bored again
  space.setHole(1);figure.setMood('calm');figure.setPower(1);toRest();await wait(900);
 }
 /** Both palms sink, then rise slowly; step(0..1, first) moves what they carry. */
 async function lift(step,off){
  both(side=>{parts.pose(side,'kaldir');parts.reach(side,{dx:side*.012,dy:.17,angle:side*9},6);});figure.lookAt({x:0,y:1});figure.setRingLight(false);await wait(800);if(off())return;
  let first=true;
  await run(LIFT,t=>{
   if(off())return;const k=smooth(t);both(side=>{
    parts.reach(side,{dx:side*(.012+.012*k),dy:.17-.27*k,angle:side*(9-20*k)},26);
    if(Math.random()<.3){const hand=parts.handAt(side);crush.puff({x:hand.x+side*hand.unit*(.04+rand(-.05,.05)),y:hand.y+hand.unit*(.13-.27*k),r:6},1,{speed:[4,22],long:[.7,1.5],size:[.5,1.5],gravity:-46,tones:GOLD});}
   });figure.lookAt({x:0,y:1-1.15*k});step(k,first);first=false;
  });
  await wait(420);
 }
 function calmDown(){beat(false);phase='';hole?.halt();restore();space.hideHole(false);space.dimStars(1,1200);regretting=false;orin.style.transition='';touched?.();document.body.classList.remove('is-scene');world.classList.remove('on-orin');figure.closeEyes(false);space.ids().forEach(id=>space.nudge(id,null));space.showPapers(1);crush.setMask(null);orin.style.transform='';figure.setRays(true);figure.setMood('calm');figure.setPower(1);figure.lookAt(null);orin.style.rotate='';toRest();stage.style.translate='';stage.classList.remove('is-away','is-lifted');running=false;}
 function finish(){rift.show(false);calmDown();}
 /** A key: the cards and the universe are back within two seconds. */
 function skip(){
  if(!running)return false;turn++;stopSound(.35);stopSecond(.35);stopSecond=()=>{};lights.hush();Object.assign(universe.style,{translate:'',visibility:'',opacity:''});space.hold(false);space.setHole(1);space.setPaper(1);farBodies().forEach(id=>space.force(id,null));crush.putAll();void lights.give(0);
  const from=Number(veil.style.opacity||1);void run(900,t=>{if(!running)veil.style.opacity=from*(1-t);}).then(()=>{if(!running)rift.show(false);});calmDown();return true;
 }
 /** Light mode: the sky only fades away and comes back. */
 async function calmEnd(off){
  universe.style.transition='opacity 1.2s';universe.style.opacity=0;space.showPapers(0);stage.classList.add('is-away');toHips();await wait(1400);if(off())return;
  figure.setMood('doubt');await wait(1800);if(off())return;await window.OrinLaugh?.roar(off,'chuckle');if(off())return;figure.setMood('doubt');await wait(500);if(off())return;lights.say('crowded',3000);await wait(3300);if(off())return;await window.OrinLaugh?.roar(off);if(off())return;figure.setMood('doubt');await wait(1800);if(off())return;await untilTouched(off);if(off())return;universe.style.opacity='';finish();
 }

 // ---------- pointer and keys ----------
 const over=event=>{if(running||universe.hidden||event.target.closest?.('.card,#tune'))return false;const h=space.hole();return Math.hypot(event.clientX-h.x,event.clientY-h.y)<h.r*1.35;};
 // while a scene plays the page belongs to it: until the clap a click calls everything off, in the dark a click on him begins again
 const outside=event=>!!event.target.closest?.('.app-shell .topbar,.bar-icon,.pop,[role="dialog"]');
 world.addEventListener('click',event=>{if(!running||outside(event))return;event.stopImmediatePropagation();event.preventDefault();if(phase==='build'&&performance.now()-began>700)skip();else if(phase==='wait'&&onOrin(event))touched?.();},true);
 world.addEventListener('pointermove',event=>{if(phase==='wait')world.classList.toggle('on-orin',onOrin(event));},true);
 stage.addEventListener('pointermove',event=>stage.classList.toggle('on-hole',over(event)));
 stage.addEventListener('click',event=>{if(!over(event)||crush.state().busy||lights.busy())return;if(asked&&performance.now()-asked<ASKED)void end();else ask();});
 addEventListener('keydown',event=>{if(!running||event.ctrlKey||event.altKey||event.metaKey||['Shift','Control','Alt','Meta'].includes(event.key))return;event.preventDefault();event.stopImmediatePropagation();skip();},true);
 window.OrinFinale=Object.freeze({setStill:test=>{lite=test;},state:()=>({running,asked:asked>0,now:phase==='hole'?0:now,phase,regretting}),skip});
})();
