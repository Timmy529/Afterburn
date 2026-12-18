// Radar fire has its own clock. Regular missile defenses, scenery and
// boss transitions never touch a committed penalty.
const radarSpan=.30
const radarInterval=g=>g.radarArmed?T.radarGap:T.radarGrace
const radarRemaining=g=>max(0,radarInterval(g)-g.radarAge)
function radarImpact(g){
 if(!g.radarShot)return
 const damage=g.radarShot.damage
 g.radarShot=null
 g.log.radarHits++
 g.impactSource='RADAR SAM';g.impactLoss=min(run.hp,damage);g.impactT=.56
 g.missileHit=g.clock;g.hurt=.46
 loseStyle();takeHullDamage(damage,true)
 burst(g.p,34,0xff2443,1.38);sfx('hurt');shock(.032,1.25,.32)
 if(!run.hp)endFlight(false,'Radar ceiling breached')
}
function ceilingCheck(dt){
 const g=G
 if(mode!=='play')return
 if(g.radarShot&&(g.radarShot.age+=dt)+1e-8>=radarSpan){
  radarImpact(g);if(mode!=='play')return
 }
 if(g.p[1]<=g.ceiling){
  g.altitudeTime=0;g.radarSafe+=dt
  // A single frame under the moving grid should not buy a fresh second.
  if(g.radarSafe+1e-8>=.5){g.radarAge=0;g.radarArmed=false}
  return
 }
 if(!g.altitudeTime&&!g.radarAge&&!g.radarArmed)sfx('alarm')
 g.radarSafe=0;g.altitudeTime+=dt;g.radarAge+=dt
 const interval=radarInterval(g)
 if(g.radarAge+1e-8<interval)return
 g.radarAge=max(0,g.radarAge-interval);g.radarArmed=true
 const damage=max(1,round(run.maxHp*T.radarLoss/100))
 g.radarShot={damage,age:0,side:g.log.radarShots++%2?1:-1}
 sfx('missile')
}
