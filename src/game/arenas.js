// Local Dogfight arenas. Layouts are point-symmetric through the centre.
// Pilots spawn evenly around a 430 m circle facing inward, and every run-in
// corridor stays open. Pieces are axis-aligned boxes in g.solids: they block
// flight, guns, missiles and locks like any other structure.
const arenaNames=['Canyon lanes','Skyway grid','Gate circuit','Spire forest']
// Spawn i of n: P1 at z = -430, the rest spaced evenly around the circle,
// each nudged 28 m sideways so pilots never meet exactly head-on.
function arenaStart(i,n){
 const a=PI+i*TAU/n,dx=sin(a),dz=cos(a)
 const p=[dx*430+dz*28,149,dz*430-dx*28]
 return {p,f:unit([-p[0],0,-p[2]])}
}
function arenaLayout(g,rnd,which,n=2){
 const list=g.solids,rock=g.biome===2
 // Each run-in, from the countdown start through the centre, stays open.
 // Pieces can sit above or below the run-in height (149) but never across it.
 const paths=Array.from({length:n},(_,i)=>{
  const {p,f}=arenaStart(i,n),pts=[]
  for(let t=-380;t<=470;t+=14)pts.push(move(p,f,t))
  return pts
 })
 const clearOfSpawns=(p,s)=>p[1]+s[1]<125||p[1]-s[1]>175||paths.every(pts=>pts.every(q=>abs(q[0]-p[0])>=s[0]+50||abs(q[2]-p[2])>=s[2]+50))
 const inside=(p,s)=>hypot(abs(p[0])+s[0]*.5,abs(p[2])+s[2]*.5)<1260
 const place=(p,s,kind,id=0,force=false)=>{
  const twin=[-p[0],p[1],-p[2]],mirrored=hypot(p[0],p[2])>1
  if(!force&&(!inside(p,s)||!clearOfSpawns(p,s)||mirrored&&!clearOfSpawns(twin,s)))return false
  const t=rnd()
  list.push({p,s,size:hypot(...s)+30,t,id,kind,arena:true})
  if(mirrored)list.push({p:twin,s:s.slice(),size:hypot(...s)+30,t,id,kind,arena:true})
  return true
 }
 const column=(x,z,w,h,id)=>place([x,h/2,z],[w,h/2,w],rock?'rock':'tower',id)
 const rotor=(p,r,upright,rate)=>{
  g.rotors.push({p,r,n:3,upright,rate})
  g.rotors.push({p:[-p[0],p[1],-p[2]],r,n:3,upright,rate:-rate})
 }
 if(which===0){
  // Long walls run parallel to the duel axis. Gaps let you cut between
  // lanes, slots let you thread through a wall, and girders span the lanes.
  const lanes=[150,430,720]
  for(const x of lanes)for(const side of [-1,1]){
   let z=-1060
   while(z<-60){
    const len=min(150+rnd()*240,-40-z),top=120+rnd()*170
    if(len<60)break
    const c=z+len/2,id=(x/10+z)&1
    if(rnd()<.38&&top>190){
     const slot=55+rnd()*55
     place([side*x,slot/2,c],[10,slot/2,len/2],'wall',id)
     place([side*x,(top+slot+75)/2,c],[10,(top-slot-75)/2,len/2],'wall',id)
    }else place([side*x,top/2,c],[10,top/2,len/2],'wall',id)
    z+=len+75+rnd()*80
   }
  }
  for(let i=0;i<7;i++){
   const k=floor(rnd()*lanes.length),side=rnd()<.5?-1:1
   const a=k?lanes[k-1]:-lanes[0],b=lanes[k],z=-140-rnd()*880
   const x0=side*a,x1=side*b
   place([(x0+x1)/2,70+rnd()*150,z],[abs(x1-x0)/2-10,7,15],'girder',i&1)
  }
  place([0,92,0],[140,7,15],'girder',1,true)
  rotor([0,165,-900],104,true,.42)
 }else if(which===1){
  // City blocks with streets between them. Low blocks can be hopped,
  // skyways bridge the streets at varied heights.
  const cs=[170,490,810,1130],tall=new Map()
  for(const x of [...cs.map(v=>-v),...cs])for(const z of cs.map(v=>-v)){
   const low=rnd()<.24,h=low?45+rnd()*55:150+rnd()*230
   const w=68+rnd()*26,d=68+rnd()*26
   if(place([x,h/2,z],[w,h/2,d],rock?'rock':'tower',(x+z)/320&1))tall.set(x+','+z,{h,w,d})
  }
  for(const [key,a] of tall){
   const [x,z]=key.split(',').map(Number)
   const right=tall.get((x+320)+','+z),down=tall.get(x+','+(z+320))
   if(right&&rnd()<.5){
    const top=min(a.h,right.h),y=top>170?90+rnd()*(top-130):0
    if(y)place([x+160,y,z],[160-max(a.w,right.w)+4,7,16],'girder',1)
   }
   if(down&&rnd()<.45){
    const top=min(a.h,down.h),y=top>170?90+rnd()*(top-130):0
    if(y)place([x,y,z+160],[16,7,160-max(a.d,down.d)+4],'girder',0)
   }
  }
  // Skyways over the main boulevard stay clear of the run-in height.
  for(const z of [-170,-810]){
   const l=tall.get('-170,'+z),r=tall.get('170,'+z)
   if(l&&r&&min(l.h,r.h)>250)place([0,rnd()<.5?72:250,z],[170-max(l.w,r.w)+4,7,16],'girder',1,true)
  }
 }else if(which===2){
  // A square circuit of gates around a central bunker cross, with an
  // overhead frame of girders and a spinning rotor at the middle.
  const L=640
  for(const t of [-420,-140,140,420]){
   const h=140+rnd()*110
   for(const o of [-78,78])column(t,-L+o,13,h,1)
   place([t,h+8,-L],[13,8,91],'girder',1)
   const h2=140+rnd()*110
   for(const o of [-78,78])column(-L+o,t,13,h2,0)
   place([-L,h2+8,t],[91,8,13],'girder',0)
  }
  place([0,38,0],[250,38,12],'wall',1,true)
  place([0,38,0],[12,38,250],'wall',0,true)
  for(const [x,z] of [[300,-300],[-300,-300]])column(x,z,22,330,1)
  place([0,214,-300],[278,8,10],'girder',1,true)
  place([-300,214,0],[10,8,278],'girder',0,true)
  for(const [x,z] of [[-L,-L],[L,-L]])column(x,z,46,280,1)
  g.rotors.push({p:[0,240,0],r:118,n:3,upright:false,rate:.34})
 }else{
  // Thin spires on a jittered grid, some tied together by girders, with
  // an open duel circle in the middle.
  const spires=[]
  for(let gx=-1150;gx<=1150;gx+=230)for(let gz=-1150;gz<=0;gz+=230){
   if(gz===0&&gx>=0)continue
   const x=gx+(rnd()-.5)*90,z=gz+(rnd()-.5)*90
   if(hypot(x,z)<170||rnd()<.22)continue
   const w=17+rnd()*15,h=170+rnd()*230
   if(column(x,z,w,h,spires.length&1))spires.push([x,z,w,h])
  }
  for(let i=0;i<spires.length;i++)for(let j=i+1;j<spires.length;j++){
   const [x,z,w,h]=spires[i],[x2,z2,w2,h2]=spires[j]
   if(rnd()>.18)continue
   const y=60+rnd()*(min(h,h2)-90)
   if(abs(z-z2)<40&&abs(x-x2)<300)place([(x+x2)/2,y,(z+z2)/2],[abs(x-x2)/2-max(w,w2)+3,6,12],'girder',1)
   else if(abs(x-x2)<40&&abs(z-z2)<300)place([(x+x2)/2,y,(z+z2)/2],[12,6,abs(z-z2)/2-max(w,w2)+3],'girder',0)
  }
  rotor([-560,150,-140],96,true,.5)
 }
 // The outer ring marks the edge of the flight volume.
 for(let i=0;i<32;i++){
  const a=i*TAU/32,k=1300+rnd()*130,h=40+rnd()*185
  list.push({p:[sin(a)*k,h,cos(a)*k],s:[50,h,48],size:h+95,t:rnd(),id:i%2,kind:rock?'rock':'tower'})
 }
 g.arenaName=arenaNames[which]
}

