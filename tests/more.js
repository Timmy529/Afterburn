(()=>{
const idle=()=>({keys:[],pressed:[],axis:{x:0,y:0,rudder:0,throttle:0}})
for(let i=0;i<12;i++)assert.equal(bossType(i),i%3===2?floor(i/3)%3:-1)
for(let r of [0,1,4]){
 openLocal(r,[0,3],!!r)
 let [a,b]=mp.players
 mp.canvas=createCanvas(1280,800);mp.ctx=mp.canvas.getContext('2d')
 for(let i=0;i<330;i++){
 let f=idle();if(i>255)f.keys=['KeyJ']
 localTick(.011,[f,idle()])
 }
 if(!r){
 assert.equal(a.g.target,b.g.target);assert.equal(a.g.timer,b.g.timer)
 assert(a.g.rotors.some(o=>o.upright));assert(a.g.rotors.some(o=>!o.upright))
 assert.deepEqual(a.g.checkpoints.map(e=>e.p),b.g.checkpoints.map(e=>e.p))
 b.down=true;b.r.hp=0;seat(a);raidCache(G,{supply:'hull',c:1});assert(!b.down&&b.r.hp)
 }
 if(r===1){seat(a);console.log('HP',b.r.hp,'lock',G.gunLocked);launchRack(b.proxy);assert(b.g.bolts.length);for(let i=0;i<28;i++)localTick(.011,[idle(),idle()])}
 localView();fs.writeFileSync('split'+r+'.png',mp.canvas.toBuffer('image/png'))
}
})()
