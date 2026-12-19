(()=>{
// Each Dogfight arena is mirrored through the centre, leaves both run-in
// corridors open, and lets two idle pilots launch without touching cover.
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
const counts=[]
for(const n of [2,3,4])for(let layout=0;layout<arenaNames.length;layout++){
 openLocal(1,[0,3,1,2].slice(0,n),n===3)
 assert.equal(mp.players.length,n)
 mp.layout=layout-1;localStage()
 const g=mp.players[0].g
 assert.equal(g.arenaName,arenaNames[layout])
 assert.equal(mp.players[1].g.arenaName,arenaNames[layout])
 const cover=g.solids.filter(o=>o.arena)
 counts.push(cover.length)
 assert(cover.length>=20,'layout '+layout+' has cover')
 for(const o of cover){
  assert(o.s.every(v=>v>0)&&o.p.every(Number.isFinite),'layout '+layout+' box is valid')
  assert(o.p[1]+o.s[1]<420,'layout '+layout+' stays under the ceiling')
  assert(cover.some(q=>abs(q.p[0]+o.p[0])<.01&&abs(q.p[2]+o.p[2])<.01&&abs(q.p[1]-o.p[1])<.01),'layout '+layout+' is mirrored')
 }
 for(const p of mp.players){
  const start=p.g.approach,f=p.g.b.f
  for(let d=-200;d<=400;d+=10){
   const q=move(start,f,d)
   assert(!g.solids.some(o=>dEye(o,q)<22),'layout '+layout+' run-in is clear at '+d)
  }
 }
 const hp=mp.players.map(p=>p.r.hp)
 for(let k=0;k<420&&!mp.outcome;k++)localTick(.011,mp.players.map(idle))
 mp.players.forEach((p,i)=>assert.equal(p.r.hp,hp[i],n+' pilots, layout '+layout+' launch is clean'))
 // Supply pads: eight, mirrored, out in the open, and shared by every pilot.
 const pads=g.arenaPads
 assert.equal(pads.length,8,n+' pilots, layout '+layout+' has eight pads')
 assert(mp.players.every(p=>p.g.arenaPads===pads))
 for(const m of pads){
  assert(pads.some(q=>q.supply===m.supply&&abs(q.p[0]+m.p[0])<.01&&abs(q.p[2]+m.p[2])<.01),'pads are mirrored')
  assert(!g.solids.some(o=>abs(o.p[0]-m.p[0])<o.s[0]+60&&abs(o.p[2]-m.p[2])<o.s[2]+60),'pad is clear of cover')
  assert(hypot(m.p[0],m.p[2])<1300)
 }
 // Every pilot starts apart from every other.
 for(const p of mp.players)for(const q of mp.players)if(p!==q)assert(dist(p.g.approach,q.g.approach)>300)
}
// Raiding an arena pad repairs the bomber, and the pad recharges for everyone.
{
 openLocal(1,[0,3],false)
 const [a,b]=mp.players,pad=a.g.arenaPads.find(m=>m.supply==='hull')
 seat(b);run.hp=40;raidCache(G,pad)
 assert(b.r.hp>40,'hull pad repairs');assert.equal(pad.ready,b.g.clock+ARENA_PAD_RECHARGE)
 seat(a);run.hp=40;raidCache(G,pad);assert.equal(a.r.hp,40,'a recharging pad gives nothing')
 assert(supplyPads(a.g).includes(pad))
 hudOverride=null
}
// Windows tile the screen exactly, with P1 in the largest.
for(const n of [1,2,3,4])for(const side of [false,true]){
 const r=paneRects(n,side,1280,800)
 assert.equal(r.length,n)
 assert.equal(r.reduce((a,[,,w,h])=>a+w*h,0),1280*800,'panes cover the screen')
 for(const a of r)for(const b of r)if(a!==b)assert(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1],'panes do not overlap')
 assert(r.every(x=>x[2]*x[3]<=r[0][2]*r[0][3]))
}
assert.deepEqual(paneRects(3,false,1280,800)[0],[0,0,1280,400],'T split: P1 across the top')
assert.deepEqual(paneRects(3,true,1280,800)[0],[0,0,640,800],'E split: P1 down the left')
// Every rule runs with four pilots: versus ends with one survivor, the wing
// shares one world and only loses when everyone is down.
for(let rule=0;rule<rules.length;rule++){
 openLocal(rule,[0,3,1,2],false)
 for(let k=0;k<60;k++)localTick(.011,mp.players.map(idle))
 assert(!mp.outcome,rules[rule]+' starts cleanly with four pilots')
 if(mp.coop){
  const down=p=>{mp.active=p.id;seat(p);localEnd(false,'Hull lost')}
  mp.players.slice(0,3).forEach(down)
  for(let k=0;k<5;k++)localTick(.011,mp.players.map(idle))
  assert(!mp.outcome,rules[rule]+': one pilot still flying keeps the wing alive')
  down(mp.players[3])
  for(let k=0;k<5&&!mp.outcome;k++)localTick(.011,mp.players.map(idle))
  assert.equal(mp.outcome?.winner,-1,rules[rule]+': the wing is lost when all four are down')
 }else if(!mp.race){
  for(const q of mp.players.slice(1,3)){seat(mp.players[0]);localHit(q.proxy,9999)}
  for(let k=0;k<5;k++)localTick(.011,mp.players.map(idle))
  assert(!mp.outcome,'two pilots left, the round goes on')
  seat(mp.players[3]);localHit(mp.players[0].proxy,9999)
  for(let k=0;k<5&&!mp.outcome;k++)localTick(.011,mp.players.map(idle))
  assert.equal(mp.outcome?.winner,3,rules[rule]+': last pilot standing wins')
  localScore();assert.equal(mp.score[3],1);assert.equal(mp.score.length,4)
 }
 hudOverride=null
}
openLocal(1,[0,3],false)
const first=mp.layout
localStage();assert.equal(mp.layout,(first+1)%arenaNames.length)
// Comeback: only the round loser drafts, and best of three ends at two wins.
// A missile at another pilot waits out the PvP cooldown; a Sidewinder alone
// would be ready again in under a third of a second.
{
 openLocal(1,[0,3],false);const [a,b]=mp.players
 seat(a);run.secondary=1;run.mods.rack=0;G.ammo=5;G.missCD=0;mp.active=0
 const before=b.g.bolts.length
 launchRack(b.proxy)
 assert.equal(b.g.bolts.length,before+1,'the rival sees one missile')
 assert(G.missCD>=T.pvpMissile-1e-9&&T.pvpMissile>T.success,'PvP launch cooldown outlasts a parry')
 hudOverride=null;mp=null
}
openLocal(COMEBACK,[0,3],false,[],3)
assert(mp.arena);assert.equal(mp.goal,2)
const before=mp.layout
mp.outcome={winner:0,msg:'Airframe lost'};localScore()
assert.deepEqual(mp.drafters,[1]);assert(!mp.finished)
localAction('lpNext');assert.equal(sub,'localPick');assert.equal(mp.active,1)
localAction('lpPick0')
assert.deepEqual(mp.upgrades,[0,1]);assert.equal(mp.round,2);assert.notEqual(mp.layout,before)
mp.outcome={winner:-1,msg:'Time'};localScore();assert.deepEqual(mp.drafters,[])
localAction('lpNext');assert.equal(mp.round,3)
mp.outcome={winner:0,msg:'Airframe lost'};localScore()
assert(mp.finished);assert.equal(mp.champ,0)
// P2 has its own controller layout; P1 (and solo) keep theirs.
{
 const fire=actionIndex('KeyJ'),b=new Array(17).fill(false)
 assert.equal(assignControl(fire,2,2,1).startsWith('Swapped'),true)
 assert.equal(padProfile(1).binds[fire],2);assert.equal(settings.binds[2][fire],7)
 b[2]=true
 assert(localControls({id:1,buttons:new Set()},{b,axes:[0,0,0,0]}).keys.has('KeyJ'))
 assert(!localControls({id:0,buttons:new Set()},{b,axes:[0,0,0,0]}).keys.has('KeyJ'))
 settings.padSeats[1]=null;assert.equal(padProfile(1).binds[fire],7)
 // Each seat draws its HUD in its own palette, then the menu palette returns.
 openLocal(1,[0,3],false);mp.palettes=[[0,1,0],[3,4,1]]
 seat(mp.players[1]);assert.equal(theme(),themes[3][1]);assert.equal(paletteShine(),0)
 seat(mp.players[0]);assert.equal(theme(),themes[0][1])
 hudOverride=null;mp=null
}
return 'binds and palettes passed, arenas passed '+counts.join('/')+', comeback passed'
})()
