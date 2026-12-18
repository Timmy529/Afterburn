const sectors=['VANE WORKS','SKYLINE','ALPINE RIFT']
function spline(v,z){
 const u=clamp(z*.0025,0,v.length-1),i=floor(u),f=u-i
 const a=v[max(0,i-1)],b=v[i],c=v[min(i+1,v.length-1)],d=v[min(i+2,v.length-1)]
 return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
}
// 105 spans of 400 m. Each sector has its own silhouette and height profile.
const parts=['BREAKAWAY','UNDERPASS','BATTERY','RIDGELINE','RAZORBACK','FLOODWAY','REDLINE']
const lengthZ=6000
// Generate a point-to-point track. Reserve enough straight track for each
// fork, relay and carrier, then pack an irregular series of arcs between them.
// All coordinates and encounters replay from the stage seed.
function planCircuit(g){
 const rand=rng(g.seed^0x41c64e6d),flip=()=>rand()<.5?1:-1
 const sections=g.sections,ends=[2440,4440,13700,16400,20400,22500,25700,27600,33560,38500]
 const keep=ends.map(z=>[z,464])
 keep.push([29500,1350])
 const safe=(z,k=0)=>keep.every(([x,r])=>abs(z-x)>=r+k)
 g.key=(g.seed>>>0).toString(36).toUpperCase().padStart(7,'0')
 const turns=[],chicanes=[]
 let side=flip()
 for(let i=0;i<sections;i++){
  const base=i*lengthZ
  const first=base+(i===0?645:360)+round(rand()*210)
  const last=base+(i===sections-1?5130:5670)
  const spacing=672+rand()*258-min(112,g.level*9)
  const bends=[]
  for(let t=first;t<=last;){
   if(!safe(t)){t+=61;continue}
   bends.push(t)
   t+=round(spacing*(.83+.42*rand()))
  }
  if(i===sections-1&&last-bends.at(-1)<550)bends.pop()
  // Change rhythm between sweepers, tight alternating esses and double
  // apex bends. The exit line of one arc is the entry line of the next.
  for(let j=0;j<bends.length;j++){
   const t=bends[j]
   const split=j>0&&j+1<bends.length&&rand()<.19&&bends[j+1]-t<=978
   const angle=split?round(9+rand()*21):round(48+rand()*13+g.skill*3)
   const radius=split?295+rand()*60:196+rand()*68-g.skill*17
   turns.push([t,side*angle,round(radius)])
   if(!split)side=-side
  }
 }
 turns.push([41175,0,300])
 turns.splice(turns.findIndex(a=>a[0]>28500),0,[28500,0,257])
 let prev=0
 for(let i=0;i<turns.length;i++){
  const [to]=turns[i],space=to-prev
  if(prev&&space>622&&rand()<.72+.14*g.tight){
   const middle=round(prev+space*(.4+.2*rand())),sign=flip()
   if(safe(middle,-90)){
    chicanes.push([middle,sign])
    if(space>1040&&safe(middle+263,-90)&&rand()<.43)chicanes.push([middle+263,-sign])
   }
  }
  prev=to
 }
 chicanes.push([41540,side],[41800,-side])
 // Broad crests alternate with descents into the district below. Each peak
 // has a crossing that requires climbing or diving before the next turn.
 const altitude=rng(g.seed^0x793b19ad)
 g.landmarks=[];g.hills=[]
 const caveStart=[30600,7600,7600][g.biome],caveEnd=caveStart+[1360,1440,1680][g.biome]
 g.tube=[caveStart,caveEnd];g.tubes=[g.tube]
 const extras=[[11440,12400],[35440,36720],[17360,18320],[23200,24080]]
 for(let i=0;i<min(4,floor(g.level/3));i++)g.tubes.push(extras[i])
 for(let i=0;i<sections;i++){
  const high=round((g.biome===2?333:g.biome===1?302:351)+altitude()*66)
  const low=round(75+altitude()*25)
  const crest=5+floor(altitude()*5)
  const trough=i%2===0?12:2
  const knots=[[0,i?142:125],[crest,high],[trough,low],[15,142]]
  if(i===floor(caveStart/lengthZ)){
   knots.splice(1,2,[round((caveStart-i*lengthZ)/400),102],[Math.ceil((caveEnd-i*lengthZ)/400),92],[12,high-22])
  }
   knots.sort((a,b)=>a[0]-b[0])
  for(let j=0;j<15;j++){
   let k=knots.findIndex(a=>j<a[0]),[a,y]=knots[k-1],[b,v]=knots[k]
   const f=(j-a)/(b-a)
   g.hills.push(round(lerp(y,v,.5-.5*cos(PI*f))))
  }
 }
 g.hills.push(142)
 for(let i=71;i<=76;i++)g.hills[i]=151
 // Distribute crossings away from forks, terminals and the boss deck.
 // Pick real local extrema so the opening is visible on the approach.
 for(let i=2;i<g.hills.length-2;i++){
  const z=i*400,y=g.hills[i]
  if(g.tubes.some(([a,b])=>z>a-380&&z<b+380)||!safe(z,-80))continue
  if(y>=245&&y>=g.hills[i-1]&&y>g.hills[i+1])g.landmarks.push([z,1])
  else if(y<112&&y<g.hills[i-1]&&y<=g.hills[i+1])g.landmarks.push([z,-1])
 }
 return {turns,chicanes}
}
function traceCircuit(g){
 const count=g.courseEnd/10+1
 const x=g.shape=new Float64Array(count),s=g.meters=new Float64Array(count)
 const width=g.widths=new Float32Array(count),swerve=g.swerve=new Float32Array(count)
 const {turns,chicanes}=planCircuit(g)
 let old=0
 g.bends=[]
 for(let [z,angle,radius] of turns){
  if(z>g.courseEnd)break
  radius*=1-.067*g.tight
  const next=g.dir*angle*PI/180
  // Two adjacent segments can roll the same heading. Interpolating a
  // zero-length bend would invalidate all subsequent distances and clocks.
  if(next===old)continue
  const arc=abs(sin(next)-sin(old))*radius/2
  g.bends.push({z,a:z-arc,b:z+arc,from:old,to:next,dir:Math.sign(next-old),degree:round(abs(next-old)*180/PI)})
  old=next
 }
 // Chicanes displace both barriers. The route, minimap, opponents and
 // collisions all use this cross-section, including its narrowest throat.
 let k=0,prior=0
 for(let i=0;i<count;i++){
  const z=i*10
  if(k<g.bends.length-1&&z>g.bends[k].b)k++
  const t=g.bends[k],u=clamp((z-t.a)/(t.b-t.a),0,1)
  const slope=lerp(sin(t.from),sin(t.to),u),dx=slope/Math.sqrt(1-slope*slope)
  if(i)x[i]=x[i-1]+5*(prior+dx)
  prior=dx
  const stretch=hypot(dx,1),bend=expBump(z,t.z,240)
  let w=(116+16*cos(z*.0043)-20*g.tight)*stretch
  w=max(w,134+19*bend-17*g.tight-86*(1-bend))
  let bias=0
  for(const [at,d] of chicanes){
   if(abs(at-z)>300)continue
   const f=expBump(z,at,141)
   bias+=d*g.dir*f*min(64,w*.46)
   w=lerp(w,(66-10*g.tight)*stretch,f)
  }
  // Give real overhead and side clearance to both sides of a split.
  for(const at of [4440,16400,20400,27600,33560])
   if(abs(at-z)<700)w=max(w,94+135*expBump(z,at,276))
  if(abs(z-30000)<950){
   w=max(w,100+270*clamp((876-abs(z-30000))/397,0,1));bias=0
  }
  if(enclosed(g,z))w=max(78,w*.88)
  width[i]=w;swerve[i]=bias
 }
 for(let i=0;i<count;i++){
  x[i]+=swerve[i]
  if(i)s[i]=s[i-1]+hypot(10,x[i]-x[i-1],raceHeight(g,i*10)-raceHeight(g,i*10-10))
 }
 for(const t of g.bends){
  t.entry=trackDist(g,t.a);t.apex=trackDist(g,t.z);t.exit=trackDist(g,t.b)
 }
 g.lapMeters=s[count-1];g.ceiling=courseTop(g,0)
}
function sampleTrack(v,z){
 const f=clamp(z*.1,0,v.length-1),i=floor(f)
 return lerp(v[i],v[min(i+1,v.length-1)],f-i)
}
const trackDist=(g,z)=>sampleTrack(g.meters,z)
const raceMid=(g,z)=>sampleTrack(g.shape,z)
const raceWidth=(g,z)=>sampleTrack(g.widths,z)
const bendAt=(g,z)=>g.bends.find(t=>z<t.b&&t.degree>=47)
function stationAt(g,d){
 let lo=0,hi=g.meters.length-1
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(g.meters[mid]<d)lo=mid
  else hi=mid
 }
 return 10*(lo+clamp((d-g.meters[lo])/(g.meters[hi]-g.meters[lo]),0,1))
}

