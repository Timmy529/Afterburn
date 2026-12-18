// Local matches share the flight simulation, with separate pilot state.
let mp=null
const rules=['Wingman','Dogfight','Elimination','Arms race','Combat race','Comeback']
// Comeback: best of N rounds, and the pilot who loses a round drafts an upgrade.
const COMEBACK=5,bestOfChoices=[3,5,7]
const chips=[...themes.map(([name,c])=>[name,c]),['White',0xf3f6ff],['Black',0x141a28],['Steel',0x62738c]]
settings.paint??={};settings.wingPaint??={}
const paintFor=(i,slot)=> (slot?settings.wingPaint:settings.paint)[i]
function livery(i,slot=0){
 const kit=paintFor(i,slot)
 return kit?['Custom',...[kit[1],kit[0],kit[2]].map(n=>chips[n]?.[1]??0xffffff)]:skins[slot?1:settings.skins[i]]
}
const flightSkin=i=>livery(i,mp?.active)
function seat(p){mp.active=p.id;G=p.g;run=p.r;mode=p.mode;hudOverride=mp.palettes?.[p.id]||null}
function openLocal(rule,jets,vertical,devices=[],bestOf=5){
 const players=jets.map((i,id)=>{
  const j=presets[i],r=makeRun(j,...stockKits[i],false,false,null,null)
  return {id,r,mode:'count',buttons:new Set(),proxy:{type:'Jet',pilot:id,label:'P'+(id+1)+' '+j.name,i:200+id,variant:i,cd:0,c:0xff355d}}
 })
 mp={rule,players,devices,vertical,active:0,coop:rule===0,arena:rule>0&&rule<4||rule===COMEBACK,round:0,score:[0,0],goal:rule===COMEBACK?Math.ceil(bestOf/2):[0,5,3,5,1][rule],bestOf,upgrades:[0,0]}
 localStage()
}
function localStage(){
 const m=mp,[one,two]=m.players,seed=floor(random()*2147483647)
 m.round++;m.layout=((m.layout??floor(random()*arenaNames.length)-1)+1)%arenaNames.length;m.outcome=null;m.outro=false;m.outroEnd=0;m.tally=m.players.map(()=>({dealt:0,hits:0,missiles:0}));m.time=120;m.pick=0;m.host=0;m.sized=''
 m.last=nextSet(m.last??settings.lastStage)[0]
 for(const p of m.players){
  p.r.seed=seed;p.r.skies=[];p.r.skies[p.r.stage-1]=m.last
  p.down=false;p.lastBy=null;p.cause='';p.mode='count';p.buttons.clear()
  seat(p);stageStart();p.g=G
  let g=G,s=p.id?1:-1
  g.seat=p.id
  if(m.arena){
   const origin=[s*28,149,s*430]
   Object.assign(g,{race:false,marks:[],caches:[],nav:p.proxy,exit:null,target:null,rivals:[],foes:[],solids:[],rotors:[],approach:origin,quota:1,progress:0,lapMeters:0,phase:'arena',base:run.base*T.pace,ceiling:420,timer:120})
   g.p=origin.slice();g.b=basis(unit([-s*28,0,-s*430]));g.v=g.base;g.vel=mul(g.b.f,g.v)
   arenaLayout(g,rng(seed),m.layout)
  }else{
   g.approach=(g.approach||startP).slice();g.approach[0]+=s*16
  }
  if(m.coop&&g.race&&p.id)g.log.sectors=[];if(!m.coop){g.ammo=run.rack;g.bombCD=0}
  Object.assign(p.proxy,{hp:run.hp,max:run.maxHp,p:g.p,b:g.b,done:false,seen:true,wasLocked:true,hit:0,jam:0})
 }
 const a=one.g,b=two.g
 if(m.coop){
  for(const k of ['foes','solids','rotors','target','ace','squad','boss','caches','jousts'])b[k]=a[k]
  b.rivals=[]
  if(a.boss){b.marks=a.marks;b.exit=a.exit;b.nav=a.nav}
  else b.marks=b.marks.filter(v=>!v.cache).concat(a.caches)
  for(const e of a.foes)if(e.hp&&(a.boss||e.type==='Jet'))e.hp=e.max=round(e.max*(a.boss?1.55:1.3))
 }else for(const p of m.players){
  const other=m.players[1-p.id].proxy
  p.g.foes.push(other)
  if(m.arena)p.g.nav=other
 }
 seat(one);mode='count';sub='';clearKeys();controllerKeys.clear()
}
function localHit(e,d){
 const p=mp.players[e.pilot],g=p.g
 if(p.down||g.roll>0||g.shield>0||activeKit(g,2))return
 const damage=min(p.r.hp,d*run.power*p.r.armor*.31)
 p.r.hp=max(0,p.r.hp-damage);e.hp=p.r.hp;e.hit=.09;g.hurt=.16;g.lastHit=g.clock;g.damageTaken+=damage
 G.hit=.12;g.shake=max(.18,g.shake)
 localCredit(mp.active,p,damage,mains[run.primary][1])
 if(!e.hp){p.down=true;p.cause='shot'}
}
// Who hurt whom, for the knockout card and the round stats.
function localCredit(by,victim,amount,weapon,missile=false){
 const t=mp.tally?.[by]
 if(!t||!(amount>0))return
 t.dealt+=amount;t[missile?'missiles':'hits']++
 victim.lastBy={by,weapon,at:victim.g.clock}
}
function localMissile(e,speed,damage,c){
 const g=mp.players[e.pilot].g
 if(ewActive(g))return
 g.bolts.push({kind:0,e:mp.players[mp.active].proxy,p:G.p.slice(),speed:clamp(speed,240,520),t:0,c,escape:0,tracking:run.secondary===1,oncoming:dot(unit(subV(G.p,g.p)),g.b.f)>.52,localDamage:clamp(damage*.29,18,49)})
 g.log.incoming++;sfx('alarm')
}
function revive(g,full){
 const p=mp.players[1-g.seat],v=p.g
 if(p.down){
  p.r.hp=p.r.maxHp;p.down=false;p.mode='play'
  Object.assign(v,{p:move(g.p,g.b.r,12),b:g.b,vel:g.vel.slice(),clock:g.clock,bestZ:g.bestZ,progress:g.progress,nav:g.nav,phase:g.phase,timer:g.timer,shield:3,bolts:[],radarShot:null,altitudeTime:0,radarAge:0,swarm:0,freeze:0})
  if(g.race)v.nav=v.checkpoints[g.progress]||v.exit
  tell('WINGMAN BACK',lime,2)
 }
 if(full){p.r.hp=p.r.maxHp;Object.assign(v,{ammo:p.r.rack,charges:p.r.capacity,fuel:p.r.maxFuel,dryTank:false})}
}
function localEnd(win,msg){
 const p=mp.players[mp.active]
 if(win){if(!mp.outcome)mp.outcome={winner:p.id,msg};return}
 const by=p.lastBy,recent=by&&p.g.clock-by.at<4
 p.cause=G.impactT>.5&&G.impactSource?(recent?'forced':'crash'):recent||!p.cause?'shot':p.cause
 p.down=true;p.r.hp=0
 if(/swarm|expired/i.test(msg)&&mp.coop)mp.outcome={winner:-1,msg}
}
function localTick(dt,input){
 const m=mp,[a,b]=m.players
 m.host=a.down?1:b.down?0:m.coop&&a.g.race?(a.g.p[2]>=b.g.p[2]?0:1):floor(a.g.clock/4)%2
 const first=m.players[m.host],second=m.players[1-m.host]
 if(m.arena&&first.mode==='play')m.time=max(0,m.time-dt)
 for(const p of [first,second]){
  if(p.down||m.outcome&&!m.outro)continue
  const q=m.players[1-p.id],g=p.g,h=q.g
  seat(p);let controls=input[p.id]
  keys.clear();pressed.clear();for(let k of controls.keys)keys.add(k)
  for(let k of controls.pressed)pressed.add(k)
  Object.assign(stick,controls.axis)
  g.partner=q.down?null:q.proxy
  if(m.arena)g.timer=m.time
  camera();step(dt)
  if(m.arena&&p.mode==='count'){
   g.p=move(g.approach,g.b.f,-g.count*48)
   g.vel=mul(g.b.f,g.v)
  }
  p.mode=mode
  Object.assign(p.proxy,{p:g.p,b:g.b,hp:p.r.hp,bank:g.bank,hit:max(0,p.proxy.hit-dt),jam:max(0,(p.proxy.jam||0)-dt)})
  if(m.coop){
   h.timer=g.timer
   if(g.boss){h.foes=g.foes;h.nav=g.nav;h.progress=g.progress;h.phase=g.phase;h.solids=g.solids}
   if(g.race&&g.phase==='escape'&&h.phase!=='escape'){h.phase='escape';h.log.siteLeft=g.log.siteLeft;h.log.exitAt=g.log.exitAt}
  }
 }
 if(!m.outcome){
  if(m.coop){if(a.down&&b.down)m.outcome={winner:-1,msg:'Both airframes lost'}}
  else if(a.down||b.down||m.arena&&m.time<=0){
   const diff=a.r.hp/a.r.maxHp-b.r.hp/b.r.maxHp
   m.outcome={winner:abs(diff)<.00001?-1:diff>0?0:1,msg:a.down||b.down?'Airframe lost':'Time • hull remaining'}
  }
 }
 seat(a.down?b:a)
}
