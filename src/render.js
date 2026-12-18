// Triangle renderer with a low-resolution, dithered material pass and a software fallback.
const screen3=document.getElementById('world'),sky=document.getElementById('sky'),hud=document.getElementById('hud')
const ctx=hud.getContext('2d')
let gl=screen3.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'})
let fallback,program,buffer,loc={},pool=new Float32Array(9*240000),ptr=0,palette,skyCache,lights=[]
const worlds=[
 {sky:['#171c4c','#6b3f68','#f46e58','#ffb467','#ed9b89'],fog:0x9f94b7,far:0x9b627e,mid:0x684761,a:0x161731,b:0x372d54,c:0x535183,d:0xe32c4f,rail:0x41f1ff,road:0x22213d,win:0x9ee6ff},
 {sky:['#060b28','#141a5a','#422898','#d43f9e','#8d63bd'],fog:0x554589,far:0x4c397f,mid:0x2b2963,a:0x0b132c,b:0x19234b,c:0x332960,d:0xff239c,rail:0x0aeeff,road:0x171b36,win:0x32deff},
 {sky:['#1a4675','#448eaa','#89c5cb','#ffe0ae','#ffb081'],fog:0xf5b78a,far:0xce8e73,mid:0xb36f5d,a:0x60333a,b:0xa8543b,c:0xd77d4a,d:0xffad43,rail:0xffcf76,road:0x563939,win:0xffd682}]
const horizons=[
 ['#093677','#2e72c0','#84d4e1','#d9ecf0',0xa3bccc,0x2b3756,0x455278,0x8ca2ba,0x333951],
 ['#211448','#55386b','#e65176','#ffb883',0xc689a2,0x19152c,0x38263e,0x865577,0x271938],
 ['#000411','#081031','#1c2c61','#686daf',0x393f6a,0x091226,0x141b38,0x314474,0x11142a],
 ['#141876','#4365b2','#91b1f8','#e3d4ff',0x9b9dd6,0x132044,0x23315e,0x5457a4,0x222144],
 ['#170e4e','#582396','#d93893','#ffc9a3',0x97528e,0x180f30,0x281b48,0x5c3c82,0x221839],
 ['#010315','#060c35','#342474','#a22c8c',0x464181,0x060c23,0x101638,0x29204c,0x0a0f29],
 ['#074987','#1177bd','#76d4ed','#f9edbc',0x9acddc,0x1d3943,0x455b65,0x90aea9,0x18445c],
 ['#191746','#75234e','#e04b45','#ffcd89',0xbd8897,0x231f40,0x474063,0xa7666d,0x393057],
 ['#020722','#111843','#2e447c','#709ccd',0x455383,0x151736,0x37365e,0x585889,0x282645]]
