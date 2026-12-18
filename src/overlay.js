function timeStr(t){
 const ticks=floor(t*100+.00001)
 return pad(floor(ticks/6000))+':'+pad(floor(ticks/100)%60)+'.'+pad(ticks%100)
}
// Forecast one second along the entry ray, including drift braking.
function driftForecast(g){
 const to=g.base*min(g.race?T.brakeDrift/100:T.drift,run.throttle*.01)
 const path=[],dt=1/60
 let p=g.p,v=g.v
 for(let i=1;i<=60;i++){
  v=ease(v,to,9,dt)
  p=move(p,g.driftDir,v*dt)
  if(i%4)continue
  const z=p[2],last=path.length?path.at(-1).p:g.p
  const hit=p[1]<6||g.race&&(p[1]<courseFloor(g,z)+6||abs(p[0]-raceMid(g,z))>raceWidth(g,z)-10)||blocked(last,p)
  path.push({p,hit})
  if(hit)break
 }
 return path
}
function vectorPip(g,w,h){
 if(!g.drift||g.turn)return
 const c=ctx,ready=driftReady(g),color=ready?lime:ink(),path=driftForecast(g)
 let last=screen(view(g.p)).map(v=>v/scale),end=null
 c.save();c.lineCap='round';c.lineJoin='round'
 for(let i=0;i<path.length;i++){
  const {p,hit}=path[i],q=screen(view(p))
  if(q[2]<=1)break
  const x=clamp(q[0]/scale,31,w-31),y=clamp(q[1]/scale,51,h-43)
  const dx=x-last[0],dy=y-last[1],len=hypot(dx,dy)
  const stop=x!==q[0]/scale||y!==q[1]/scale
  if(len>1){
   const a=last[0]+dx*.17,b=last[1]+dy*.17
   const s=clamp(1.04-i*.057,.29,1)
   c.globalAlpha=i===0?.52:.9
   line(a,b,x,y,'#051630ed',s*8+2)
   line(a,b,x,y,hit?'#ff665e':color,s*4.5+1)
   if(i%3===1&&len>7){
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
    for(let k of [-1,1]){
     line(-8*s,k*s*9,1,0,dark,6);line(-8*s,k*9*s,1,0,white,2.7)
    }
    c.restore()
   }
  }
  last=[x,y];end={x,y,hit,stop}
  if(stop)break
 }
 if(end){
  const {x,y,hit,stop}=end
  c.translate(x,y);c.globalAlpha=1
  if(hit){
   for(let k of [-1,1]){line(-10,-10*k,10,10*k,dark,9);line(-10,-10*k,10,10*k,'#ff546d',5)}
  }else if(stop){
   c.rotate(Math.atan2(y-h*cam.cy,x-w*.5));poly([[-12,-12],[10,0],[-12,12],[-6,0]],color)
  }else{
   c.rotate(PI*.25)
   for(const [paint,b] of [[dark,7],[color,3]]){c.lineWidth=b;c.strokeStyle=paint;c.strokeRect(-8,-8,16,16)}
  }
 }
 c.restore()
}
function ribbonMap(g,x,y,r){
 const c=ctx,pos=g.p[2],base=g.p[0],k=r/1180
 c.save();c.translate(x,y)
 c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle='#060f23bf';c.fill();c.clip()
 c.translate(0,r*.37)
 const at=p=>[(p[0]-base)*k,-(p[2]-pos)*k]
 for(let z=pos-640;z<pos+1430;z+=45){
  const a=at(midPt(g,z)),b=at(midPt(g,z+45)),a1=raceWidth(g,z)*k,b1=raceWidth(g,z+45)*k
  poly([[a[0]-a1,a[1]],[a[0]+a1,a[1]],[b[0]+b1,b[1]],[b[0]-b1,b[1]]],'#62849f66')
  for(let s of [-1,1])line(a[0]+a1*s,a[1],b[0]+b1*s,b[1],'#a1c1d7c9',1.45)
 }
 for(const t of g.bends)if(t.degree>68&&t.z>pos&&t.z-pos<1400){
  const [x,y]=at(midPt(g,t.z))
  c.fillStyle=secondaryInk();c.fillRect(x-2.3,y-2.3,4.6,4.6)
 }
 for(let n of g.checkpoints)if(!n.done){
  const [x,y]=at(n.p);line(x-5,y,x+5,y,hex(n.c),n===g.nav?3:1)
 }
 for(let e of g.foes)if(e.hp>0&&!e.finish){
  const [x,y]=at(e.p);c.fillStyle=e.type==='Ace'?'#ff6fcf':red;c.fillRect(x-3,y-3,6,6)
 }
 if(!clockHeld(g)&&g.deadline&&g.timer<12){
  // The pursuit front closes on the player at the end of the clock.
  const sy=12+r*.45*g.timer/12
  for(let i=-2;i<=2;i++){
   const dx=i*13,dy=sy+abs(i)*3
   poly([[dx-5,dy+7],[dx,dy],[dx+5,dy+7]],red)
  }
 }
 c.rotate(headingOf(g.b));poly([[-6,7],[0,-10],[6,7],[0,4]],white);c.restore()
 ring(x,y,r,'#d8eaff88',1.5)
}
function padBadge(m,x,y){
 const c=hex(m.c),t=m.supply
 plate(x-80,y-16,160,32,'#041022ed',6)
 ctx.save();ctx.translate(x-60,y)
 if(t==='gear'){poly([[0,-12],[10,0],[0,12],[-10,0]],c);poly([[0,-6],[5,0],[0,6],[-5,0]],dark)}
 if(t==='fuel')poly([[3,-12],[-8,2],[-1,2],[-4,12],[8,-2],[1,-2]],c)
 if(t==='hull'){line(-10,0,10,0,c,6);line(0,-10,0,10,c,6)}
 if(t==='time'){ring(0,0,9,c,2.5);line(0,-6,0,0,c,2);line(0,0,5,3,c,2)}
 if(t==='ammo')for(const dx of [-7,0,7]){
  poly([[dx-2,-5],[dx,-10],[dx+2,-5],[dx+2,6],[dx-2,6]],c)
  line(dx-2,9,dx+2,9,c,2)
 }
 ctx.restore();line(x-41,y-9,x-41,y+9,c,1)
 label(t==='gear'&&G.charges===run.capacity?'GEAR FULL':padCaption(m),x+16,y,17,c,'center','Mono')
}
function raceHUD(g,w,h){
 const col=ink(),c=ctx,x=w*.5,t=touch?94:h-85
 const distance=trackDist(g,g.p[2]),flee=g.phase==='escape'
 const remaining=max(0,(flee?g.lapMeters:g.targetAt)-distance)
 const unitText=remaining>=1000?(remaining/1000).toFixed(1)+' KM':round(remaining)+' M'
 const bonus=g.padBonus?.phase===g.phase&&g.clock-g.padBonus.at<1.65
 const heldClock=clockHeld(g),urgent=!heldClock&&g.deadline&&g.timer<=12
 const paint=heldClock?lime:urgent?red:bonus||flee?lime:col
 // The dark, inactive clock is the next budget. It cannot tick early.
 plate(23,23,264,129,'#061225ea',10)
 c.fillStyle=paint;c.fillRect(23,23,4,129)
 label(pad(run.stage)+' / '+(g.deadline?'SAM':'PACE'),39,43,17,paint,'left','Mono')
 label(g.school?.i<16?'DRILLS':unitText,271,44,25,white,'right','Race')
 for(let i=0;i<2;i++){
  const rowY=77+29*i,on=i===+flee,cleared=!i&&flee
  const hue=on?paint:cleared?lime:'#99acc2'
  if(on){
   c.fillStyle=paint+'22';c.fillRect(31,rowY-14,251,28)
   poly([[36,rowY-5],[42,rowY],[36,rowY+5]],paint)
  }
  if(on&&heldClock)for(const x of [139,144])line(x,rowY-6,x,rowY+6,lime,3)
  label(i?'EXIT':'SITE',49,rowY,18,hue,'left','Mono')
  if(!on&&!cleared)label('NEXT',108,rowY,14,hue,'left','Mono')
  if(on&&heldClock)label('MAX',103,rowY,15,lime,'left','Mono')
  else if(on&&bonus)label('+'+g.padBonus.amount+'s',110,rowY,18,lime,'left','Mono')
  const seconds=on?g.timer:g.escapeBudget
  label(g.school?.i<16?'—':cleared?'PASSED':timeStr(seconds),270,rowY,on?25:20,on&&!urgent?white:hue,'right','Mono')
 }
 const info=g.target.done?'DESTROYED':flee?g.target.hp===g.target.max?'BYPASSED':'DAMAGE  '+round(100*(1-g.target.hp/g.target.max))+'%':g.target.label
 label(info,40,135,15,g.target.done?lime:white,'left','Mono')
 label('+'+g.log.strikeScore,269,135,16,paint,'right','Mono')
 bar(23,148,262,4,g.school?.i<16?g.school.i/16:1-clamp(remaining/(flee?g.exitDistance:g.targetAt),0,1),flee?secondaryInk():col,1)
 ribbonMap(g,w-150,96,69)
 if(!flee&&!g.target.done&&remaining<1580){
  const q=g.target,sy=touch?206:157
  plate(23,sy,264,39,'#071025dc',6)
  label('STRIKE   /   '+(q.pending?'BOMB AWAY':g.bombCD?'WAIT '+Math.ceil(g.bombCD)+'s':bombSite()===q?'DROP NOW':g.p[1]<=q.p[1]+8?'CLIMB':'BOMB ONLY'),39,sy+14,16,'#ffcc7b','left','Mono')
  bar(39,sy+27,229,6,clamp(1-remaining/1580,0,1),secondaryInk(),12)
  const [px,py,depth]=screen(view(q.p)),a=px/scale,b=py/scale
  if(depth>40&&a>28&&a<w-28&&b>24&&b<h-42&&q!==g.enemy)corners(a,b,24,22,red,11,3)
 }
 if(urgent&&g.timer>0){
  const risk=1-g.timer/12
  c.save();c.globalAlpha=.42+.4*abs(sin(g.clock*7))
  c.fillStyle=red;c.fillRect(0,h-5,w*risk,5);c.restore()
  plate(x-100,h-61,200,28,dark,5)
  label((flee?'EXIT':'SITE')+'   /   '+g.timer.toFixed(1)+' S',x,h-47,21,red,'center','Mono')
 }
 if(!touch){
  plate(23,t-29,244,91,'#051022cf',11)
  label(round(g.v*3.6),37,t+1,38,g.surge?lime:white,'left','Race');label('KM/H',128,t+6,15,col,'left','Mono')
  label(activeKit(g,3)?'FREE':g.dryTank&&!g.drift?(g.fuel>0?'LIFT':'EMPTY'):g.surge&&!g.drift&&!g.boost?'SURGE':throttleTag(g),249,t+1,16,g.surge?lime:col,'right','Mono')
  for(let j=0;j<2;j++){
   const v=j?g.fuel/run.maxFuel:run.hp/run.maxHp
   label(j?(activeKit(g,3)?'∞':g.slipUntil>g.clock?'SLIP':'FUEL'):activeKit(g,2)?'SAFE':'HULL',38,t+26+j*21,15,white,'left','Mono')
   bar(88,t+22+j*21,158,8,v,j?secondaryInk():col,14)
  }
  if(run.mods.reserve&&!g.reserveSpent)label('+',256,t+26,16,lime,'center','Mono')
  if(g.followUps?.length)label('CHAIN  ×'+g.followUps.length,36,t-42,16,lime,'left','Mono')
  storesHUD(g,w,h)
  const threat=g.bolts.some(a=>!a.kind&&!a.chip&&!a.dead)
  const rows=[['F','Roll',g.rollCD],['L','Parry',g.parryCD],...settings.manualSteer?[]:[['G','180°',g.turnCD]]].filter(a=>settings.fullHUD||a[2]||threat)
  if(settings.fullHUD)rows.unshift(['J',activeKit(g,5)?'DEW':run.jet.weapon,'∞'],['K',subs[run.secondary][1],activeKit(g,1)?'∞':'×'+pad(g.ammo)])
  if(rows.length){
   plate(w-267,h-127-rows.length*20,244,9+rows.length*20,dark,6)
   rows.forEach(([key,title,v],i)=>{
    const y=h-111-(rows.length-i)*20
    label(binding('Key'+key)+'  '+title,w-253,y,15,white,'left','Mono')
    label(typeof v==='string'?v:v?v.toFixed(1):'RDY',w-38,y,16,col,'right',key==='J'?'sans-serif':'Mono')
   })
  }
 }else{
  label('HULL',37,168,15,white,'left','Mono');bar(81,163,152,8,run.hp/run.maxHp,col,12)
  label('FUEL',37,188,15,col,'left','Mono');bar(81,183,152,8,g.fuel/run.maxFuel,secondaryInk(),12)
 }
 if(g.p[1]>g.ceiling-40&&!g.altitudeTime&&!g.radarShot)label('RADAR  '+round(g.ceiling-g.p[1])+'M',x,103,19,'#ffd678','center','Mono')
 if(g.combo.value>=1&&(g.combo.age<4||maxStyle(g))){
  let y=touch?186:h-(settings.fullHUD?286:246)
  label(styleRanks[floor(g.combo.value)]+'  ×'+factor().toFixed(1),w-35,y,34,g.combo.value>=4?lime:col,'right','Race')
  label(maxStyle(g)?'FUEL +  /  TIME HELD':g.combo.text,w-35,y+24,16,white,'right','Mono')
  bar(w-164,y+38,130,4,max(0,g.combo.hold/T.hold),secondaryInk(),12)
 }
 const range=g.nav.p[2]-g.p[2]
 if(settings.centerCues&&mode==='play'&&!g.altitudeTime&&!g.radarShot&&!g.impactT&&!g.oob){
  const ahead=stationAt(g,min(g.lapMeters,distance+clamp(g.v*.97,300,465)))
  const need=raceHeight(g,ahead)-g.p[1]
  const floorGap=g.p[1]-courseFloor(g,g.p[2])
  if((abs(need)>49||floorGap<30)&&g.p[1]<g.ceiling-40&&(floorGap<30||!g.bolts.some(a=>!a.kind&&!a.chip&&!a.pass))){
   const up=floorGap<30||need>0,dy=up?-1:1
   const y=h*cam.cy+dy*147,color=floorGap<30?red:col
   plate(x-50,y-11,100,22,'#061429cf',4)
   label((up?'CLIMB ':'DIVE ')+round(abs(need)),x,y,15,color,'center','Mono')
   for(let s of [-1,1])line(x,y+dy*21,x+s*12,y+dy*14,color,2)
  }
 }
 // The apex tape contracts to one mark as the jet approaches the turn.
 // A single cue occupies the same space regardless of steering mode.
 const bend=bendAt(g,g.p[2]),turnGap=bend?bend.apex-distance:Infinity
 if(mode==='play'&&settings.centerCues&&bend&&turnGap<min(760,g.v*1.72+90)&&turnGap>0&&!g.turn&&!g.oob&&!g.altitudeTime&&!g.radarShot&&!g.drift){
  const hard=bend.degree>68,hot=turnGap<max(g.v*.36,122)
  const paint=secondaryInk(),mark=hot&&hard?'DRIFT':bend.degree+'°'
  const y=h*.087
  c.save();c.translate(x,y)
  plate(-65,-16,130,32,'#031029ce',6)
  label(mark,-bend.dir*17,0,19,hot?white:paint,'center','Mono')
  c.scale(bend.dir,1)
  for(let j=0;j<(hard?3:2);j++) {
   const a=16+j*13
   poly([[a,-10],[a+7,-10],[a+16,0],[a+7,10],[a,10],[a+9,0]],paint)
  }
  const rail=62*clamp(turnGap/(g.v*1.72+90),0,1)
  line(-rail,15,rail,15,paint,3)
  c.restore()
 }
 if(g.noticeT<=0&&!g.altitudeTime&&!g.radarShot&&!g.impactT&&!g.oob&&g.clock<.32&&mode==='play'&&!g.reward){
  const help=touch?'AIM FOR THE CENTER':(padActive?'LEFT STICK':keyPair('KeyA','KeyD')+'  '+keyPair('KeyW','KeyS'))+'   /   AIM FOR CENTER'
  label(help,x,h*.175,18,white,'center','Mono')
 }
 if(g.nav===g.exit)label('EXIT  '+round(g.lapMeters-distance)+' M',x,h*.11,23,lime,'center','Mono')
 const cache=g.caches.find(c=>!c.done&&!c.pending&&c.p[2]-g.p[2]<800&&c.p[2]-g.p[2]>130)
 if(cache){
  const [px,py,pz]=screen(view(cache.p))
  if(pz>0){
   const sx=clamp(px/scale,90,w-90),sy=clamp(py/scale-67,80,h-80)
   padBadge(cache,sx,sy)
   const wait=g.bombCD>max(0,(cache.p[2]-g.p[2]+cache.zone)/max(1,g.vel[2]))
   if(!wait&&g.phase==='attack'&&(g.targetAt-trackDist(g,cache.p[2]))/max(1,g.base)<bombDelay()){
    plate(sx-84,sy+17,168,21,dark,4)
    label('SAVE FOR SITE',sx,sy+28,15,'#ffda52','center','Mono')
   }else if(wait){
    plate(sx-62,sy+17,124,21,dark,4)
    label('BOMB '+Math.ceil(g.bombCD)+'s',sx,sy+28,15,'#ff947b','center','Mono')
   }
  }
 }
 if(g.nav!==g.exit&&range>50){
  const v=view(g.nav.p),[tx,ty]=screen(v),sx=tx/scale,sy=ty/scale
  if(v[2]<1||sx<56||sx>w-56||sy<80||sy>h-90){
   const ang=Math.atan2(-v[1],v[0]),rx=min(w*.32,h*.46)
   c.save();c.translate(x+rx*cos(ang),h*cam.cy+h*.235*sin(ang));c.rotate(ang)
   poly([[-11,-12],[11,0],[-11,12],[-5,0]],col);c.restore()
  }
 }
}
function scoreReport(g){
 const r=g.result,detail=[g.boss?'Boss defeated':(g.target.done?'Destroyed':'Bypassed')+' · +'+g.log.strikeScore,timeStr(r.time)+' / '+timeStr(r.par)+' par',
 g.boss?g.log.launches+' launches · '+g.log.jukes+' jukes':g.log.centers+' apexes · '+g.log.perfect+' perfect',
 g.race?g.kills+' KOs · '+(g.log.raids+(g.target.done?1:0))+' objectives':g.kills+' KOs · '+g.parries+' parries',g.damageTaken+' damage']
 const rows=[1,0,2,3,4].map(i=>{
  const key=['Target','Time','Flight','Bonus','Hull'][i]
  const cap=(g.race?[15,60,10,10,5]:[30,25,20,15,10])[i],v=r.points[i]
  return '<div class="criterion"><div>'+(g.boss&&!i?'Orders':key)+'<b>'+v+'<small>/'+cap+'</small></b></div><div class="meter"><i style="width:'+100*v/cap+'%"></i></div><span>'+detail[i]+'</span></div>'
 }).join('')
 return '<section class="results"><div class="gradeBadge"><span>Grade</span><b>'+r.grade+'</b><span>'+r.total+' / 100</span></div><div class="criteria">'+rows+'</div></section>'+
 '<div class="finalLine"><span>Time +'+(g.log.timeScore||0)+'</span><span>Combat +'+(g.log.combatScore||0)+'</span><span>Orders +'+(g.log.objectiveScore||0)+'</span></div>'+
 '<div class="note">Track '+g.key+' · Style +'+(run.score-g.sectorStartScore-(g.log.timeScore||0)-(g.log.combatScore||0)-(g.log.objectiveScore||0)-(g.log.strikeScore||0))+' · Score '+scoreText(run.score)+'</div>'
}
function chooseRoute(){
 const next=G.goNext.track,here=G.track
 let choices=Array.from({length:9},(_,i)=>i).filter(i=>floor(here/3)!==floor(i/3)&&floor(next/3)!==floor(i/3)&&i%3!==here%3)
 G.alternate=choices[floor(random()*choices.length)]
 const name=i=>stages[floor(i/3)]+' / '+dayNames[i%3]
 panel('fork','Endless run    /    Stage '+pad(run.stage+1),'Choose a route',
  '<div class="guide"><div><strong>Standard</strong><p>'+name(next)+' · Standard route and escape time.</p></div><div><strong>High stakes</strong><p>'+name(G.alternate)+' · Narrower turns and two fewer seconds to escape. Finish to earn 2,500 bonus points before multipliers.</p></div></div>'+
  actions(btn('Standard','safe',true),btn('High stakes','bonus')),true,false)
 if(!padActive)$('panel').querySelector('[data-act="safe"]').focus({preventScroll:true})
}
function selectRoute(bonus){
 if(sub!=='fork')return
 if(bonus){
  const ix=run.stage
  run.skies.splice(ix,run.skies.length-ix,G.alternate)
  run.contract=ix+1
 }
 sub='';run.stage++;stageStart()
}
// A short card sits above the sight. World-space sparks and the wreck carry
// the impact away from the racing line without taking over the camera.
function battleCue(g,w,h){
 const r=g.reward,t=r?g.clock-r.at:999,c=ctx
 if(r&&t<1.1){
  const big=r.close,accent=big?'#ffdb4f':ink()
  const fade=min(1,(1.1-t)*4.8),kick=max(0,1-t*6)
  c.save()
  c.translate(w*.5-r.side*52*kick*kick,h*.173)
  c.globalAlpha=fade
  c.transform(1,0,-.19,1,0,0)
  c.scale(1+kick*.25,1+kick*.18)
  poly([[-129,-19],[124,-19],[138,-7],[120,23],[-118,23],[-136,11]],'#060c1fea')
  for(let i=0;i<3;i++){
   const a=-144-i*9
   poly([[a,-18],[a+6,-18],[a+6,18],[a,18]],i?accent:white)
  }
  line(-127,-19,124,-19,accent,3)
  label(r.chain>1?'SPLASH  ×'+r.chain:'SPLASH',0,-3,30,white,'center','Race')
  label(r.text+'  /  +'+r.fuel+' FUEL',0,15,14,accent,'center','Mono')
  c.restore()
 }
 if(!settings.centerCues||g.drift||g.oob||g.altitudeTime||g.radarShot||g.impactT)return
 if(g.draftHeat>.68&&!g.boost&&!g.enemy&&!g.release&&t>1.1&&!g.bolts.some(a=>!a.kind&&!a.chip)){
  label('DRAFT  +',w*.5,h*cam.cy+72,17,lime,'center','Mono')
 }
}

