function basis(f,up=UP){let r=unit(cross(up,f));if(norm(r)<.01)r=X;return {f,r,u:cross(f,r)}}
function banked(b,v){return {f:b.f,r:axis(b.r,b.u,-v),u:axis(b.u,b.r,v)}}
function see(b,d){return [dot(b.r,d),dot(b.u,d),dot(b.f,d)]}
const theme=()=>themes[settings.theme][1], ink=()=>hex(theme())
let cam
function record(){settings.best=max(settings.best,round(run.score));settings.peak=max(settings.peak,run.stage);save()}
function earn(points,bucket=null){
 points=round(points*(bucket==='time'||bucket==='strike'?1:factor()*(G.race&&bucket!=='contract'&&bucket!=='strike'?.074:1)))
 if(bucket)G.log[bucket+'Score']=(G.log[bucket+'Score']||0)+points
 const prev=settings.career
 run.score+=points
 if(run.school||mp)return points
 // Preserve earned unlocks and accumulate fractional credit across stages.
 const pool=(settings.creditCarry||0)+10*points
 settings.career+=floor(pool/65);settings.creditCarry=pool%65
 for(let i of fleet)if(costs[i]>prev&&costs[i]<=settings.career&&!(settings.keptJets&(1<<i)))run.unlocks.push(i)
 save();return points
}
function startRun(duel=false,sky=null,rematchSeed=null,school=false){
 sub=''
 if(!available(settings.jet))settings.jet=0
 let j=presets[duel||school?0:settings.jet]
 let [primary,secondary,gear]=stockKits[j.i]
 run=makeRun(j,primary,secondary,gear,school,duel,sky,rematchSeed)
 stageStart()
}
function makeRun(j,primary,secondary,gear,school,duel,sky,rematchSeed){
 return {school,playlist:[],duel,capacity:3,skies:duel||school?[sky??6+floor(random()*3)]:[],throttle:max(T.floor,T.start),grades:[],unlocks:[],bosses:0,peakStyle:0,longest:0,rollDelay:1,jet:{...j,weapon:mains[primary][1]},primary,secondary,gear,tier:0,cool:1,stage:1,base:j.speed,power:j.power,rate:1,maxHp:j.hp,hp:j.hp,maxFuel:j.fuel,cost:1,armor:1,rack:j.rack,charge:1,hand:1,get lock(){return T.lock*Math.pow(.75,this.mods.target||0)},mods:{},roll:0,sling:0,vamp:0,score:0,kills:0,parries:0,wins:0,seed:rematchSeed==null?floor(random()*2147483647):(rematchSeed-73283)|0}

}
const missionColors={REACH:0x45fff1,SHOOT:0xff5567,BOMB:0xffdf57,EXIT:0xb6ff49}
const startP=[0,132,-880]
function stageStart(){
 run.hp=run.maxHp
 let n=run.stage,k=n-1,r=rng(run.seed=(run.seed+73283)|0),route=forecast(k),{biome,day}=route
 if(!run.school&&!mp){settings.lastStage=route.track;save()}
 const previous=n>1?G:null
 let g=G={school:run.school,stagger:0,bounce:null,railSide:0,onFloor:false,dryTank:false,...route,lockGrace:0,wallCD:0,impactT:0,lead:T.lead,damageTaken:0,topStyle:0,combo:{history:[],value:0,count:0,age:0,hold:0,text:""},reinforce:6+3*Math.exp(-k*.19),cutTime:2,cut:'',walls:[],intro:n>1?.44:0,level:k,seed:run.seed,clock:0,count:T.lead,timer:max(48,T.seconds-k*T.timeLoss)+min(3,floor(k/2))*12,p:startP.slice(),b:basis(Z),vel:Z,v:0,base:0,fuel:run.maxFuel,boost:false,drift:false,ammo:n>1&&G?min(G.ammo,run.rack):run.rack,enemy:null,cloud:[],links:[],gunLocked:false,locked:false,notice:'',marks:[],solids:[],rotors:[],foes:[],bolts:[],fx:[],traces:[],wake:[],rivals:[],bunkers:[]}
 for(let key of 'turn turnCD gunGap chipCD spinTime skim equipment whiff heat danger scan ping gearCD spin ignition altitudeTime radarSafe radarAge fireGap burn driftT driftAge bank rollRate slip release pitch yaw shake impact hurt freeze hit shield guard parryCD parryFx roll rollCD gun fire burst missCD flareTime bombCD lock noticeT kills parries progress oob sweep snap wakeAge'.split(' '))g[key]=0
 g.charges=3
 g.bombCD=previous?.bombCD||0;g.bombSpan=previous?.bombSpan||0
 g.kitTime=g.dewCharge=g.vent=g.heat=0;g.gearCD=g.coolSpan=0
 g.sectorStartScore=run.score;g.key=(g.seed>>>0).toString(36).toUpperCase().padStart(7,'0')
 g.skill=1-Math.exp(-k*.105)
 g.phase=g.bossId>=0?'boss':'attack'
 g.base=cruise(g);g.v=g.base*run.throttle/100;g.vel=mul(Z,g.v)
 g.quiet=k===0?T.quiet:k===1?6:g.bossId===0?5:2.3
 r() // Preserve the course sequence for existing seeds.
 initLog(g)
  if(g.bossId>=0)startBoss(g,r,foe)
  else {makeRace(g,r,foe);if(g.school)trainingCourse(g)}
 function foe(type,p,i){
  const hp=round((type==='Turret'?T.gunHP:type==='Ace'?T.aceHP:T.jetHP)*(1+g.skill*.58)+k*T.hpGrowth)
  let e={type,p,home:p,hp,max:hp,phase:i*1.42,cd:2.4+r()*3.4,hit:0,b:basis(Z),i}
  if(type!=='Turret'){
   e.variant=6+((i+floor(k/2))%3);e.label=['MiG-21','MiG-29','MiG-31'][e.variant-6]
   e.cd=.92+r()*1.55
  }
  if(type==='Jet'){if(!g.boss&&!g.race)patrol(e);e.b=basis(unit(subV(g.p,e.p)))}
  g.foes.push(e);return e
 }
 advanceIntro(g);mode='count';$('flight').inert=false;clearKeys();$('overlay').hidden=true;$('title').hidden=true;$('flight').hidden=false
 resize();setTouch();camera();sfx('count');Radio.select(trackFor(g));Radio.preload?.(trackFor(forecast(n)))
}
function tell(s,col='#fff6ec',time=1.1){G.notice=s;G.noticeT=time;G.ink=col}
function shock(time,size,fx){if(settings.hitStop)G.freeze=max(G.freeze,time);G.shake=max(G.shake,size);G.impact=max(G.impact,fx)}
function particle(p,v,col,size,life,kind=0){if(T.particles&&G.fx.length<round(3.8*T.particles))G.fx.push({p,v,col,size,age:0,life,kind})}
function burst(p,n,c,spread=1){
 for(let i=0;i<round(n*T.particles/100);i++)particle(p,mul(unit([random()-.5,random()-.5,random()-.5]),spread*(12+random()*59)),i%4===0?0xfffdda:i%6===1?0xffffff:c,.27+random()*1.34,.26+random()*.64,i%3)
}
// Record actual hull loss as it happens. Repairs never affect the current stage's clean-flight rating.
function reserveFraction(rank){return [0,.35,.50,.65][rank||0]}
function checkReserves(g){
 if(!run.mods.reserve||g.reserveSpent||run.hp<=0||run.hp>=run.maxHp*.2||g.swarm)return
 g.reserveSpent=true
 const gain=round(run.maxHp*reserveFraction(run.mods.reserve))
 run.hp+=gain
 tell('RESERVES   +'+gain+' HULL',lime,1.3);sfx('cell')
}
function takeHullDamage(n,absolute=false){
 G.lastHit=G.clock;G.repairTime=0
 if(!absolute&&n>=run.hp&&run.mods.last&&!G.saved){
  G.saved=true;n=run.hp-1;tell('LAST STAND',lime,1.3)
 }
 const amount=min(run.hp-(G.school?1:0),n)
 G.damageTaken+=amount
 run.hp-=amount
 checkReserves(G)
}
const gradeFloors=[0,45,60,70,80,90,96]
function harm(n,committed=false){
 let g=G;if(g.shield>0&&!committed||mode!=='play'||absorbHit(g,n))return
 loseStyle()
 takeHullDamage(round(n*run.armor));g.shield=T.mercy;g.hurt=.46;g.missileHit=g.clock
 sfx('hurt');shock(.038,.88,.23)
 burst(g.p,28,0xff274f)
 if(!run.hp)endFlight(false,'Airframe lost')
}
function endFlight(win,msg){
 let g=G;if(mode!=='play')return
 if(mp){localEnd(win,msg);return}
 if(g.school){schoolResults(g);return}
 // Crossing the exit cannot discard a shot already launched. Resolve
 // it against the current hull, before repairs or the next upgrade.
 if(win&&g.radarShot){radarImpact(g);if(mode!=='play')return}
 mode=win?'clear':'down';g.end=win?1.05:1.56;g.reason=msg;g.bonus=!!g.boss||!!g.target?.done
 g.result=win?gradeStage(g):{grade:'F'}
 run.grades.push(g.result.grade)
 if(win){
  if(g.boss)run.bosses++
  else if(g.bonus)run.wins++
  if(g.contract)earn(2500,'contract')
  if(g.race){
   earn(max(0,g.result.par*1.39-g.clock)*404,'time')
   earn(950)
  }else earn(round(g.timer*11)+T.clear,'time')
  sfx('clear');shock(.058,.85,.47);g.burn=1;g.goNext=forecast(run.stage)
 }else{burst(g.p,145,0xff2159,1.45);sfx('boom')}
 finishLog(g,win);record();Radio.thrust(0,0)
}
function openGoals(){if(G.boss?.gate)return [G.boss.gate];if(G.race)return [G.nav];return G.marks.filter(m=>!m.done&&!m.sealed&&(m!==G.exit||G.progress===G.quota))}
function markDone(m){
 let g=G;if(m.done||m.sealed||m===g.exit&&g.progress!==g.quota||mode!=='play')return
 if(m===g.boss?.gate){collectBossGate(g);return}
 m.done=true;style(m.mount?'TURRET':m.kind==='BOMB'?'DEMOLITION':m.kind==='REACH'&&(g.boost||g.drift)?'HOT GATE':m.kind,m.kind==='BOMB'?1.12:.72);earn(T.order);g.fuel=min(run.maxFuel,g.fuel+T.fuel)
 burst(m.p,56,m.c,1.8);sfx('pass');shock(0,.16,.10)
 if(m===g.exit){endFlight(true,'Extracted');return}
 g.progress++;g.timer+=T.bonus
 if(g.boss)advanceBoss(g,m)
 g.nav=openGoals().reduce((a,b)=>dist(g.p,b.p)<dist(g.p,a.p)?b:a)
 if(g.boss)return
 if(g.progress===g.quota)tell('EXIT OPEN   //   RACE OUT','#b6ff6d',2)
 else tell(m.kind+'   /   CLEAR    +'+T.bonus+' SEC',hex(m.c))
}
