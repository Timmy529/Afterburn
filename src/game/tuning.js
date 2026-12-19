// A single schema supplies bounds, labels and stock values for the editor and JSON format.
const tuneBook=[],T=Object.create(null),controls=new Map(),tuneKey='afterburn-rebuild-tune-v1'
function tuningGroup(name,rows,timing='Live'){
 const section={name,rows:[],timing}
 tuneBook.push(section)
 for(const [id,label,base,low,high,step=1,apply=null] of rows){
  const item={id,label,base,low,high,step,apply}
  section.rows.push(item);controls.set(id,item)
 }
}
tuningGroup('Flight',[
 ['pace','Flight speed scale',1.36,.65,2.6,.01],
 ['start','Starting throttle % · new run',100,35,100],
 ['floor','Minimum throttle %',35,10,60],
 ['slew','Throttle change %/s',52,10,150],
 ['thrust','Acceleration',3,1,10,.1],
 ['braking','Brake speed %',27,5,50],
 ['brakeForce','Brake response',5.6,2,14,.1],
 ['turn','Turn rate',1.8,.5,4,.01],
 ['pitch','Pitch rate scale',.83,.3,1.5,.01],['loop','Manual sustained pitch',1.58,1,2.25,.01],
 ['response','Stick response',15,4,32,.5],
 ['curve','Fine steering %',42,0,90],
 ['dead','Stick dead zone %',14,4,40],
 ['bank','Easy bank angle (rad)',.68,.1,1.3,.01],
 ['level','Easy roll recovery',3.7,0,10,.1],
 ['roll','Manual roll rate',3.5,1,7,.1],
 ['pitchCap','Easy pitch limit (deg)',70,40,82],
 ['rudder','Yaw rate scale',.72,.2,1.3,.01],
 ['growth','Speed gain per stage %',1.6,0,8,.1],
 ['top','Max speed gain %',19,0,85]
])
tuningGroup('Racing',[
 ['racePace','Race cruise scale',2.98,.55,4,.01],
 ['raceTop','Race boost scale',1.92,.55,3.5,.01],
 ['pushTime','Impact recovery (s)',.54,.3,.9,.01],
 ['apexHold','Race minimum angled hold (s)',.32,.12,.8,.01],['brakeDrift','Drift speed %',43,35,94],
 ['centerKick','Perfect apex surge %',13,0,40],
 ['centerSize','Perfect radius %',50,20,75],
 ['overtake','Ace attack speed',1,.65,1.25,.01]
])
tuningGroup('Maneuvers',[
 ['burn','Boost speed scale',1,.7,1.6,.01],['cost','Fuel per second',68,5,135],
 ['burnTurn','Boost turn scale',.63,.2,1.4,.01],['burnAccel','Boost response',5.15,1,12,.05],
 ['drift','Drift speed scale',.5,.3,1,.01],
 ['driftTurn','Drift nose turn scale',.7,.35,2.5,.01],
 ['driftWeight','Drift steering inertia %',70,0,78],
 ['driftHold','Arena minimum angled hold (s)',.5,.15,1.5,.01],
 ['slingKick','Launch impulse %',64,0,100],
 ['driftCap','Fuel cap per drift %',25,0,50],
 ['driftSlow','Shallow drift refill (s)',5,3,10,.1],['driftFast','Broadside refill (s)',2,1,3,.1],
 ['sling','Max drift burst (s)',.48,0,1.5,.01],
 ['rollCD','Dodge cooldown (s)',1.35,.3,4,.05],['rollTime','Roll duration (s)',.46,.22,.95,.01],
 ['coast','Overshoot time (s)',1.42,.65,3,.01],['hook','Return arc (s)',.95,.4,2,.01],['redirect','Redirect damage',95,10,220],['rollRange','Dodge radius (m)',128,25,250],
 ['turnTime','Quick turn time (s)',1.6,.6,2.6,.01],['flipCD','Turn cooldown (s)',3,.3,8,.05],
 ['escape','Long-range outrun time (s)',.32,.1,1,.01]
])
tuningGroup('Lock & parry',[
 ['lock','Lock time (s)',.4,.1,1.25,.01],['lockGrace','Reacquire grace (s)',.22,0,.8,.01],
 ['range','Lock range (m)',950,300,1600,10],['width','Box half width',.32,.1,.55,.01],['height','Box half height',.23,.08,.38,.01],
 ['spinSpan','Parry spin (s)',.49,.3,.8,.01],['cone','Facing limit (degrees)',28,5,40],
 ['success','Parry cooldown (s)',1.08,.3,3,.01],['miss','Miss cooldown (s)',.72,.2,3,.01],
 ['returnHit','Reflected damage',185,10,450,5],
 ['bombDelay','Bomb cooldown (s)',15,1,60,1],
 ['zone','Bomb radius (m)',185,65,260,5]
])
tuningGroup('Incoming fire',[
 ['gap','Missile gap (s)',13.5,2,25,.1],['lateGap','Late gap reduction %',36,0,60],
 ['launch','Minimum range (m)',315,100,500,5],['msl','Missile speed',172,80,370],
 ['mslGain','Late speed gain %',19,0,65],['warning','Launch lead time (s)',1.53,.45,2,.01],
 ['life','Missile lifetime (s)',6.5,2,14,.1],['mslHit','Missile damage',10,1,35],['pvp','PvP damage %',50,10,150],
  ['pvpMissile','PvP missile cooldown (s)',2.4,.3,8,.05],
 ['volley','Gun burst gap (s)',1.22,.25,3,.01],['chip','Chip damage',2,0,8],
 ['bullet','Tracer speed',670,300,1200,10],['fireCD','Per jet cooldown (s)',4,.5,10,.05],
 ['mercy','Hit protection (s)',.82,.2,2,.01],['ping','Proximity alerts (s)',3.6,.4,6,.1],['beep','Warning volume %',67,0,100],['ring','Arrow pulse size %',90,50,130],['attitude','Pitch bars opacity %',66,20,100]
])
tuningGroup('MiGs',[
 ['pursuit','Chase speed',.79,.38,1.35,.01],['chaseGain','Late chase gain',.18,0,.5,.01],
 ['catchup','Distant catch-up',1.14,1,1.7,.01],['far','Catch-up range (m)',720,350,1300,10],
 ['breakRange','Break away (m)',177,60,330],['extend','Pass duration (s)',3.45,.8,6,.05],
 ['steer','Jet turn rate',2.22,.8,4,.01],['respawn','Reinforcements (s)',6.5,1,18,.1],
 ['rival','Ace speed scale',.92,.42,1.6,.01],['stun','Ace stall (s)',4.8,.5,10,.1]
])
tuningGroup('Encounter',[
 ['quiet','Opening grace (s)',9,0,35],['firstJet','First stage MiGs',1,0,6],['jetMax','MiG limit',10,3,16],
 ['gunMax','Turret limit',16,0,18],['jetHP','MiG hull',157,1,450],['aceHP','Ace hull',325,1,680],
 ['gunHP','Turret hull',130,1,500],['hpGrowth','Hull per stage',4,0,14],
 ['relay','Relay hull',92,1,240],['seconds','Stage time scale (248 default)',248,55,600],
 ['timeLoss','Deadline pressure',4,0,10],['lead','Fly-in time (s)',2.6,1.5,5,.1]
],'Next stage')
tuningGroup('Structures',[
 ['density','Structure density %',100,30,120,5],['tower','Tower height %',100,45,155,5],
 ['tight','Stages to full density',12,4,25],['gate','Gate radius (m)',80,65,107],
 ['rotors','Maximum rotors',8,0,12],['gates','Shutter pairs',3,0,3],
 ['ceiling','Initial ceiling (m)',241,210,350],['drop','Ceiling drop per stage',6,0,15],
 ['bottom','Lowest ceiling (m)',191,180,210]
],'Next stage')
tuningGroup('Hull & orders',[
 ['crash','Impact damage',13,3,55],['wallCD','Impact cooldown (s)',.52,.18,1.5,.01],
 ['rebound','Speed after impact %',46,10,83],['blade','Rotor damage',19,3,60],
 ['radarGrace','Radar warning (s)',1,.5,3,.1],['radarLoss','Radar hit / max hull %',30,10,50],
 ['radarGap','Radar salvo interval (s)',1,.5,3,.1],['padTime','Time pad bonus (s)',5,1,12],
 ['bonus','Order time bonus (s)',3,0,12],
 ['fuel','Fuel per order',24,0,80]
])
tuningGroup('Bosses',[
 ['bossHP','Turret hull',310,20,650],['bossScale','Hull per stage',7,0,18],
 ['bossTime','Boss clock (s)',315,285,490],['wave','Launch interval (s)',6.2,2,14,.1],
 ['wing','MiG cap',6,0,12],['deck','Deck target radius',100,65,125,5],
 ['bossMotion','Movement scale',1,.25,2,.05]
],'Next stage')
tuningGroup('Style & score',[
 ['hold','Chain hold (s)',5.6,.5,9,.1],['decay','Style decay',1.05,.1,3,.05],
 ['repeat','Repeat penalty',1.9,.1,4,.1],['multi','Bonus per rank',.5,.1,1,.05],
 ['ko','Knockout points',325,0,1000,5],['order','Order points',500,0,2000,5],
 ['reversal','Reversal points',400,0,2000,5],['clear','Boss bonus',2800,0,8000,50],
 ['par','Par time scale',1.34,.6,2,.01],['gradeHit','Grade damage weight',40,5,80]
])
tuningGroup('View & effects',[
 ['fov','Lens scale',.95,.75,1.25,.01],['chase','Camera distance',36,23,55],
 ['rise','Camera height',9.6,4,17,.1],['tilt','Camera bank',.13,0,.6,.01],
 ['slideView','Drift camera offset',.23,0,.38,.01],['netOpacity','Boundary grid strength %',75,0,100],
 ['zoom','Boost zoom %',62,0,140],['shake','Shake strength %',49,0,160,5],
 ['lines','Speed streaks',42,0,105],['particles','Particles %',68,0,130],
 ['trail','Trail length (s)',.25,.05,.7,.01],['flash','Impact opacity %',75,0,100,5],
 ['markers','Extra target markers',3,0,16],['hud','HUD scale %',100,80,100]
])
tuningGroup('Equipment',[
 ...gear.map((a,i)=>['gear'+i,a[0]+' cooldown (s)',a[3],1,30,.5,v=>a[3]=v]),
 ...gear.map((a,i)=>['window'+i,a[0]+' duration (s)',[3,4,3.5,3,4,5][i],1,12,.5]),
 ['vamp','Leech repair',8,1,40],['blackout','Jam duration (s)',3.4,.5,9,.1],
 ['micro','Micro salvo count',6,2,12],['scatter','Scatter pellets',10,3,16]
])
for(const [name,items,fields] of [
 ['Primaries',mains,[[3,'delay (s)',.025,2,.001],[4,'damage',1,260,1],[5,'range',100,1700,5]]],
 ['Secondaries',subs,[[3,'speed',150,1100,1],[4,'damage',1,280,1],[5,'delay (s)',.1,3,.01],[6,'restock %',25,50,1]]]
]){
 tuningGroup(name,items.flatMap((a,i)=>fields.map(([key,title,min,max,step])=>[name[0]+i+'_'+key,a[1]+' '+title,a[key],min,max,step,v=>a[key]=v])))
}
for(const j of presets){
 const values=[['speed','Cruise',60,170],['boost','Boost',180,390],['handling','Handling',60,120],['agility','Agility',50,130],['fuel','Fuel',40,220],['hp','Hull',40,300],['rack','Rack capacity',1,12],['power','Power',.3,2.5,.01]]
 tuningGroup(j.name,values.map(([k,name,min,max,step=1])=>['jet'+j.i+'_'+k,name,j[k],min,max,step,v=>j[k]=v]),'Next run')
}
function setTune(id,value){
 const f=controls.get(id)
 if(!f||!Number.isFinite(value))return
 const v=+clamp(f.low+round((value-f.low)/f.step)*f.step,f.low,f.high).toFixed(4)
 T[id]=v;f.apply?.(v)
}
function readProfile(data){
 if(data?.format!==1||!data.values||typeof data.values!=='object'||Array.isArray(data.values))return false
 if(data.values.driftCap==null){
  const values={...data.values}
  for(const k of Object.keys(values)){
   if(['grip','slide','slideArc','parry','reload','easy','manual'].includes(k)||/^S[0-5]_6$/.test(k))delete values[k]
  }
  for(const [k,v] of Object.entries({driftWeight:57,brakeDrift:58,driftTurn:1.02,drift:.91,cone:18})){
   if(values[k]===v)delete values[k]
  }
  data={...data,values}
 }
 for(const [k,v] of Object.entries(data.values)){
  if(['scan','scanRate','refill','cell','kickTime','ventTime','heal','grace','sky','skyTick','rail','bomb','breach'].includes(k))continue
  const f=controls.get(k)
  if(!f||!Number.isFinite(v)||v<f.low||v>f.high)return false
 }
 // A saved tuning profile includes all stock values. Only migrate the old defaults.
 const legacy=data.values.racePace==null?{jet3_speed:130,jet3_boost:295,seconds:112,jetHP:46,aceHP:86,gunHP:48,gunMax:11,relay:53,bossHP:84,bossTime:122,msl:206,gap:7.5,warning:1.18,fireCD:2.45,mslHit:11}:{}
 if(data.values.bossTime===265)legacy.bossTime=265
 if(!data.hud15&&data.values.bombDelay===30)legacy.bombDelay=30
 if(data.values.bombDelay==null){
  if(data.values.gunHP===156)legacy.gunHP=156
  if(data.values.start===80)legacy.start=80
 }
 if(data.values.pushTime==null)legacy.cost=22
 if(data.values.driftWeight==null)Object.assign(legacy,{grip:2.45,driftTurn:1.18})
 if(data.values.kickTime==null&&data.values.pushTime==null)Object.assign(legacy,{racePace:.8,raceTop:.72,seconds:data.values.racePace==null?112:410})
 if(data.values.driftHold==null)Object.assign(legacy,{drift:.73,slide:2.58,driftTurn:1.53})
 // Profiles from before the watched quick turn keep its old stock timing.
 if(data.values.pvp==null)Object.assign(legacy,{flipCD:1.5,turnTime:.85})
 for(let f of controls.values()){
  let v=data.values[f.id]
  setTune(f.id,v==null||v===legacy[f.id]?f.base:v)
 }
 return true
}
function tuneProfile(){return {format:1,hud15:true,values:{...T}}}
readProfile({format:1,values:{}})
try{readProfile(JSON.parse(localStorage.getItem(tuneKey)))}catch{}
let settings={duelBest:0,logs:[],gunHeat:true,fullHUD:false,centerCues:true,contacts:true,vignette:true,horizon:true,ring:true,career:0,station:3,hitStop:true,flash:true,skins:[0,1,4,5,2,4],theme:0,manualSteer:false,music:.48,fx:.62,shake:true,crt:false,retro:true,jet:0,best:0,peak:0,touch:false}
try{Object.assign(settings,JSON.parse(localStorage.getItem('afterburn-rebuild-v1')))}catch{}