function schoolHUD(g,w,h){
 if(mode!=='play')return
 const d=g.school,i=d.i,k=inputHint,x=w/2,y=h*cam.cy
 const drift=k('Space','DRIFT')
 const steer=touch?'STICK':padActive?'LEFT STICK':k('KeyA')+' '+k('KeyD')+' / '+k('KeyW')+' '+k('KeyS')
 const bomb=k('KeyB','BOMB'),gun=k('KeyJ','FIRE'),roll=k('KeyF','ROLL')
 const hint=[
 [steer+'   •   Fly through a gate','Match the horizon. The radar shows the next gate.',w-150,96,73,73],
 [k('KeyQ','−')+' / '+k('KeyE','+')+'   •   Change throttle','Cruise  '+round(run.throttle)+'%    /    '+round(g.v*3.6)+' KM/H',144,h-83,125,37],
 [k('KeyC','BRAKE')+'   •   Hold the air brake',round(g.v*3.6)+' KM/H    /    Release to return to cruise.',144,h-83,125,37],
 [k('ShiftLeft','BOOST')+'   •   Hold for a burst','Right bar burns fuel. Bomb red crosses for 35% hull.',x+158,y,13,42],
 [drift+' + steer   •   '+(driftReady(g)?'Release now':'Build charge, then release'),'Dashes show travel. More angle builds fuel and thrust.',x,y+44,48,9],
 settings.manualSteer?['Pull through a loop   •   Reverse heading','Manual steer has no quick turn. Loop and roll back yourself. The course resets you.',x,y,64,54]:
  [k('KeyG','TURN')+'   •   Reverse heading','A loop over the top and a roll on the way down face you back at pursuit. The course resets you.',x,y,64,54],
 [gun+'   •   Track and destroy the MiG','Center the jet. Green brackets guide your shots.',x,y,h*cam.f*T.width+6,h*cam.f*T.height+6],
 ['Release primary fire',settings.gunHeat?'The inner ring cools. A full ring forces a vent.':'Heat is disabled in Settings. No vent required.',x,y,20,20],
 [k('KeyK','MSL')+'   •   Fire when the lock turns gold','The enemy ring fills to lock. Lower pips count missiles.',x,y+30,35,10],
 [k('KeyL','PARRY')+'   •   Parry on the white center flash','Face the missile. A reversal returns fire and ammo.',x,y-55,31,13],
 [roll+'   •   Roll on the double arrow above','A longer window lets you slip through. No ammo refund.',x,y-55,31,13],
 [roll+' on the double arrow below, then hold '+gun,'Roll past a rear missile. Shoot it ahead for ammo.',x,y+62,31,15],
 [k('KeyV','GEAR')+'   •   Deploy flares','Three uses per stage. The thin bar shows cooldown.',x,y-35,32,15],
 [bomb+'   •   Bomb the violet pad when green','Bomb for two more uses. Filled diamonds count uses.',x,y,39,39],
 ['Chain clean gates and kills for style','MAX holds the race clock and feeds afterburner fuel.',w-110,touch?204:h-(settings.fullHUD?264:224),92,40],
 ['Stay under the radar grid','Above it for 1s costs 30% hull per SAM. Stay low.',x-158,y,13,42],
 [bomb+'   •   Fly above the site and bomb on green','A direct hit fills hull, fuel, gear and ammo.',155,88,137,70],
 ['Boost through the green exit','EXIT time runs after the site. Later stages enforce it.',155,88,137,70]
 ][i]
 const [title,body,a,b,u,v]=hint
 const done=d.pass&&i<14,col=done?lime:'#ffdc74'
 if(!(touch&&(i===1||i===2)))corners(a,b,u,v,col,8,2)
 const width=min(w-30,604,touch?w*.62:w*.56),top=touch?h*.74:h-116
 plate(x-width/2,top,width,94,'#030c20ef',10)
 const caption=done?'CLEAR   /   '+drills[i].toUpperCase():title
 label('FLIGHT SCHOOL   /   '+pad(i+1)+' OF '+drills.length+'   /   '+drills[i].toUpperCase(),x,top+18,15,col,'center','Mono')
 label(caption,x,top+45,min(23,(width-32)*1.58/caption.length),white,'center','Mono')
 label(body,x,top+72,min(17,(width-32)*1.58/body.length),'#ceebff','center','Mono')
 bar(x-width/2+12,top+90,width-24,3,(i+Number(!!done))/drills.length,ink(),18)
}
