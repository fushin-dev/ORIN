'use strict';
// Draws the turning threads of the black hole and of the planet's ring on the graphics card. The ordinary canvas prepares every
// thin curved line on the processor; hundreds of them kept a whole core busy. Here each thread is one instance of the same strip.
// A thread: {rx,ry,off,colour:[r,g,b],alpha,width,delay,lasts,push}; radii in units of the body, width in pixels.
(()=>{
 const STEPS=56,FLOATS=12;
 const LINE_V=`#version 300 es
precision highp float;
in vec2 corner;in vec4 shape;in vec4 paint;in vec4 birth;in vec2 turn;
uniform vec2 size,tilt,cut;uniform float unit,dpr,made;out vec4 tint;out float off,half_,side;
void main(){
 float k=made>=1.?1.:clamp((made-birth.x)/birth.y,0.,1.);k=k*k*(3.-2.*k);
 float a=turn.x+turn.y*corner.x,c=cos(a),s=sin(a);vec2 r=shape.xy*unit*(1.+(1.-k)*birth.z);
 vec2 p=vec2(c*r.x,s*r.y)+shape.z*unit,d=vec2(-s*r.x,c*r.y);vec2 n=normalize(vec2(-d.y,d.x)+1e-6);
 half_=shape.w*.5*dpr;off=corner.y*(half_+1.);p=p*dpr+n*off;side=cut.x==0.?1.:cut.x*(p.y-cut.y*unit*dpr);
 p=vec2(p.x*tilt.x-p.y*tilt.y,p.x*tilt.y+p.y*tilt.x)+size*.5;gl_Position=k<=0.?vec4(2.,2.,0.,1.):vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);tint=vec4(paint.rgb,paint.a*k);
}`,LINE_F=`#version 300 es
precision highp float;in vec4 tint;in float off,half_,side;out vec4 colour;
void main(){float a=tint.a*clamp(half_+.5-abs(off),0.,1.)*(half_<.5?2.2*half_/((half_+.5)*(half_+.5)):1.)*clamp(side+.5,0.,1.);colour=vec4(tint.rgb*a,a);}`,
 DISC_V=`#version 300 es
in vec2 corner;uniform vec2 size;uniform float reach;out vec2 at;
void main(){at=vec2(corner.x*2.-1.,corner.y)*(reach+1.);gl_Position=vec4(at/size*2.,0.,1.);}`,DISC_F=`#version 300 es
precision highp float;in vec2 at;uniform float reach,inner;uniform vec4 paint;out vec4 colour;
void main(){float d=length(at);if(inner<0.){float a=paint.a*clamp(reach+.5-d,0.,1.);colour=vec4(paint.rgb*a,a);return;}float k=clamp((d-inner)/(reach-inner),0.,1.),a=paint.a*(1.-k);colour=vec4(paint.rgb*(1.-k)*a,a);}`;

 let probe=null;
 /** Any CSS colour as three shares. */
 function rgb(css){probe||=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true});probe.clearRect(0,0,1,1);probe.fillStyle=css;probe.fillRect(0,0,1,1);const d=probe.getImageData(0,0,1,1).data;return[d[0]/255,d[1]/255,d[2]/255];}

 /** null when this machine cannot do it; the caller then draws in the ordinary way. */
 function open(canvas){
  // kept after showing, because scenes take pictures of these canvases
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});if(!gl)return null;
  let line,disc,strip,sets=new Map();
  function program(v,f,names){
   const p=gl.createProgram();for(const [type,text]of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(p,s);}
   ['corner','shape','paint','birth','turn'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('threads: '+gl.getProgramInfoLog(p));
   return{p,at:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))};
  }
  function build(){
   sets=new Map();line=program(LINE_V,LINE_F,['size','tilt','cut','unit','dpr','made']);disc=program(DISC_V,DISC_F,['size','reach','inner','paint']);
   const corners=new Float32Array((STEPS+1)*4);for(let i=0;i<=STEPS;i++)corners.set([i/STEPS,-1,i/STEPS,1],i*4);strip=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.bufferData(gl.ARRAY_BUFFER,corners,gl.STATIC_DRAW);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  function setOf(list){
   let set=sets.get(list);if(set)return set;const data=new Float32Array(list.length*FLOATS);
   list.forEach((t,i)=>data.set([t.rx,t.ry,t.off||0,t.width,...t.colour,t.alpha,t.delay||0,t.lasts||1,t.push||0,0],i*FLOATS));
   set={vao:gl.createVertexArray(),still:gl.createBuffer(),turning:gl.createBuffer(),turns:new Float32Array(list.length*2),n:list.length};gl.bindVertexArray(set.vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,set.still);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,FLOATS*4,i*16);gl.vertexAttribDivisor(i+1,1);}
   gl.bindBuffer(gl.ARRAY_BUFFER,set.turning);gl.bufferData(gl.ARRAY_BUFFER,set.turns.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(4,1);
   sets.set(list,set);return set;
  }
  try{build();}catch(error){reportError(error);return null;}
  let lost=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});canvas.addEventListener('webglcontextrestored',()=>{lost=false;build();});
  return{
   clear(){if(lost)return;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);},
   /** half: 1 only what lies below the line `at` (in units), -1 only above it, 0 all. The angles are reckoned here, because the card's numbers are too coarse after hours. */
   threads(list,seconds,{unit,dpr,tilt,made=1,half=0,at=0}){
    if(lost||!list.length)return;const set=setOf(list);list.forEach((t,i)=>{set.turns[i*2]=(t.at+seconds*t.speed)%6.283185307;set.turns[i*2+1]=t.long;});
    gl.bindBuffer(gl.ARRAY_BUFFER,set.turning);gl.bufferSubData(gl.ARRAY_BUFFER,0,set.turns);gl.useProgram(line.p);const u=line.at,a=tilt*Math.PI/180;
    gl.uniform2f(u.size,canvas.width,canvas.height);gl.uniform2f(u.tilt,Math.cos(a),Math.sin(a));gl.uniform2f(u.cut,half,at);gl.uniform1f(u.unit,unit);gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.made,made);
    gl.bindVertexArray(set.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(STEPS+1)*2,set.n);gl.bindVertexArray(null);
   },
   /** A disc in the middle, in real pixels; with inner it fades from there to its edge. */
   disc(reach,colour,alpha,inner=-1){
    if(lost||reach<=0)return;gl.useProgram(disc.p);gl.uniform2f(disc.at.size,canvas.width,canvas.height);gl.uniform1f(disc.at.reach,reach);gl.uniform1f(disc.at.inner,inner);gl.uniform4f(disc.at.paint,...colour,alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,(STEPS+1)*2);gl.disableVertexAttribArray(0);
   },
   /** A list whose colours changed is a new list; the old one is given back. */
   forget(list){const set=sets.get(list);if(!set||lost)return;gl.deleteBuffer(set.still);gl.deleteBuffer(set.turning);gl.deleteVertexArray(set.vao);sets.delete(list);}
  };
 }
 window.OrinThreads=Object.freeze({open,rgb});
})();