// Pads that recharge after use: the boss's in a boss fight, otherwise a
// Dogfight arena's. One set is shared by every pilot in the arena.
const supplyPads=g=>g.boss&&!g.boss.dead?g.boss.supply:g.arenaPads||[]
const ARENA_PAD_RECHARGE=30
// Supply pads scattered around a Dogfight arena: hull, ammo, fuel and gear,
// each with a twin mirrored through the centre. Bomb one to raid it. Pads
// sit in the open, clear of cover and rotors, so a pilot can dive on them.
function arenaPads(g,rnd){
 const pads=[],kinds=['hull','ammo','fuel','gear'],turn=rnd()*TAU
 const clear=(x,z)=>hypot(x,z)<1300&&!g.solids.some(o=>abs(o.p[0]-x)<o.s[0]+75&&abs(o.p[2]-z)<o.s[2]+75)&&
  !g.rotors.some(r=>hypot(r.p[0]-x,r.p[2]-z)<r.r+110)&&!pads.some(m=>hypot(m.p[0]-x,m.p[2]-z)<260)
 kinds.forEach((supply,k)=>{
  // Near its own bearing first, then anywhere, so every arena gets all eight.
  for(let tries=0;tries<240;tries++){
   const a=turn+k*TAU/8+(rnd()-.5)*(tries<40?.5:TAU),r=(tries<120?640:520)+rnd()*(tries<120?520:700),x=sin(a)*r,z=cos(a)*r
   if(!clear(x,z)||!clear(-x,-z))continue
   for(const s of [1,-1])pads.push({kind:'BOMB',label:supply.toUpperCase(),supply,cache:true,p:[s*x,12,s*z],zone:T.zone*.9,radius:36,c:padColors[supply],ready:0})
   break
  }
 })
 return pads
}
