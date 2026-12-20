'use strict';
// Space as a liquid, drawn on the graphics card. Nothing here has an outline: the picture of the sky itself is bent, pulled and swallowed
// where it is torn, it ripples like water after every blow, and behind each torn sheet another, darker one is seen.
// Inside the innermost sheet this canvas is empty; what is drawn below it shows there.
(()=>{
 const SHEETS=5;
 // the same curves in the shader and here, because threads must not enter the opening. x: 0..1 across the window, heights in shares of it
 const CURVE=`
float middle(float x){return mix(.60,.34,x)+.011*sin(x*8.3+1.2)+.006*sin(x*19.7+.4);}
float bow(float x){return pow(max(0.,sin(3.14159265*clamp(x,0.,1.))),1.35);}
float lip(float x,float s,float i,float t){return .0085*sin(x*11.+t*.9+i*1.7+s*2.1)+.0052*sin(x*23.-t*1.35+i*2.9+s)+.0028*sin(x*51.+t*2.2+i*.8+s*3.3)+.0014*sin(x*97.-t*3.1+i*1.3);}`;
 const middle=x=>.60+(.34-.60)*x+.011*Math.sin(x*8.3+1.2)+.006*Math.sin(x*19.7+.4),bow=x=>Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,x))))**1.35;
 const lip=(x,s,i,t)=>.0085*Math.sin(x*11+t*.9+i*1.7+s*2.1)+.0052*Math.sin(x*23-t*1.35+i*2.9+s)+.0028*Math.sin(x*51+t*2.2+i*.8+s*3.3)+.0014*Math.sin(x*97-t*3.1+i*1.3);
 /** Distance of an edge from the middle line, share of the height. side: -1 above, 1 below. */
 const gap=(x,side,i,open,t)=>{const b=bow(x);return Math.max(0,b*open+Math.sqrt(b)*Math.min(1,open/.05)*lip(x,side,i,t));};
 const VERTEX=`#version 300 es
in vec2 corner;out vec2 uv;void main(){uv=vec2(corner.x*.5+.5,.5-corner.y*.5);gl_Position=vec4(corner,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 uv;out vec4 colour;
uniform sampler2D sky;uniform vec2 size;uniform float t,open[${SHEETS}],warm,dim,back,quiet,line,plain;uniform vec2 sun;uniform vec2 blow[${SHEETS}];
${CURVE}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
float gap(float x,float s,int i){float b=bow(x),o=open[i];return max(0.,b*o+sqrt(b)*min(1.,o/.05)*lip(x,s,float(i),t));}
vec3 look(vec2 p){return texture(sky,clamp(p,vec2(.001),vec2(.999))).rgb;}
/* One sheet of space seen at this place. d: distance from its torn edge, share of the height; away: how far its edge has been pushed. */
vec3 sheet(int i,float d,float side,float away,vec2 ripple,float flare){
 float aspect=size.x/size.y,fi=float(i),near=exp(-d/.075),close=exp(-d/.028);
 // the sky gives way like cloth: at the edge it is the place of the cut, far from it nothing has moved
 float from=d+away*(1.-exp(-d/max(.02,away*1.5)));
 // it behaves like a liquid: slow folds that run along the edge and into it
 vec2 q=vec2(uv.x*aspect*5.,d*13.-t*.55);vec2 fold=vec2(cloud(q+vec2(0.,t*.22)),cloud(q+vec2(5.2,1.3)-vec2(t*.18,0.)))-.5;
 float wave=sin(d*95.-t*4.2+cloud(vec2(uv.x*aspect*4.,t*.3))*5.)*.5;
 vec2 p=vec2(uv.x,middle(uv.x)+side*from)+vec2(fold.x/aspect*.085,side*(fold.y*.075+wave*.010))*near+ripple;
 p=(p-vec2(.5,.47))/(1.+.035*fi)+vec2(.5,.47)-vec2(.006,.005)*fi;
 // light is split where it is bent most
 vec2 split=(vec2(fold.x*.016,side*.0065)*near+ripple*.22)*(1.-plain);vec3 c=vec3(look(p+split).r,look(p).g,look(p-split).b);
 // swallowed: long streaks, then nothing
 float pull=cloud(vec2(uv.x*aspect*26.,d*7.-t*.4)),bite=smoothstep(.0,(i==0?.024:.010)+(i==0?.022:.010)*pull,d+.004*(pull-.5));
 c*=mix(1.,bite,min(1.,away/.02));
 // wet light on the folds, cold at first, golden once something burns inside
 float shine=pow(max(0.,fold.y+wave*.35+.18),2.)*near*bite;c+=shine*mix(vec3(.10,.16,.42),vec3(1.1,.62,.22),warm)*min(1.,away/.03)*(1.-.6*plain);
 // each lip of the deeper sheets catches a little cold light, or they would be one darkness
 if(i>0)c+=mix(vec3(.16,.26,.66),vec3(.9,.5,.16),warm)*exp(-pow((d-.010)/.009,2.))*(.34+.5*pull)*(1.-.5*plain);
 c+=vec3(1.,.56,.17)*warm*(close*.34+near*.15)*(.55+.45*pull)*(.5+.16*fi);
 c+=vec3(1.,.78,.42)*flare*(close*1.1+near*.35)*(.6+.7*pull);
 return c;
}
void main(){
 float side=uv.y<middle(uv.x)?-1.:1.,off=abs(uv.y-middle(uv.x)),aspect=size.x/size.y;vec2 ripple=vec2(0.);float turned=0.,wrong=0.;
 // after every blow a ring runs outwards through all of space; the strongest blows turn all colours over for an instant
 vec2 from=vec2((uv.x-sun.x)*aspect,(uv.y-sun.y)*1.5);float far=length(from);
 for(int i=0;i<${SHEETS};i++){float age=blow[i].x;if(age<0.||age>2.2)continue;if(age<.085&&blow[i].y>.8)wrong=1.;float ring=far-age*.95,band=exp(-ring*ring*260.)*blow[i].y*exp(-age*1.5);ripple+=normalize(from+1e-5)*vec2(1./aspect,1.)*sin(ring*46.)*band*.05;turned=max(turned,exp(-ring*ring*1500.)*blow[i].y*exp(-age*2.4));}
 // light that runs along each edge from behind him when it opens
 vec3 c=vec3(0.);float alpha=1.;bool found=false;float above=1.;
 for(int i=0;i<${SHEETS};i++){
  float g=gap(uv.x,side,i),d=off-g;
  if(d>=0.){
   float age=blow[i].x,run=0.;if(age>=0.&&age<1.3){float head=.56*(1.-pow(1.-age/1.3,2.2)),x=abs(uv.x-sun.x);run=exp(-pow((x-head)/.055,2.))*pow(1.-age/1.3,1.1);}
   c=sheet(i,d,side,g,ripple,run);if(i>0){float depth=float(i);c*=mix(.80,.40,(depth-1.)/3.);c*=.25+.75*smoothstep(0.,.030,above);}found=true;break;
  }
  above=-d;
 }
 if(!found){alpha=1.-smoothstep(0.,.075,above);colour=vec4(0.,0.,0.,alpha);}
 else{c+=turned*vec3(.05,.10,.30)*(1.-plain);if(wrong>0.)c=mix(c,(vec3(1.)-c)*.82,wrong*(1.-plain));colour=vec4(c*(1.-dim),1.);}
 // the first crack: a hot thread of light, gone as soon as space opens
 if(line>0.){float y=abs(uv.y-middle(uv.x)-.004*(cloud(vec2(uv.x*60.,3.))-.5)*2.),on=smoothstep(line+.002,line-.002,uv.x)*quiet,tip=exp(-pow((uv.x-line)*aspect/.05,2.))*step(line,.999);vec3 hot=vec3(1.,.93,.78)*exp(-y/.0016)+vec3(1.,.66,.26)*exp(-y/.012)*.55;hot=hot*on+vec3(1.,.8,.5)*tip*exp(-y/.05)*quiet;colour.rgb+=hot;colour.a=max(colour.a,min(1.,hot.r));}
 // in the end all light goes back into him
 if(back>0.){vec2 m=vec2((uv.x-.5)*aspect,uv.y-.36);float r=1.5*pow(1.-back,1.35),shade=max(smoothstep(r*.35,max(.001,r),length(m)),smoothstep(.55,1.,back));colour=mix(colour,vec4(0.,0.,0.,1.),shade);}
}`;
 function open(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return null;
  let at,textures={};
  function build(){
   const p=gl.createProgram();for(const [type,text]of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('rift: '+gl.getShaderInfoLog(s));gl.attachShader(p,s);}
   gl.bindAttribLocation(p,0,'corner');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('rift: '+gl.getProgramInfoLog(p));gl.useProgram(p);
   at=new Proxy({},{get:(o,n)=>o[n]??(o[n]=gl.getUniformLocation(p,n))});const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);textures={};
  }
  try{build();}catch(error){reportError(error);return null;}
  let lost=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;});canvas.addEventListener('webglcontextrestored',()=>{lost=false;build();});
  return{
   /** A picture of the sky; name: colour or plain. */
   sky(name,picture){if(lost)return;const made=textures[name]||(textures[name]=gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,made);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,picture);for(const [k,v]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);},
   draw({name,t,open:sheets,blows,warm=0,dim=0,back=0,line=0,quiet=1,sun=[.5,.47]}){
    if(lost||!textures[name])return;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,textures[name]);gl.uniform2f(at.size,canvas.width,canvas.height);gl.uniform2f(at.sun,...sun);
    for(const [n,v]of Object.entries({t,warm,dim,back,line,quiet,plain:name==='plain'?1:0}))gl.uniform1f(at[n],v);gl.uniform1fv(at.open,sheets);gl.uniform2fv(at.blow,blows.flat());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   },
   clear(){if(!lost){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}},
   forget(){for(const t of Object.values(textures))gl.deleteTexture(t);textures={};}
  };
 }
 window.OrinRiftSkin=Object.freeze({CURVE,open,middle,bow,gap,SHEETS});
})();
