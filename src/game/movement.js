// The assisted frame tracks a heading and an elevation in world space. Its
// visual bank lives separately so neither rolling nor a reversal can invert it.
function levelFrame(heading,pitch){
 const a=clamp(pitch,-T.pitchCap*PI/180,T.pitchCap*PI/180)
 return basis([sin(heading)*cos(a),sin(a),cos(heading)*cos(a)])
}
function headingOf(b){
 return hypot(b.f[0],b.f[2])>.0001?Math.atan2(b.f[0],b.f[2]):Math.atan2(-b.r[2],b.r[0])
}
const elevationOf=b=>Math.asin(clamp(b.f[1],-1,1))
function selectSteering(manual){
 if(manual===settings.manualSteer)return
 settings.manualSteer=manual
 if(!G||!run)return
 const g=G
 // Keep the nose and flight path continuous. The assisted limit also
 // applies when switching out of a vertical or inverted maneuver.
 g.b=manual?banked(g.b,g.bank):levelFrame(headingOf(g.b),elevationOf(g.b))
 g.turn=g.bank=g.yaw=g.pitch=g.pitchHold=g.rollRate=0
}
function freeAttitude(b,yaw,pitch,roll){
 // Rotate about the jet's own axes. Rebuild an orthonormal frame without
 // using world up, including when the nose passes the zenith or nadir.
 let forward=axis(b.f,b.r,yaw),right=axis(b.r,b.f,-yaw)
 const f=unit(axis(forward,b.u,pitch)),u=unit(cross(f,right))
 return banked({f,r:unit(cross(u,f)),u},roll)
}
const driftResponse=(response,x,yaw)=>response*(1-T.driftWeight*.01*(x===0?.62:x*yaw<0?.72:1))
function pilotFlight(g,x,y,rudder,turn,response,dt){
 const free=settings.manualSteer,sliding=g.drift
 let yawAxis=sliding?clamp(x+rudder,-1,1):rudder*T.rudder
 if(sliding){
  // Ease outward rotation near broadside. Keep countersteering responsive.
  const path=unit(g.vel),limit=clamp(dot(path,g.b.f)/.55,0,1)
  if(yawAxis*dot(path,g.b.r)<0)yawAxis*=limit
  if(y*dot(path,g.b.u)<0)y*=limit
 }
 // The nose loads up slowly under pressure. Centering the stick damps
 // excess yaw. Full opposite lock still breaks the slide promptly.
 const yawResponse=sliding?driftResponse(response,yawAxis,g.yaw):response
 g.yaw=ease(g.yaw,turn*yawAxis,yawResponse,dt)
 g.pitchHold=free&&abs(y)>.86&&Math.sign(y)===Math.sign(g.pitch)?(g.pitchHold||0)+dt:0
 const loop=1+(T.loop-1)*clamp((g.pitchHold-.23)/.27,0,1)
 g.pitch=ease(g.pitch,y*turn*T.pitch*(sliding?1:loop),sliding?driftResponse(response,y,g.pitch):response,dt)
 if(free){
  // Pitch into a held bank to turn. Drift hands lateral input to yaw
  // immediately, leaving whatever bank the player chose untouched.
  g.bank=0
  g.rollRate=sliding||!x?0:ease(g.rollRate,x*T.roll,response*1.65,dt)
  g.b=freeAttitude(g.b,g.yaw*dt,g.pitch*dt,g.rollRate*dt)
 }else{
  const maxBank=min(T.bank,1.21)
  const recenter=sliding?22:5+T.level*2
  g.bank=ease(g.bank,sliding?0:x*maxBank,sliding||!x?recenter:response,dt)
  // Automatic back pressure through the bank generates the horizontal
  // turn. Compensate the vertical component so a level turn holds height.
  const coordinated=sliding?0:turn*sin(g.bank)/sin(maxBank)
  const heading=headingOf(g.b)+(coordinated+g.yaw)*dt
  const pitch=elevationOf(g.b)+g.pitch*dt
  g.b=levelFrame(heading,pitch)
 }
}
const modelBank=g=>g.bank+(g.roll>0?TAU*g.rollDir*(1-g.roll/g.rollSpan):0)
function pilotAxis(v){
 const a=abs(v)
 return v*(1-T.curve/100*(1-a))
}
function inputThrottle(dt){
 const n=+held('KeyE','Equal')-held('KeyQ','Minus')
 const tapStep=+tap('KeyE','Equal')-tap('KeyQ','Minus')
 throttle(tapStep?tapStep*5:dt*T.slew*clamp(n+(stick.throttle||0),-1,1))
}
const driftCharge=g=>g.race?T.apexHold:T.driftHold
const driftReady=g=>g.drift&&g.driftAge+1e-8>=driftCharge(g)&&g.bankCharge>0
function cancelDrift(g){
 g.drift=false;g.driftDir=null;g.driftGain=g.bankCharge=g.driftAge=g.release=0
}
// Integrate angled time once for both rewards. Fuel capacity limits the
// refill only. A full tank still earns the same exit at a given angle.
function chargeDrift(g,dt){
 const degrees=Math.acos(clamp(dot(g.driftDir,g.b.f),-1,1))*180/PI
 if(degrees<5-1e-6)return
 const t=clamp((degrees-5)/75,0,1)
 const rate=lerp(1/T.driftSlow,1/T.driftFast,t)*run.charge
 g.driftAge+=dt
 const old=g.bankCharge
 g.bankCharge=min(1,old+dt*rate)
 const gain=(g.bankCharge-old)*T.driftCap*.01
 g.driftGain+=gain
 g.fuel=min(run.maxFuel,g.fuel+gain*run.maxFuel)
}
const steeringRate=g=>run.hand*(run.jet.agility/83)*T.turn*(g.race?1.21:1)
function awardSkim(g,label){
 g.skim=1.25;g.log.skims++
 if(g.race){g.fuel=min(run.maxFuel,g.fuel+11);sfx('flyby',Math.sign(g.p[0]-raceMid(g,g.p[2]))*.73)}
 style(label,.73);earn(95)
 if(run.mods.razor){g.combo.hold+=2;g.fuel=min(run.maxFuel,g.fuel+10)}
}
function proximityMods(g,dt){
 if(!run.mods.drafting&&!run.mods.razor)return
 const axis=basis(unit(g.vel))
 let wake=false
 for(const e of g.foes){
  if((e.type!=='Ace'&&e.type!=='Jet')||e.hp<=0||e.finish||e.stun>0)continue
  const rel=subV(e.p,g.p),[x,y,z]=see(axis,rel)
  if(run.mods.drafting&&z>16&&z<360&&abs(x)<85&&abs(y)<65&&!blocked(g.p,e.p))wake=true
  if(!run.mods.razor)continue
  const prev=e.shaveOffset
  e.shaveOffset=rel
  const stale=e.shaveAt==null||g.clock-e.shaveAt>.12
  e.shaveAt=g.clock
  if(!prev||stale||g.skim||g.wallCD||g.shield||e.bump||g.v<g.base*.65)continue
  const last=dot(prev,axis.f)
  if((last>0)===(z>0)||dist(prev,rel)>120)continue
  const offset=mix(prev,rel,last/(last-z)),d=norm(offset)
  if(d>=18&&d<=65&&!blocked(g.p,add(g.p,offset)))awardSkim(g,'CLOSE SHAVE')
 }
 if(!run.mods.drafting)return
 if(wake)g.slipUntil=g.clock+1
 if(wake||g.clock<(g.slipUntil||0)){
  g.fuel=min(run.maxFuel,g.fuel+37*dt)
  g.draftHeat=1
 }else if(!g.race)g.draftHeat=0
}
function movement(dt){
 let g=G,j=run.jet,vector=j.i===4,x=clamp(+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x,-1,1)
 let y=clamp(+held('KeyW','ArrowUp')-held('KeyS','ArrowDown')+stick.y,-1,1)
 inputThrottle(dt);g.base=cruise(g);x=pilotAxis(x);y=pilotAxis(y)
 const rudder=pilotAxis(clamp(+held('KeyX')-held('KeyZ')+(stick.rudder||0),-1,1))
 const reversing=maneuver(g,x,dt)
 // A new lateral press with dodge chooses the spin direction. An existing
 // bank or slide continues to receive its normal steering input.
 if(g.roll&&g.rollSelect&&Math.sign(x)===g.rollSelect)x=0
 else g.rollSelect=0
 g.steerX=x
 let brake=held('KeyC','ControlLeft','ControlRight')
 let drift=held('Space')
 if(reversing||g.stagger>T.pushTime*.61){cancelDrift(g);drift=false}
 const trigger=held('ShiftLeft','ShiftRight')
 if(!trigger)g.dryTank=false
 const boost=trigger&&(activeKit(g,3)||!g.dryTank&&g.fuel>0)&&!brake&&!drift&&!reversing&&!g.stagger
 if(boost&&!g.boost)g.log.bursts++
 const launch=!drift&&driftReady(g)&&T.sling>0
 if(drift&&!g.drift){
  g.driftDir=norm(g.vel)>.01?unit(g.vel):g.b.f.slice()
  g.driftGain=g.yaw=g.pitch=0
  sfx('slide');g.release=g.driftAge=0;g.launchPower=0;g.bankCharge=0;g.driftSteered=false;shock(0,.44,.11)
 }
 if(launch){
  const power=g.launchPower=g.bankCharge
  g.release=T.sling*power*(run.sling?1.8:1)*(j.i===5?1.4:1)
  {g.log.launches++;style('SLINGSHOT',.95);earn(130)}
  if(g.race){
   const m=trackDist(g,g.p[2])
   const bend=g.bends.find(a=>a.degree>=47&&m>a.apex-96&&m<a.exit+168)
   if(bend&&abs(headingOf(g.b)-bend.to)<.53&&!g.wallCD){
    g.log.apexSlides++
    style('DRIFT EXIT',1.6);earn(220)
   }
  }
  g.yaw=g.pitch=0;g.snap=.38*power;shock(0,.59*power,.29*power)
  if(!boost)sfx('boost')
 }
 if(boost&&!g.boost)ignite()
 // A centered gate carries speed on throttle.
 if(g.race){
  g.surge=max(0,g.surge-dt)
  if(brake||drift||reversing||run.throttle<60)g.surge=0
 }
 if(boost&&!activeKit(g,3)){
  g.fuel=max(0,g.fuel-dt*run.cost*T.cost)
  if(!g.fuel)g.dryTank=true
 }
 g.drift=drift;g.boost=boost
 let burn=boost||g.release>0,flow=g.surge?min(1,g.surge*1.4):0
 const thrust=boost?1:g.release>0?g.launchPower:0
 g.burn=ease(g.burn,burn?thrust:flow*.53,11,dt);g.sweep=ease(g.sweep,burn?thrust:flow*.39,5.5,dt)
 g.driftT=ease(g.driftT,drift?1:0,9,dt)
 const steering=steeringRate(g)
 const turn=steering*(drift?T.driftTurn:brake?(vector?2.07:1.34):burn&&!(activeKit(g,3)&&run.tier>=3)?T.burnTurn:1)
 let response=T.response*j.handling/82
 // Commit the exact sightline on release before interpreting the next input.
 if(reversing)g.rollRate=g.pitchHold=0
 else if(!launch)pilotFlight(g,x,y,rudder,turn,response,dt)
 if(drift)chargeDrift(g,dt)
 let pct=run.throttle/100
 const top=(boost&&activeKit(g,3)&&run.tier>=2?1.12:1)*j.boost/j.speed*T.burn*(g.race?T.raceTop/T.racePace:1)
 const exitTop=max(pct,top*(g.race?.89:1))
 let speed=boost?top:g.release>0?lerp(pct,exitTop,thrust):drift?min(g.race?T.brakeDrift/100:T.drift,pct):brake?min(pct,vector?.08:T.braking/100):pct*(1+T.centerKick*.01*flow)
 // Speed returns gradually while steering stays live.
 g.stagger=max(0,g.stagger-dt)
 if(g.stagger)speed=min(speed,max(.19,pct*(1-.60*g.stagger/T.pushTime)))
 if(launch&&!g.stagger)g.v=max(g.v,lerp(g.v,g.base*speed,min(1,T.slingKick*.01*g.launchPower*(run.mods.pressure?1.15:1))))
 // The quick turn's loop flies its own planned speed and path.
 const looping=reversing&&g.turnPitch
 if(!looping)g.v=ease(g.v,g.base*speed,g.stagger?3.65:drift?9:g.race&&burn?T.burnAccel*2:g.race&&!burn&&g.v>g.base*pct?6:burn?T.burnAccel:flow?7:brake&&!drift?T.brakeForce:T.thrust,dt)
 if(reversing&&!looping)g.v=min(g.v,g.base*.37)
 // Dodge is an extra rotation of the model. It cannot brake or redirect flight.
 if(!looping)g.vel=launch?mul(g.b.f,g.v):drift?mul(g.driftDir,g.v):
  mul(unit(mix(g.vel,mul(g.b.f,g.v),1-Math.exp(-dt*(burn?17:vector?14:11)))),g.v)

 // Camera offset follows actual lateral velocity, never a simulated roll.
 const slip=drift&&g.v>1?clamp(-dot(g.vel,g.b.r)/g.v,-1,1):0
 g.slip=ease(g.slip,slip,drift?10:8,dt)
 offSurface(g,dt)
 if(g.lensSpeed!=null)g.lensSpeed=g.stagger?ease(g.lensSpeed,g.v,11,dt):null
 let prev=g.p
 g.p=move(g.p,g.vel,dt)
 g.lastPos=prev

 collide(prev)
 if(mode!=='play')return
 const edge=g.race?raceWidth(g,g.p[2])-abs(g.p[0]-raceMid(g,g.p[2])):Infinity
 const enhanced=!!run.mods.razor
 const flying=boost||drift||enhanced&&g.v>=g.base*.65
 if(flying&&!g.wallCD&&!g.shield&&!g.skim){
  const terrain=g.solids.some(o=>dEye(o,g.p)<(enhanced?30:14))||edge<(enhanced?38:22)&&edge>10
  if(terrain)awardSkim(g,drift?'RAIL SLIDE':'NEAR MISS')
 }
 if(g.race)g.ceiling=courseTop(g,g.p[2])
 ceilingCheck(dt)
 if(mode!=='play')return
 if(g.race)raceStep(g,dt,prev)
 else{
 g.oob=hypot(g.p[0],g.p[2])/1450
 if(g.oob>1.12){
  g.b=basis(unit(subV([0,149,0],g.p)))
  if(!settings.manualSteer)g.b=levelFrame(headingOf(g.b),elevationOf(g.b))
  cancelDrift(g);g.turn=g.rollRate=g.slip=g.bank=0;g.vel=mul(g.b.f,g.base);g.shield=1
  if(!mp?.arena)g.timer-=2;g.p=move(g.p,g.b.f,48);g.yaw=g.pitch=0;tell(mp?.arena?'TURNBACK':'TURNBACK    -2 SEC','#ff4765')
 }
 for(let m of openGoals())if((m.kind==='REACH'||m===g.exit)&&dist(m.p,g.p)<m.radius)markDone(m)
 if(tap('KeyT')){
  let open=openGoals()
  if(open.length)g.nav=open[(open.indexOf(g.nav)+1)%open.length]
 }
 }
 if((g.wakeAge+=dt)>.012){
  let b=banked(g.b,modelBank(g)),w=[8.25-g.sweep*3.35,6.7,5.25,6.8,5.95,6.55][j.i]
  g.wakeAge=0;g.wake.push({p:g.p,b,w,burn:g.burn,drift:g.driftT,t:g.clock})
  if(g.wake.length>60)g.wake.shift()
  if(drift||burn)for(let s of [-1,1])particle(localPt(g.p,b,w*s,0,-5),mul(g.b.f,-16-random()*16),drift?(monoPalette()?0xff396b:accentColor()):theme(),.16+random()*.38,.27+random()*.32,1)
 }
}
