(()=>{
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
const panel=(name)=>sub=name,btn=()=>'',actions=()=>'',stats=()=>''
let b=Array.from({length:17},()=>({value:0,pressed:false}))
b[settings.binds[2][actionIndex('KeyK')]].pressed=true
let a={buttons:b,axes:[.68,0,0,0]}
let p={buttons:new Set()}
assert(localControls(p,a).pressed.has('KeyK'))
assert(!localControls(p,a).pressed.has('KeyK'))
for(let rule of [0,3]){
 openLocal(rule,[0,2],true)
 for(let i=1;i<=10;i++){
  const [one,two]=mp.players
  if(!rule)assert.equal(!!one.g.boss,i%3===0)
  for(let k=0;k<350;k++)localTick(1/90,[idle(),idle()])
  for(const q of mp.players){
   seat(q);render();assert(q.g.p.every(Number.isFinite));assert.equal(q.mode,'play')
  }
  if(!rule){assert.equal(one.g.timer,two.g.timer);assert.equal(one.g.boss,two.g.boss);assert.equal(one.g.foes,two.g.foes)}
  mp.outcome={winner:i%2,msg:'Clear'}
  localScore();if(mp.finished)break
  localAction('lpNext');assert.equal(sub,'localPick')
  localAction('lpPick0');assert.equal(mp.active,1)
  localAction('lpPick1');assert.equal(mode,'count')
  if(!rule)assert.equal(one.r.stage,i+1)
 }
}
mp=null
startRun(false,4,42)
for(let i of [1,2,3,4,5,6,7,8,9,10]){
 run.stage=i;stageStart();G.count=0;advanceIntro(G);mode='play';step(.01);render()
 if(i%3===0)assert.equal(G.boss.id,i/3-1)
 else{
 assert(G.rotors.length>=2)
 for(let r of G.rotors){
 const d=blade(r,1)
 assert.equal(d[r.upright?2:1],0)
 }
 }
}
return "passed"
})()
