function leadingThreat(g){
 let near=null
 for(const a of g.bolts){
  if(a.kind||a.chip||a.dead||a.pass||a.decoy)continue
  const v=threat(a)
  if(!near||v.eta<near.v.eta)near={a,v}
 }
 return near
}
// The HUD and sound use one simulation clock, including while muted.
const urgentMissile=v=>v.eta<.64
function warningBeat(g){
 const near=leadingThreat(g)
 if(!near)return
 const {a,v}=near
 if(v.eta>=T.ping||g.clock<(a.alertAt||0))return
 a.pingAt=g.clock;a.pingSpan=clamp(.075+v.eta*.22,.095,.56)
 a.alertAt=a.pingAt+a.pingSpan
 if(T.beep)sfx(urgentMissile(v)?'urgent':'ping')
}
function incomingTrace(g,e,skill,j){
 const d=dist(e.p,g.p),v=unit(subV(g.p,e.p)),spd=T.bullet*(g.race?1.47:1)+min(g.level,14)*3
 const lead=clamp(d/max(32,spd-dot(v,g.vel)),0,1.17)
 const point=localPt(move(g.p,g.vel,lead*(.93+skill*.056)),g.b,j*15,j*3,0)
 const oncoming=e.pattern==='joust'||e.flipAt!=null
 e.flash=.053
 g.bolts.push({kind:0,e,chip:true,oncoming,p:e.p.slice(),t:0,v:mul(unit(subV(point,e.p)),spd),c:oncoming?0xff5c38:0xffdb93})
}
function fireHostile(g,e,jet,skill){
 if(e.jam>0)return
 const head=e.pattern==='joust'||e.flipAt!=null,distance=dist(e.p,g.p)
 if(g.clock<g.quiet||e.cd>0||distance>(head?1090:e.variantGun==='missile'?1030:e.mount?875:jet?705:578)||distance<63||blocked(e.p,g.p))return
 if(jet&&dot(e.b.f,unit(subV(g.p,e.p)))<.52-.16*skill)return
 const facing=unit(subV(e.p,g.p)),speed=(head||e.variantGun==='missile'?T.msl*1.04:g.race?g.base*.71+T.msl:T.msl)*(1+.01*T.mslGain*skill)
 const incoming=(distance-6)/max(1,speed+dot(facing,g.vel))
 const ready=!ewActive(g)&&e.variantGun!=='gun'&&(!g.reserveShot||head||e.variantGun==='missile')&&!g.fireGap&&distance>=T.launch*(g.race?.66:1)&&incoming>=(e.variantGun==='missile'?.86:T.warning*(1-.2*skill))&&!g.bolts.some(a=>!a.kind&&!a.chip&&!a.dead)
 const eligible=g.race?g.clock>g.quiet&&g.p[2]>1220:g.level>1||g.clock>(g.level===1?9:max(g.quiet+3,13))
 if(head&&!ready&&distance>735)return
 if(ready&&eligible){
  g.bolts.push({kind:0,e,p:e.p.slice(),oncoming:g.race&&dot(facing,g.b.f)>.52,tracking:jet&&e.variant!==6,speed,t:0,c:0xff2450,escape:0})
  g.log.incoming++;g.fireGap=T.gap*(g.race?.71:1)*(1-T.lateGap*.01*skill);sfx('alarm')
 }else{
  if(e.variantGun==='missile'||g.gunGap>0&&!head)return
  g.gunGap=T.volley*(1-.3*skill)
  if(head){
   incomingTrace(g,e,skill,-1)
   e.sweepFire={at:g.clock+.062,step:0}
  }else for(let j=-1;j<=1;j++)incomingTrace(g,e,skill,j)
  sfx('flak')
 }
 e.volley=(e.volley||0)+1
 e.cd=max(.28,T.fireCD+(jet?g.race?-.98:0:.45))*(1-.32*skill)+random()*.94
}
// Only rear attacks can enter the shootable overshoot state.
function slipFront(g,a,prev){
 // Draw a fly-by without leaving a target or a returning tracker.
 const side=(g.rollDir||1)*-10
 const wing=localPt(g.p,g.b,side,2,1)
 trace(prev,wing,a.c,.08,.85)
 trace(wing,localPt(g.p,g.b,side*1.6,1,-38),a.c,.10,.9)
 a.dead=true;g.log.jukes++;g.response='slip'
 if(run.mods.rebound){g.launchPower=1;g.release=.31}
 sfx('pass')
}
function dodgeMissile(g,a,q){
 const dir=unit(subV(move(g.p,g.vel,.24),a.p))
 a.speed=max(a.speed,g.v+145)
 // Coast starts after the fly-by, accounting for a moving target.
 const closing=a.speed-dot(g.vel,dir)
 a.oncoming=false;a.final=a.inbound=null
 a.pass={dir,age:0,straight:min(2,q.d/max(1,closing))+T.coast,side:g.rollDir}
 a.t=0;a.escape=0;a.alertAt=0
 g.fuel=min(run.maxFuel,g.fuel+12);g.log.jukes++;if(run.mods.rebound){g.launchPower=1;g.release=.31}
 style('JUKE',1.13);earn(160,'combat');sfx('pass')
}
function overshoot(g,a,dt){
 let p=a.pass
 p.age+=dt
 if(a.tracking&&p.age>p.straight){
  const u=clamp((p.age-p.straight)/T.hook,0,1),want=unit(subV(g.p,a.p))
  let angle=Math.acos(clamp(dot(p.dir,want),-1,1)),tangent=unit(move(want,p.dir,-dot(want,p.dir)))
  if(norm(tangent)<.5||angle>3.12)tangent=unit(cross(UP,p.dir)).map(n=>n*p.side)
  if(norm(tangent)<.5)tangent=X
  p.dir=unit(axis(p.dir,tangent,min(angle,dt*(3+u*5)/T.hook)))
  if(angle<.09||u===1){
   a.pass=null;a.t=0;a.alertAt=0;sfx('alarm')
   return
  }
 }
 const last=a.p
 a.p=move(last,p.dir,dt*a.speed)
 if(blocked(last,a.p)){
  a.dead=true;burst(a.p,21,a.c);sfx('boom');return
 }
 for(const e of g.foes){
  if(e.done||e.finish||e.hp<=0||dist(e.p,a.p)>(e.type==='Jet'?13:18))continue
  a.dead=true;burst(a.p,18,a.c);hurtFoe(e,T.redirect);style('REDIRECT',1.35);return
 }
 if(!a.tracking&&p.age>p.straight+2.9)a.dead=true
 else trace(last,a.p,a.tracking?0xff598e:0xffda69,.17,1.18)
}
function interceptable(g,a,origin=g.p){
 if(!a.pass||a.dead||a.kind||a.chip)return false
 const [x,y,z]=see(g.b,subV(a.p,origin))
 const span=activeKit(g,5)?beamBox:1
 return z>9&&z<mains[run.primary][5]&&abs(x)<T.width*z*span+3&&abs(y)<T.height*z*span+3&&!blocked(origin,a.p)
}
// The jet moves before weapon input while the missile moves afterward.
// Honor the displayed gun box across that single integration step.
function canShootPass(g,a){
 return interceptable(g,a)||g.lastPos&&interceptable(g,a,g.lastPos)&&!blocked(g.p,a.p)
}
function intercept(g,a){
 if(!canShootPass(g,a))return
 rewardDefense(g,a,'INTERCEPT')
 a.dead=true
 g.gun=g.gunSpan=mains[run.primary][3]/run.rate;g.fire=.08;g.hit=.16
 trace(localPt(g.p,g.b,2.1,-.2,3),a.p,theme(),.13,.6)
 burst(a.p,25,theme());sfx(mains[run.primary][6]);sfx('boom')
 g.response='intercept';style('INTERCEPT',1.5);earn(215,'combat')
}
// A frontal attack follows the flight line into the merge. Chasing the
// jet's last position made it slip behind during even a gentle bank.
// The reference is actual motion, independent of where the pilot aims.
function missileStep(g,a,q,dt){
 if(g.guard&&g.merge?.shot===a){
  const m=g.merge
  m.d=max(0,m.d-m.closing*dt)
  return move(g.p,m.ray,m.d)
 }
 const next=move(a.p,unit(subV(g.p,a.p)),min(a.speed*dt,q.d))
 if(!a.oncoming||g.turn)return next
 const travel=unit(g.vel),ray=unit(subV(a.p,g.p))
 const facing=dot(ray,travel)
 if(facing<.16)return next
 const distance=dist(next,g.p)
 const ahead=clamp(1-(q.eta-.15)/1.55,0,1)
 const pull=(1.5+16*ahead*ahead)*clamp((facing-.16)/.52,0,1)
 const axis=unit(mix(ray,travel,1-Math.exp(-pull*dt)))
 return move(g.p,axis,distance)
}
// Compare both movements over the same tick, including at high boost.
function sweptContact(g,from,to,r){
 const a=subV(from,g.lastPos||g.p),b=subV(to,g.p)
 const v=subV(b,a)
 return norm(move(a,v,clamp(-dot(a,v)/max(1e-8,dot(v,v)),0,1)))<=r
}
function flyHostile(g,a,dt){
 let prev=a.p
 if(a.chip){
  a.p=move(prev,a.v,dt)
  if(a.t>1.41||blocked(prev,a.p)){a.dead=true;return}
  trace(prev,a.p,a.c,a.oncoming?.082:.049,a.oncoming?1.22:.56)
  let line=subV(a.p,prev)
  let close=move(prev,line,clamp(dot(line,subV(g.p,prev))/(dot(line,line)||1),0,1))
  if(dist(close,g.p)<8){
   a.dead=true
   if(g.roll||g.shield||g.chipCD||mode!=='play')return
   g.chipCD=.135;if(absorbHit(g,T.chip))return;g.hurt=.092;g.shake=.14;takeHullDamage(max(1,round(T.chip*(1+1.1*g.skill+.012*g.level)*Math.pow(.78,run.mods.skin||0))))
   loseStyle(true);sfx('nick');burst(g.p,7,0xffda9b,.65)
   if(!run.hp)endFlight(false,'Airframe lost')
  }
  return
 }
 if(a.pass){overshoot(g,a,dt);return}
 const q=threat(a),from=g.lastPos||g.p
 // Advance the last approach against the player movement from this tick.
 // Once the urgent approach starts it cannot vanish around a corner, run
 // out of lifetime, or stall just outside the dodge window.
 const before=subV(prev,from),d=norm(before),ray=unit(before)
 const close=a.inbound?.closing??max(190,a.speed+dot(ray,g.vel))
 if(a.decoy){flareContact(g,a,q,dt);return}
 if(!a.final&&(min(d,q.d)<=T.rollRange||d<=6+close*.30)){
  a.final={ray,d,closing:close}
 }
 if(flareContact(g,a,q,dt))return
 if(!a.final&&!a.inbound&&(min(d,q.d)<=260||d<=6+close*.96)){
  a.inbound={ray,d,closing:close}
 }
 // Classify before the player's motion this tick. A fast head-on
 // crossing can already be behind the camera when contact is tested.
 const front=dot(a.final?.ray||ray,g.b.f)>=0
 if(g.roll&&!front&&(a.final||q.d<=T.rollRange)){
  dodgeMissile(g,a,q);overshoot(g,a,dt);return
 }
 if(!a.final){
  a.escape=(g.boost&&q.facing<-.69&&g.v>a.speed)?a.escape+dt:max(0,a.escape-dt*2)
  if(!a.inbound&&a.escape>T.escape){
   a.dead=true;style('OUTRUN',1.06);earn(150);burst(a.p,22,theme());return
  }
 }
 if(a.final||a.inbound){
  const f=a.final||a.inbound
  f.d=max(0,f.d-f.closing*dt)
  if(!a.final&&a.oncoming&&dot(f.ray,g.b.f)>.4&&!g.turn){
   f.ray=unit(mix(f.ray,g.b.f,1-Math.exp(-6*dt)))
  }
  a.p=move(g.p,f.ray,f.d)
 }else{
  a.p=missileStep(g,a,q,dt)
  // Do not let a normal cruise indefinitely outrun a rear warning.
  // A sustained distant burn still breaks pursuit.
  if(g.race&&!g.boost){
   const gap=dist(a.p,g.p),limit=max(0,d-(a.pace??=max(96,d/max(.5,T.life*.76)))*dt)
   if(gap>limit)a.p=move(g.p,unit(subV(a.p,g.p)),limit)
  }
  if(blocked(prev,a.p)){a.dead=true;burst(a.p,11,a.c);return}
 }
 if(guardContact(g,a,prev,dt))return
 if(a.final?.d<=6||sweptContact(g,prev,a.p,6)){
  if(g.roll&&front){slipFront(g,a,prev);return}
  const hull=run.hp
  harm(a.localDamage||missileHitPower(g),!!a.final);a.dead=true;burst(a.p,21,a.c)
  if(mp&&a.e?.pilot!=null){const by=mp.players[a.e.pilot];localCredit(a.e.pilot,mp.players[mp.active],hull-run.hp,subs[by.r.secondary][1],true)}
 }else trace(prev,a.p,a.c,.134,1.22)
}
