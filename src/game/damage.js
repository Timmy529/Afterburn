function hurtFoe(e,d,bomb=false){
 if(e?.pilot!=null){localHit(e,d);return}
 if(e===G.target&&!bomb)return
 if(!e||e.sealed||e.protect>0||e.hp<=0||e.finish||e.done)return
 let g=G
 const loss=e===g.target?e.hp:min(e.hp,d*run.power*(ewActive(g)&&run.tier>=3&&e.jam>0?1.5:1))
 e.hp-=loss;e.hit=.11;g.hit=.16
 if(e===g.target){
  const damage=e.max-e.hp
  const credit=round(2400*damage/e.max)-g.log.strikeScore
  if(credit)earn(credit,'strike')
  g.log.targetDamage=round(damage)
  if(!e.hp){
   e.done=true;g.log.targetKill=true;g.log.targetBonus=2200
   run.hp=run.maxHp
   g.fuel=run.maxFuel;g.dryTank=false
   resupplyGear(g,run.capacity);loadAmmo(g,run.rack)
   if(mp?.coop)revive(g,true)
   earn(2200,'strike');style('TARGET DOWN',1.8)
   g.kills++;run.kills++
   for(const t of g.foes)if(t.battery){t.hp=0;t.done=true}
   burst(e.p,86,e.c,3);shock(.061,1.24,.63);sfx('wreck')
   tell('FULL RESUPPLY   +2200',lime,1.22)
  }
  return
 }
 if(e.hp)return
 if(g.heavy?.e===e)g.heavy=null
 if(run.mods.reset&&g.kitTime>0&&g.extended<3&&(!e.kind||e.mount)){
  g.extended+=.5;g.kitTime+=.5;g.gearCD=max(g.gearCD,g.kitTime);g.coolSpan=g.gearCD-g.kitTime
  if(run.gear===0)g.flareTime=g.kitTime
  if(run.gear===4)g.scan=g.kitTime
 }
 const isAircraft=g.race&&(e.interceptor||e.type==='Ace')
 burst(e.p,isAircraft?23:54,0xff394c,1.16)
 if(!isAircraft){sfx('boom');shock(.014,.37,.16)}
 if(e.mount){
  run.hp=min(run.maxHp,run.hp+run.vamp);run.kills++;g.kills++
  markDone(e);return
 }
 if(e.kind){markDone(e);return}
 if(isAircraft)wreck(g,e)
 if(e.type==='Ace'){
  e.stun=g.race?min(2.8,T.stun*.5):T.stun
  if(g.race){e.evade=e.launch=e.attack=e.flame=0;e.speed*=.69;e.wake=[]}
 }
 if(e.type==='Jet'&&g.boss?.gate)reduceShield(g.boss,3)
 if(e.interceptor){
  g.log.dogKills++
 }
 run.hp=min(run.maxHp,run.hp+run.vamp)
 if(isAircraft){g.kills++;run.kills++;return}
 style(g.roll?'BARREL SHOT':g.drift?'DRIFT KILL':g.boost?'BURN KILL':e.type==='Ace'?'ACE':e.type==='Turret'?'TURRET':'SPLASH',g.drift||g.boost||g.roll?1.38:.83)
 const credit=earn(T.ko,'combat');run.kills++;g.kills++
 tell(e.type==='Ace'?'ACE DOWN':'SPLASH   +'+credit,'#ffd749',.79)
}