function lighting(g){
 const h=horizons[g.track]
 return {...worlds[g.biome],sky:h.slice(0,4),fog:h[4],a:h[5],b:h[6],c:h[7],road:h[8],rail:theme(),win:g.day===0?0xa8e5f8:g.day===1?0xff9fae:0x4befff}
}
function initGL(){
 if(!gl){fallback=screen3.getContext('2d',{alpha:true});return}
 const vs=`attribute vec3 point;attribute vec3 color;attribute vec3 uvMat;
 uniform vec4 lens;uniform vec2 size;uniform float retro;
 varying vec3 rgb;varying vec3 data;varying float zed;
 void main(){
 float z=point.z;
 vec2 nd=vec2(point.x*lens.x,point.y*lens.y+z*lens.z);
 if(uvMat.z<4.5&&z>1.0&&retro>0.5)nd=mix(nd,floor(nd/z*size*0.5+0.5)/size*2.0*z,.56);
 gl_Position=vec4(nd,z*1.00041-1.15,z);
 rgb=color;data=uvMat;zed=z;
 }`
 const fs=`precision highp float;
 varying vec3 rgb;varying vec3 data;varying float zed;
 uniform vec4 grid;uniform float gridAlpha;uniform float scanClock;
 uniform vec2 sizeXY;uniform vec3 surge;uniform vec3 fog;uniform vec3 lamps;uniform float retro;
 float hash(vec2 p){return fract(52.982*.1*fract(dot(p,vec2(.06711,.005837))*29.1));}
 void main(){
 vec3 c=rgb;
 vec2 uv=data.xy;
 float mat=data.z;
 // The last world pass draws a two-sided 64 m lattice. Estimate pixel
 // width on the plane so receding wires fade instead of flickering.
 if(mat>6.5){
   float y=gl_FragCoord.y;
   float ribbon=pow(.5+.5*cos(y*.095-scanClock*6.),6.);
   float scan=step(.75,fract(y*.25));
   vec3 interference=mix(vec3(.12,.93,1.),vec3(.72,.32,1.),ribbon);
   gl_FragColor=vec4(mix(c*.60,interference,.28+.40*ribbon+.22*scan),1.);
   return;
 }
 if(mat>5.5){
   if(zed>520.)discard;
   vec2 edge=abs(fract(uv+.5)-.5);
   float width=.012+.000105*zed;
   float line=1.-smoothstep(0.,width,min(edge.x,edge.y));
   float junction=1.-smoothstep(.023,.063,max(edge.x,edge.y));
   float fade=1.-smoothstep(65.,520.,zed);
   gl_FragColor=vec4(mix(c,vec3(1.),junction*.6),(.025+.74*line+.2*junction)*fade*gridAlpha);
   return;
 }
 if(mat>4.5){
   vec2 off=uv-grid.xy;
   float range=length(vec3(off,grid.z));
   if(range>700.)discard;
   vec2 edge=abs(uv-64.*floor(uv/64.+.5));
   vec2 slope=off/max(1.,grid.z);
   vec2 width=.20+min(vec2(6.),sqrt(1.+slope*slope)*zed*grid.w);
   vec2 wire=clamp(1.-edge/width,0.,1.);
   float crossbar=1.-smoothstep(2.,5.,max(edge.x,edge.y));
   float line=max(wire.x,wire.y);
   float fade=1.-smoothstep(195.,700.,range);
   float opacity=(.028+.60*line+.14*crossbar+.21*line*crossbar)*fade;
   gl_FragColor=vec4(mix(c,vec3(1.),crossbar*.66),opacity*gridAlpha);
   return;
 }
 float d=hash(floor(uv*17.0))-.5;
 if(mat>.5&&mat<4.5){
    if(mat<1.5){
      vec2 tile=fract(uv*vec2(.4,.13));
      c*=.94+.12*hash(floor(uv*vec2(.4,.13)));
      if(tile.x<.018||tile.y<.009)c*=.6;
      if(tile.y>.991)c*=1.13;
    }else if(mat<2.5){
      vec2 f=fract(uv*vec2(.42,.35));
      float j=hash(floor(uv*vec2(.42,.35)));
      if(f.x<.76&&f.y<.36){
       if(j>.70)c=mix(lamps,vec3(1.,.15,.38),step(.91,j))*(.21+j*.49);
       else c*=.52;
      }
      if(fract(uv.y*.035)<.055)c*=.44;
      if(fract(uv.x*.088)<.08)c*=.69;
    }else if(mat<3.5){
      c*=.7+.43*hash(vec2(floor(uv.y*.45),81.));
      c+=vec3(.07,.02,0.)*hash(floor((uv+vec2(uv.y*.19,0.))*vec2(1.9,.7)));
    }else{
      c*=.78+.25*hash(floor(uv*vec2(5.,2.)));
      if(fract(uv.x*1.4)<.034||fract(uv.y*.9)<.023)c*=.66;
    }
    c+=d*.052;
 }
 float mist=smoothstep(115.,1590.,zed);
 c=mix(c,fog,mist);
 vec2 a=gl_FragCoord.xy/sizeXY-.5;
 float rim=dot(a,a)*2.;
 c*=1.03-rim*.19;
 c+=surge*rim*(.29+.65*step(.92,hash(floor(a*sizeXY*.34))));
 if(retro>.5){
   float n=mod(gl_FragCoord.x,2.)*.5+mod(gl_FragCoord.y,2.)*.25;
   c=floor((c+(n-.5)*.023)*48.+.5)/48.;
 }
 gl_FragColor=vec4(c,1.);
 }`
 function compile(type,source){
  let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  return s
 }
 program=gl.createProgram()
 gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let [i,name] of ['point','color','uvMat'].entries()){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)}
 for(let k of ['sizeXY','surge','lens','size','fog','lamps','retro','grid','gridAlpha','scanClock'])loc[k]=gl.getUniformLocation(program,k)
}
initGL()
screen3.addEventListener('webglcontextrestored',initGL)
screen3.addEventListener('webglcontextlost',e=>e.preventDefault())
const rgb=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]
const hex=c=>'#'+('000000'+c.toString(16)).slice(-6)
function tint(c,n){return (Math.min(255,(c>>16)*n)<<16)|(Math.min(255,(c>>8&255)*n)<<8)|Math.min(255,(c&255)*n)}
function resize(){
 const ratio=min(2,window.devicePixelRatio||1)
 W=hud.width=round(innerWidth*ratio);H=hud.height=round(innerHeight*ratio);aspect=W/H;scale=min(H/770,W/1040)*T.hud/100
 const h=round(min(H,gl?(settings.retro?min(360,640/aspect):min(1080,1920/aspect)):settings.retro?min(360,640/aspect):min(580,960/aspect)))
 screen3.width=sky.width=round(h*aspect);screen3.height=sky.height=h
 if(G){
  palette=lighting(G)
 }
}
function beginDraw(){
 ptr=0;lights.length=0
 if(gl){
  gl.viewport(0,0,screen3.width,screen3.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform1f(loc.scanClock,G.clock);gl.uniform2f(loc.sizeXY,screen3.width,screen3.height);gl.uniform3fv(loc.surge,rgb(G.hurt>0?0xff0055:theme()).map(v=>v*(G.burn*.54+G.impact+G.driftT*.4)));gl.uniform4f(loc.lens,2*cam.f*screen3.height/screen3.width,2*cam.f,1-2*cam.cy,0);gl.uniform2f(loc.size,screen3.width,screen3.height)
  gl.uniform3fv(loc.fog,rgb(palette.fog));gl.uniform3fv(loc.lamps,rgb(palette.win));gl.uniform1f(loc.retro,settings.retro?1:0)
 }else beginSoftware()
}
function vertex(a,color,u,v,mat){
 if(ptr+9>pool.length){const expanded=new Float32Array(pool.length*2);expanded.set(pool);pool=expanded}
 pool[ptr++]=a[0];pool[ptr++]=a[1];pool[ptr++]=a[2]
 pool[ptr++]=(color>>16&255)/255;pool[ptr++]=(color>>8&255)/255;pool[ptr++]=(color&255)/255
 pool[ptr++]=u;pool[ptr++]=v;pool[ptr++]=mat
}
function tri(a,b,c,col,mat=0){
 if(a[2]<.5&&b[2]<.5&&c[2]<.5)return
 if(!gl)return softwareFace(a,b,c,col,mat,1,1)
 vertex(a,col,0,0,mat);vertex(b,col,1,0,mat);vertex(c,col,1,1,mat)
}
function quad(a,b,c,d,col,mat=0,u=1,v=1){
 if(a[2]<.5&&b[2]<.5&&c[2]<.5&&d[2]<.5)return
 if(!gl)return softwareFace(a,b,c,col,mat,u,v,d)
 vertex(a,col,0,0,mat);vertex(b,col,u,0,mat);vertex(c,col,u,v,mat)
 vertex(a,col,0,0,mat);vertex(c,col,u,v,mat);vertex(d,col,0,v,mat)
}
function flush(plane=false){
 if(gl){
  if(plane)gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.bufferData(gl.ARRAY_BUFFER,pool.subarray(0,ptr),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,ptr/9);ptr=0
 }else if(!plane)zbuf.fill(0)
}
function camera(){
 let g=G,t=g.cutTime,burn=g.cut==='burn',hit=g.cut==='parry'
 let time=g.clock+min(.25,t),shaking=settings.shake
 let wave=burn?sin(PI*clamp((t+.021)/.157,0,1)):hit?.4*sin(PI*clamp(t/.23,0,1)):0
 let recoil=burn&&t>.136?sin(PI*clamp((t-.136)/.34,0,1)):0
 let kick=shaking?(g.shake+.037*g.burn)*T.shake/100:0
 const follow=g.bank*T.tilt+(g.race?g.slip*.133:0)+.021*kick*sin(72*time)
 // Through a quick turn the chase position follows the flight path upright
 // instead of rolling with the jet.
 const turning=g.turn>0&&g.turnPitch&&g.turnFrom
 let b=banked(turning?basis(g.b.f,g.turnFrom.u):g.b,settings.manualSteer?follow:clamp(follow,-.085,.085))
 // Keep small throttle changes legible with peripheral motion. All lens
 // motion still goes through the player's zoom preference.
 const velocity=g.race?clamp(((g.lensSpeed??g.v)/g.base-.48)/.7,0,1):0
 const rush=g.race?-.036*velocity:0
 let f=T.fov*(.778+(g.race?-.044:.03)*g.driftT+T.zoom/100*(rush-.166*g.burn+wave*.123-recoil*.043))*(aspect<1?max(.55,aspect):1)
 const offset=(g.slip||0)*T.chase*T.slideView*min(1,aspect)
 let p=localPt(g.p,b,offset+.56*sin(137*time)*kick,T.rise+g.burn*2-wave*2.1+.51*sin(95*time)*kick,-T.chase-3*g.burn+wave*4.1-recoil*3+g.impact*1.65)
 if(turning)({p,b}=observe(g,p,b))
 cam={p,b,cy:.427,f}
}
// The quick turn is watched rather than ridden. The camera keeps its chase
// momentum for a moment, then glides to a stop beside the planned path and
// holds a steady, level view of the jet climbing and hanging over the top.
// As the jet dives and rolls past it, the camera turns to follow and blends
// back into the chase on the new heading.
function observe(g,p,b){
 const o=g.turnFrom,plan=g.turnPlan,t=1-g.turn/g.turnSpan
 const start=g.turnEye??={p:p.slice(),v:g.turnV}
 const k=clamp(t/.42,0,1),reach=start.v*g.turnSpan*.42
 const at=add(add(mul(start.p,2*k*k*k-3*k*k+1),mul(o.f,reach*(k*k*k-2*k*k+k))),mul(plan.eye,3*k*k-2*k*k*k))
 const watch=basis(unit(subV(move(g.p,o.u,T.rise),at)),o.u)
 const ahead=dot(subV(g.p,at),o.f)
 const w=easeIn(clamp(t/.06,0,1))*easeIn(clamp((ahead+70)/110,0,1))*(1-easeIn(clamp((t-.86)/.14,0,1)))
 const f=turnToward(b.f,watch.f,w),up=turnToward(b.u,watch.u,w),r=unit(cross(up,f))
 return {p:mix(p,at,w),b:{f,r,u:cross(f,r)}}
}
// Rotate unit vector a toward unit vector b by fraction w of the angle between.
function turnToward(a,b,w){
 const th=Math.acos(clamp(dot(a,b),-1,1)),s=sin(th)
 return s<1e-3?unit(mix(a,b,w)):add(mul(a,sin((1-w)*th)/s),mul(b,sin(w*th)/s))
}
function view(p){return see(cam.b,subV(p,cam.p))}
function screen(v){return [W*.5+v[0]*H*cam.f/v[2],H*cam.cy-v[1]*H*cam.f/v[2],v[2]]}
function visible(p,r){
 let q=view(p);return q[2]>-r&&q[2]<1560+r&&abs(q[0])<max(0,q[2])*.53*aspect/cam.f+r*2&&abs(q[1])<max(0,q[2])*.63/cam.f+r*2
}
function background(){
 let p=palette,h=sky.height,w=sky.width,c=sky.getContext('2d'),v=see(cam.b,UP),n=hypot(v[0],v[1]),mid=h*cam.cy
 c.fillStyle=hex(p.fog);c.fillRect(0,0,w,h)
 let skyColors=p.sky,day=G.day
 if(n>.01){
  c.save();c.translate(w*.5,mid);c.rotate(Math.atan2(v[0],v[1]));c.translate(0,h*cam.f*v[2]/n)
  let skyG=c.createLinearGradient(0,-h*.8,0,h*.08)
  skyColors.forEach((color,i)=>skyG.addColorStop([0,.44,.73,.91][i],color));skyG.addColorStop(1,hex(p.fog))
  c.fillStyle=skyG;c.fillRect(-w-h,-h*120,w*2+h*2,h*240);c.restore()
 }else if(v[2]>0){c.fillStyle=skyColors[0];c.fillRect(0,0,w,h)}
 let r=rng(598),sun=see(cam.b,[[.34,.39,1],[.28,.135,1],[.37,.319,1]][day])
 for(let i=0;i<(day===0?0:day===1?116:465);i++){
  let a=r()*TAU,u=r(),q=see(cam.b,[sin(a),u*1.7+.08,cos(a)])
  if(q[2]<.1)continue
  let x=w*.5+h*cam.f*q[0]/q[2],y=mid-h*cam.f*q[1]/q[2]
  c.fillStyle=G.biome===2?'#ffe7d34c':i%3?'#d2fbff88':'#ffffffda'
  c.fillRect(x,y,1,1)
 }
 if(sun[2]>.48){
  let x=w*.5+h*cam.f*sun[0]/sun[2],y=mid-h*cam.f*sun[1]/sun[2],s=h*[.061,.118,.073][day]/sun[2]
  let grad=c.createRadialGradient(x,y,0,x,y,s*2.8)
  grad.addColorStop(0,['#c8fcffdc','#ff416aad','#64b7ffac'][day]);grad.addColorStop(1,'#6edbff00')
  c.fillStyle=grad;c.fillRect(x-s*3,y-s*3,s*6,s*6)
  c.fillStyle=['#fffce1','#ffdeae','#cfefff'][day]
  c.beginPath();c.arc(x,y,s,0,TAU);c.fill()
  if(day===2){
   c.fillStyle='#152651';c.beginPath();c.arc(x+s*.42,y-s*.18,s*.91,0,TAU);c.fill()
  }
  if(day===1)for(let i=0;i<5;i++){c.fillStyle='#c74f6f';c.fillRect(x-s,y+s*.18+i*.136*s,s*2,1+i*.22)}
 }
}
function box(p,s,c,m=1,b=null){
 const [w,h,d]=s
 const v=(x,y,z)=>view(b?localPt(p,b,x,y,z):[p[0]+x,p[1]+y,p[2]+z])
 let A=v(-w,-h,-d),B=v(w,-h,-d),C=v(w,h,-d),D=v(-w,h,-d),E=v(-w,-h,d),F=v(w,-h,d),L=v(w,h,d),K=v(-w,h,d)
 let a=b?see(b,subV(cam.p,p)):subV(cam.p,p)
 if(a[2]<-d)quad(A,B,C,D,c,m,w,h)
 if(a[2]>d)quad(E,F,L,K,tint(c,.81),m,w,h)
 if(a[0]<-w)quad(A,E,K,D,tint(c,1.24),m,d,h)
 if(a[0]>w)quad(B,F,L,C,tint(c,.6),m,d,h)
 if(a[1]>h)quad(D,C,L,K,tint(c,1.4),m===2?1:m,w,d)
 if(a[1]<-h)quad(A,B,F,E,tint(c,.5),m===2?1:m,w,d)
}
function beam(a,b,w,c){
 let u=view(a),v=view(b)
 if(u[2]<1&&v[2]<1)return
 let side=mul(unit(cross(u,v)),w)
 quad(add(u,side),add(v,side),subV(v,side),subV(u,side),c)
}
function loop(p,r,u,v,w,col,N=24,skip=0,t=0){
 let vec=a=>add(mul(u,cos(a)),mul(v,sin(a)))
 for(let i=0;i<N;i++){
  if(skip&&i%skip===0)continue
  let a=vec(t+i*TAU/N),b=vec(t+(i+1)*TAU/N)
  quad(view(move(p,a,r)),view(move(p,b,r)),view(move(p,b,r+w)),view(move(p,a,r+w)),col)
 }
}
function chunk(o){
 let [x,y,z]=o.p,[w,h,d]=o.s,t=o.t
 let v=(a,b,q)=>view([x+w*a,y+h*b,z+q*d])
 let points=(size,y)=>Array.from({length:7},(_,i)=>v(cos(i*TAU/7+t)*size,y,sin(i*TAU/7+t)*size))
 let A=points(1.22,-1),B=points(.97,.57),C=points(.78,1)
 for(let i=0;i<7;i++){
  let j=(i+1)%7,light=.84+.25*sin(i*.897+t)
  quad(A[i],A[j],B[j],B[i],tint(palette.b,light),3,w*.56,h*.42)
  quad(B[i],B[j],C[j],C[i],tint(palette.c,light),3,w*.5,h*.12)
  tri(C[i],C[j],v(.18,.91,.11),tint(palette.c,1.18),3)
 }
}
// Dogfight cover: long walls with ribs and a lit seam, and girders with
// hazard lights along the underside so the gaps read at speed.
function arenaPiece(o,near){
 const p=palette,[x,y,z]=o.p,[w,h,d]=o.s,along=d>w?2:0,len=along?d:w
 const rock=G.biome===2,body=o.kind==='wall'?tint(p.b,.6+.45*o.t):p.b
 box(o.p,o.s,body,rock?3:1)
 const seam=o.id?p.rail:p.d
 if(o.kind==='wall'){
  box([x,y+h+1.4,z],[w+1.2,1.4,d+1.2],p.a)
  box([x,y+h*.5,z],[w+.6,1.2,d+.6],seam,0)
  if(!near)return
  for(let i=-len+22;i<len-8;i+=58)box(along?[x,y,z+i]:[x+i,y,z],along?[w+1,h,2.4]:[2.4,h,d+1],p.a)
  return
 }
 box([x,y+h+.9,z],[w+.6,.9,d+.6],p.a)
 for(const s of [-1,1])box(along?[x+s*w,y,z]:[x,y,z+s*d],along?[.8,h*.45,d]:[w,h*.45,.8],seam,0)
 if(!near)return
 for(let i=-len+12;i<len;i+=46)box(along?[x,y-h-.6,z+i]:[x+i,y-h-.6,z],[2.2,.8,2.2],0xff2453,0)
 for(const s of [-1,1])box(along?[x,y,z+s*(d-3)]:[x+s*(w-3),y,z],along?[w+2,h+3,3]:[3,h+3,d+2],p.a)
}
function structure(o){
 let p=palette,[x,y,z]=o.p,[w,h,d]=o.s,t=o.t,k=o.kind,near=dist(cam.p,o.p)<750+o.size
 if(k==='shutter'){
  box(o.p,o.s,p.a,1)
  for(let j of [-1,1]){
   box([x+j*w,y,z],[1.7,h,d*1.02],0xff2453,0)
   for(let l=-.87;l<.98;l+=.17)box([x,y+h*l,z+j*d],[w,2.7,1],0xffedf2,0)
  }
  return
 }
 if(k==='roof')return
 if(k==='rock')return chunk(o)
 if(k==='wall'||k==='girder')return arenaPiece(o,near)
 let city=G.biome===1
 let color=k==='pier'||k==='bridge'?p.b:tint(p.b,.58+.65*t)
 box(o.p,o.s,color,k==='tower'&&(city||t<.42)?2:1)
 if(!near)return
 const accent=t>.59?p.d:p.rail
 if(k==='bridge'){
  box([x,y+h+2,z],[w,2,d*.78],p.a)
  for(let s of [-1,1]){
   box([x,y+h*.42,z+s*d],[w,1.07,.9],p.rail,0)
   for(let i=-w+10;i<w;i+=31)box([x+i,y,z+s*d],[3.4,h*1.15,2.5],p.a)
  }
 }else{
  box([x,y+h+1,z],[w*1.025,2.25,d*1.025],tint(color,1.16))
  if(k==='tower'||k==='core'){
   if(k==='tower'&&G.biome===0){
    // Exposed floor slabs, broken cores and severed struts in the ruins.
    for(let i=-1;i<=1;i++){
     let height=min(29,h*(.1+.15*sin(t*6+i*2)+.13))
     box([x+.66*w*i,y+h+height*.5,z+d*.45],[3,height,3.1],p.a)
     if(i===0||t>.57)box([x+w*.29*i,y+h+height*.43,z-d*.25],[w*.33,height*.45,d*.44],p.c)
    }
    for(let n=1;n<6;n++){
     let a=y+h-n*h*.29
     box([x,a,z],[w*1.08,1.1,d*1.065],n%2?p.a:0x646183)
    }
    for(let s of [-1,1]){
     box([x+s*w*.87,y,z],[w*.095,h+3,d*1.08],p.a)
     box([x+s*w*.87,y+h*.38,z],[w*.031,h*.51,d*1.096],o.id?p.rail:p.d,0)
    }
    return
   }
   let height=h*(.05+t*.22)
   box([x,y+h+height,z],[w*.64,height,d*.75],p.a,city?2:1)
   box([x,y+h*.92,z],[w*1.025,1.14,d*1.03],accent,0)
   for(let s of [-1,1]){
    box([x+s*w*.85,y,z],[w*.075,h+.45,d*1.06],p.a)
    if(o.id||city)box([x+s*w*.86,y+h*.23,z],[w*.034,h*.6,d*1.085],accent,0)
   }
   if(t>.56){
    box([x,y+h+height*2+13,z],[1.22,15,1.22],p.a)
    box([x,y+h+height*2+28,z],[1.86,1.86,1.86],0xff1650,0)
   }
   if(city&&t>.32&&t<.54){
    const cx=x-w*.36,cy=y+h*.39
    box([cx,cy,z-d-1],[w*.26,h*.46,.88],p.a,0)
    for(let j=-2;j<3;j++){
     const a=[cx-w*.16,cy+h*.137*j,z-d-3]
     beam(a,move(a,[w*.24,h*.046,0],1),1.7,j?accent:0xfaffff)
    }
   }
   if(city&&t>.68){
    for(let i=0;i<6;i++)box([x-w*.5+w*.19*i,y+h*.52,z-d-1],[w*.06,h*(.15+.09*sin(i*11)),.88],p.d,0)
   }
  }
 }
}
function landscape(){
 if(G.race)return raceLandscape(G)
 let g=G,p=palette
 if(g.boss?.sea)seaFloor(g)
 else for(let x=-2250;x<2250;x+=250)for(let z=-2250;z<2250;z+=250){
  if(!visible([x+125,0,z+125],188))continue
  let c=tint(p.road,.89+.086*sin(x*2+z))
  quad(view([x,0,z]),view([x+250,0,z]),view([x+250,0,z+250]),view([x,0,z+250]),c,g.biome===2?3:1,72,52)
  if(g.biome!==2){
   box([x,1,z+125],[14,.8,125],p.a)
   box([x+125,1,z],[125,.8,14],p.a)
   for(let i=0;i<5;i++)beam([x,.1+2,z+i*50],[x,.1+2,z+23+i*50],.74,p.rail)
  }
 }
 for(let o of g.solids)if(o.kind!=="flagship"&&visible(o.p,o.size)){
  if(dEye(o,cam.p)<4||dEye(o,move(cam.p,cam.b.f,14))<3)continue
  structure(o)
 }
 for(let a of g.rotors){
  for(let i=0;i<a.n;i++){
   let v=blade(a,i),b=basis(v),k=a.r
   box(move(a.p,v,k*.5),[8,6,k*.5],p.b,1,b)
   box(move(a.p,v,k*.53),[8.3,1.35,k*.47],0xff244e,0,b)
   box(move(a.p,v,k*.96),[9,7,5],0xfa1649,0,b)
  }
  box(a.p,[19,14,19],p.a)
 }
 // The broken orbital rings are far overhead, outside the flight volume.
 for(let i=0;i<2;i++){
  let hub=[0,862+i*114,0],r=861+i*228,f=unit([.17,0,1])
  loop(hub,r,X,Z,122,p.a,62,13,g.clock*.008)
  loop(move(hub,UP,-2),r+7,X,Z,5,p.rail,62,13,g.clock*.008)
  for(let j=0;j<52;j++){
   let a=j*TAU/52+g.clock*.008
   let u=[sin(a),0,cos(a)]
   if(j%7)box(move(hub,u,r+62),[49,18,34],p.b,1,basis(u))
  }
 }
}
function objective(m){
 let g=G,p=m.p,t=g.clock,c=m.c
 if(m.done||m.sealed||m.mount||m===g.exit&&g.progress<g.quota)return
 if(m.kind==='SHOOT'){
  let b=basis([sin(t),0,cos(t)])
  box(p,[16,16,16],m.hit>0?0xffffff:0x4e132d,1,b)
  box(p,[17,5,17],c,0,b)
  loop(p,25,b.r,UP,4,c,12,4,t)
  loop(p,32,X,Z,2,c,16,3,t)
 }else if(m.kind==='BOMB'){
  box(p,[33,7,33],m.cache?0x10172d:0x52233f,1);box(move(p,UP,4),[34,2,34],m.cache?0x13213c:c,0)
  if(m.cache){
   // Draw the same luminous silhouette on the deck and on a raised beacon.
   const glyph=(origin,up,k)=>{
    const pt=(x,y)=>move(move(origin,cam.b.r,k*x),up,k*y)
    const stroke=(x,y,a,b,w=2.1)=>beam(pt(x,y),pt(a,b),k*w,c)
    const line=(...ps)=>{for(let i=2;i<ps.length;i+=2)stroke(...ps.slice(i-2,i+2))}
    if(m.supply==='gear'){line(0,16,13,0,0,-16,-13,0,0,16);line(0,7,6,0,0,-7,-6,0,0,7)}
    if(m.supply==='hull'){stroke(-12,0,12,0,4);stroke(0,-12,0,12,4)}
    if(m.supply==='fuel')line(5,14,-7,0,4,0,-5,-14,9,3,-2,3,5,14)
    if(m.supply==='ammo')for(const x of [-9,0,9]){
     stroke(x,-8,x,6,2.8);stroke(x,6,x,10,1.6);stroke(x-2,-12,x+2,-12,1.6)
    }
    if(m.supply==='time'){loop(origin,13,cam.b.r,up,k*1.75,c,16);line(0,9,0,0,7,-4)}
   }
   const q=move(p,UP,46)
   loop(q,20,cam.b.r,cam.b.u,3,0x081a31,8);loop(q,20,cam.b.r,cam.b.u,1.2,c,8)
   glyph(q,cam.b.u,1)
   const right=unit(cross(UP,cam.b.f)),front=unit(cross(right,UP))
   glyph(move(p,UP,8),front,1.25)
  }
  loop(move(p,UP,9),29,X,Z,6,c)
  loop(move(p,UP,6),m.zone||T.zone,X,Z,3,c,48,4,t*.21)
  for(let i=0;i<4;i++){
   let a=i*PI/2+t*.22
   beam(move(p,[cos(a),0,sin(a)],31),move(p,[cos(a),0,sin(a)],61),2,c)
  }
 }else{
  let b=m.num===1?basis(Z):basis(unit(subV(p,g.p)))
  loop(p,m.radius,b.r,b.u,6,0x182846,40)
  loop(p,m.radius+1,b.r,b.u,2.6,c,40)
  loop(p,m.radius+9,b.r,b.u,3.3,c,32,4,t*.4)
  for(let i=0;i<8;i++){
   let a=i*PI/4+t*.4,d=axis(b.r,b.u,a)
   beam(move(p,d,m.radius-5),move(p,d,m.radius-14),1.18,c)
  }
 }
}
function aircraft(p,b,i,skin,sweep,size=1,hero=false,flash=false){
 let at=a=>view(localPt(p,b,a[0]*size,a[1]*size,a[2]*size))
 let nozzles=airframe(i,sweep,skin[1],(a,h,k,c,m,d)=>{
  if(hero&&G?.kitTime>0&&!ewActive(G))c=blendToward(c,[0xffd579,0xff4776,0x65ffbc,0x4eeaff,0x997bff,0xcc89ff][run.gear],.27+.14*sin(G.clock*15))
  if(hero&&ewActive(G)){
   if(gl)m=7
   else c=blendToward(c,sin(G.clock*6+a[2]*.56)>0?0x46f6ff:0xb87aff,.67)
  }
  if(flash)c=0xffffff
  if(d)quad(at(a),at(h),at(k),at(d),c,m,3,2)
  else tri(at(a),at(h),at(k),c,m)
 },skin)
 const classic=hero&&classicPlume(),single=!hero||monoPalette()
 let color=hero?(classic?0x9441ff:theme()):0xff2554
 for(let a of nozzles){
  let [x,y,z]=a,q=hero?G.burn:0,v=hero&&i===4?G.yaw*.74:0
  let l=(hero?3.8:7)+q*11+sin(G.clock*79)*.6
  let r=(nozzles.length===1?.97:.73)*(1+.23*q)
  // Alternating expansion and compression cells, along the vectored nozzle axis.
  const jet=(k,t,w)=>{const throat=i===3?max(0,1-t*5):0;return at([x+v*t+cos(k*TAU/8)*r*w*(1+.13*throat),y+sin(k*TAU/8)*r*w*(1-.63*throat),z-.02-l*t])}
  const cells=q>.09?[[0,1],[.16,.44],[.27,.97],[.4,.32],[.52,.79],[.63,.21],[.74,.58],[.84,.14],[.91,.32],[1,0]]:[[0,1],[1,0]]
  for(let h=1;h<cells.length;h++){
   const [t,w]=cells[h-1],[u,b]=cells[h]
   const tint=classic?(h===1?0xff7426:0x6721ed):!single&&h===1&&q>.09?accentColor():color
   for(let j=0;j<8;j++){
    const light=h%2?(single?.53:.11):.04
    const paint=blendToward(tint,0xffffff,light+(j%2)*.13)
    quad(jet(j,t,w),jet(j+1,t,w),jet(j+1,u,b),jet(j,u,b),paint,0,1,1)
   }
  }
  let a0=at([x,y,z-.13]),a1=at([x+v,y,z-l])
  lights.push({a0,a1,color,hero,r:r*size})
 }
}
function enemy(e){
 if(dist(e.p,cam.p)<24||e.finish||e.hp<=0||e.kind&&!e.mount||!visible(e.p,26))return
 let p=e.p,c=e.hit>0?0xffffff:e.jam>0?0x8e80ff:0xff2251
 if(e.type==='Turret'){
  box(p,[12,5,12],0x291935)
  box(move(p,UP,4),[11,2,11],c,0)
  if(e.variantGun==='missile'){
   for(const side of [-1,1]){
    const q=localPt(p,e.b,side*7,5,3)
    box(q,[5,6,12],0x473561,1,e.b)
    box(move(q,e.b.f,12),[4,5,1],e.jam?c:0xffc447,0,e.b)
    for(let j of [-1,1])box(localPt(q,e.b,0,j*2.6,13),[2,1,1],0x261937,0,e.b)
   }
   return
  }
  box(move(p,e.b.f,11),[4,4,11],0x8388a4,1,e.b)
  box(move(p,e.b.f,21),[4.25,4.25,2],c,0,e.b)
  return
 }
 let b=banked(e.b,e.type==='Jet'||e.wake?(e.bank||0)+(e.evade?TAU*(1-e.evade/1.75):0):.42*sin(G.clock+e.i))
 if(e.flash>0){
  const tip=move(e.p,e.b.f,16)
  beam(move(tip,e.b.r,-12),move(tip,e.b.r,12),1.42,0xff6135)
  beam(move(tip,e.b.u,-5),move(tip,e.b.u,5),1.64,0xfff4c8)
 }
 if(e.wake&&e.flame>.05&&!e.jam){
  for(let s of [-1,1]){
   let prev=localPt(e.p,b,s*6.2,0,-4.4)
   for(let i=e.wake.length-1;i>=0;i--){
    const w=e.wake[i],k=1-(G.clock-w.t)/.31
    const next=localPt(w.p,w.b,s*6.2,0,-4.4)
    if(k>.02&&dist(prev,next)<41&&view(prev)[2]>3&&view(next)[2]>3)beam(prev,next,k*.76*e.flame,e.interceptor?0xff424e:0xff59ae)
    prev=next
   }
  }
 }
 if(dist(p,cam.p)<335)aircraft(p,b,e.variant,e.type==='Ace'?['Race',0xff2285,0xc4bcd4,0x262139]:['MiG',0xff2446,0x858ea9,0x2b324c],0,1.32,false,e.hit>0)
 else{
  let v=(x,y,z)=>view(localPt(p,b,x,y,z))
  for(let s of [-1,1]){
   tri(v(0,1,13),v(13*s,0,-6),v(0,-1,-7),0x222743)
   tri(v(0,1,-1),v(5*s,5,-7),v(s,0,-7),c)
  }
  beam(p,move(p,e.b.f,-21),1.1,c)
 }
}
function effects3D(){
 let g=G
 for(let t of g.traces)if(view(t.a)[2]>5||view(t.b)[2]>5)beam(t.a,t.b,t.w*t.t/t.l,t.c)
 if(g.race)for(const o of g.wrecks){
  if(!visible(o.p,32))continue
  const b=banked(o.b,o.t*10*o.side)
  const axisB={f:axis(b.f,b.u,o.t*3.45),u:axis(b.u,b.f,-o.t*3.45),r:b.r}
  aircraft(o.p,axisB,o.variant,['Wreck',0xff370b,0x694755,0x241f31],0,1.31,false,o.t<.042)
  for(let j=-1;j<=1;j+=2)beam(o.p,localPt(o.p,axisB,5*j,j*4,-26),2.1,0xffc441)
 }
 for(const f of g.cloud||[]){
  if(f.dead)continue
  const p=f.p
  beam(p,move(p,UP,2.4),.83,0xfff6b2)
  beam(p,move(p,g.b.f,-7),.43,0xff9345)
  if(f.strike){
   const d=unit(subV(f.strike,p))
   box(f.strike,[.95,.95,3.9],0xe6fcff,0,basis(d))
   beam(f.strike,move(f.strike,d,13),.79,0x3feaff)
   beam(move(f.strike,d,13),move(f.strike,d,33),.36,0x5389ff)
  }
 }
 if(g.dewCharge>0){
  const t=g.dewCharge/beamWarmup,p=localPt(g.p,g.b,0,1,10)
  for(let i=0;i<10;i++){
   const a=i*TAU/10+g.clock*8
   const q=d=>localPt(p,g.b,cos(a)*d,sin(a)*d,d*.5)
   beam(q(t*13+1),q(t*17+2),.20,i%2?0x63ffff:0xd9afff)
  }
 }
 if(activeKit(g,5)){
  const axis=banked(g.b,g.bank)
  for(const [i,e] of g.links.entries()){
   if(e.hp<=0||e.done)continue
   const origin=localPt(g.p,axis,i===0?0:5*Math.sign(dot(subV(e.p,g.p),axis.r)),.6,7)
   beam(origin,e.p,1.06+.16*sin(g.clock*50),0x674cff)
   beam(origin,e.p,.62,0x43ffff)
   beam(origin,e.p,.28,0xf5ffff)
  }
 }
 for(let p of g.bolts){
  if(p.chip)continue
  if(!p.kind){
   let f=p.pass?.dir||unit(subV(p.decoy?.p||g.p,p.p))
   box(p.p,[.87,.87,3.2],0xfffcdd,0,basis(f))
   beam(p.p,move(p.p,f,-9),.83,0xff2a48)
  }else box(p.p,[1.85,1.85,1.85],p.c,0)
 }
 for(let f of g.fx){
  let d=1-f.age/f.life,a=view(f.p),r=f.size*d
  if(f.kind===1)beam(f.p,move(f.p,f.v,-.096),r*.55,f.col)
  else tri([a[0]-r,a[1]-r,a[2]],[a[0]+r,a[1],a[2]],[a[0],a[1]+r,a[2]],f.col)
 }
 for(let s of [-1,1]){
  let last=null
  for(let w of g.wake){
   let age=g.clock-w.t,length=T.trail+.34*w.drift+.17*w.burn
   if(age>length)continue
   let p=localPt(w.p,w.b,w.w*s,0,-3.55-w.burn*3.5)
   if(last&&view(last)[2]>5&&view(p)[2]>5)beam(last,p,(.15+.41*w.burn+.52*w.drift)*(1-age/length),blendToward(w.drift>.5?(monoPalette()?0xff467d:accentColor()):theme(),0xffffff,.39))
   last=p
  }
 }
}
function glow(p,r,c,alpha){
 if(p[2]<1)return
 let [x,y,z]=screen(p),d=clamp(r*cam.f*H/z,2,H*.47)
 let a=ctx.createRadialGradient(x,y,0,x,y,d)
 a.addColorStop(0,'#ffffff');a.addColorStop(.22,hex(c));a.addColorStop(1,hex(c)+'00')
 ctx.globalAlpha=alpha;ctx.fillStyle=a;ctx.fillRect(x-d,y-d,d*2,d*2);ctx.globalAlpha=1
}
// The mesh shares the exact limit used by ceilingCheck. Draw over the
// depth-tested world and behind the player. The menu sky stays clear.
let net
// These surfaces share the flight volume with raceStep. The grid fades
// out beyond the current bend and only becomes bright near the boundary.
function volumeGrid(g){
 const z=g.p[2],x=g.p[0],y=g.p[1],off=x-raceMid(g,z),strength=T.netOpacity/100
 if(!strength)return
 const from=floor(z/20)*20-300
 if(gl){
  flush();gl.enable(gl.BLEND);gl.depthMask(false)
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 }
 for(let side of [-1,1,0,2]){
  const lower=side===0,top=side===2,flat=top||lower
  const gap=top?courseTop(g,z)-y:lower?y-courseFloor(g,z):raceWidth(g,z)-side*off
  const warning=clamp(1-(gap-10)/38,0,1)
  const opacity=(flat?0:.14)+.77*clamp(1-(gap-11)/(flat?92:87),0,1)**1.7
  if(opacity<.01)continue
  let color=blendToward(theme(),0xff2845,warning)
  net={alpha:min(1,strength*1.44*opacity),px:1/(screen3.height*cam.f)}
  if(gl)gl.uniform1f(loc.gridAlpha,net.alpha)
  for(let u=from;u<z+620;u+=20){
   const v=u+20
   if(u<0||u>g.courseEnd||lower&&courseFloor(g,u)===0&&courseFloor(g,v)===0)continue
   const edge=(t,d)=>{
    const w=raceWidth(g,t),m=raceMid(g,t),h=courseTop(g,t),bottom=courseFloor(g,t)
    return view(flat?[m+d*w,top?h:bottom,t]:[m+side*w,d<0?bottom:h,t])
   }
   quad(edge(u,-1),edge(v,-1),edge(v,1),edge(u,1),color,6,1,6)
  }
  if(gl)flush()
 }
 if(gl){gl.depthMask(true);gl.disable(gl.BLEND)}
}

function ceilingMesh(g){
 if(g.race)return volumeGrid(g)
 const strength=T.netOpacity/100
 if(!strength)return
 const gap=g.ceiling-g.p[1],h=abs(g.ceiling-cam.p[1])
 if(h<.12||h>700)return
 const near=clamp(1-abs(gap)/127,0,1)
 const alert=gap<0?1:clamp(1-gap/30,0,1)
 if(gap>104)return
 const alpha=strength*(gap<0?1:near*near)*clamp(h/5,0,1)
 const tint=blendToward(theme(),0xff3158,alert)
 // Snap the origin in whole cells, keeping the diagonal grid fixed in the world.
 const k=Math.SQRT1_2,[x,,z]=cam.p,u=(x+z)*k,v=(z-x)*k
 const a=round(u/64)*64-768,b=round(v/64)*64-768
 const vertexAt=(i,j)=>view([(a+i-b-j)*k,g.ceiling,(a+i+b+j)*k])
 net={u:u-a,v:v-b,h,alpha,px:1.22/(screen3.height*cam.f)}
 if(gl){
  flush()
  gl.uniform4f(loc.grid,net.u,net.v,net.h,net.px)
  gl.enable(gl.BLEND);gl.depthMask(false)
  gl.uniform1f(loc.gridAlpha,alpha)
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 }
 quad(vertexAt(0,0),vertexAt(1536,0),vertexAt(1536,1536),vertexAt(0,1536),tint,5,1536,1536)
 if(gl){
  flush()
  gl.depthMask(true);gl.disable(gl.BLEND)
 }
}
function radarTrail(g){
 const shot=g.radarShot,u=clamp(shot.age/radarSpan,0,1)
 const path=t=>localPt(g.p,cam.b,shot.side*76*t*t,-58*t,68*t)
 const p=path(1-u)
 beam(p,path(1.58-u),1.55,0xfa1a43)
 beam(p,path(1.19-u),1.14,0xffac58)
 beam(p,path(1.08-u),1.44,0xffffe4)
}
function render(){
 let g=G;camera();background();beginDraw()
 landscape()
 if(g.boss){
  flagship(g.boss)
  if(g.boss.gate)objective(g.boss.gate)
  if(!g.boss.dead)for(const m of g.boss.supply)if(g.clock>=m.ready)objective(m)
 }
 if(g.arenaPads)for(const m of g.arenaPads)if(g.clock>=m.ready)objective(m)
 if(g.target)drawBattery(g)
 if(g.swarm)drawSwarm(g)
 if(g.radarShot)radarTrail(g)
 for(let m of g.marks)if(!m.check&&(!g.race||abs(m.p[2]-g.p[2])<1250))objective(m)
 for(let e of g.foes)if(e.pilot==null)enemy(e)
 if(mp&&g.mates)for(const mate of g.mates)if(!mate.down)
  aircraft(mate.g.p,fighterPose(mate.g),mate.r.jet.i,livery(mate.r.jet.i,mate.seat),mate.g.sweep,1,false,mate.proxy.hit>0)
 effects3D()
 ceilingMesh(g)
 flush()
 if(mode!=='down')aircraft(g.p,fighterPose(g),run.jet.i,flightSkin(run.jet.i),g.sweep,1,true)
 flush(true)
 if(!gl)fallback.putImageData(pixels,0,0)
 ctx.clearRect(0,0,W,H);ctx.save();ctx.globalCompositeOperation='lighter'
 for(let {a0,a1,color,hero,r} of lights){
  if(a0[2]<.5||a1[2]<.5)continue
  if(!hero&&blocked(g.p,add(cam.p,localPt([0,0,0],cam.b,...a0))))continue
  let A=screen(a0),B=screen(a1)
  if(hero&&g.burn>.09){
   const classic=classicPlume(),single=monoPalette()
   const accent=classic?0xff6120:accentColor(),shine=classic||single?'#fff5bb':hex(paletteShine())
   const at=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)]
   const size=H*r*cam.f/A[2],dx=B[0]-A[0],dy=B[1]-A[1],v=size/max(1,hypot(dx,dy))
   glow(a0,r*3,accent,.52)
   if(!single)line(...at(.17),B[0],B[1],classic?'#7014f6a8':hex(color)+'68',size*.84)
   for(let [t,length,width] of [[.115,.11,.89],[.278,.116,.8],[.52,.109,.68],[.736,.086,.51],[.916,.072,.31]]){
    const [x,y]=at(t),u=dy*v*width,w=-dx*v*width
    poly([at(t-length),[x+u,y+w],at(t+length),[x-u,y-w]],classic?'#ff6c13a0':single?'#fff9ccaf':hex(accent)+'b0')
    poly([at(t-length*.74),[x+u*.43,y+w*.43],at(t+length*.74),[x-u*.43,y-w*.43]],shine+(classic||single?'cf':'bf'))
   }
   glow(a1,r*2,color,.32)
   continue
  }
  line(A[0],A[1],B[0],B[1],hex(color)+'aa',max(1,H*r*cam.f/A[2]*1.5))
  line(A[0],A[1],B[0],B[1],hero&&!classicPlume()&&!monoPalette()?hex(paletteShine())+'cf':'#ffffffcf',max(1,H*r*cam.f/A[2]*.55))
  glow(a0,r*(hero?3.9:2.5),color,.72);glow(a1,r*2.1,color,.42)
 }
 if(g.dewCharge>0)glow(view(localPt(g.p,g.b,0,1,10)),4+9*(1-g.dewCharge/beamWarmup),0x70faff,.9)
 for(const fx of g.fx)if(fx.kind===3)glow(view(fx.p),8*(1-fx.age/fx.life),0xff9958,.88)
 for(const f of g.cloud||[])if(!f.dead){
  if(f.strike)glow(view(f.strike),3,0x48eeff,.84)
  glow(view(f.p),4.6+.55*sin(g.clock*32+f.side),0xff8528,.87)
  glow(view(f.p),1.9,0xfffbcf,1)
 }
 for(let a of g.bolts)glow(view(a.p),a.chip?2:!a.kind?4:7,a.c,.78)
 ctx.restore();drawHUD()
}