const expBump=(z,at,r)=>Math.exp(-(((z-at)/r)**2))
const partAt=z=>clamp(floor(z/lengthZ),0,6)
const raceHeight=(g,z)=>spline(g.hills,z)
const courseTop=(g,z)=>raceHeight(g,z)+g.headroom
const courseFloor=(g,z)=>max(0,raceHeight(g,z)-g.headroom*.94)
const enclosed=(g,z)=>g.tubes.some(([a,b])=>z>=a&&z<b)
const midPt=(g,z,x=0,y=raceHeight(g,z))=>[raceMid(g,z)+x,y,z]
// Racers share the same physical gates. The alternative paths converge naturally.
function roadPt(g,z,low=false){
 const fork=g.forks[partAt(z)]
 let x=0,y=raceHeight(g,z)
 for(const a of g.slots||[])if(abs(z-a.z)<410)y=lerp(y,a.y,expBump(z,a.z,198))
 if(fork){
  const a=expBump(z,fork.z,276)
  x=(low?1:-1)*fork.dir*147*a;y+=(low?-29:18)*a
 }
 return midPt(g,z,x,min(y,courseTop(g,z)-18))
}
function initLog(g){
 g.log={radarShots:0,radarHits:0,sitePads:0,exitPads:0,takedowns:0,contacts:0,bestChain:0,dogKills:0,bursts:0,apexSlides:0,perfect:0,passes:0,launches:0,boost:0,slide:0,skims:0,jukes:0,incoming:0,fired:0,attempts:0,crashes:0,centers:0,splits:[],idles:0}
}
function countLog(g,dt){
 if(g.boost)g.log.boost+=dt
 if(g.drift)g.log.slide+=dt
 if(!g.nav)g.log.idles+=dt
}
function finishLog(g,win){
 const rec={...g.log,time:+(g.clock+(g.inboundTime||0)).toFixed(3),run:run.duel?'Sprint':'Run',stage:run.stage,sky:g.track,seed:g.seed,
  jet:run.jet.name,result:g.reason,grade:g.result.grade,hits:g.damageTaken,parries:g.parries,
  mods:{...run.mods},kills:g.kills,style:g.topStyle}
 for(const k of ['boost','slide','idles'])rec[k]=+rec[k].toFixed(2)
 if(run.duel&&win){
  g.prevBest=settings.duelSeed===g.key?settings.duelBest:0;settings.duelSeed=g.key
  if(!g.prevBest||g.clock<g.prevBest)settings.duelBest=g.clock
 }
 settings.logs=[rec,...settings.logs].slice(0,64)
}
function gradeStage(g){
 const race=!!g.race
 const elapsed=g.clock+(g.inboundTime||0)
 const par=round((race?g.lapMeters/380:212+g.quota*2)*T.par/1.34)
 const pace=clamp(1-(elapsed-par*.84)/(par*.76),0,1)
 const target=race?21:g.boss.nodes.length+11
 const l=g.log
 const flying=race?min(1,l.centers/g.quota*.70+min(9,l.launches)*.036+min(2,l.skims)*.05+l.jukes*.09)
  :min(1,.54*g.progress/g.quota+l.launches*.085+l.jukes*.14+g.parries*.14+g.topStyle*.05)
 const points=[race?round(15*(1-g.target.hp/g.target.max)):round(30*g.progress/g.quota),round(pace*(race?60:25)),round(flying*(race?10:20)),
   round(min(1,(g.kills+g.parries+l.jukes*.67+(l.raids||0))/target)*(race?10:15)),
   round((race?5:10)*clamp(1-g.damageTaken/(run.maxHp+110)*T.gradeHit/30,0,1))]
 const total=points.reduce((a,b)=>a+b,0)
 return {grade:styleRanks[gradeFloors.filter(t=>total>=t).length-1],total,points,time:elapsed,par,target}
}
function makeRace(g,r,foe){
 g.race=true;g.wrecks=[];g.lastKO=-50;g.strike=g.draftHeat=0
 g.contract=run.stage===run.contract;if(g.contract)g.tight=min(1.35,g.tight+.41)
 g.dir=r()<.5?1:-1
 const dir=g.dir
 g.headroom=g.ceiling-95
 g.sections=7
 g.courseEnd=lengthZ*g.sections;traceCircuit(g);g.approach=midPt(g,0)
 g.sectorStartScore=run.score
 g.pathLength=g.surge=g.chain=g.pressure=g.part=g.bestZ=g.oob=0
 g.quiet=max(3,T.quiet*.65-g.level*.4)
 g.log.sectors=[];g.log.raids=g.log.strikeScore=g.log.targetDamage=g.log.evades=0
 g.forks={0:{z:4440,dir},2:{z:16400,dir:-dir},3:{z:20400,dir},4:{z:27600,dir:-dir},5:{z:33560,dir}}
 for(const a of Object.values(g.forks))a.dir=r()<.5?1:-1
 g.caches=[];g.signs=[]
 const solid=(p,s,kind)=>{let o={p,s,size:norm(s),kind,t:r(),id:1};g.solids.push(o);return o}
 const sign=(z,label,col=ink(),span=2)=>g.signs.push({z,label,col,span})
 // Use the actual left and right banks across the whole depth. A fork
 // deck starts inside the center support and ends in the outside bank.
 function crossing(z,y,h,d,kind,side=0){
  let left=Infinity,right=-Infinity
  for(let at=Math.floor((z-d)/10)*10;at<=z+d+10;at+=10){
   left=min(left,raceMid(g,at)-raceWidth(g,at))
   right=max(right,raceMid(g,at)+raceWidth(g,at))
  }
  const cx=raceMid(g,z)
  left=side===1?cx+25:left-50
  right=side===-1?cx-25:right+50
  return solid([(left+right)/2,y,z],[(right-left)/2,h,d],kind)
 }
 for(const z of [3350,10850,19000,24700,28300,32190,36500,40900]){
  if(z>g.courseEnd)continue
  const stock={3350:'fuel',10850:'ammo',19000:'hull',24700:'fuel',28300:'ammo',32190:'hull',36500:'ammo',40900:'fuel'}
  const supply=stock[z]
  if((z===32190&&g.level>=5)||(z===36500&&g.level>=9)||(z===40900&&g.level>=13))continue
  const cache={p:midPt(g,z,0,max(12,courseFloor(g,z)+12)),kind:'BOMB',cache:true,supply,c:padColors[supply],zone:T.zone*.9}
  g.caches.push(cache);g.marks.push(cache)
  sign(z-660,'BOMB   /   '+padCaption(cache),hex(cache.c))
 }
 for(const fork of Object.values(g.forks)){
  const {z,dir:d}=fork
  if(z>g.courseEnd)continue
  const crown=raceHeight(g,z)+112
  solid(midPt(g,z,0,crown/2),[35,crown/2,17],'pylon')
  const deckY=raceHeight(g,z)+29
  crossing(z,deckY,11,13,'bridge',d)
  sign(z-800,d>0?'HIGH LEFT  /  LOW RIGHT':'LOW LEFT  /  HIGH RIGHT')
 }
 // Leave the sky open. Bridges and ridges cross only the lower or upper
 // part of the flight path, with a single short enclosed passage.
 g.slots=[]
 for(const [z,dir] of g.landmarks){
  const h=raceHeight(g,z),space=70-g.tight*16
  const y=dir===1?h-space:h+space
  const depth=dir>0?38:22
  if(dir>0)crossing(z,y/2,y/2,32,'ridge')
  else crossing(z,y+depth,depth,32,'span')
  sign(z-870,dir===1?['CLIMB  /  REACTOR','CLIMB  /  ROOFTOPS','CLIMB  /  RIDGE'][g.biome]:
   ['DIVE  /  GANTRY','DIVE  /  SKYWAY','DIVE  /  ARCH'][g.biome],ink(),1.15)
 }
 for(const [mouth,outlet] of g.tubes){
 sign(mouth-790,['ENTER  /  CONDUIT','DIVE  /  EXPRESSWAY','DIVE  /  CAVERN'][g.biome],ink(),1.36)
 sign(outlet-120,'CLIMB OUT',lime,1.18)
 for(let z=mouth+40;z<=outlet;z+=80){
  const h=raceHeight(g,z)
  crossing(z,h+84-g.tight*13,18,40,'tunnel')
 }
 }
 // Keep a continuous center route through every gate. Add staggered
 // openings between existing crossings as the run gets longer.
 const candidates=[5650,12500,17900,21000,24200,26600,34800,37300,39700,9600,6500,32000,19400,15500]
 const usable=z=>!g.landmarks.some(([a])=>abs(a-z)<370)&&!enclosed(g,z)&&!g.solids.some(o=>abs(o.p[2]-z)<260)
 for(const z of candidates.filter(usable).slice(0,min(12,g.level))){
  const h=raceHeight(g,z),side=(g.slots.length%2?1:-1)*g.dir
  const gap=67-g.skill*21,y=h+side*(13+12*g.skill),width=raceWidth(g,z)
  g.slots.push({z,y,gap})
  crossing(z,y+gap+19,19,13,'span')
  const bottom=max(2,y-gap)
  crossing(z,bottom*.5,bottom*.5,13,'ridge')
  for(let d of [-1,1])solid(midPt(g,z,d*min(111,width*.76),y),[9,gap,13],'pylon')
  sign(z-580,side>0?'GATE  /  HIGH':'GATE  /  LOW',ink(),.84)
 }
 sign(41000,'EXIT AHEAD',lime,1.1)
 for(const z of [860,5200,6800,11750,15500,18500,21300,25100,26900,29520,33000,36300].slice(0,min(T.rotors,g.biome===0?T.rotors:3+g.level))){
  const upright=g.rotors.length%2===1
  const y=max(upright?94:52,raceHeight(g,z)-(upright?19:g.rotors.length===0?63:12))
  g.rotors.push({p:midPt(g,z,0,y),upright,n:3,r:107,rate:.52+g.tight*.33})
  solid(midPt(g,z,0,(y-8)/2),[20,(y-8)/2,20],'pier')
 }
 const gateList=[
  [540,1030,1480,1900,2440,2910,3450,3930,4440,4930,5400,6000],
  [6520,7110,7580,8120,8720,9280,9800,10300,10900,11500,12000],
  [12500,13100,13700,14250,14800,15300,15900,16400,17000,17500,18000],
  [18500,19000,19450,19900,20400,20900,21400,21900,22500,23000,23500,24000],
  [24600,25100,25700,26300,26900,27600,28200,28700,29300,30000],
  [30400,30850,31400,31900,32300,32900,33560,34100,34600,35100,35500,36000],
  [36500,37000,37500,38000,38500,39000,39500,40000,40500,41000,41500,42000]
 ].slice(0,g.sections).flat()
 g.checkpoints=gateList.map((z,i)=>{
  const exit=z===g.courseEnd
  const n={kind:exit?'EXIT':'REACH',c:exit?0xb1ff72:theme(),p:roadPt(g,z),radius:min(raceWidth(g,z)*.72,T.gate*.72-g.tight*9),num:i+1,check:true}
  const fork=g.forks[partAt(z)]
  if(fork?.z===z)n.fork=fork
  return n
 })
 g.marks.unshift(...g.checkpoints);g.quota=g.checkpoints.length-1;g.nav=g.marks[0];g.exit=g.checkpoints.at(-1)
 const a=g.ace=foe('Ace',midPt(g,83,-28*g.dir,128),0)
 a.variant=6+min(2,floor(g.level/2));a.label=['KITE','VIPER','WRAITH'][a.variant-6]
 const hp=T.aceHP+min(155,T.hpGrowth*3*g.level)
 Object.assign(a,{hp,max:hp,stun:0,protect:1.5,energy:17,attack:0,speed:g.v*1.13,flame:0,wake:[],passCD:0,cd:3,leg:0,fast:run.duel||r()>.42,phase:0,bank:0,evade:0,evadeCD:0})
 g.rivals.push(a)
 startInterceptors(g,foe)
 const sites=[[1820,1],[5450,-1],[7020,1],[10100,-1],[12900,1],[15200,-1],[15700,1],[18600,-1],[21800,1],[24850,-1],[27250,1],[28750,-1],[31140,-1],[34210,1],[37940,-1],[41200,1]]
 if(g.level>2)sites.push([11910,1],[19920,-1],[23800,1],[29500,-1])
 for(let [z,side] of sites.filter(([z])=>z<g.courseEnd).sort((a,b)=>a[0]-b[0]).slice(0,T.gunMax)){
  if(z>g.courseEnd)continue
  z+=round((r()-.5)*137)
  const dx=side*(r()<.5?-1:1)*max(62,raceWidth(g,z)-23)
  // A tight chicane can swing the racing line through a rectangular
  // mount right at the tunnel exit. Sink only the supports it crosses.
  const x=raceMid(g,z)+dx
  let top=max(60,raceHeight(g,z)-64)
  for(let at=z-31;at<=z+31;at+=2)for(const low of [false,true]){
   const p=roadPt(g,at,low)
   if(abs(p[0]-x)<34)top=min(top,max(18,p[1]-17))
  }
  const t=foe('Turret',midPt(g,z,dx,top+7),0)
  t.cd=0;t.variantGun=(z>2800&&r()<.22+g.skill*.36)?'missile':'gun'
  t.label=t.variantGun==='missile'?'SAM':'GUN';t.b=basis([0,0,-1])
  t.hp=t.max=round(T.gunHP*(1+.43*g.skill)+g.level*T.hpGrowth*.84)
  solid(midPt(g,z,dx,top/2),[19,top/2,19],'pier')
 }
 // Only a bomb delivered over the site can complete the optional strike.
 const z=30000,hpCore=1
 const t=g.target={z,p:midPt(g,z,0,112),hp:hpCore,max:hpCore,hit:0,
  kind:'BOMB',type:'Site',label:['CITADEL','NEXUS','SUMMIT'][g.biome],c:0xff355d}
 g.targetAt=trackDist(g,z)
 // Preview both budgets at the start, but run only the highlighted leg.
 // Distance is measured along the generated route, including its climbs.
 g.deadline=g.level>=2
 g.exitDistance=g.lapMeters-g.targetAt
 // Budget for the selected stock airframe at full throttle. Speed
 // upgrades retain their advantage. First two legs are practice clocks.
 const stock=presets[run.jet.i].speed*T.pace*T.racePace*(1+min(T.top,g.level*T.growth)*.004)
 const pressure=1-Math.exp(-max(0,g.level-2)*T.timeLoss/32)
 const ratio=g.level===0?.99:g.level===1?1.015:1.038+.021*pressure
 const limit=stock*ratio
 g.siteBudget=g.targetAt/limit*T.seconds/248
 g.escapeBudget=max(1,g.exitDistance/(limit*1.006)*T.seconds/248-(g.contract?2:0))
 g.timer=g.siteBudget
 g.log.siteBudget=+g.siteBudget.toFixed(2);g.log.exitBudget=+g.escapeBudget.toFixed(2)
 solid(midPt(g,z,0,42),[83,42,68],'deck')
 for(let side of [-1,1]){
  const a=foe('Turret',midPt(g,z-62,side*122,93),0)
  a.variantGun=side<0?'missile':'gun';a.label=side<0?'SAM':'GUN'
  a.battery=true;a.cd=0;a.b=basis([0,0,-1])
  solid(midPt(g,z-62,side*122,42),[24,42,23],'pier')
 }
 placePads(g,sign)
 sign(28490,'SITE   /   BOMB ONLY','#ffce68',1.3)
 g.signs.sort((a,b)=>a.z-b.z)
 initRock(g,r)
}
const padColors={hull:0xff6581,fuel:0x4beaff,ammo:0xffda52,gear:0xc597ff,time:0x9bff59}
const padRepair=()=>round(run.maxHp*.35)
function padCaption(m){
 return {gear:'GEAR +'+(2+(run.mods.supply||0)),hull:'HULL +'+padRepair(),fuel:'FUEL +60%',ammo:'AMMO +'+Math.ceil(run.rack/2),time:'TIME +'+T.padTime+'s'}[m.supply]
}
function placePads(g,sign){
 // Two on the way in, one on the way out. Prefer a long, open approach
 // with room to read the clock symbol. Never replace a repair pad.
 for(const [lo,hi,supply='time'] of [[5430,9800],[17000,23000],[34100,39600],[11900,13850,'gear'],[20400,23600,'gear'],[34600,39800,'gear']]){
  let best=null,score=-Infinity
  for(let z=lo;z<=hi;z+=50){
   if(g.caches.some(m=>abs(m.p[2]-z)<930)||enclosed(g,z))continue
   const p=midPt(g,z,0,max(12,courseFloor(g,z)+12))
   if(g.solids.some(o=>abs(o.p[2]-z)<o.s[2]+120&&abs(o.p[0]-p[0])<o.s[0]+74))continue
   if(g.foes.some(e=>abs(e.p[2]-z)<80&&abs(e.p[0]-p[0])<70))continue
   const near=midPt(g,z-300),approach=midPt(g,z-600)
   const sight=abs(2*near[0]-p[0]-approach[0])
   const value= -sight-abs(near[1]-raceHeight(g,z))*.5-abs(z-(lo+hi)/2)*.009
    -(g.signs.some(s=>abs(s.z-(z-660))<510)?120:0)
   if(value>score){score=value;best=p}
  }
  if(!best)continue
  const m={p:best,kind:'BOMB',cache:true,timePad:supply==='time',supply,c:padColors[supply],zone:T.zone*.9}
  g.caches.push(m);g.marks.push(m)
  sign(best[2]-660,m.timePad?'TIME PAD   /   +'+T.padTime+' SEC':'BOMB   /   '+padCaption(m),hex(m.c),1.25)
 }
 g.caches.sort((a,b)=>a.p[2]-b.p[2])
}
function raidCache(g,m){
 if(m.done)return
 if(supplyPads(g).includes(m)){
  if(m.ready>g.clock)return
  m.ready=g.clock+(g.arenaPads?ARENA_PAD_RECHARGE:42)
 }else m.done=true
 if(mp?.coop&&m.supply==='hull')revive(g,false)
 m.pending=false;g.log.raids=(g.log.raids||0)+1
 if(m.timePad){
  g.timer+=T.padTime
  g.log[g.phase==='attack'?'sitePads':'exitPads']++
  g.padBonus={at:g.clock,phase:g.phase,amount:T.padTime}
  style('TIME RAID',1.3);sfx('pass')
  tell((g.phase==='attack'?'SITE':'EXIT')+'   +'+T.padTime+' SEC',lime,1.35)
 }else{
  let gain=0
  if(m.supply==='gear')gain=resupplyGear(g,2)
  if(m.supply==='ammo')gain=loadAmmo(g)
  if(m.supply==='fuel'){gain=min(run.maxFuel-g.fuel,run.maxFuel*.6);g.fuel+=gain}
  if(m.supply==='hull'){gain=min(run.maxHp-run.hp,padRepair());run.hp+=gain}
  style('SUPPLY RAID',1.3)
  tell(m.supply.toUpperCase()+(gain>0?'  +'+round(gain):' FULL'),hex(m.c),1.25)
 }
 earn(200,'objective')
}
function splitTime(g){
 const ix=g.log.sectors.length
 g.log.sectors.push({name:parts[ix],time:+g.clock.toFixed(2)})
 if(ix===g.sections-1)return
 g.splitCue=2;g.part=ix+1;g.fuel=min(run.maxFuel,g.fuel+28)
 sfx('pass')
 if(!g.target.pending&&ix!==4)tell(pad(g.part+1)+'  /  '+parts[g.part],ink(),1.1)
}
function startEscape(g){
 if(g.phase!=='attack')return
 g.log.siteLeft=+g.timer.toFixed(2);g.log.exitAt=g.clock
 g.phase='escape';g.timer=g.escapeBudget
 tell(g.deadline?'SAM SWARM   /   RACE TO EXIT':'BREAK AWAY   /   EXIT',lime,1.58);sfx(g.deadline?'alarm':'pass')
}
function beginSwarm(g){
 if(g.radarShot){radarImpact(g);if(mode!=='play')return}
 g.timer=0;g.swarm=.96;g.bolts=[];g.noticeT=0;g.drift=false
 g.shake=1.1;g.danger=1;sfx('swarm')
}
function swarmStep(g,dt){
 g.clock+=dt;g.swarm=max(0,g.swarm-dt)
 g.p=move(g.p,g.b.f,dt*g.v*.36)
 if(g.swarm<.32){g.shake=2;g.hurt=.4}
 if(!g.swarm){takeHullDamage(run.hp,true);endFlight(false,g.phase==='attack'?'Site time expired · SAM swarm':'Caught by the SAM swarm')}
}
function wallBetween(g,a,b){
 const n=Math.ceil(dist(a,b)/66)
 for(let i=1;i<n;i++){
  let z=lerp(a[2],b[2],i/n)
  if(abs(lerp(a[0],b[0],i/n)-raceMid(g,z))>raceWidth(g,z))return true
 }
 return false
}
function raceStep(g,dt,prev){
 g.splitCue=max(0,(g.splitCue||0)-dt)
 g.pathLength+=g.v*dt
 let [x,y,z]=g.p,m=raceMid(g,z),w=raceWidth(g,z),off=x-m
 if(abs(off)>w-10){
  const s=Math.sign(off)
  g.p[0]=m+s*(w-10.35)
  const normal=railNormal(g,z,s)
  const skim=abs(dot(normal,unit(g.vel)))<.38
  if(g.railSide!==s){
   knock(g,normal,skim?.83:.57,skim?5:T.crash,'BARRIER')
   g.railSide=s;g.bounce.wall=s;g.touchAt=g.clock
  }
 }
 const floorY=courseFloor(g,z)
 if(g.p[1]<floorY+6&&floorY>0){
  g.p[1]=floorY+6.4
  const normal=groundNormal(g,z)
  if(!g.onFloor){
   knock(g,normal,.64,T.crash,'LOW LIMIT')
   g.onFloor=true;g.bounce.floor=true
  }
 }
 if(mode!=='play')return
 g.bestZ=max(z,g.bestZ)
 if(z<g.bestZ-510||z< -230){
  let recovery=max(0,g.bestZ-200)
  while(recovery>0&&g.solids.some(o=>dEye(o,roadPt(g,recovery))<24))recovery=max(0,recovery-55)
  g.p=roadPt(g,recovery);g.b=basis(unit(subV(roadPt(g,recovery+130),g.p)));g.yaw=g.pitch=g.bank=g.turn=0;g.vel=mul(g.b.f,g.base*.66);cancelDrift(g)
  tell('BACK ON COURSE',ink(),1.1)
 }
 g.oob=g.b.f[2]<-.38?1:0
 if(g.phase==='attack'){
  if(g.level>=2&&g.target.launchedAt==null&&z>=g.target.z-590){
   g.target.launchedAt=g.clock
   sfx('flyby')
  }
  if(z>=g.target.z&&(!g.school||g.target.done))startEscape(g)
 }
 if(g.nav.fork){
  const f=g.nav.fork,low=f.dir*off>18&&y<raceHeight(g,f.z)+16
  g.nav.p=roadPt(g,f.z,low)
 }
 const n=g.nav
 if(z>=n.p[2]){
  // Sample the actual crossing of the plane, independent of render rate.
  const u=clamp((n.p[2]-prev[2])/max(.001,z-prev[2]),0,1)
  const miss=dist(n.p,mix(prev,g.p,u)),clean=miss<n.radius
  const perfect=miss<n.radius*T.centerSize/100&&T.centerKick>0&&!g.impactT
  if(!g.school&&n.p[2]%lengthZ===0)splitTime(g)
  if(n===g.exit){
   endFlight(true,'Escaped')
   return
  }
  n.done=true;g.progress++;g.log.splits.push(+g.clock.toFixed(2))
  g.nav=g.checkpoints[g.progress]
  g.chain=perfect?g.chain+1:0
  if(clean){
   g.log.centers++
   if(perfect){
    g.log.perfect++
    g.surge=g.boost?.50:.30
    style('PERFECT',1.02)
    if(g.chain>1)g.combo.text+=' ×'+g.chain
    // The pulse rides the wings rather than covering the sight.
    for(const s of [-1,1])burst(localPt(g.p,g.b,s*8,0,-4),6,theme(),.55)
    sfx('apex')
   }else{
    style(g.drift?'DRIFT LINE':g.boost?'HOT LINE':'APEX',g.drift?1.25:g.boost?.92:.63)
    burst(n.p,11,theme(),.82);sfx('pass')
   }
   g.fuel=min(run.maxFuel,g.fuel+2)
  }
  earn(clean?T.order*.19:20)
 }
 if(g.level===0){
  if(!g.school&&prev[2]<115&&z>=115)tell(inputHint('ShiftLeft','HOLD')+'  /  BURN',ink(),.75)
 }
 for(const cue of g.signs)if(prev[2]<cue.z&&z>=cue.z&&!cue.used){
  cue.used=true;tell(cue.label,cue.col,cue.span)
 }
}
// The ace harasses the player throughout the course. Interceptors join for short duels, then
// peel off behind the player. Destroying one leaves its patrol window clear.
// Stage encounters are scheduled by distance. A head-on attack gets a
// reserved sightline beyond a bend. Only one threat owns the missile cue.
// A failed read leaves an attack window. Later pilots can break a lock
// with a visible roll and a lateral dash. Shots already fired still count.
function reactToLock(g,e,dt){
 e.evade=max(0,(e.evade||0)-dt);e.evadeCD=max(0,(e.evadeCD||0)-dt)
 if(e.jam||e.evadeCD||e.evade||g.enemy!==e||!g.locked||dist(e.p,g.p)<100)return
 e.evadeCD=5.6-3.55*g.skill
 const chance=(e.type==='Ace'?.12:.035)+.57*g.skill
 if(randAt(1937+(g.log.reads=(g.log.reads||0)+1))>=chance)return
 e.evade=1.75;e.side=Math.sign(dot(subV(e.p,g.p),g.b.r))||1
 g.lock=0;g.gunLocked=g.locked=false;g.log.evades=(g.log.evades||0)+1
}
function planDuels(g){
 const rnd=rng(g.seed^0x2257312),groups=[]
 let last=-9000,prior=0
 for(const b of g.bends){
  const span=b.entry-prior,mid=(prior+b.entry)*.5
  if(span>705&&mid>2610&&mid<g.lapMeters-1390&&mid-last>3230){
   const pos=stationAt(g,mid)
   if(abs(pos-30000)>1500){
    groups.push({at:prior-208,mid,kind:'joust',side:rnd()<.5?-1:1})
    last=mid
   }
  }
  prior=b.exit
 }
 g.jousts=groups;g.nextMove=0
 g.log.duels={joust:0,tail:0,cross:0,peels:0,frontal:0,frontMissiles:0}
}
function launchPattern(g,e,s,skill){
 if(e.join>g.clock||s<885||s>g.lapMeters-940)return false
 const front=g.jousts.find(j=>!j.used&&s<j.mid-165)
 const ready=front&&front.at<=s
 if(ready&&(e===g.squad[1]||g.squad.length===1)){
  front.used=true;e.pattern='joust';e.side=front.side
 }else{
  if(e===g.squad[1]&&front)return false
  if(e!==g.squad[0]&&front&&front.at-s<1900||g.squad.length===1&&front&&front.at-s<2200)return false
  if(g.clock<g.nextMove)return false
  e.pattern=skill>.32&&g.boost?'tail':skill>.42&&g.drift?'cross':e.wave%2?'tail':'cross'
  e.side=skill>.5&&g.steerX?Math.sign(g.steerX):-e.side;g.nextMove=g.clock+3.6-1.65*skill
 }
 const frontIn=e.pattern==='joust'
 g.log.duels[e.pattern]++
 e.flipAt=null;e.lastOffset=null;e.sweepFire=null;e.flash=0;e.bump=0
 e.wave++;e.age=e.evade=e.evadeCD=e.jam=e.hit=e.strikeAt=e.breakAt=0
 e.fast=e.side>0;e.finish=e.seen=e.wasLocked=false;e.cd=frontIn?0:.49;e.wake=[]
 e.hp=e.max;e.speed=frontIn?170:g.v*1.12
 const start=frontIn?min(front.mid+531,s+1340):s-(e.pattern==='tail'?412:242)
 e.lateral=frontIn?.04:e.side*.54;e.lift=frontIn?6:12
 e.p=wingPoint(g,e,stationAt(g,start))
 e.b=basis(unit(subV(wingPoint(g,e,e.p[2]+(frontIn?-16:16)),e.p)))
 e.join=g.clock+(frontIn?3.55:max(6.1,2.3+T.respawn-2*skill))
 return true
}
function attackRun(g,e,s,dt,skill){
 e.age+=dt;reactToLock(g,e,dt)
 const z=e.p[2],d=trackDist(g,z),gap=d-s
 // An oncoming interceptor takes a long straight. Overtakers either
 // cut across the nose or roll back into a second, opposing pass.
 const front=e.pattern==='joust',tail=e.pattern==='tail'
 const returning=e.flipAt!=null
 const speed=clamp(g.v,g.base*.45,g.base*1.48),phase=e.age
 let rate,bank=0,lane=0,h=0
 if(front||returning){
  const age=front?1:phase-e.flipAt
  if(gap< -355||d<25||phase>10){e.hp=0;e.finish=true;return}
  const u=clamp(age/.54,0,1)
  const breakaway=clamp((225+skill*42-gap)/215,0,1)
  const swing=sin(u*PI)
  lane=e.side*(front?.26*clamp((gap-420)/534,0,1):.57*(1-u)+.15*swing)
  lane+=e.side*(.053-.74*breakaway)
  h=(front?sin(phase*3)*10:43*swing+9*(1-u))+breakaway*18
  bank=e.side*(breakaway*1.13-1.45*swing)
  const meet=gap>0?182+skill*95:375+skill*42
  rate=front?-meet:lerp(e.flipSpeed,-meet,.5-.5*cos(PI*u))
  if(gap>102&&gap<1310&&!e.jam&&!e.strikeAt&&u>.57){
   const before=g.log.incoming
   fireHostile(g,e,true,skill)
   if(e.cd>0){
    e.strikeAt=g.clock;g.log.duels.frontal++
    if(g.log.incoming>before)g.log.duels.frontMissiles++
   }
  }
 }else{
  const waiting=tail&&phase<1.55-.42*skill
  if(waiting){
   rate=speed+clamp((-232-gap)*1.7,-97,219)
   lane=e.side*.37;h=sin(phase*3)*16
   if(gap< -92&&!e.jam)fireHostile(g,e,true,skill)
  }else if(!e.breakAt){
   // Commit to the overtake, even if the pilot throttles up.
   rate=max(g.base*.92,speed+238+45*skill)
   lane=e.side*.58;h=14
   if(gap>111){
    e.breakAt=phase;g.log.duels.peels++
    e.counter=tail||e.wave%3===1
   }
  }else{
   const t=phase-e.breakAt
   if(e.counter){
    rate=speed+238;lane=e.side*(.59-.53*sin(min(1,t/1.35)*PI))
    h=11+17*sin(t*3);bank=e.side*sin(t*4)
    if(gap>465||t>1.8){
     e.flipAt=phase;e.flipSpeed=e.speed
     e.cd=0
    }
   }else{
    // Overshoot instead of matching speed in front of the reticle.
    const u=clamp(t/(1.05-.24*skill),0,1)
    lane=e.side*.68*cos(PI*u);h=22*cos(PI*u)+9
    rate=u<.6?speed+112:max(107,speed*.47)
    bank=-e.side*(1.21*sin(PI*u)+.35)
    if(u===1&&gap< -238){e.finish=true;e.hp=0;return}
   }
  }
  if(phase>8||gap< -640&&phase>3){e.finish=true;e.hp=0;return}
 }
 e.lateral=ease(e.lateral,lane,9,dt);e.lift=ease(e.lift,h,9,dt)
 if(!front&&!returning)rate*=T.pursuit/.79*(1+skill*.135)
 e.speed=ease(e.speed,e.jam?52:abs(rate),returning?15:8,dt)
 const signed=returning&&!e.jam?rate:rate<0?-e.speed:e.speed
 const nd=d+dt*signed,next=stationAt(g,nd)
 const q=wingPoint(g,e,next)
 const f=unit(subV(q,e.p))
 if(norm(f)>.5)e.b=basis(unit(mix(e.b.f,f,1-Math.exp(-dt*18))))
 // The nose comes round before the flight path during the pullback.
 if((front||returning&&phase-e.flipAt>.34)&&gap>146&&gap<1120)
  e.b=basis(unit(mix(e.b.f,unit(subV(g.p,q)),.58)))
 e.p=q;e.bank=ease(e.bank,bank,10,dt)
 e.flame=ease(e.flame,front||returning||rate>speed+40?1:.48,10,dt)
 recordWake(g,e)
 if((gap*(nd-s)<=0||abs(gap)<12)&&g.clock>(e.flyAt||0)){
  e.flyAt=g.clock+1.6
  sfx('flyby',clamp(dot(g.b.r,subV(e.p,g.p))/42,-.94,.94));g.log.passes++
 }
 if(next>=g.courseEnd){e.hp=0;e.finish=true}
}
function recordWake(g,e){
 if(!e.wake.length||g.clock-e.wake.at(-1).t>.017)e.wake.push({p:e.p,b:banked(e.b,e.bank),t:g.clock})
 while(e.wake.length&&g.clock-e.wake[0].t>.28)e.wake.shift()
}

