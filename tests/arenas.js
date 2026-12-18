(()=>{
// Each Dogfight arena is mirrored through the centre, leaves both run-in
// corridors open, and lets two idle pilots launch without touching cover.
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
const counts=[]
for(let layout=0;layout<arenaNames.length;layout++){
 openLocal(1,[0,3],false)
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
 for(let k=0;k<420&&!mp.outcome;k++)localTick(.011,[idle(),idle()])
 mp.players.forEach((p,i)=>assert.equal(p.r.hp,hp[i],'layout '+layout+' launch is clean'))
}
openLocal(1,[0,3],false)
const first=mp.layout
localStage();assert.equal(mp.layout,(first+1)%arenaNames.length)
// Comeback: only the round loser drafts, and best of three ends at two wins.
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
 settings.pad2=null;assert.equal(padProfile(1).binds[fire],7)
 // Each seat draws its HUD in its own palette, then the menu palette returns.
 openLocal(1,[0,3],false);mp.palettes=[[0,1,0],[3,4,1]]
 seat(mp.players[1]);assert.equal(theme(),themes[3][1]);assert.equal(paletteShine(),0)
 seat(mp.players[0]);assert.equal(theme(),themes[0][1])
 hudOverride=null;mp=null
}
return 'binds and palettes passed, arenas passed '+counts.join('/')+', comeback passed'
})()
