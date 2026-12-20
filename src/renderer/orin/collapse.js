'use strict';
// The death of the black hole. It is alone on the screen, and every stage of it is made of threads: it comes forward, goes mad, comes undone,
// falls into itself, bursts in three waves; what is left of it turns to gold, flows into ORIN's own eclipse and lights it again.
// Each thread is a ribbon that the graphics card bends by one rule of motion, so that thousands of them cost nothing here.
(()=>{
 const anchor=document.getElementById('papers'),FIGURE=window.OrinFigure;if(!anchor||!FIGURE)return;
 const canvas=document.createElement('canvas');canvas.className='rift';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');anchor.after(canvas);
 /** Seconds of every stage. mad, undone, fall, still, burst, gather; home: his ring burns; end: all is still and space may tear. */
 const T={front:5,mad:5,undone:11.5,fall:18.5,still:23.2,burst:24.2,ring:25.6,spiral:27.5,gather:30.6,home:34.4,end:39.4};
 // for an instant without colour, turned over, or white; never more than three within a second
 const FLASHES=[[8.3,.09,'plain'],[10.4,.08,'over'],[11.5,.10,'plain'],[15.2,.08,'over'],[19.4,.09,'plain'],[21.7,.08,'over'],[24.2,.10,'over'],[24.46,.12,'plain'],[25.6,.09,'over'],[27.5,.11,'plain'],[29.2,.08,'over']];
 const LOOKS={plain:'grayscale(1) contrast(1.9) brightness(1.15)',over:'invert(1)'};
 const STEPS=34,TILT=-17*Math.PI/180,TONES=['#b79cf2','#8f6fe0','#d79ae6','#6fa9ee','#e9dcff','#c765c9','#4b62cf'],HOT=['#fff6cf','#ffd46e','#ff9b2e'];
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=k=>{k=clamp(k);return k*k*(3-2*k);};
 const n=v=>Number(v).toFixed(3);
 const LINE_VERTEX=`#version 300 es
precision highp float;
in vec2 corner;in vec4 a;in vec4 paint;in vec4 s;in vec2 kind;in float width;
uniform vec2 size,centre,sun;uniform float R,ring,t,turn,speed,dpr,pass;out vec4 tint;out float off,half_,cut;
float ease(float k){k=clamp(k,0.,1.);return k*k*(3.-2.*k);}
vec2 lean(vec2 p){float c=cos(${n(TILT)}),q=sin(${n(TILT)});return vec2(p.x*c-p.y*q,p.x*q+p.y*c);}
/* Where this thread is at the moment w, in pixels. back: how far behind its head, as an angle, while it still belongs to the disc. */
vec2 path(float w,float back,out float seen,out float front){
 seen=1.;front=0.;
 if(kind.x<1.5){
  bool rim=kind.x>.5;float squeeze=ease((w-${n(T.mad)})/5.),r=rim?a.x:1.15+(a.x-1.15)*mix(1.,.52,squeeze),flat_=a.z;
  float omega=rim?.22+.2*s.y:.5/pow(a.x,1.5),angle=a.y+omega*(turn-speed*(t-w))+back;
  // the outermost let go first; they do not fall apart, they are whipped away
  float free=rim?15.6+s.y*2.2:${n(T.undone)}+(1.-(a.x-1.2)/2.3)*4.2+s.y*1.5,q=max(0.,w-free),go=1.-exp(-q*.62);
  r+=go*(.7+6.2*s.z*s.z+1.3*s.w);angle+=go*(1.5*s.w-.35);flat_=mix(flat_,mix(.34,1.,s.x),go);r*=1.+go*.13*sin(w*(1.7+s.x)+s.y*20.+angle*2.);
  // then all of them fall: slowly, and at last faster than anything
  float k=clamp((w-${n(T.fall)}-s.w*1.1)/(${n(T.still-T.fall)}-1.25),0.,1.);k=k*k*(1.6*k*k+.4*(1.-k*k*k)+(1.-1.6)*k*k*k*k);k=clamp(k,0.,1.);
  r*=1.-k;angle+=k*k*8.5;flat_=mix(flat_,.86,k);seen=1.-smoothstep(.985,1.,k);if(w>${n(T.still)})seen=0.;
  vec2 p=vec2(cos(angle)*r,sin(angle)*r*flat_);front=go>.12?-9.:p.y;return centre+lean(p)*R;
 }
 // ---- the burst
 float wave=kind.y,born=wave<.5?${n(T.burst)}+s.y*.16:wave<1.5?${n(T.ring)}+s.y*.14:${n(T.spiral)}+s.y*.9,q=w-born;seen=step(0.,q);q=max(0.,q);vec2 p;float angle=a.y;
 if(wave<.5){float r=a.x*(1.-exp(-q*.95))+.16*a.x*q;angle+=(s.z-.5)*1.1*(1.-exp(-q*.45));p=vec2(cos(angle),sin(angle))*r*a.z;}
 else if(wave<1.5){float r=(1.-exp(-q*.72))*8.6*(.90+.16*s.z)+.35*q;angle+=q*(.16+.12*s.w);p=lean(vec2(cos(angle)*r,sin(angle)*r*(.27+.02*s.x)))+vec2(0.,(s.x-.5)*.5*ease((q-2.)/3.));}
 else{float r=a.x*(1.-exp(-q*.42))*.9;angle+=3.1*(1.-exp(-q*.5))+.12*q;p=vec2(cos(angle),sin(angle))*r*mix(.55,1.,s.x);}
 seen*=exp(-max(0.,q-1.1)*(.16+.42*s.w));vec2 at=centre+p*R;
 // a few do not die: they curl towards his eclipse and become its ring
 if(s.x<.26&&abs(wave-1.)>.5){float g=ease((w-${n(T.gather)}-s.y*1.7)/(2.+s.w));vec2 d=at-sun;float far=length(d),angle=atan(d.y,d.x)+g*g*(3.2+2.*s.z)+max(0.,w-${n(T.gather+1)})*g*1.3;far=mix(far,ring*(1.+.10*(s.z-.5)),g);at=sun+vec2(cos(angle),sin(angle))*far;seen=max(seen,g*.8)*(1.-ease((w-${n(T.home+.5)})/1.6));}
 return at;
}
void main(){
 float u=corner.x,seen,front,_s,_f,bound=kind.x<1.5?1.:0.,loose=0.;
 if(bound>.5){bool rim=kind.x>.5;float free=rim?15.6+s.y*2.2:${n(T.undone)}+(1.-(a.x-1.2)/2.3)*4.2+s.y*1.5;loose=1.-exp(-max(0.,t-free)*.62);}
 // bound, a thread is a piece of its orbit; loose, it is the way its head has just come
 float tail=bound>.5?.75*loose+.55*ease((t-${n(T.fall)})/3.):(kind.y>.5&&kind.y<1.5?.55:.34+.5*s.w),arc=a.w*(1.-loose*.82),e=.012;
 vec2 p=path(t-u*tail,u*arc,seen,front),b=path(t-(u-e)*tail,(u-e)*arc,_s,_f),c=path(t-(u+e)*tail,(u+e)*arc,_s,_f),d=b-c;vec2 side=normalize(vec2(-d.y,d.x)+1e-5);
 half_=.5*dpr*width;off=corner.y*(half_+1.);p=p*dpr+side*off;
 float heat=ease((t-${n(T.mad)})/6.)*(1.-ease((t-${n(T.burst+4.)})/5.));vec3 tone=mix(paint.rgb,vec3(1.,.93,.80),heat*(kind.x<1.5?.62*s.z:.35*s.z));if(kind.x>1.5&&s.x<.26)tone=mix(tone,vec3(1.,.78,.40),ease((t-${n(T.gather+.2)})/2.2));
 float alpha=paint.a*seen;alpha*=mix(1.,pow(1.-u,.8),bound>.5?loose:1.);
 cut=pass>.5?(front-.06)*R*dpr:1.;tint=vec4(tone,alpha);gl_Position=vec4(p.x/(size.x*dpr)*2.-1.,1.-p.y/(size.y*dpr)*2.,0.,1.);
}`;
 const FRAGMENT=`#version 300 es
precision highp float;in vec4 tint;in float off,half_,cut;uniform float add;out vec4 colour;
void main(){float a=tint.a*clamp(half_+.5-abs(off),0.,1.)*(half_<.5?2.2*half_/((half_+.5)*(half_+.5)):1.)*clamp(cut+.5,0.,1.);colour=vec4(tint.rgb*a,a*(1.-add));}`;
 const DISC_VERTEX=`#version 300 es
in vec2 corner;uniform vec2 size,centre;uniform float reach;out vec2 at;void main(){at=vec2(corner.x*2.-1.,corner.y)*(reach+1.);vec2 p=centre+at;gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);}`;
 const DISC_FRAGMENT=`#version 300 es
precision highp float;in vec2 at;uniform float reach,hard,add;uniform vec4 paint;out vec4 colour;
void main(){float d=length(at),k=hard>.5?clamp(reach+.5-d,0.,1.):pow(clamp(1.-d/reach,0.,1.),2.2);float a=paint.a*k;colour=vec4(paint.rgb*a,a*(1.-add));}`;

 let gl=null,line,disc,strip,vao,count=0,stop=null;
 const rgb=css=>window.OrinThreads.rgb(css);
 function program(v,f){
  const p=gl.createProgram();for(const [type,text]of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('collapse: '+gl.getShaderInfoLog(s));gl.attachShader(p,s);}
  ['corner','a','paint','s','kind','width'].forEach((name,i)=>gl.bindAttribLocation(p,i,name));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('collapse: '+gl.getProgramInfoLog(p));
  return{p,at:new Proxy({},{get:(o,name)=>name in o?o[name]:o[name]=gl.getUniformLocation(p,name)})};
 }
 /** [radius or reach, angle, flatness, length as an angle], colour, four chances, kind and wave, width. */
 function threads(){
  const rows=[],R=Math.random,add=(a,tone,alpha,kind,width,s=[R(),R(),R(),R()])=>rows.push([...a,...rgb(tone),alpha,...s,...kind,width]),violet=()=>TONES[R()*TONES.length|0],warm=share=>R()<share?HOT[R()*3|0]:violet();
  for(let i=0;i<1000;i++)add([1.2+R()**1.6*2.3,R()*6.283,.27+R()*.05,.7+R()*3.4],violet(),.22+R()*.6,[0,0],.5+R()*1.4);
  for(let i=0;i<120;i++)add([1.03+R()**2*.34,R()*6.283,1,2+R()*4],violet(),.25+R()*.6,[1,0],.5+R()*1.4);
  for(let i=0;i<3000;i++){const z=R()*2-1;add([3+R()**.7*9.5,R()*6.283,Math.sqrt(1-z*z*.86),0],warm(.16),.35+R()*.65,[2,0],.5+R()*1.7);}
  for(let i=0;i<1100;i++)add([0,R()*6.283,1,0],warm(.4),.35+R()*.65,[2,1],.5+R()*1.9);
  for(let i=0;i<1500;i++)add([1+R()**.8*11,R()*6.283,1,0],warm(.1),.2+R()*.55,[2,2],.4+R()*1.3);
  return rows;
 }
 function build(){
  gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});if(!gl)return false;line=program(LINE_VERTEX,FRAGMENT);disc=program(DISC_VERTEX,DISC_FRAGMENT);
  const corners=new Float32Array((STEPS+1)*4);for(let i=0;i<=STEPS;i++)corners.set([i/STEPS,-1,i/STEPS,1],i*4);strip=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.bufferData(gl.ARRAY_BUFFER,corners,gl.STATIC_DRAW);
  const rows=threads(),data=new Float32Array(rows.flat()),buffer=gl.createBuffer();count=rows.length;vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);let from=0;[4,4,4,2,1].forEach((size,i)=>{gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,size,gl.FLOAT,false,60,from*4);gl.vertexAttribDivisor(i+1,1);from+=size;});gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);return true;
 }
 /** Made while he still asks, so that nothing waits later. */
 function prepare(){if(gl||!window.OrinThreads)return!!gl;try{return build();}catch(error){reportError(error);gl=null;return false;}}

 function spot(x,y,r,tone,alpha,{hard=0,add=1,dpr=1}={}){
  if(alpha<=.002||r<=0)return;gl.useProgram(disc.p);const u=disc.at;gl.uniform2f(u.size,canvas.width,canvas.height);gl.uniform2f(u.centre,x*dpr,y*dpr);gl.uniform1f(u.reach,r*dpr);gl.uniform1f(u.hard,hard);gl.uniform1f(u.add,add);gl.uniform4f(u.paint,...tone,alpha);
  gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,(STEPS+1)*2);
 }
 /** His eclipse, in window pixels. */
 const eclipse=()=>{const r=document.getElementById('orin').getBoundingClientRect(),{x,y,r:size}=FIGURE.SUN;return{x:r.left+r.width*x,y:r.top+r.height*y,r:r.width*size*1.02};};
 let sun={x:0,y:0,r:1};
 const VIOLET=[.48,.31,.82],GOLD=[1,.66,.26],WHITE=[1,.98,.93];
 function draw(t,from,turn,speed){
  const W=innerWidth,H=innerHeight,dpr=Math.min(1.5,devicePixelRatio||1),w=Math.round(W*dpr),h=Math.round(H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const near=smooth(t/(T.front-.3)),x=from.x+(W*.5-from.x)*near,y=from.y+(H*.47-from.y)*near,big=H*.168*(1+.04*Math.sin(t*.7)*near),R=from.r+(big-from.r)*near,dark=.95*smooth(t/3.2)*(1-smooth((t-T.gather-2.2)/3.6)),o={dpr};
  gl.viewport(0,0,w,h);gl.clearColor(.007*dark,.008*dark,.034*dark,dark);gl.clear(gl.COLOR_BUFFER_BIT);
  const mad=smooth((t-T.mad)/6),falling=smooth((t-T.fall)/(T.still-T.fall)),after=t-T.burst;
  if(t<T.still){spot(x,y,R*3.4,VIOLET,.30+.34*mad,o);spot(x,y,R*(2+.15*Math.sin(t*17)*mad),GOLD,.30*mad*(1-falling),o);}
  else if(after>0){spot(x,y,R*(2+9*(1-Math.exp(-after*1.4))),VIOLET,.75*Math.exp(-after*.42),o);spot(x,y,R*(1.2+4.5*(1-Math.exp(-after*3))),WHITE,1.15*Math.exp(-after*1.15),o);const ring=t-T.ring;if(ring>0)spot(x,y,R*5,GOLD,.5*Math.exp(-ring*1.3),o);}
  const strands=(pass,add)=>{gl.useProgram(line.p);const u=line.at;gl.uniform2f(u.size,W,H);gl.uniform2f(u.centre,x,y);gl.uniform2f(u.sun,sun.x,sun.y);gl.uniform1f(u.ring,sun.r);for(const [name,v]of Object.entries({R,t,turn,speed,dpr,pass,add}))gl.uniform1f(u[name],v);gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(STEPS+1)*2,pass?1000:count);gl.bindVertexArray(null);};
  strands(0,t<T.burst?.25*mad:.62);
  // the sphere: it trembles, then it shrinks to a point that is white at the very last
  if(t<T.still+.02){const core=R*(1-smooth((t-T.fall-1.2)/(T.still-T.fall-1.6))**1.4);spot(x,y,core*(1+.012*Math.sin(t*41)*mad),[0,0,0],1,{hard:1,add:0,dpr});if(t<T.undone+5)strands(1,.25*mad);}
  const point=smooth((t-T.still+1.4)/1.4)*(after<0?1:Math.max(0,1-after*9));if(point>0){const pulse=1+.35*Math.sin(Math.max(0,t-T.still)*13);spot(x,y,R*.62*pulse,[.8,.7,1],.5*point,o);spot(x,y,R*.15*pulse,WHITE,1.6*point,o);}
  if(after>0&&after<.5)spot(x,y,W,WHITE,1.5*Math.exp(-after*9),o);
  const flash=FLASHES.find(([at,long])=>t>=at&&t<at+long);canvas.style.filter=flash?LOOKS[flash[2]]:'';
  const quake=(mad*(1-smooth((t-T.undone-2)/3))*.0016+falling*(t<T.still?.004:0)+(after>0?.016*Math.exp(-after*1.7):0)+(t>T.ring?.008*Math.exp(-(t-T.ring)*3):0))*H;canvas.style.translate=`${((Math.random()-.5)*2*quake).toFixed(1)}px ${((Math.random()-.5)*2*quake).toFixed(1)}px`;
 }
 /**
  * Plays the whole act. from: where the hole is now; off(): has the scene been left; at: [[second, act], ...]; each: called every frame.
  * Resolves true when it came to its end.
  */
 function play({from,off,at=[],each=()=>{}}){
  if(!prepare())return Promise.resolve(false);halt();const plan=[...at].sort((a,b)=>a[0]-b[0]),began=performance.now();let next=0,last=0,turn=0;sun=eclipse();canvas.hidden=false;canvas.style.opacity=0;
  return new Promise(resolve=>{
   const finish=whole=>{stop=null;canvas.hidden=true;canvas.style.cssText='';resolve(whole);};stop=()=>finish(false);const mine=stop;
   const frame=()=>{
    if(stop!==mine)return;if(off())return finish(false);const t=(performance.now()-began)/1000,speed=1+10*smooth((t-T.mad)/6)*(1-.55*smooth((t-T.undone)/4));turn+=speed*Math.min(.05,t-last);last=t;
    while(next<plan.length&&plan[next][0]<=t)plan[next++][1]();canvas.style.opacity=smooth(t/.5);draw(t,from,turn,speed);each(t);if(t>=T.end)return finish(true);OrinClock.frame(frame);
   };
   OrinClock.frame(frame);
  });
 }
 function halt(){stop?.();}
 window.OrinCollapse=Object.freeze({T,FLASHES,prepare,play,halt});
})();