function startInterceptors(g,foe){
 g.squad=[];planDuels(g)
 const count=min(T.jetMax,T.firstJet+(mp?.coop?min(2,mp.players.length-1):0)+floor((g.level+1)/4)+(T.firstJet?1:0),5)
 for(let i=0;i<count;i++){
  const e=foe('Jet',[0,100,-700],i+1)
  Object.assign(e,{interceptor:true,finish:true,hp:0,wake:[],bank:0,flame:0,wave:0,
   leader:i>=T.firstJet&&g.level<3,join:i===1?3.7:2.7+i*4.8,side:i%2?-g.dir:g.dir,evade:0,evadeCD:0,protect:0})
  g.squad.push(e)
 }
}
function wingPoint(g,e,z){
 const fork=g.forks[partAt(z)]
 const pt=roadPt(g,z,e.fast)
 const room=clamp(((fork?abs(z-fork.z):999)-56)/255,0,1)
 const weave=sin(e.evade*PI/1.75)
 const bias=e.interceptor?e.lateral:g.dir*(.26*sin(z*.007)+.17*sin(g.clock*1.62))
 const x=clamp(bias+(e.side||1)*weave*.54,-.74,.74)
 pt[0]+=room*min(108,raceWidth(g,z)-24)*x
 const lift=e.interceptor?e.lift:sin(g.clock*1.59)*9
 // Stagger merges vertically. The ace keeps its own flight level
 // through the crossing even when both jets choose the same fork.
 const nearPass=expBump(trackDist(g,z),trackDist(g,g.p[2]),127)
 const shelf=(e.interceptor?e.side:1)*(17-3*min(1,g.level/10))
 pt[1]+=lerp(room*(lift+weave*17),shelf,nearPass*.92)
 // Keep the flight inside cutouts as the ceiling drops.
 for(const o of g.slots)if(abs(o.z-z)<75)pt[1]=clamp(pt[1],o.y-o.gap+12,o.y+o.gap-12)
 if(enclosed(g,z))pt[1]=clamp(pt[1],46,raceHeight(g,z)+38)

 if(g.biome===0)pt[1]=max(49,pt[1])
 if(!e.interceptor&&z<395)pt[0]=lerp(-28*g.dir,pt[0]-raceMid(g,z),z/395)+raceMid(g,z)
 return pt
}
function steerWing(g,e,dt,skill){
 const z=e.p[2],s=trackDist(g,z),p=trackDist(g,g.p[2]),gap=p-s
 const leg=partAt(z)
 if(leg!==e.leg){
  e.leg=leg;e.energy=min(9,e.energy+4+skill*2)
  e.hp=min(e.max,e.hp+e.max*.20);e.fast=!e.fast
 }
 e.protect=max(0,e.protect-dt)
 reactToLock(g,e,dt)
 const corner=bendAt(g,z),lead=corner?corner.entry-s:Infinity
 const turn=clamp(1-max(0,lead)/211,0,1)*clamp((corner?.degree||0)/90,0,1)
 const exit=g.bends.find(t=>s>t.exit&&s<t.exit+370&&t.degree>65)
 let pace=1
 {
  e.passCD=max(0,e.passCD-dt)
  if(!e.passCD&&gap>49&&e.energy>.52&&lead>275&&s<g.lapMeters-680){
   e.attack=min(e.energy,clamp(.73+gap/470,.83,2.1))
   e.passCD=e.attack+2.35-skill
  }
  if(e.attack>0){
   e.attack=max(0,e.attack-dt);e.energy=max(0,e.energy-dt)
   pace=1.48*T.overtake
  }else if(turn>.51)e.energy=min(10,e.energy+dt*1.65)
  else if(exit||s>g.lapMeters-710||g.clock<1.28)pace=1.27
 }
 const final=clamp((g.lapMeters-s-490)/1920,0,1)
 const chase=1+final*clamp((gap+62)*.00069,-.52,.34)
 const cruise=T.rival*(441+skill*43+leg*1.6)*clamp((run.jet.speed/105)**.62,.94,1.10)
 const target=e.jam?69:cruise*lerp(pace,.72+skill*.06,turn)*chase
 e.speed=ease(e.speed,target,5.8,dt)
 e.flame=ease(e.flame,pace>1.1||chase>1.12?1:.28,10,dt)
 const next=stationAt(g,s+dt*e.speed),q=wingPoint(g,e,next)
 const forward=unit(subV(wingPoint(g,e,min(g.courseEnd,next+18)),wingPoint(g,e,next-12)))
 const sideSpeed=dot(subV(q,e.p),basis(forward).r)/dt
 const b=basis(unit(move(forward,basis(forward).r,clamp(sideSpeed/max(100,e.speed),-.57,.57))))
 const bank=clamp((corner?.dir||0)*turn*.91+sideSpeed*.0035,-1.19,1.19)
 e.bank=ease(e.bank,bank,7,dt);e.p=q;e.b=basis(unit(mix(e.b.f,b.f,1-Math.exp(-dt*18))))
 recordWake(g,e)
 if(gap>0&&p>900&&p<g.lapMeters-270&&!e.protect&&!e.jam&&(!g.reserveShot||gap>340))fireHostile(g,e,true,skill)
 if(next>=g.courseEnd)e.finish=g.clock
}
// Resolve the closest point in relative motion. A crossing at full burn
// cannot skip between ticks. The roll changes the wings, never confers immunity.
function contest(g,dt){
 const line=basis(unit(g.vel)),p=g.p
 let drafting=false
 for(const e of [g.ace,...g.squad]){
  const rel=subV(e.p,p),old=e.lastOffset||rel
  e.lastOffset=rel
  e.bump=max(0,(e.bump||0)-dt)
  if(!e.hp||e.finish||e.stun>0||norm(rel)>223)continue
  const [dx,dy,dz]=see(line,rel)
  if(dz>28&&dz<201&&abs(dx)<32&&abs(dy)<22&&!blocked(p,e.p))drafting=true
  if(e.bump||norm(rel)>44)continue
  const diff=subV(rel,old)
  const t=norm(diff)>32?1:clamp(-dot(old,diff)/max(.001,dot(diff,diff)),0,1)
  const q=see(line,move(old,diff,t))
  if((q[0]/14)**2+(q[1]/7.2)**2+(q[2]/17.5)**2>1||blocked(p,e.p))continue
  const side=-Math.sign(q[0]||dx||e.side||g.dir)
  const vertical=clamp(-q[1]*.08,-.38,.38)
  const away=unit(move(mul(line.r,side),line.u,vertical))
  const head=dot(line.f,e.b.f)<-.2
  e.bump=.88
  g.log.contacts++
  knock(g,away,head?.56:.71,round(T.crash*(head?1.3:.84)),'AIRFRAME')
  if(mode!=='play')return
 }
 if(drafting&&!run.mods.drafting&&g.fuel<run.maxFuel)g.fuel=min(run.maxFuel,g.fuel+dt*14)
 g.draftHeat=ease(g.draftHeat,drafting?1:0,7,dt)
}
// A collision acts on translation only. Never aim the cockpit or the chase
// camera along a bounce. Separate speed loss, push-off and surface sliding.
function knock(g,n,retained,damage,source='IMPACT',slide=null){
 const v=g.vel,into=dot(v,n)
 const same=g.bounce&&g.bounce.age<.65&&dot(g.bounce.n,n)>.72
 const fresh=!same&&!g.wallCD
 if(fresh){
  if(!(activeKit(g,2)&&run.tier>=2)){
  g.lensSpeed=g.v
  g.v=max(1,g.v*retained)
  g.stagger=T.pushTime
  cancelDrift(g)
  g.surge=g.boost=false
  }
  impactDamage(damage,source)
 }
 const tangent=move(v,n,-into)
 if(!fresh&&same){
  if(into<0)g.vel=move(tangent,n,15)
  return
 }
 // Keep a glancing hit mostly tangent. Square hits get a small outward
 // kick and a longer sideways slide along the obstacle, never a warp.
 const push=slide?min(28,g.v*.15):clamp(31+max(0,-into)*.31,32,min(137,max(32,g.v*.69)))
 if(slide)g.vel=move(mul(slide,min(240,g.v*.91)*.26),n,push)
 else g.vel=move(mul(unit(tangent),Math.sqrt(max(0,g.v*g.v-push*push))),n,push)
 g.bounce={n,push,slide,age:0}
}
function railNormal(g,z,s){
 const slope=(raceMid(g,z+5)-raceMid(g,z-5)+s*(raceWidth(g,z+5)-raceWidth(g,z-5)))/10
 return unit([-s,0,s*slope])
}
const groundNormal=(g,z)=>unit([0,1,g.race?(courseFloor(g,z-5)-courseFloor(g,z+5))*.1:0])
// A drag along the same boundary is one impact. Track wall and ground
// separately so scraping a corner cannot alternate between the two.
function offSurface(g,dt){
 const z=g.p[2],s=g.railSide,b=g.bounce
 if(b){
  b.age+=dt
  if(b.age>1.08)g.bounce=null
  else if(!b.wall&&!b.floor)deflect(g,b)
 }
 if(s){
  const n=railNormal(g,z,s)
  // X clearance exaggerates separation through a hairpin. Measure
  // distance perpendicular to the surface before rearming the hit.
  const room=(raceWidth(g,z)-10-s*(g.p[0]-raceMid(g,z)))*abs(n[0])
  if((room>43&&(dot(g.b.f,n)>0||g.clock-g.touchAt>1.05))||room>84)g.railSide=0
  else ride(g,n,room,23,s,b?.wall===s?b:null,dt)
 }
 if(g.onFloor){
  const room=g.p[1]-(g.race?courseFloor(g,z):0)-6
  if(room>35)g.onFloor=false
  else ride(g,groundNormal(g,z),room,18,0,b?.floor?b:null,dt)
 }
}
function ride(g,n,room,margin,s,b,dt){
 const vn=dot(g.vel,n),face=dot(g.b.f,n)
 const kick=b?b.push*clamp(1-b.age/.36,0,1)**1.5:0
 const lift=max(kick,(margin-room)*1.65)
 // Keep every outward steering input. Skip the constraint once clear.
 if(vn<lift)g.vel=move(g.vel,n,lift-vn)
 if(face>=-.12||g.turn||g.bounce?.slide)return
 // Avoid accelerating straight out on the next tick when the flight
 // integrator normalizes a short, almost perpendicular velocity.
 if(vn>lift+12)g.vel=move(g.vel,n,lift+12-vn)
 const limit=g.base*(.85+.35*face)
 if(g.v>limit)g.v=ease(g.v,limit,12,dt)
 const along=s?unit([s*n[2],0,-s*n[0]]):unit([0,-n[2],n[1]])
 const speed=dot(g.vel,along)
 if(g.b.f[2]>-.18){
  // At a square hit, normalizing a near-zero tangent can otherwise
  // fling the jet backwards or turn a small climb into a vertical launch.
  if(s){
   const dy=g.v*(abs(g.b.f[1])+.07)
   g.vel[1]=clamp(g.vel[1],-dy,dy)
  }
  if(speed<g.v*.42)g.vel=move(g.vel,along,g.v*.42-speed)
 }
}
function deflect(g,b){
 let n=b.n
 if(b.slide){
  const {axis,sign,edge}=b.slideInfo
  const delta=sign*(edge-g.p[axis])
  if(delta>0&&b.age<.85){
   const press=clamp(1-b.age/.115,0,1)
   const speed=clamp(g.v*.91,112,240)*clamp(.26+b.age*9,.26,1)
   const slide=move(mul(b.slide,speed),n,b.push*press)
   // Preserve input on the free axis and let an intentional retreat exit.
   slide[1-axis]=g.vel[1-axis]*.78
   if(dot(g.b.f,n)<.26){g.vel=slide;return}
  }
  // Ease the speed across the lip instead of firing off the far side.
  g.vel=move(g.vel,b.slide,-dot(g.vel,b.slide)*.78)
  b.n=n=b.slide;b.slide=null;b.age=.09;b.push=36
 }
 const inward=dot(g.vel,n)
 const away=b.push*clamp(1-b.age/.36,0,1)**1.5
 const force=clamp(1-(b.age-.38)/.37,0,1)
 if(inward<away)g.vel=move(g.vel,n,(away-inward)*force)
}
function wreck(g,e){
 const side=Math.sign(dot(g.b.r,subV(e.p,g.p)))||g.dir
 const dir=unit(mix(g.b.f,e.b.f,.71)),v=move(mul(dir,max(g.v*.79,e.speed*.86)),g.b.r,side*141)
 v[1]+=38
 g.wrecks.push({p:e.p.slice(),v,b:e.b,t:0,side,variant:e.variant,trail:0})
 g.log.takedowns++
 const chain=g.clock-g.lastKO<5.25?g.strike+1:1
 g.strike=chain;g.lastKO=g.clock;g.log.bestChain=max(chain,g.log.bestChain)
 const text=(g.drift?'DRIFT KILL':g.roll?'ROLL KILL':g.boost?'BURN KILL':e.type==='Ace'?'ACE':'INTERCEPT')
 const fuel=15
 g.fuel=min(run.maxFuel,g.fuel+fuel)
 g.reward={text,chain,fuel,side,at:g.clock,close:dist(g.p,e.p)<126,p:e.p.slice()}
 style(text,1.11)
 earn(T.ko+min(5,chain-1)*160,'combat')
 g.noticeT=0
 sfx('wreck',side*.6)
 const impact=dist(e.p,g.p)<160
 shock(impact?.044:.021,.75,.32)
 for(let i=0;i<18;i++){
  const off=localPt(e.p,g.b,(random()-.5)*24,(random()-.5)*8,random()*14)
  const shard=move(mul(v,.79+random()*.38),g.b.u,(random()-.5)*142)
  particle(off,shard,i%3?0xffda63:0xff3559,.28+random()*.39,.30+random()*.26,1)
 }
}
function wreckStep(g,dt){
 for(let o of g.wrecks){
  const prev=o.p
  o.t+=dt
  o.v[1]-=198*dt
  o.p=move(prev,o.v,dt)
  const q=o.p
  if(q[1]<5||abs(q[0]-raceMid(g,q[2]))>raceWidth(g,q[2])-8||g.solids.some(b=>dEye(b,q)<5)){
   burst(q,39,0xff2d40,2.1);burst(q,14,0xffdf62,1.1)
   if(dist(q,g.p)<350)sfx('boom',o.side*.84)
   o.t=2
  }else if(o.t>o.trail){
   o.trail=o.t+.016
   particle(q,mul(o.v,.56),0x282433,3+random()*4,.39)
   particle(q,mul(o.v,.68),0xff4e2a,3+random()*4,.25)
   trace(prev,q,0xffdb62,.20,2.8)
  }
 }
 if(g.wrecks.length)g.wrecks=g.wrecks.filter(o=>o.t<1.06)
}

