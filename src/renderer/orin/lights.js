'use strict';
// Click a far light: ORIN snaps his fingers without looking and it goes out; later it is born again somewhere else.
// When the last one dies he closes his eyes, "Silence.", and the lights come back one by one from the farthest.
(()=>{
 const space=window.OrinSpace,parts=window.OrinParts,figure=window.OrinFigure,dust=window.OrinCrush;if(!space||!parts||!figure||!dust)return;
 const stage=document.getElementById('stage'),word=document.getElementById('word'),GOLD=['#ffe9a8','#ffc45a','#ff9b2e'];
 const TILT=30,HUSH=2000,CLOSED=5200,BETWEEN=620;
 let away=70000,lite=()=>false,silent=false;const timers=new Map(),queues={'-1':[],1:[]},working={'-1':false,1:false};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),rand=(a,b)=>a+Math.random()*(b-a);
 const noise=options=>window.OrinOpening.noise(options);
 const snapSound=()=>{noise({length:.018,from:1500,to:2600,gain:.1,q:2});noise({length:.05,from:3100,to:1300,gain:.6,q:1.4,delay:.03});noise({length:.09,from:820,to:420,gain:.34,q:2.2,delay:.032});noise({length:.22,from:2200,to:1200,gain:.05,q:1,delay:.05});};

 // ---------- one snap ----------
 const taken=side=>dust.state().hand===side;
 const handFor=light=>{const side=light.x<innerWidth/2?-1:1;return taken(side)?1:side;};
 const raise=async side=>{parts.pose(side,'sakin');parts.reach(side,{dx:side*.004,dy:-.03,angle:-side*TILT},16);await wait(190);};
 function strike(side){
  parts.pose(side,'sikla');parts.reach(side,{dx:side*.012,dy:-.014,angle:-side*(TILT-11)},26);
  const hand=parts.handAt(side);dust.puff({x:hand.x+side*hand.unit*.02,y:hand.y-hand.unit*.1,r:7},16,{speed:[30,190],long:[.2,.6],size:[.5,1.5],tones:GOLD,gravity:60});
 }
 /** One snap for a scene; done at the moment of the sound, the hand sinks back by itself. off() true: leave the hand alone. */
 async function gesture(side,off=()=>false){
  await raise(side);if(off())return;snapSound();strike(side);await wait(45);
  void wait(620).then(async()=>{if(off())return;parts.reach(side,{},5);await wait(170);if(!off())parts.pose(side,'sakin');});
 }
 /** The hand tilts up, snaps once for every light waiting for it, and sinks back into its resting sign. */
 async function work(side){
  if(working[side])return;working[side]=true;
  while(queues[side].length){
   const i=queues[side].shift();
   if(!lite()&&!taken(side))await raise(side);
   snapSound();if(!lite()&&!taken(side))strike(side);
   await wait(45);putOut(i);await wait(queues[side].length?150:430);
  }
  if(!taken(side)){parts.reach(side,{},5);await wait(170);if(!taken(side)&&!queues[side].length)parts.pose(side,'sakin');}
  working[side]=false;if(queues[side].length)void work(side);else if(!working[-side]&&!silent)figure.lookAt(null);
 }
 function putOut(i){
  const light=space.lights()[i];space.snuff(i);if(!lite())dust.puff({x:light.x,y:light.y,r:light.size*2},12,{speed:[8,52],long:[.5,1.3],size:[.4,1.2],tones:[light.tint,'#ffffff']});
  noise({length:.5,from:5200,to:1500,gain:.028,q:3});
  // a light under a card of yours cannot be reached and does not count
  const left=space.lights().filter(l=>!l.out&&!underCard(l));if(!left.length)return void silence();space.beckon(left.length<=4);
  // nothing comes back while you are still putting them out: every snap starts the waiting anew
  for(const k of new Set([...timers.keys(),i])){clearTimeout(timers.get(k));timers.set(k,setTimeout(()=>{timers.delete(k);space.relight(k,freshPlace(),5200);space.beckon(false);},away*rand(.85,1.6)));}
 }
 function snap(i){
  const light=space.lights()[i];if(!light||light.out||light.doomed||silent)return false;
  space.doom(i);const side=handFor(light);queues[side].push(i);
  // he does not look: the eyes drift the other way, bored
  if(!dust.state().busy)figure.lookAt({x:light.x<innerWidth/2?.45:-.45,y:.3});void work(side);return true;
 }
 const underCard=l=>[...stage.querySelectorAll('.card')].some(card=>{const r=card.getBoundingClientRect();return l.x>r.left-8&&l.x<r.right+8&&l.y>r.top-8&&l.y<r.bottom+8;});
 /** With room for the light's own drift, so that it never slides behind anything either. */
 const hidden=(x,y)=>[[0,0],[-22,0],[22,0],[0,-16],[0,16]].some(([a,b])=>space.covered(x+a,y+b));
 /** Lights that ended up behind something, because of the shape of this window, move to a free place. */
 function tidy(){for(const l of space.lights())if(!l.out&&hidden(l.x,l.y)){const at=freshPlace();if(at)space.move(l.i,at);}}
 const torn=[...document.querySelectorAll('.torn')];void Promise.all(torn.map(el=>el.decode().catch(()=>{}))).then(()=>OrinClock.frame(()=>OrinClock.frame(tidy)));let late=0;addEventListener('resize',()=>{clearTimeout(late);late=setTimeout(tidy,320);});
 /** An empty bit of sky: not behind ORIN, the black hole, a planet, the cards or another light. */
 function freshPlace(){
  const W=innerWidth,H=innerHeight,others=space.lights().filter(l=>!l.out),solid=space.solids();
  for(let tries=0;tries<200;tries++){
   const x=rand(.035,.965)*W,y=rand(.05,.78)*H;if(hidden(x,y))continue;
   if(solid.some(b=>Math.hypot(x-b.x,y-b.y)<b.r+34)||others.some(l=>Math.hypot(x-l.x,y-l.y)<W*.07))continue;return{x:x/W,y:y/H};
  }
  return null;
 }

 // ---------- silence ----------
 async function silence(){
  silent=true;space.beckon(false);timers.forEach(clearTimeout);timers.clear();stage.classList.remove('on-light');
  await wait(HUSH);figure.lookAt({x:0,y:.1});figure.closeEyes(true);figure.setPower(.45);space.dimStars(.22,1800);await wait(900);await sigh();say('silence',CLOSED-1300);await wait(CLOSED);
  figure.closeEyes(false);figure.setPower(1);figure.lookAt(null);space.dimStars(1,6000);
  // the farthest are the smallest
  const order=space.lights().sort((a,b)=>a.size-b.size||a.i-b.i);for(const light of order){space.relight(light.i,freshPlace(),2600);await wait(BETWEEN);}
  silent=false;
 }
 /** Breath in, a little taller; then a long tired "ahh" while the stone sinks. */
 const SIGH={into:720,out:2050};
 async function sigh(){
  say('sigh',SIGH.into+SIGH.out-150);const stone=document.getElementById('orin');if(lite()){await wait(SIGH.into+SIGH.out);return;}
  stone.style.transition=`transform ${SIGH.into}ms cubic-bezier(.4,0,.3,1)`;stone.style.transform='translateY(-.7vh)';await wait(SIGH.into);
  stone.style.transition=`transform ${SIGH.out}ms cubic-bezier(.3,0,.25,1)`;stone.style.transform='translateY(1.1vh)';figure.setPower(.3);await wait(SIGH.out);
  stone.style.transition='transform 1600ms ease-in-out';stone.style.transform='';figure.setPower(.45);setTimeout(()=>{stone.style.transition='';},1700);
 }
 /** All lights out at once, no word said; later give() brings them back from the farthest to the nearest. */
 function take(){silent=true;space.beckon(false);timers.forEach(clearTimeout);timers.clear();space.lights().forEach(l=>{if(!l.out)space.snuff(l.i);});stage.classList.remove('on-light');}
 /** One after the other, in no order, the last ones faster; give() brings them back. */
 async function dim(ms,off=()=>false){
  space.dimStars(.3,ms);  silent=true;space.beckon(false);timers.forEach(clearTimeout);timers.clear();stage.classList.remove('on-light');const left=space.lights().filter(l=>!l.out).map(l=>l.i).sort(()=>Math.random()-.5),sum=left.reduce((s,_,k)=>s+1-.6*k/left.length,0);
  for(const [k,i]of left.entries()){if(off())return;space.snuff(i);noise({length:.32,from:2600,to:700,gain:.016,q:3});await wait(ms*(1-.6*k/left.length)/sum);}
 }
 async function give(between,off=()=>false){const order=space.lights().sort((a,b)=>a.size-b.size||a.i-b.i);for(const light of order){if(off())return;space.relight(light.i,freshPlace(),between?2600:500);if(between)await wait(between);}silent=false;}
 let hide=0;
 /** ORIN's own words, on a torn strip of paper beside him. */
 const VOICE=Object.fromEntries([...['sure','crowded','silence','enough'].map(line=>[line,window.OrinText.lang+'/'+line+'.ogg']),['sigh','sigh.ogg']]);let quiet=()=>{},spoken=0;
 /** Stops him in the middle of a word and takes the strip away. */
 function hush(){spoken++;quiet(.08);clearTimeout(hide);word.classList.remove('is-on');}
 /** Says one of his lines: the voice is his own, the words on the paper follow the language of the desk. */
 function say(line,ms){hush();const mine=spoken;if(VOICE[line])void window.OrinOpening.clip(VOICE[line]).then(end=>{if(mine===spoken)quiet=end;else end(.02);});word.textContent=window.OrinText.t('say.'+line);word.classList.add('is-on');hide=setTimeout(()=>word.classList.remove('is-on'),ms);}

 // ---------- pointer ----------
 const under=event=>{if(silent||event.target.closest?.('.card,#tune'))return -1;let best=-1,near=1e9;for(const l of space.lights()){if(l.out||l.doomed)continue;const d=Math.hypot(event.clientX-l.x,event.clientY-l.y);if(d<Math.max(20,l.size*3.4)&&d<near){near=d;best=l.i;}}return best;};
 stage.addEventListener('pointermove',event=>{const i=under(event);stage.classList.toggle('on-light',i>=0);space.point(i);});
 stage.addEventListener('click',event=>{const i=under(event);if(i>=0){stage.classList.remove('on-light');space.point(-1);snap(i);}});
 window.OrinLights=Object.freeze({snap,gesture,say,hush,take,dim,give,busy:()=>silent||working[-1]||working[1],setStill:test=>{lite=test;},setAway:ms=>{away=ms;},state:()=>({silent,out:space.lights().filter(l=>l.out).length,total:space.lights().length,word:word.classList.contains('is-on')?word.textContent:''})});
})();
