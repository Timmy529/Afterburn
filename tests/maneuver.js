(()=>{
// Quick turn: a graceful half loop with a half roll. The jet is inverted over
// the top and comes out upright on the reverse heading.
startRun(false,4,42)
G.count=0;advanceIntro(G);mode='play'
const g=G
const fly=(t,f)=>{for(let n=0;n<t*90;n++){step(1/90);f?.(n/90)}}
const out=[],z0=g.p[2]
// Manual steer has no quick turn: the pilot loops round themselves.
settings.manualSteer=true;g.turnCD=0
pressed.add('KeyG');step(1/90);pressed.clear()
assert(!g.turn,'no quick turn in manual steer')
out.push('none in manual steer')
for(const manual of [false]){
 g.p[2]=z0;g.oob=0
 settings.manualSteer=manual
 Object.assign(g,{solids:[],rotors:[],foes:[],bolts:[],turnCD:0,roll:0,spinTime:0,turn:0,shield:9,wallCD:9})
 g.p=g.race?[raceMid(g,g.p[2]),raceHeight(g,g.p[2]),g.p[2]]:[0,150,0]
 g.b=g.race?basis(unit([0,0,1])):basis(Z);g.vel=mul(g.b.f,g.v)
 const f0=g.b.f.slice(),y0=g.p[1]
 pressed.add('KeyG');step(1/90);pressed.clear()
 assert(g.turn>0,'quick turn starts')
 const span=g.turnSpan,pitch=g.turnPitch
 let inverted=false,lowest=1,peak=0
 fly(span+.05,()=>{if(g.turn>0){peak=max(peak,g.p[1]-y0);lowest=min(lowest,g.b.u[1]);if(g.b.u[1]<-.5)inverted=true}})
 assert(!g.turn,'quick turn ends')
 assert(dot(g.b.f,f0)<-.9,'heading reversed '+dot(g.b.f,f0))
 assert(g.b.u[1]>.9,'upright at the end '+g.b.u[1])
 if(pitch){
  assert(inverted,'inverted over the top');assert(span>=1.2,'a slow, watched maneuver')
  assert(abs(g.p[1]-y0)<1.5,'levels out at the entry altitude '+(g.p[1]-y0))
 }
 out.push((g.race?'race':'open')+(manual?' manual':' assisted')+' '+(pitch>0?'loop up':pitch<0?'loop down':'flat')+' '+span.toFixed(2)+'s peak '+round(peak))
}
settings.manualSteer=false
// Near the ceiling the loop goes down instead, and it still ends upright.
{
 Object.assign(g,{turnCD:0,turn:0,oob:0})
 const top=g.race?courseTop(g,z0):g.ceiling
 g.p=[g.p[0],top-30,z0];const y0=g.p[1],f0=g.b.f.slice()
 pressed.add('KeyG');step(1/90);pressed.clear()
 assert.equal(g.turnPitch,-1)
 while(g.turn>0)step(1/90)
 assert(dot(g.b.f,f0)<-.9&&g.b.u[1]>.9&&abs(g.p[1]-y0)<1.5,'loop down ends level and upright')
 out.push('loop down near the ceiling')
}
// Dogfight arena: the same maneuver in open air.
openLocal(1,[0,3],false)
for(const p of mp.players){p.mode='play';p.g.count=0}
seat(mp.players[0]);mode='play'
{
 const a=G;a.turnCD=0;a.p=[0,150,0];a.b=basis(Z);a.vel=mul(a.b.f,a.v);a.solids=[];a.rotors=[]
 const f0=a.b.f.slice()
 const idle={keys:new Set(),pressed:new Set(),axis:{x:0,y:0,rudder:0,throttle:0}}
 localTick(1/90,[{keys:new Set(),pressed:new Set(['KeyG']),axis:idle.axis},idle])
 assert.equal(a.turnPitch,1)
 for(let n=0;n<a.turnSpan*90+5;n++)localTick(1/90,[idle,idle])
 assert(dot(a.b.f,f0)<-.9&&a.b.u[1]>.9,'arena quick turn reverses upright')
 out.push('arena loop')
}
hudOverride=null;mp=null
return 'quick turn passed: '+out.join(', ')
})()
