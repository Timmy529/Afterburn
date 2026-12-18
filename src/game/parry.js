function fighterPose(g){
 let b=banked(g.b,modelBank(g))
 if(!g.spinTime)return b
 const t=1-g.spinTime/g.spinSpan,a=g.spinDir*TAU*t*t*(3-2*t)
 const bank=banked(g.b,.47*sin(t*PI)*g.spinDir+modelBank(g))
 return {u:bank.u,f:axis(bank.f,bank.r,a),r:axis(bank.r,bank.f,-a)}
}
// Trace the half loop before committing to it: structures, rotors, the
// ceiling and the floor all count. s is 1 for a loop up, -1 for down.
function loopClear(g,s){
 const R=34,up=g.b.u[1]>=0?g.b.u:UP
 for(let i=1;i<=10;i++){
  const th=PI*i/10,q=add(add(g.p,mul(g.b.f,R*sin(th))),mul(up,s*R*(1-cos(th))))
  const top=g.race?courseTop(g,q[2]):g.ceiling||420,floor=g.race?courseFloor(g,q[2]):0
  if(q[1]>top-14||q[1]<floor+12)return false
  if(g.solids.some(o=>dEye(o,q)<15))return false
  if(g.rotors.some(r=>dist(r.p,q)<r.r+24))return false
 }
 return true
}
function maneuver(g,x,dt){
 if(!g.turn&&!g.roll&&!g.spinTime){
  if(tap('KeyG','Mouse3')&&!g.turnCD){
   // A half loop with a half roll: pull up through 180 degrees of pitch while
   // rolling 180 degrees, leaving the jet upright on the reverse heading.
   // Without headroom it loops downward, and without room either way it
   // falls back to a flat reversal.
   g.turnPitch=loopClear(g,1)?1:loopClear(g,-1)?-1:0
   g.v*=.62;g.turn=g.turnSpan=g.turnPitch?T.turnTime:T.turnTime*.42
   g.turnCD=T.flipCD*Math.pow(.8,run.mods.flip||0);g.turnDir=Math.sign(x)||1
   g.turnFrom=g.b;g.yaw=g.pitch=0;g.snap=.3;sfx('slide');shock(0,.38,.12)
  }else if(tap('KeyF')&&!g.rollCD){
   g.rollSelect=abs(g.steerX||0)<.08?Math.sign(x):0
   g.roll=g.rollSpan=T.rollTime;g.rollDir=Math.sign(x)||1;g.rollCD=T.rollCD*run.rollDelay
   if(run.mods.roll){g.heat=g.gun=g.vent=0}
   sfx('boost');shock(0,.46,.18)
  }
 }
 if(!g.turn)return false
 g.turn=max(0,g.turn-dt)
 let t=1-g.turn/g.turnSpan,b=g.turnFrom
 if(g.turnPitch){
  // Pitch eases over the whole maneuver; the roll starts halfway, so the
  // jet is inverted over the top and rolls level on the way out.
  const e=t*t*t*(t*(t*6-15)+10),r=clamp((t-.5)/.5,0,1)
  const a=PI*g.turnPitch*e,c=PI*g.turnDir*r*r*(3-2*r)
  const f=axis(b.f,b.u,a),u=axis(b.u,b.f,-a)
  g.b={f,r:axis(b.r,u,c),u:axis(u,b.r,-c)}
  if(!g.turn&&!settings.manualSteer)g.b=levelFrame(headingOf(g.b),elevationOf(g.b))
  g.bank=0
 }else{
  const a=PI*g.turnDir*t*t*(3-2*t)
  g.b=settings.manualSteer?{f:axis(b.f,b.r,a),r:axis(b.r,b.f,-a),u:b.u}:
    levelFrame(headingOf(b)+a,elevationOf(b)*cos(a))
  g.bank=g.turnDir*sin(PI*t)*(settings.manualSteer?1.31:min(T.bank,1.1))
 }
 g.vel=mul(g.b.f,g.v*.65)
 return true
}
function threat(a){
 let v=subV(a.p,G.p),d=norm(v),dir=unit(v)
 let facing=dot(dir,G.b.f)
 const closing=a.final?.closing??a.inbound?.closing??(a.speed+dot(dir,G.vel))
 return {d,facing,eta:closing>0?max(0,d-6)/closing:Infinity}
}
const parryWindow=()=>T.spinSpan*.5
const restockCount=(index,rack)=>max(1,clamp(round(subs[index][6]*rack*.01),Math.ceil(rack/4),floor(rack/2)))
function rewardDefense(g,a,action){
 if(a.paid||a.chip||a.kind)return
 a.paid=true
 const gain=min(run.rack-g.ammo,restockCount(run.secondary,run.rack)+(run.mods.salvage||0))
 if(gain>0){
  g.ammo+=gain;g.gained=gain;g.restock=g.clock
 }
 tell(gain?action+'   /   +'+gain:action,ink(),.72)
}
function parryTarget(){
 let best=null,soon=parryWindow()
 if(G.turn||G.roll||G.parryCD>0||G.spinTime)return null
 for(const a of G.bolts){
  if(a.kind||a.dead||a.chip||a.pass||a.decoy)continue
  const {eta,facing}=threat(a)
  if(facing>=cos(T.cone*PI/180)&&eta<=soon&&(a.final||!blocked(G.p,a.p))){best=a;soon=eta}
 }
 return best
}
function tryParry(){
 const g=G
 if(g.parryCD>0||g.spinTime)return
 const a=parryTarget()
 g.spinDir=Math.sign(a?dot(subV(a.p,g.p),g.b.r):g.steerX||g.bank)||1
 g.spinTime=g.spinSpan=T.spinSpan;g.parryCD=T.miss*Math.pow(.84,run.mods.spin||0);g.guard=parryWindow()
 // Commit a white-cue approach to its displayed bearing. The jet can
 // continue sliding sideways without pulling the missile past the guard.
 // No rear or out-of-window target is captured.
 if(a){
  const ray=unit(subV(a.p,g.p))
  g.merge={shot:a,ray,d:dist(a.p,g.p),closing:a.final?.closing??a.inbound?.closing??(a.speed+dot(ray,g.vel))}
 }else g.merge=null
 g.log.attempts++
}
function advanceSpin(g,dt){
 g.spinTime=max(0,g.spinTime-dt)
 if(g.guard>0){
  g.guard=max(0,g.guard-dt)
  if(!g.guard){g.merge=null;g.whiff=.095;sfx('miss')}
 }
}
function missileHitPower(g){return T.mslHit+round(11*g.skill+.17*g.level)}
function reflectShot(g,a){
 g.guard=0;g.merge=null;g.parryCD=max(0,T.success*Math.pow(.84,run.mods.spin||0)-(g.spinSpan-g.spinTime))
 rewardDefense(g,a,'PARRY')
 if(run.mods.reclaim){
  const gain=min(run.maxHp-run.hp,round(missileHitPower(g)*run.armor))
  run.hp+=gain
  if(gain)tell('PARRY   +'+gain+' HULL',lime,.9)
 }
 if(run.mods.kick){g.fuel=min(run.maxFuel,g.fuel+18);g.dryTank=false}
 a.kind=3;a.c=theme();a.speed=1360;a.t=0
 g.parryFx=.54;g.missCD=0
 g.response='parry';g.parries++;run.parries++;style('REVERSAL',1.8);earn(T.reversal,'combat')
 g.cut='parry';g.cutTime=0;g.impactPoint=a.p.slice();g.cutSide=Math.sign(dot(subV(a.p,g.p),g.b.r))||g.spinDir
 sfx('reflect');burst(a.p,98,theme(),2.35);shock(.142,1.98,.92)
}
// Sweep only the active fraction of this tick. Beam crossings at boost
// speed still register, and the rotating cosmetic model never aims the guard.
function guardContact(g,a,prev,dt){
 if(!g.guard||g.roll||g.turn)return false
 const from=subV(prev,g.lastPos||g.p),to=subV(a.p,g.p),delta=subV(to,from)
 const radius=18,front=dot(from,g.b.f)
 if(front<=0||dot(from,delta)>0)return false
 if(g.merge?.shot!==a&&front<norm(from)*cos(T.cone*PI/180))return false
 const t=clamp(-dot(from,delta)/max(1e-8,dot(delta,delta)),0,min(1,g.guard/dt))
 if(norm(move(from,delta,t))>radius||!a.final&&blocked(g.p,prev))return false
 a.p=mix(prev,a.p,t);reflectShot(g,a);return true
}
