function pursue(e,dt){
 let g=G,range=dist(g.p,e.p),side=e.i%2?1:-1
 if(range<738||g.clock>6)e.hunting=true
 let chase=e.i%3!==2||e.hunting
 if(!chase){
  let a=g.clock*.43*64/TAU,n=floor(a)%64,p=e.flight[n],q=e.flight[(n+1)%64]
  e.p=mix(p,q,a-floor(a));e.b=basis(unit(subV(q,p)));return
 }
 // Commit to a pass instead of immediately orbiting the player's tail.
 const skill=1-Math.exp(-g.level*.13)
 let speed=105*T.pace*(1+min(T.top,g.level*T.growth)/100)*(T.pursuit+T.chaseGain*skill)
 if(range>T.far&&!g.boost)speed*=T.catchup
 if(e.break>0)e.break-=dt
 else if(range<T.breakRange*(1-.18*skill)){
  e.break=T.extend*(1-.27*skill)+e.i%3*.26
  let dir=unit(move(e.b.f,g.b.r,side*.4))
  e.exit=move(e.p,dir,630)
  e.exit[1]=clamp(g.p[1]+side*43,70,g.ceiling-30)
 }
 let want=e.break>0?e.exit:move(g.p,g.vel,range>390?.45:.1)
 if(e.evade)want=move(want,g.b.r,380*e.side*sin(PI*e.evade/1.75))
 let dir=unit(subV(want,e.p)),ahead=move(e.p,e.b.f,speed*.38)
 let closeToFloor=e.p[1]<35
 if(closeToFloor)dir[1]=max(.7,dir[1])
 // Pick a clear side of the nearest structure. Re-evaluate at 12 Hz.
 if(!e.probe||g.clock>=e.probe){
  e.probe=g.clock+.083;e.avoid=null
  for(let b of g.solids){
   if(dEye(b,ahead)>27&&dEye(b,move(e.p,e.b.f,22))>15)continue
   const d=subV(e.p,b.p),h=b.p[1]+b.s[1]
   if(h<e.p[1]+42)e.avoid=UP
   else if(h-2*b.s[1]>e.p[1]-18)e.avoid=[0,-1,0]
   else e.avoid=abs(d[0])-b.s[0]>abs(d[2])-b.s[2]?[Math.sign(d[0])||1,0,0]:[0,0,Math.sign(d[2])||1]
   break
  }
 }
 if(e.avoid)dir=unit(move(dir,e.avoid,2.7))
 let old=e.b.f,ang=Math.acos(clamp(dot(old,dir),-1,1))
 let across=unit(move(dir,old,-dot(dir,old)))
 if(norm(across)<.1)across=e.b.r
 let f=unit(axis(old,across,min(ang,dt*(e.avoid?5.5:T.steer+skill*.84))))
 let next=move(e.p,f,speed*dt)
 if(next[1]<17){next[1]=17;f[1]=abs(f[1]);f=unit(f)}
 for(let o of g.solids)if(dEye(o,next)<5){
  let d=subV(next,o.p),a=d.map((v,i)=>abs(v)-o.s[i]),k=a.indexOf(max(...a)),sign=Math.sign(d[k])||1
  next[k]=o.p[k]+sign*(o.s[k]+6);f[k]=sign*max(.38,abs(f[k]));f=unit(f);break
 }
 e.bank=ease(e.bank||0,clamp(11*dot(f,e.b.r),-1.1,1.1),9,dt)
 e.p=next;e.b=basis(f)
}
function rejoin(e,g){
 // Fly back in from an unobstructed point outside the immediate dogfight.
 for(let i=0;i<12;i++){
  let a=e.phase+i*2.399+g.clock*.1
  let p=add(g.p,[sin(a)*576,0,cos(a)*576]);p[1]=g.ceiling-38-(i%3)*32
  if(hypot(p[0],p[2])>1425||g.solids.some(b=>dEye(b,p)<29))continue
  e.p=p;e.b=basis(unit(subV(g.p,p)));e.hp=e.max;e.probe=0;e.cd=1.65;e.break=e.bank=e.jam=0
  burst(p,9,0xff2251,.63);return true
 }
 return false
}
function cpu(dt){
 if(G.race)return raceCPU(G,dt)
 let g=G,k=g.level
 if(g.level>0&&!g.boss&&g.clock>=g.reinforce){
  const absent=g.foes.find(e=>e.type==='Jet'&&e.hp<=0)
  if(absent&&rejoin(absent,g)){
   g.reinforce=g.clock+T.respawn*(.65+.35*Math.exp(-k*.13))
   if(!g.noticeT)tell('MiG   /   INBOUND','#ff6e8e',.62)
  }else g.reinforce=g.clock+2
 }
 for(let e of g.foes){
  e.hit=max(0,(e.hit||0)-dt)
  if((e.kind&&!e.mount)||e.finish)continue
  if(e.jam>0){e.jam=max(0,e.jam-dt);continue}
  if(e.type==='Ace'){
   if(e.stun>0){e.stun-=dt;if(e.stun<=0)e.hp=e.max;continue}
   let path=e.path[e.leg],t=path[e.point],d=subV(t,e.p),l=norm(d)
   if(l<dt*e.v*T.rival+1){
    e.p=t
    if(++e.point===path.length){
     e.point=0
     if(++e.leg===e.route.length)e.finish=g.clock
    }
   }else{
    e.b=basis(unit(d));e.p=move(e.p,e.b.f,dt*e.v*T.rival)
   }
   continue
  }
  if(!e.hp)continue
  let jet=e.type==='Jet',skill=1-Math.exp(-k*.112)
  if(e.launch>0){
   e.launch-=dt;e.p=move(e.p,e.b.f,162*dt)
   if(g.clock>=(e.plume||0)){e.plume=g.clock+.032;particle(e.p,mul(e.b.f,-64),0xff425e,3,.65,1)}
   continue
  }
  if(jet&&g.level===0&&g.clock<g.quiet-1.5)continue
  if(jet){reactToLock(g,e,dt);pursue(e,dt)}
  else e.b=basis(unit(subV(g.p,e.p)))
  e.cd-=dt
  fireHostile(g,e,jet,skill)
 }

}