function raceCPU(g,dt){
 wreckStep(g,dt);contest(g,dt)
 const e=g.ace,p=g.p[2],s=trackDist(g,p),level=g.level,skill=g.skill
 g.pressure=e.hp&&!e.finish?max(0,1-abs(s-trackDist(g,e.p[2]))/390)*.68:0
 for(const t of g.foes){
  t.flash=max(0,(t.flash||0)-dt)
  if(t.sweepFire&&t.hp>0&&!t.jam&&!t.finish){
   const salvo=t.sweepFire
   if(g.clock>=salvo.at){
    if(!blocked(g.p,t.p))incomingTrace(g,t,skill,salvo.step)
    if(++salvo.step>1)t.sweepFire=null
    else salvo.at+=.062
   }
  }
  t.hit=max(0,(t.hit||0)-dt);t.cd=max(0,(t.cd||0)-dt);t.jam=max(0,(t.jam||0)-dt)
  if(t.type==='Turret'&&t.hp>0&&!t.jam&&abs(t.p[2]-p)<(t.variantGun==='missile'?1030:735)){
   t.b=basis(unit(subV(g.p,t.p)))
   if(t.p[2]>p-38&&t.p[2]<p+(t.variantGun==='missile'?1020:620)&&p>1190)fireHostile(g,t,false,skill)
  }
 }
 const next=g.jousts.find(t=>!t.used&&s<t.mid-165)
 g.reserveShot=next&&next.at-s<950
 for(const a of g.squad){
  if((a.finish||!a.hp)&&!launchPattern(g,a,s,skill))continue
  if(dist(a.p,g.p)<386)g.pressure=max(.61,g.pressure)
  attackRun(g,a,s,dt,skill)
 }
 if(e.finish)return
 if(e.stun>0){
  e.stun=max(0,e.stun-dt)
  if(!e.stun){e.hp=e.max;e.protect=1.4;e.passCD=0;e.evadeCD=0}
  else{
   // Coast through the stall, losing distance without freezing mid-track.
   e.speed=ease(e.speed,151,5,dt)
   e.p=wingPoint(g,e,stationAt(g,min(g.lapMeters-5,trackDist(g,e.p[2])+e.speed*dt)))
   return
  }
 }
 steerWing(g,e,dt,skill)
}
function raceMix(g,near){
 let mix=[.21,.12,.44,.27,.53,.34,.74][g.part]+.32*near
 return max(g.draftHeat*.8,g.clock-g.lastKO<1.3?.96:0,.72*g.combo.value/7,g.phase==='escape'?max(mix,.8,1-g.timer/90):g.targetAt-trackDist(g,g.p[2])<1700?1:mix,g.surge>.12?.82:0)
}

