function trace(a,b,c,l=.09,w=.3){G.traces.push({a,b,c,l,t:l,w})}
function spark(e,power,c=0xffdd72){
 burst(e.p,4,c,.42);hurtFoe(e,power)
}
function cluster(p,radius,exclude){
 return G.foes.filter(e=>e!==exclude&&e.hp>0&&!e.finish&&!e.done&&dist(e.p,p)<radius&&!blocked(p,e.p))
  .sort((a,b)=>dist(a.p,p)-dist(b.p,p))
}
function fireMain(e){
 let g=G,j=run.primary,[,,,gap,power,range,sound]=mains[j]
 if(g.drift&&run.mods.crossfire)power*=1.35
 if(j===3)g.burst=g.burst?g.burst-1:2
 if(j===0)g.spin=min(1,g.spin+.29)
 g.gun=.79*(j===3&&g.burst?.049:j===0?gap*(1.7-.8*g.spin):gap)/run.rate
 g.gunSpan=g.gun;g.fire=.06;g.shake=max(g.shake,[.14,.61,.87,.23,.26,.39][j])
 let barrel=banked(g.b,g.bank),muzzle=s=>localPt(g.p,barrel,s*3,-.33,2)
 let color=[0xffe99f,0xff7a96,0xa1fbff,0xffedba,0xd7adff,0xffffff][j]
 sfx(sound)
 if(j===1){
  const cone=e&&g.gunLocked?basis(unit(subV(e.p,g.p)),g.b.u):g.b
  for(let n=0;n<T.scatter;n++){
   let a=TAU*n/T.scatter+g.clock,r=.026+n*.019
   trace(muzzle(n%2?1:-1),localPt(g.p,cone,cos(a)*range*r,sin(a)*range*r,range),color,.13,.48)
  }
  for(let f of g.foes)if(f.hp>0&&!f.finish){
   let [x,y,z]=see(cone,subV(f.p,g.p)),off=hypot(x,y)
   if(z>0&&z<range&&off<z*.225+17&&!blocked(g.p,f.p))spark(f,power*max(1,round(T.scatter-6*z/range-5*off/(z*.225+17))),color)
  }
  return
 }
 let v=e?see(g.b,subV(e.p,g.p)):null
 let hit=e&&v[2]<range&&(g.gunLocked||hypot(v[0],v[1])<v[2]*(j===2?.044:.108)+11)
 let target=hit?e.p:localPt(g.p,g.b,0,0,range)
 if(j===2){
  let fwd=unit(subV(target,g.p))
  trace(muzzle(0),move(g.p,fwd,range),color,.205,1.12)
  for(let f of g.foes)if(f.hp>0&&!f.finish){
   let p=subV(f.p,g.p),z=dot(p,fwd)
   if(z>0&&z<range&&norm(move(p,fwd,-z))<13&&!blocked(g.p,f.p))spark(f,power,color)
  }
  return
 }
 for(let s of j===5?[-1,1]:[random()>.5?1:-1]){
  let end=move(target,g.b.r,random()*5-2.5)
  trace(muzzle(s),end,color,j===4?.135:.086,j===4?.86:j===5?.6:.31)
 }
 if(hit){
  spark(e,power,color)
  if(j===4){
   let other=cluster(e.p,135,e)[0]
   if(other){trace(e.p,other.p,color,.14,.56);spark(other,power*.67,color)}
  }
 }
}
// A volley shares one chain budget, including micro and double launches.
function seekChain(g){
 if(!g.followUps?.length||!g.followUps.some(link=>g.clock>=link.ready))return
 const targets=g.foes.filter(e=>e.hp>0&&!e.finish&&!e.done&&!e.sealed&&!(e.protect>0)&&!e.cache&&e!==g.target&&e.kind!=='BOMB'&&dist(g.p,e.p)<=rackRange()&&inScreen(g,e.p)&&!blocked(g.p,e.p))
 targets.sort((a,b)=>dist(g.p,a.p)-dist(g.p,b.p))
 g.followUps=g.followUps.filter(link=>{
  if(g.clock+1e-6>=link.until)return false
  if(g.clock<link.ready)return true
  const next=targets.find(e=>!link.used.has(e))
  if(!next)return true
  launchRack(next,link)
  return false
 })
}
function chainHit(e,d,c,link){
 const alive=e.hp>0
 spark(e,d,c)
 if(alive&&e.hp<=0&&link?.left>0&&!link.triggered){
  link.triggered=true;link.used.add(e)
  const g=G
  ;(g.followUps??=[]).push({left:link.left-1,used:link.used,ready:g.clock+.12,until:g.clock+5})
 }
}
function launchRack(e,follow=null){
 G.log.fired++
 let g=G,j=run.secondary,[,,,speed,damage,delay,,c]=subs[j],count=j===2?T.micro:1
 const link=follow||(run.mods.payload?{left:run.mods.payload,used:new Set([e])}:null)
 if(follow){follow.used.add(e);tell('CHAIN STRIKE',lime,.55)}
 const free=activeKit(g,1)
 if(!free&&!follow)g.ammo--
 if(free&&!follow&&run.tier>=3)count=2
 if(!follow)g.missCD=delay*(free&&run.tier>=2?.6:1)*Math.pow(.88,run.mods.rack||0)
 // Against another pilot a launch waits longer than a parry takes to come
 // back, so a held trigger cannot bury one parry under a stream of missiles.
 if(!follow&&e.pilot!=null)g.missCD=max(g.missCD,T.pvpMissile*Math.pow(.88,run.mods.rack||0))
 sfx(j===2?'swarm':'missile')
 if(e.pilot!=null){localMissile(e,speed*1.5,damage*(j===2?3:1),c);return}
 let targets=[e]
 if(j===2)targets.push(...cluster(e.p,245,e).slice(0,2))
 for(let i=0;i<count;i++){
  let wing=(i%2?1:-1)*(g.ammo%2?1:-1)
  let p=localPt(g.p,g.b,4*wing,0,1)
  g.bolts.push({p,e:targets[i%targets.length],t:0,kind:1,j,link,speed:(g.race?2.45:1.67)*speed*(1-.035*i),damage,c,wing,i,b:g.b})
 }
}
function detonate(a){
 let g=G,p=a.p,j=a.j,e=a.e,c=a.c
 if(e.hp<=0||e.finish)return
 let scale=j===1&&(e.type==='Jet'||e.type==='Ace')?1.43:1
 if(j===0&&!e.sealed&&!(e.protect>0)&&e!==g.target&&!e.done){
  const old=g.heavy
  const stacks=old?.e===e&&g.clock-old.at<4?min(3,old.stacks+1):0
  scale=1+stacks*.25;g.heavy={e,at:g.clock,stacks}
  if(stacks)tell('HELLFIRE   +'+stacks*25+'%',lime,.52)
 }
 chainHit(e,a.damage*scale,c,a.link)
 burst(p,j===2?9:26,c,.86)
 if(j===0){
  sfx('boom')
 }else if(j===3){
  for(let f of [e,...cluster(p,263,e)])if(!f.kind||f.mount)f.jam=T.blackout
  for(const b of g.bolts){
   if(b.kind||b.dead||b.decoy||dist(b.p,p)>=290)continue
   // A missile may enter the final window before its own update this tick.
   if(!b.chip&&!b.pass&&!b.decoy){
    const rel=subV(b.p,g.p),closing=max(190,b.speed+dot(unit(rel),g.vel))
    if(b.final||norm(rel)<=max(T.rollRange,6+.30*(b.inbound?.closing??closing)))continue
   }
   b.dead=true
  }
  g.ping=.65;sfx('scan')
 }else if(j===4){
  let prev=p
  for(let f of cluster(p,280,e).slice(0,3)){trace(prev,f.p,c,.24,1.42);chainHit(f,54,c,a.link);prev=f.p}
 }else if(j===5){
  let n=min(run.maxHp-run.hp,T.vamp);run.hp+=n
  if(n)tell('LEECH   +'+n+' HULL',hex(c),.75)
 }
}
function useGear(){
 let g=G,j=run.gear
 if(g.school?.i<12){tell('FLARES   /   LESSON 13',ink(),.8);return}
 if(!g.charges){tell('EMPTY   /   BOMB A GEAR PAD','#ffcc69',1.2);return}
 if(g.gearCD>0||g.kitTime>0||g.dewCharge>0)return
 if(g.charges>0)g.charges--
 g.extended=0;g.kitTime=gearDuration();g.gearCD=max(g.kitTime,gear[j][3]*run.cool)
 g.coolSpan=g.gearCD-g.kitTime
 if(j===0){
  g.flareTime=g.kitTime;g.flareNext=.2;launchFlares(g)
  burst(move(g.p,g.b.f,9),14,0xffde88,.46)
  sfx('flare')
 }else if(j===5){
  g.kitTime=0;g.dewCharge=beamWarmup;g.gearCD+=beamWarmup
  g.gun=g.lock=g.lockGrace=0;g.links.length=0;g.enemy=null;sfx('scan')
 }else if(j===4){g.scan=g.kitTime;g.ping=.9;sfx('scan')}
 else{
  if(j===1)g.missCD=0
  if(j===3)g.dryTank=false
  sfx('cell')
 }
 tell(equipmentName().toUpperCase(),ink(),.8)
}
