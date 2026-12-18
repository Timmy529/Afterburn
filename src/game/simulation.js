function step(dt){
 let g=G
 g.cutTime+=dt
 if(g.freeze>0){
  // Freeze the spin and its active half with the incoming missile.
  if(mode==='play'&&tap('KeyL','Mouse1'))tryParry()
  if(mode==='play')for(let k of ['KeyF','KeyG','KeyV','KeyB','KeyK']){
   if(pressed.has(k))(g.buffer??={})[k]=g.cutTime
  }
  g.freeze-=dt;return
 }
 if(g.buffer){
  for(const [k,t] of Object.entries(g.buffer)){
   if(g.cutTime-t>.105){delete g.buffer[k];continue}
   if((k==='KeyF'||k==='KeyG')&&(g.spinTime||g.turn||g.roll))continue
   pressed.add(k);delete g.buffer[k]
  }
 }
 if(mode==='count'){
  let n=Math.ceil(g.count);g.count-=dt
  if(g.intro)g.intro=max(0,g.intro-dt)
  inputThrottle(dt);g.count=max(0,g.count);advanceIntro(g)
  if(g.count<=0){
   mode='play';sfx('go');g.school?tell('FLIGHT SCHOOL',ink(),1.2):g.contract?tell('HIGH STAKES',lime,1.25):g.race?tell('BOMB   /   '+g.target.label,ink(),1.6):g.boss?tell('BREAK THE TURRETS','#ff8296',1.65):tell('GO','#99ffac',.5)}
  else if(Math.ceil(g.count)<n)sfx('count')
  return
 }
 for(let a of ['wallCD','impactT','turnCD','kitTime','flareTime','gunGap','chipCD','skim','scan','ping','gearCD','whiff','ignition','fireGap','snap','hurt','hit','shield','noticeT','roll','rollCD','parryCD','parryFx','missCD','bombCD','release','gun','fire'])g[a]=max(0,g[a]-dt)
 g.shake=max(0,g.shake-dt*3.6);g.impact=max(0,g.impact-dt*2.85)
 g.clock+=dt
 for(let f of g.fx){f.p=move(f.p,f.v,dt);f.age+=dt}
 for(let t of g.traces)t.t-=dt
 g.traces=g.traces.filter(t=>t.t>0);g.fx=g.fx.filter(f=>f.age<f.life)
 if(mode==='down'||mode==='clear'){
  if(mode==='clear'){
   g.p=move(g.p,g.b.f,dt*g.base*.87);g.bank*=Math.exp(-dt*5)
  }
  if((g.end-=dt)<=0){if(mode==='down')gameOver();else pitStop()}
  return
 }
 if(mode!=='play')return
 if(g.swarm){swarmStep(g,dt);return}
 if((g.boss||g.race)){
  if((!mp?.coop||mp.host===g.seat)&&!clockHeld(g))g.timer=max(0,g.timer-dt)
  if(!g.timer&&(g.boss||g.deadline)){
   if(g.boss&&!g.boss.dead)endFlight(false,'Boss time expired')
   else beginSwarm(g)
   return
  }
 }
 if(tap('KeyL','Mouse1'))tryParry()
 checkReserves(g)
 if(run.mods.regen&&run.hp<floor(run.maxHp/2)&&g.clock-(g.lastHit||0)>=9){
  g.repairTime=(g.repairTime||0)+dt
  if(g.repairTime>=1){run.hp++;g.repairTime--}
 }
 if(tap('KeyV'))useGear()
 if(ewActive(g))silence(g)
 tickStyle(dt);shiftWalls(g);if(g.boss){if(!mp||mp.host===g.seat)updateBoss(g,dt);else serviceBoss(g,0)}movement(dt);if(G!==g)return;countLog(g,dt)
 if(mode!=='play')return
 weapons(dt)
 seekChain(g)
 if(!g.school&&!mp?.arena&&(!mp?.coop||mp.host===g.seat))cpu(dt)
 if(mode==='play')proximityMods(g,dt)
 if(mode!=='play')return
 driftFlares(g,dt);projectiles(dt)
 advanceSpin(g,dt);warningBeat(g)
 if(g.school)coach(g,dt)
 let attackers=g.foes.filter(e=>e.type==='Jet'&&e.hp>0&&!e.jam&&dist(e.p,g.p)<288).length
 let risk=max(g.race?g.pressure:0,g.altitudeTime?1:0,1-run.hp/run.maxHp,g.bolts.some(b=>!b.kind&&!b.chip)?.86:0,attackers*.23,g.hurt>0?1:0,(g.deadline||g.boss)&&g.timer<14?.8:0)
 g.danger=ease(g.danger,min(1,risk),risk>g.danger?7:1.3,dt)
}


