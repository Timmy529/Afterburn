(()=>{
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
for(const rule of [1,0,4,2,3]){
 openLocal(rule,[0,3],false)
 if(rule===0){for(let p of mp.players)p.r.stage=3;localStage()}
 for(let i=0;i<450;i++)localTick(1/90,[idle(),idle()])
 for(const p of mp.players){seat(p);render();console.log(rule,p.id,p.g.clock,p.g.p,p.r.hp)}
}
})()
