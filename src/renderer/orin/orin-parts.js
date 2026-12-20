'use strict';
// ORIN's loose parts: broken halo, orbiting shards, hands with their wrist rings. All are clean cut-outs moved here.
(()=>{
 const figure=document.getElementById('orin');if(!figure)return;
 const SUN={x:.504,y:.224};
 const add=(name,w,{z=1,cls=''}={})=>{const el=document.createElement('img');el.src='orin/parts/'+name+'.webp';el.alt='';el.draggable=false;el.className='part '+cls;el.style.width=w*100+'%';el.style.zIndex=z;figure.append(el);return el;};
 // the three big pieces keep the place they have in the approved picture and sway around the black sun
 const arcs=[{el:add('hale-sol',.0935),x:.3145,y:.21,sway:5.5,pace:.31,at:0},{el:add('hale-orta',.122),x:.4665,y:.1105,sway:4,pace:.37,at:2.1},{el:add('hale-sag',.1435),x:.6465,y:.15,sway:5,pace:.27,at:4}];
 // shards really go round: behind the head, then in front of it
 const SIZES=[.036,.034,.034,.026,.03,.028,.022,.02,.019,.013,.016,.015,.009,.016,.018,.017];
 const shards=SIZES.map((w,i)=>({el:add('kirik-'+(i+1),w),at:i/SIZES.length*6.283+Math.sin(i*5.3)*.25,rx:.262+.075*((i*7)%5)/4,ry:.066+.034*((i*3)%4)/3,high:.012*Math.sin(i*2.9),speed:.1+.035*((i*5)%4)/3,turn:i%2?7:-9,tilt:i*47}));
 // All pose pictures show the hand with its wrist towards the body. w: width; ring: where the wrist ring sits from the middle of the picture.
 const POSES={sakin:{w:.262,ring:[.0867,.0285]},uzan:{w:.261,ring:[.101,.027]},yumruk:{w:.2135,ring:[.061,.029]},
  // drawn upright; turn lays it down like the others, twist is the slope of its wrist after that
  sikla:{w:.152,ring:[.061,.0685],turn:-54,twist:36},
  // the joined palms, one picture for each side; their wrists point down and outwards
  avuc:{w:.1237,ring:[-.0186,.102],twist:-45,sides:['el-avuc-sol','el-avuc-sag']},
  // on the hip: drawn for the right side, wrist up and out
  bel:{w:.183,ring:[-.0526,-.0594],twist:50,drawn:1},
  // the reaching hand turned over: an open palm that lifts
  kaldir:{w:.261,ring:[.101,-.027],picture:'el-uzan',over:true}};
 const hands=[-1,1].map(side=>{
  const left=side<0,ring=end=>add('halka',.112,{z:end==='far'?5:7,cls:'ring '+end}),behind=ring('far'),pictures=Object.fromEntries(Object.entries(POSES).map(([name,pose])=>{
   const own=name==='sakin',el=add(own?(left?'el-sol-sakin':'el-sag-sakin'):pose.sides?pose.sides[left?0:1]:pose.picture||'el-'+name,pose.w,{z:6,cls:'hand'});el.hidden=!own;return[name,{...pose,el,flip:!own&&!pose.sides&&(pose.drawn===1?left:!left)}];}));
  return{side,x:left?.2258:.7946,y:.649,pictures,behind,before:ring('near'),pose:'sakin',goal:{dx:0,dy:0,angle:0},now:{dx:0,dy:0,angle:0},tremble:0,speed:7,at:left?0:1.9};});
 const handOf=side=>hands[side<0?0:1];
 let spin=0,power=1,still=()=>false,last=performance.now();
 // measured once per change of size: asking while parts are being moved makes the page lay itself out again for every part
 let unit=figure.clientWidth;new ResizeObserver(()=>{unit=figure.clientWidth;}).observe(figure);
 const put=(el,x,y,angle=0,scale='1')=>{el.style.transform=`translate(-50%,-50%) translate(${(x*unit).toFixed(2)}px,${(y*unit).toFixed(2)}px) rotate(${angle.toFixed(2)}deg) scale(${scale})`;};
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000),t=still()?0:now/1000;last=now;power=window.OrinFigure?window.OrinFigure.power():1;if(!still())spin+=dt*(.35+.65*power**2);
  const lift=Math.sin(t*.6)*.004;
  for(const a of arcs){const k=(Math.sin(t*a.pace+a.at)*a.sway*(.6+.4*power))*Math.PI/180,dx=a.x-SUN.x,dy=a.y-SUN.y;put(a.el,SUN.x+dx*Math.cos(k)-dy*Math.sin(k),SUN.y+dx*Math.sin(k)+dy*Math.cos(k)+lift+Math.sin(t*.8+a.at)*.003,k*180/Math.PI);}
  for(const s of shards){const a=s.at+spin*s.speed,near=Math.sin(a),x=SUN.x+Math.cos(a)*s.rx,y=SUN.y-.012+near*s.ry+s.high-Math.cos(a)*.022;if(s.near!==near>0){s.near=near>0;s.el.style.zIndex=s.near?4:1;s.el.style.filter=s.near?'':'brightness(.72)';}put(s.el,x,y+lift,s.tilt+spin*s.turn,(1+near*.2).toFixed(3));}
  for(const h of hands){
   const k=1-Math.exp(-dt*h.speed);for(const key of ['dx','dy','angle'])h.now[key]+=(h.goal[key]-h.now[key])*k;
   const calm=h.pose==='sakin'?1:.25,shake=h.tremble,x=h.x+h.now.dx+Math.sin(t*.43+h.at)*.003*h.side*calm+(Math.random()-.5)*.006*shake,y=h.y+h.now.dy+Math.sin(t*.75+h.at)*.0075*calm+(Math.random()-.5)*.006*shake,angle=h.now.angle+Math.sin(t*.52+h.at)*1.7*calm+(Math.random()-.5)*1.6*shake;
   const p=h.pictures[h.pose];put(p.el,x,y,angle-h.side*(p.turn||0),`${p.flip?-1:1},${p.over?-1:1}`);
   // the ring stays on the wrist when the hand turns
   const a=angle*Math.PI/180,rx=p.ring[0]*-h.side,ry=p.ring[1],flip=h.side>0?'-.62,1':'.62,1',wobble=angle*.7-h.side*(p.twist||0)+Math.sin(t*.7+h.at)*4,X=x+rx*Math.cos(a)-ry*Math.sin(a),Y=y+rx*Math.sin(a)+ry*Math.cos(a)+Math.sin(t*.9+h.at)*.002;put(h.behind,X,Y,wobble,flip);put(h.before,X,Y,wobble,flip);
  }
  OrinClock.frame(frame);
 }
 OrinClock.frame(frame);
 window.OrinParts=Object.freeze({
  setStill:test=>{still=test;},
  /** Shows another picture for a hand; side -1 left, 1 right. */
  pose(side,name){const h=handOf(side);if(h.pose===name)return;h.pictures[h.pose].el.hidden=true;h.pose=name;h.pictures[name].el.hidden=false;},
  /** Moves a hand away from its resting place; shares of the figure and degrees. */
  reach(side,goal,speed=7){const h=handOf(side);h.goal={dx:0,dy:0,angle:0,...goal};h.speed=speed;},
  tremble(side,amount){handOf(side).tremble=amount;},
  /** Middle of a resting hand in window pixels. */
  handAt(side){const h=handOf(side),r=figure.getBoundingClientRect();return{x:r.left+h.x*r.width,y:r.top+h.y*r.height,unit:r.width};}
 });
})();