// The training lane extends until the pilot has completed each drill.
// Use the normal movement, aiming, defense, pickups and bomb hit tests.
const drills=['Line up','Throttle','Air brake','Afterburner','Drift','Quick turn','Gun tracking','Cool the gun','Sidewinder','Front parry','Front roll','Rear intercept','Flare Screen','Supply raid','Style','Radar ceiling','Strike','Escape']
function trainingCourse(g){
 g.hills.fill(158);g.widths.fill(300);g.bends=[];g.forks={}
 for(let i=0;i<g.shape.length;i++){
  g.shape[i]=65*sin(i*.009)**3
  g.meters[i]=i?g.meters[i-1]+hypot(10,g.shape[i]-g.shape[i-1]):0
 }
 for(const name of ['solids','foes','rivals','rotors','caches','marks','signs','tubes','slots','landmarks','checkpoints'])g[name]=[]
 g.ace=null;g.approach=midPt(g,0);g.ceiling=courseTop(g,0)
 g.school={i:0,age:0,skips:0,throttle:run.throttle}
 g.target.label='TRAINING SITE'
 schoolRoute(g,39000)
 initRock(g,rng(g.seed))
}
function schoolRoute(g,z){
 const end=z+1350
 g.target.z=z;g.target.p=midPt(g,z,0,112);g.targetAt=trackDist(g,z)
 g.lapMeters=trackDist(g,end);g.exitDistance=g.lapMeters-g.targetAt
 g.siteBudget=g.timer=(z-g.p[2])/170;g.escapeBudget=8
 const gates=g.checkpoints.slice(0,g.progress)
 for(let d=g.school.i===0?620:g.p[2]+620;d<end-470;d+=710)gates.push({p:midPt(g,d),check:true,num:gates.length+1,radius:102,kind:'REACH',c:theme()})
 g.exit={p:midPt(g,end),check:true,num:gates.length+1,radius:115,kind:'EXIT',c:0xb1ff72}
 gates.push(g.exit);g.checkpoints=gates;g.marks=[...gates,...g.caches];g.quota=gates.length-1;g.nav=gates[g.progress]
}
function nextDrill(g,skip=false){
 const old=g.school
 if(old.i>=17)return
 const d=g.school={i:old.i+1,age:0,skips:old.skips+Number(skip),throttle:run.throttle,next:2.6}
 g.response='';g.foes=[];g.bolts=g.bolts.filter(a=>a.kind===2);g.wrecks=[]
 if(d.i===3){g.fuel=run.maxFuel;run.throttle=100}
 if(d.i===8)g.ammo=run.rack
 if(d.i===13)g.bombCD=0
 if(d.i===17&&skip){schoolRoute(g,g.p[2]);startEscape(g)}
 if(d.i===16)schoolRoute(g,g.p[2]+max(1500,(g.bombCD+3)*180))
}
function coach(g,dt){
 const d=g.school,i=d.i,z=g.p[2]
 d.age+=dt
 if(z>35000&&i<17){
  g.progress=g.bestZ=0;g.p=g.approach.slice();g.b=basis(Z);g.vel=mul(Z,g.v)
  g.caches=[];d.pad=null;schoolRoute(g,i===16?1800:39000)
 }
 let good=false
 if(i===0)good=g.log.centers>0
 if(i===1)good=abs(d.throttle-run.throttle)>=4
 if(i===2)good=held('KeyC')&&g.v<g.base*.8
 if(i===3){
  if(g.fuel<1&&!d.pass){g.fuel=run.maxFuel;g.dryTank=false}
  good=g.boost
 }
 if(i===4){
  if(d.launches==null)d.launches=g.log.launches
  good=g.log.launches>d.launches
 }
 if(i===5){
  good=g.turn>0||settings.manualSteer&&g.b.f[2]<-.5
  if(g.oob&&!g.turn&&d.pass&&d.age>d.pass+1.2){
   g.b=basis(Z);g.p=midPt(g,g.bestZ);g.vel=mul(Z,g.v);g.yaw=g.bank=g.pitch=g.oob=0
   tell('BACK ON COURSE',ink(),1)
  }
 }
 if(g.wrecks.length)wreckStep(g,dt)
 if(i===6||i===8){
  let e=g.foes[0]
  if(!e||i===8&&e.hp<=0&&!d.pass){
   const hp=i===6?54:68
   e=g.foes[0]={type:'Jet',label:'MiG-21',hp,max:hp,b:basis(Z),cd:0,variant:6,hit:0,age:0,speed:g.v,bank:0,side:1,wake:[],i:0,p:midPt(g,z+260)}
  }
  e.p=midPt(g,z+260,19*sin(d.age*1.3),158+9*sin(d.age));e.hit=max(0,e.hit-dt)
  good=i===6?e.hp<=0:g.ammo<run.rack
 }
 if(i===7)good=!g.vent&&g.heat<.025&&!held('KeyJ','Mouse0')
 if(i>=9&&i<=11){
  good=g.response===['parry','slip','intercept'][i-9]
  if(!good&&d.age>d.next&&!g.rollCD&&!g.parryCD&&!g.kitTime&&!g.bolts.some(a=>!a.kind&&!a.dead)){
   const rear=i===11
   g.bolts.push({kind:0,e:{p:move(g.p,Z,1300),hp:0,done:true},p:move(g.p,g.b.f,rear?-345:(g.v+245)*1.7),speed:rear?g.v+195:245,oncoming:!rear,t:0,c:0xff365e,escape:0,tracking:false})
   d.next=d.age+3.7
  }
 }
 if(i===12)good=g.kitTime>0
 if(i===13){
  if(!d.pad||!d.pad.done&&!d.pad.pending&&z>d.pad.p[2]+d.pad.zone){
   if(d.pad)d.pad.done=true
   const supply='gear'
   d.pad={p:midPt(g,z+max(860,(g.bombCD+2)*180),0,18),kind:'BOMB',cache:true,supply,c:padColors.gear,zone:T.zone*.9}
   g.caches.push(d.pad);g.marks.push(d.pad)
  }
  good=d.pad.done
 }
 if(i===14||i===15)good=d.age>5
 if(i===16){
  if(z>g.target.z+180&&!g.target.done&&!g.target.pending){
   schoolRoute(g,z+max(1350,(g.bombCD+3)*180));tell('RETRY   /   FLY ABOVE SITE',ink(),1.4)
  }
  if(g.target.done&&z>=g.target.z){startEscape(g);nextDrill(g);return}
 }
 if(good&&!d.pass&&i<16){d.pass=d.age;sfx('tick')}
 if(d.pass&&d.age>max(3.6,d.pass+1.1))nextDrill(g)
}
