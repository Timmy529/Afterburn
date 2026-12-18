function ignite(){
 let g=G
 if(g.ignition>0||g.parryFx>.38)return
 g.ignition=.54;g.cut='burn';g.cutTime=0;g.cutSide=1
 sfx('boost');shock(0,.83,.31);g.snap=.45;burst(g.p,24,theme())
}
const beamBox=1.25,beamWarmup=.4
function beamPower(r){return r.tier>=3?360:240}
function warmBeam(g,dt){
 if(!g.dewCharge)return
 g.dewCharge=max(0,g.dewCharge-dt)
 if(g.dewCharge>1e-7)return
 g.dewCharge=0;g.kitTime=gearDuration();g.lock=g.lockGrace=0;g.enemy=null
 if(g.cut!=='parry'||g.cutTime>.18){
  g.cut='beam';g.cutTime=0;g.cutSide=1
  shock(.041,.65,.26)
 }
 burst(move(g.p,g.b.f,14),26,0x55eaff,.84);sfx('lance')
}
function heatStep(g,dt,firing){
 if(!settings.gunHeat){g.heat=g.vent=0;return}
 if(g.vent>0){
  g.vent=max(0,g.vent-dt);g.heat=g.vent/1.2
 }else if(!firing)g.heat=max(0,g.heat-dt*.52)
}
function heatShot(g){
 if(!settings.gunHeat)return
 g.heat=min(1,g.heat+g.gun/4)
 if(g.heat>=1-1e-6){g.vent=1.2;g.burst=0;sfx('vent');tell('VENTING', '#ff7862',.65)}
}
function drainBeam(g,e,dt){
 if(!activeKit(g,5))return
 if(run.tier<2&&g.gunLocked&&e)g.links.push(e)
 if(!g.links.length)return
 const pulse=g.clock>=(g.beamPulse||0)
 if(pulse){g.beamPulse=g.clock+.105;sfx('beam')}
 for(const f of g.links){
  hurtFoe(f,beamPower(run)*dt)
  if(pulse)burst(f.p,3,0x71fffa,.38)
 }
}
function weapons(dt){
 let g=G
 warmBeam(g,dt)
 const beam=activeKit(g,5),fire=held('KeyJ','Mouse0')||tap('KeyJ','Mouse0')||g.burst>0
 let e=aim()
 updateSight(g,e,dt)
 heatStep(g,dt,fire&&!beam&&!g.dewCharge)
 if(beam){
  if(fire){
   const incoming=g.bolts.find(a=>canShootPass(g,a))
   if(incoming){intercept(g,incoming);g.gun=0;g.links.length=0}
   else drainBeam(g,e,dt)
  }else g.links.length=0
  if(e?.hp<=0)e=null
 }else if(fire&&!g.dewCharge&&!g.vent){
  if(g.gun<=0){
   const incoming=g.bolts.find(a=>canShootPass(g,a))
   if(incoming)intercept(g,incoming);else fireMain(e)
   heatShot(g)
  }
 }else g.spin=max(0,g.spin-3*dt)
 if(g.school?.i!==6&&(tap('KeyK','Mouse2')||held('KeyK','Mouse2'))&&g.missCD<=0){
  if(!g.locked||(!g.ammo&&!activeKit(g,1))||!e||e.hp<=0){if(tap('KeyK','Mouse2'))tell(g.ammo||activeKit(g,1)?'HOLD TARGET IN BOX':'DEFEND TO RESTOCK','#ffd370',.65)}
  else launchRack(e)
 }
 if(tap('KeyB','KeyR')){
  if(g.bombCD){tell('BOMB   /   '+Math.ceil(g.bombCD)+'s','#ffcc69',.6);return}
  let m=bombSite();g.bombCD=g.bombSpan=bombDelay();sfx('missile')
  if(m)m.pending=true
  let point=move(g.p,g.b.f,108)
  g.bolts.push({p:g.p,m,e:m||{p:[point[0],4,point[2]]},t:0,kind:2,speed:682,c:0xffdf57})
  tell(m?'BOMB   /   ON TARGET':'BOMB RELEASE','#ffc555',.53)
 }
}
