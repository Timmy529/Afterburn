// World geometry is anchored in all three axes, independent of the camera.
function buildMap(g,r){
 const first=g.level===0
 let urban=g.biome===1,rock=g.biome===2
 function block(x,y,z,w,h,d,kind='tower',id=0){
  let b={p:[x,y+h*.5,z],s:[w*.5,h*.5,d*.5],kind,id,t:kind==='roof'?.5:r(),size:hypot(w,h,d)*.5}
  g.solids.push(b);return b
 }
 const reserved=g.marks.map(m=>m.p).concat([startP])
 // Leave a readable line between the first few objectives.
 function inLane(x,z,w){
  if(g.level!==1)return false
  return g.marks.slice(1).some((m,i)=>{
   const a=g.marks[i].p,b=m.p,vx=b[0]-a[0],vz=b[2]-a[2]
   const f=clamp(((x-a[0])*vx+(z-a[2])*vz)/(vx*vx+vz*vz||1),0,1)
   return hypot(x-a[0]-f*vx,z-a[2]-f*vz)<w+96
  })
 }
 const safe=(x,z,w)=>!inLane(x,z,w)&&!(abs(x)<155+w&&z< -805)&&!(first&&abs(x)<369+w&&abs(z)<1140)&&reserved.every(p=>hypot(p[0]-x,p[2]-z)>w+103-g.tight*23)&&!(abs(x)<139+w&&z< -148&&z> -990)
 if(!first){
 for(let x of [-1,1]){
  block(x*(151-23*g.tight),0,-620,81,288,110,rock?'rock':'tower',1)
  block(x*(g.level===1?277:167),0,-322,62,rock?80:64,65,rock?'rock':'pier',1)
  block(x*155,0,-951,75,261,86,rock?'rock':'tower',1)
 }
 if(!rock)block(0,192-g.tight*19,-621,352,25,46,'bridge')
 block(0,48,-318,347,21,45,'bridge')
 block(0,0,-36,98,312,88,'core')
 block(0,328,-36,174,28,145,'core')
 if(g.level>1)for(let i=0;i<2;i++){
  let s=i?-1:1
  if(!reserved.some(p=>abs(p[2]-207*s)<80&&abs(p[1]-260)<58&&abs(p[0]-360*s)<280))block(360*s,260,207*s,470,19,52,'bridge')
  for(let x of [135,585])if(!reserved.some(p=>hypot(p[0]-x*s,p[2]-207*s)<89))block(x*s,0,207*s,36,260,36,'pier')
 }
 }else{
  for(const s of [-1,1])for(let i=0;i<7;i++){
   const x=s*(365+r()*84),z=-980+275*i
   block(x,0,z,90,98+r()*196,98,rock?'rock':'tower',1)
  }
 }
 if(rock){
  for(let s of [-1,1]){
   // Stacked, irregular walls around the basin leave several gaps to fly through.
   for(let i=-5;i<=5;i++){
    let x=(891+55*sin(i*1.98))*s,z=i*134
    if(!safe(x,z,111))continue
    block(x,0,z,208,215+135*cos(i*.73+s),197,'rock')
   }
  }
 }
 let spacing=(urban?123:144)*(1-.17*g.tight)
 for(let a=-17;a<=17;a++)for(let b=-17;b<=17;b++){
  let x=(a+r()*.57)*spacing,z=(b+r()*.55)*spacing
  let distance=hypot(x,z)
  let w=42+r()*(rock?112:51),d=w*(.63+r()*.64)
  if(distance>1650||!safe(x,z,max(w,d)*.68)||r()*100>min(100,T.density*(first?.71:g.level===1?.72:.89+.015*g.level))||r()<(urban?.055:.14)*(1-.78*g.tight))continue
  if(g.solids.some(o=>abs(o.p[0]-x)<o.s[0]+w*.54+14&&abs(o.p[2]-z)<o.s[2]+d*.54+14))continue
  let h=29+Math.pow(r(),2.1)*(urban?416:250)+max(0,distance-960)*.23
  if(distance<850&&r()<.28-.2*g.tight)h*=.61
  h+=41+g.tight*(53+r()*44)
  if(rock&&distance>670)h*=1.28
  block(x,0,z,w,h*T.tower/100,d,rock&&r()>.09?'rock':'tower',r()>.72?1:0)
 }
 for(let i=0;i<min(T.gunMax,first?0:(g.level===1?1:2+g.level));i++){
  let a=i*2.399+1.4,radius=i%2?748:365
  let x=i?sin(a)*radius:g.level===1?550:149,z=i?cos(a)*radius:-443
  if(i&&(!safe(x,z,16)||g.solids.some(b=>abs(b.p[0]-x)<b.s[0]+20&&abs(b.p[2]-z)<b.s[2]+20)))continue
  let h=43+82*r()
  block(x,0,z,38,h,38,'pier');g.bunkers.push([x,h+8,z])
 }
 // Staggered lintels leave a flyable gap below the cap.
 for(let i=0;i<(first?0:min(21,5+g.level));i++){
  const theta=2.399*i+.1,rad=420+(i%4)*136
  let x=sin(theta)*rad,z=cos(theta)*rad,h=g.ceiling-37-r()*34
  if(inLane(x,z,150)||abs(x)<216&&z<0||reserved.some(p=>abs(p[0]-x)<219&&abs(p[2]-z)<104))continue
  block(x,h,z,276,18,33,'bridge')
  for(let s of [-1,1])block(x+s*126,0,z,22,h,33,'pier')
 }
 // Sliding gates narrow throughout the run without closing the center lane.
 for(let i=0;i<min(T.gates,first?0:1+floor(g.level/3));i++){
  let m=i===0?g.marks[0]:i===1?g.exit:g.marks.find(a=>a.kind==='REACH'&&a.num!==1)
  if(!m)continue
  for(let sign of [-1,1]){
   let x=m.p[0]+sign*(121-30*g.tight)
   let o=block(x,0,m.p[2],24,g.ceiling+4,25,'shutter')
   g.walls.push({o,m,sign,i})
  }
 }
 addRoofColliders(g)
 for(let m of g.marks)if(m.kind==='BOMB')block(m.p[0],0,m.p[2],90,20,90,'depot')
 for(let i=0;i<min(first?0:1+g.level,T.rotors);i++){
  let p=i?[sin(i*1.6)*744,188,cos(i*1.6)*744]:[0,369,-36]
  if(i&&reserved.some(a=>dist(a,p)<187))continue
  g.rotors.push({p,r:i?114:289,rate:(.21+g.level*.038)*(i%2?-1:1),n:i?3:5})
 }
}
function shiftWalls(g){
 let late=min(1,g.clock/65)
 for(let {o,m,sign,i} of g.walls){
  let gap=m.radius+18+11*(1-late)+(.5+.5*cos(g.clock*(1.36+g.tight)+i*2.3))*(23-10*late)
  o.p[0]=m.p[0]+sign*gap
 }
}
function blade(rotor,i){
 let a=G.clock*rotor.rate+i*TAU/rotor.n
 return rotor.upright?[cos(a),sin(a),0]:[cos(a),0,sin(a)]
}
function blocked(a,b){
 if(G.race&&wallBetween(G,a,b))return true
 const d=subV(b,a)
 outer:for(let o of G.solids){
  let t0=0,t1=1
  for(let i=0;i<3;i++){
   let p=o.p[i]-a[i],s=o.s[i]
   if(abs(d[i])<1e-6){if(abs(p)>s)continue outer;continue}
   let t=p/d[i],u=abs(s/d[i])
   t0=max(t0,t-u);t1=min(t1,t+u)
   if(t0>=t1)continue outer
  }
  return true
 }
 return false
}
// Sweep along the entire step. The projected fuselage and banked wings rotate
// with the plane, and the Tomcat's footprint shrinks as the wings sweep.
function collide(prev){
 const g=G,p=g.p,b=fighterPose(g),j=run.jet.i
 const span=[8.6-2.1*g.sweep,7.42,6.36,7.5,6.69,6.63][j]
 const nose=[9.72,9.3,8.8,9.25,8.45,11.65][j]
 const pad=[0,1,2].map(i=>max(abs(b.f[i])*nose,abs(b.r[i])*span+abs(b.f[i])*1.5,abs(b.u[i])*3.8))
 const v=subV(p,prev)
 let hit=null,first=2
 for(const o of g.solids){
  if(abs(o.p[0]-p[0])>o.s[0]+pad[0]+abs(v[0])||abs(o.p[2]-p[2])>o.s[2]+pad[2]+abs(v[2])||abs(o.p[1]-p[1])>o.s[1]+pad[1]+abs(v[1]))continue
  let entry=-Infinity,leave=Infinity,face=-1,closest=Infinity,minAxis=0
  for(let i=0;i<3;i++){
   let r=o.s[i]+pad[i],x=prev[i]-o.p[i],pen=r-abs(x)
   if(pen<closest){closest=pen;minAxis=i}
   if(abs(v[i])<1e-7){if(pen<0){leave=-Infinity;break}continue}
   let a=-x/v[i],half=r/abs(v[i])
   if(a-half>entry){entry=a-half;face=i}
   leave=min(leave,a+half)
  }
  if(leave<max(0,entry)||entry>1||max(0,entry)>=first)continue
  let k=entry<0?minAxis:face
  if(k<0)continue
  const side=entry<0?(Math.sign(prev[k]-o.p[k])||1):-Math.sign(v[k])
  if(entry<0&&side*v[k]>0&&abs(p[k]-o.p[k])>=o.s[k]+pad[k])continue
  first=max(0,entry)
  hit={o,k,side,surface:o.p[k]+side*(o.s[k]+pad[k]+.27)}
 }
 if(p[1]<max(6,pad[1]+2)&&!hit)hit={k:1,side:1,surface:max(6,pad[1]+2)+.3}
 if(hit){
  const {o,k,side,surface}=hit,n=[0,0,0]
  n[k]=side
  // Resolve penetration on the actual contact plane. The former lip
  // correction teleported by a full gate width on a centered impact.
  p[k]=surface
  if(!o&&g.onFloor)return
  if(g.race&&k===2&&o){
   const z=p[2],sign=Math.sign(p[0]-o.p[0])||Math.sign(g.vel[0])||1
   let axis=1,away=o.kind==='span'||o.kind==='tunnel'||o.kind==='bridge'?-1:1
   if(['pylon','pier'].includes(o.kind)){
    axis=0;away=sign
    if(o.kind==='pier'&&o.p[1]+o.s[1]-p[1]<28){axis=1;away=1}
    if(axis===0&&abs(o.p[0]+away*(o.s[0]+pad[0]+12)-raceMid(g,z))>raceWidth(g,z)-12)away=-away
   }
   const slide=[0,0,0];slide[axis]=away
   const edge=o.p[axis]+away*(o.s[axis]+max(10,pad[axis])+5)
   knock(g,n,T.rebound/100,T.crash+min(g.level,6),'IMPACT',slide)
   if(g.bounce.slide)g.bounce.slideInfo={axis,sign:away,edge}
  }else{
   const skim=abs(dot(unit(g.vel),n))<.3
   knock(g,n,skim?.79:T.rebound/100,skim?5:T.crash+min(9,g.level))
   if(!o){g.onFloor=true;g.bounce.floor=true}
  }
  return
 }
 for(const rotor of g.rotors){
  const axis=rotor.upright?2:1,normal=rotor.upright?Z:UP
  const d=subV(p,rotor.p),gap=d[axis]
  if(abs(gap)>8+pad[axis]||norm(d)>rotor.r+21)continue
  for(let i=0;i<rotor.n;i++){
   const ray=blade(rotor,i),side=cross(normal,ray),along=dot(d,ray)
   if(along<0||along>rotor.r+14||abs(dot(d,side))>14)continue
   const push=rotor.upright?mul(side,Math.sign(dot(d,side))||1):mul(UP,Math.sign(gap)||1)
   knock(g,push,.67,T.blade,'ROTOR');return
  }
 }
}
function impactDamage(damage,source='IMPACT'){
 const g=G
 if(mode!=='play'||g.wallCD>0)return
 if(absorbHit(g,damage)){g.wallCD=T.wallCD;return}
 g.impactSource=source
 const loss=min(run.hp,max(1,round(damage*run.armor)))
 if(g.race){g.surge=0;g.chain=0}
 g.log.crashes++;g.wallCD=T.wallCD;g.impactLoss=loss;g.impactT=.93
 loseStyle();takeHullDamage(loss);g.hurt=.46
 g.shake=max(g.shake,.14);burst(g.p,28,0xff274f);sfx('hurt')
 if(!run.hp)endFlight(false,'Impact')
}
function addRoofColliders(g){
 for(const o of g.solids.slice()){
  if(o.kind!=='tower'&&o.kind!=='core')continue
  const [x,y,z]=o.p,[w,h,d]=o.s,t=o.t
  function part(p,s){g.solids.push({p,s,kind:'roof',size:hypot(...s)})}
  if(g.biome===0&&o.kind==='tower'){
   for(let i=-1;i<=1;i++){
    let r=min(29,h*(.1+.15*sin(t*6+i*2)+.13))
    part([x+.66*w*i,y+h+r*.5,z+d*.45],[3,r,3.1])
    if(!i||t>.57)part([x+w*.29*i,y+h+r*.43,z-d*.25],[w*.33,r*.45,d*.44])
   }
  }else{
   const r=h*(.05+t*.22)
   part([x,y+h+r,z],[w*.64,r,d*.75])
   if(t>.56)part([x,y+h+2*r+13,z],[1.35,16,1.35])
  }
 }
}

