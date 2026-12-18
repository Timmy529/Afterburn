function fighterPose(g){
 let b=banked(g.b,modelBank(g))
 if(!g.spinTime)return b
 const t=1-g.spinTime/g.spinSpan,a=g.spinDir*TAU*t*t*(3-2*t)
 const bank=banked(g.b,.47*sin(t*PI)*g.spinDir+modelBank(g))
 return {u:bank.u,f:axis(bank.f,bank.r,a),r:axis(bank.r,bank.f,-a)}
}
// The quick turn is a half Cuban eight. The jet pitches up past inverted
// until it is diving back the way it came, rolls upright on the dive and eases
// level at the altitude it started from. Every rotation and the airspeed start
// and stop with zero rate, so nothing in it snaps. Times are fractions of the
// maneuver: the loop ends at LOOP, the roll runs ROLL[0] to ROLL[1], the
// level-off starts at LEVEL, and the jet is slowest at TOP.
const TURN={LOOP:.56,ROLL:[.5,.8],LEVEL:.74,TOP:.41,SLOW:.42}
const easeIn=x=>x*x*(3-2*x)
// The jet's frame at progress t: s is 1 to loop up and -1 to loop down, dir
// the roll direction and d the extra pitch past 180 degrees.
function turnFrame(b,s,dir,d,t){
 const q=clamp(t/TURN.LOOP,0,1),A=s*(PI+d)*q*q*q*(q*(q*6-15)+10)
 const c=PI*dir*easeIn(clamp((t-TURN.ROLL[0])/(TURN.ROLL[1]-TURN.ROLL[0]),0,1))
 const p=s*d*easeIn(clamp((t-TURN.LEVEL)/(1-TURN.LEVEL),0,1))
 const f=axis(b.f,b.u,A),u=axis(b.u,b.f,-A),r=axis(b.r,u,c),up=axis(u,b.r,-c)
 return {f:axis(f,up,p),u:axis(up,f,-p),r}
}
// Airspeed as a fraction of entry speed: it bleeds off up the loop, is
// slowest hanging over the top, and comes back through the roll and dive.
function turnSpeed(t){
 return t<TURN.TOP?1-(1-TURN.SLOW)*easeIn(t/TURN.TOP):TURN.SLOW+(1-TURN.SLOW)*easeIn((t-TURN.TOP)/(1-TURN.TOP))
}
// Plan the whole path before committing to it. The extra pitch is solved so
// the jet levels out at its entry altitude. Structures, rotors, the ceiling
// and the floor all count; null means there is no room.
function turnPlan(g,s,dir){
 const N=72,b=g.b,span=T.turnTime,step=g.v*span/N
 const fly=(d,each)=>{
  let p=g.p.slice()
  for(let i=0;i<N;i++){
   p=move(p,turnFrame(b,s,dir,d,(i+.5)/N).f,step*turnSpeed((i+.5)/N))
   each?.(p,i+1)
  }
  return p[1]-g.p[1]
 }
 // More pitch past 180 makes a steeper dive and a lower exit.
 let lo=.12,hi=1.25
 for(let k=0;k<24;k++){const d=(lo+hi)/2;if(s*fly(d)>0)lo=d;else hi=d}
 const d=(lo+hi)/2,ys=[0],path=[g.p.slice()]
 fly(d,(p,i)=>{ys[i]=p[1]-g.p[1];path[i]=p})
 if(abs(ys[N])>6)return null
 for(let i=2;i<=N;i+=2){
  const q=path[i],top=g.race?courseTop(g,q[2]):g.ceiling||420,floor=g.race?courseFloor(g,q[2]):0
  if(q[1]>top-14||q[1]<floor+12)return null
  if(g.solids.some(o=>dEye(o,q)<15))return null
  if(g.rotors.some(r=>dist(r.p,q)<r.r+24))return null
 }
 // The camera parks beside the path where the jet passes it mid-roll.
 const mid=path[round(N*.66)],eye=move(move(mid,b.r,-dir*34),b.u,s*10)
 return {s,d,ys,N,eye,height:max(...ys.map(abs))}
}
function turnAltitude(plan,t){
 const x=clamp(t,0,1)*plan.N,i=min(plan.N-1,floor(x))
 return plan.ys[i]+(plan.ys[i+1]-plan.ys[i])*(x-i)
}
function maneuver(g,x,dt){
 if(!g.turn&&!g.roll&&!g.spinTime){
  if(tap('KeyG','Mouse3')&&!g.turnCD&&!settings.manualSteer){
   // Manual steer flies its own reversals, so it has no quick turn.
   // A half loop with a half roll: pull up through 180 degrees of pitch while
   // rolling 180 degrees, leaving the jet upright on the reverse heading.
   // Without headroom it loops downward, and without room either way it
   // falls back to a flat reversal.
   const dir=Math.sign(x)||1
   g.turnPlan=turnPlan(g,1,dir)||turnPlan(g,-1,dir)
   g.turnPitch=g.turnPlan?.s||0
   g.turnV=g.v;g.turnY=g.p[1];g.turnEye=null
   if(!g.turnPitch)g.v*=.62
   g.turn=g.turnSpan=g.turnPitch?T.turnTime:T.turnTime*.42
   // The cooldown runs from the end of the maneuver, not its start.
   g.turnCD=g.turnSpan+T.flipCD*Math.pow(.8,run.mods.flip||0);g.turnDir=Math.sign(x)||1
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
  const plan=g.turnPlan
  g.b=turnFrame(b,plan.s,g.turnDir,plan.d,t)
  if(!g.turn&&!settings.manualSteer)g.b=levelFrame(headingOf(g.b),0)
  g.bank=0
  g.v=g.turnV*turnSpeed(t);g.vel=mul(g.b.f,g.v)
  // Hold the planned altitude so the jet always levels out where it entered.
  if(dt>0)g.vel[1]=(g.turnY+turnAltitude(plan,t)-g.p[1])/dt
  return true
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