// Attract mode uses the live mesh, livery, world materials and low-res pass.
let vista=null,flyAt=-100
function chooseVista(){
 const skyIndex=randomSky(settings.lastVista),biome=floor(skyIndex/3),day=skyIndex%3
 settings.lastVista=skyIndex;save()
 vista={biome,day,track:biome*3+day,solids:[],rotors:[],hurt:0,impact:0,burn:.34,driftT:0,clock:0,yaw:0}
 let randomize=rng(floor(random()*1e8)),bend=z=>54*sin(z*TAU/3600*3)
 for(let k=0;k<26;k++){
  let z=k*3600/26-400
  for(let s of [-1,1])for(let j=0;j<3;j++){
   let w=26+randomize()*37,h=49+randomize()*(j?375:220)
   let x=bend(z)+s*(158+j*168+randomize()*44)
   vista.solids.push({p:[x,h/2,z],s:[w,h/2,49],size:h*.6+75,t:randomize(),id:k%2,kind:biome===2?'rock':'tower'})
  }
  if(k%4===1)vista.solids.push({p:[bend(z),k%8===1?52:221,z],s:[245,11,19],size:249,t:.4,id:k%2,kind:'bridge'})
 }
}
function flyBy(now){
 if(!vista)chooseVista()
 if(now-flyAt<33||document.hidden)return
 let g=vista
 g.clock+=clamp((now-flyAt)/1000,0,.09);flyAt=now
 const t=g.clock,z=t*167%3600,i=settings.jet
 g.p=[54*sin(z*TAU/1200),134+11*sin(t*.72),0]
 g.bank=.26*sin(t*.91)-.22;g.sweep=.49+.43*sin(.66*t);g.burn=.29+.13*sin(.66*t)
 g.b=basis(unit([.27*cos(z*TAU/1200),.034*cos(.72*t),1]))
 for(let o of g.solids){
  if(o.anchor==null)o.anchor=o.p[2]
  o.p[2]=(o.anchor-z+4000)%3600-400
 }
 const old=[G,cam,palette]
 G=g;palette=lighting(g)
 const orbit=.72+.33*sin(t*.29),n=basis(unit(localPt([0,0,0],g.b,sin(orbit),-.42+.11*cos(t*.51),cos(orbit))))
 const portrait=aspect<1,wide=min(aspect,2.3),d=portrait?27:27.7+1.2*cos(t*.5)
 const f=portrait?aspect*1.05:1.08
 const lens=portrait?n:basis(axis(n.f,n.r,-Math.atan(.177*wide/f)))
 cam={p:move(g.p,n.f,-d),b:lens,f,cy:portrait?.405:.48}
 background();beginDraw();landscape();flush()
 aircraft(g.p,banked(g.b,g.bank),i,flightSkin(i),g.sweep,1,true);flush(true)
 if(!gl)fallback.putImageData(pixels,0,0)
 ctx.clearRect(0,0,W,H);ctx.save();ctx.globalCompositeOperation='lighter'
 for(let l of lights)if(l.hero){glow(l.a0,2.2,l.color,.71);glow(l.a1,1.2,l.color,.39)}
 ctx.restore()
 ;[G,cam,palette]=old
}