// An aerial route rises in advance of obstructing structures, then dives back
// towards its next objective. Build it once when spawning the pilots.
function routeLeg(a,b){
 let n=Math.ceil(dist(a,b)/23),ps=[a]
 for(let i=1;i<n;i++){
  let p=mix(a,b,i/n)
  for(let o of G.solids){
   if(abs(p[0]-o.p[0])>o.s[0]+25||abs(p[2]-o.p[2])>o.s[2]+25||p[1]<o.p[1]-o.s[1]-17)continue
   p[1]=max(p[1],o.p[1]+o.s[1]+(o.kind==='tower'?39:19))
  }
  ps.push(p)
 }
 ps.push(b)
 for(let i=n-1;i>0;i--)ps[i][1]=max(ps[i][1],ps[i+1][1]-25)
 for(let i=1;i<n;i++)ps[i][1]=max(ps[i][1],ps[i-1][1]-25)
 let route=[]
 for(let i=1;i<=n;i++){
  if(i!==n&&abs(ps[i][1]*2-ps[i-1][1]-ps[i+1][1])<.01)continue
  route.push(ps[i])
 }
 return route
}
function pathsFor(e){
 let a=e.p
 e.path=e.route.map(m=>{
  let b=add(m.p,[(e.i-1)*31,21+e.i*9+(m.kind==='BOMB'?79:0),0])
  let ps=routeLeg(a,b)
  a=b;return ps
 })
 e.point=0
}
function patrol(e){
 let path=[]
 for(let i=0;i<64;i++){
  let a=TAU*i/64+e.phase
  let p=add(e.home,[sin(a)*196,sin(2*a)*58,cos(a)*155])
  for(let o of G.solids)if(abs(p[0]-o.p[0])<o.s[0]+22&&abs(p[2]-o.p[2])<o.s[2]+22&&p[1]>o.p[1]-o.s[1]-18)
   p[1]=max(p[1],o.p[1]+o.s[1]+36)
  path.push(p)
 }
 for(let i=0;i<128;i++){
  let a=i%64,b=63-a
  path[a][1]=max(path[a][1],path[(a+63)%64][1]-15)
  path[b][1]=max(path[b][1],path[(b+1)%64][1]-15)
 }
 e.flight=path;e.p=path[0];e.b=basis(unit(subV(path[1],path[0])))
}
function dEye(o,p){
 return max(abs(o.p[0]-p[0])-o.s[0],abs(o.p[1]-p[1])-o.s[1],abs(o.p[2]-p[2])-o.s[2])}

