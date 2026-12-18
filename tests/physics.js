(()=>{
startRun(false,4,42)
G.count=0;advanceIntro(G);mode='play'
G.solids=[];G.clock=0;G.b=basis(Z);G.vel=[0,0,200]
for(let upright of [true,false]){
 const rotor={p:[0,130,0],n:3,rate:.65,r:107,upright}
 G.rotors=[rotor];G.p=[68,130,0];G.shield=G.wallCD=0;G.bounce=null;const hp=run.hp
 collide([68,130,-2]);assert(run.hp<hp)
 const left=run.hp;G.shield=G.wallCD=0;G.bounce=null;G.p=upright?[68,130,41]:[68,180,0]
 collide(G.p.slice());assert.equal(run.hp,left)
}
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
for(let i=0;i<6;i++){
 openLocal(1,[i,(i+1)%6],false)
 for(let k=0;k<700&&!mp.outcome;k++){
 let p=idle()
 p.keys=['KeyJ'];if(k===292)p.pressed=['KeyK','KeyV']
 localTick(.011,[p,idle()])
 }
 for(let p of mp.players)assert(Number.isFinite(p.r.hp))
}
return 'rotor contacts, clearances, six loadouts passed'
})()
