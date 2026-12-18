const Upgrades=[
 ['Ablative skin','Armor','Reduce gun chip damage by 22% per rank.','skin',4,()=>{}],
 ['Last stand','Armor','Survive one lethal collision or enemy hit per stage with 1 hull. Does not stop radar or deadline penalties.','last',1,()=>{}],
 ['Nanoforge','Armor','After 9 clean seconds, repair 1 hull per second up to half hull.','regen',1,()=>{}],
 ['Hot section','Engine','Raise afterburner top speed by 9%.','hot',3,r=>r.jet.boost*=1.09],
 ['Snapback','Movement','Shorten quick turn cooldown by 20%.','flip',3,()=>{}],
 ['Counterspin','Defense','Reduce parry cooldown by 16% on hit or miss.','spin',3,()=>{}],
 ['Kickstart','Afterburner','Perfect parries refill 18 fuel and clear the dry tank lock.','kick',1,()=>{}],
 ['Chain Strike','Missiles','Secondary kills bank a free launch for 5s. Each rank adds one possible link.','payload',4,()=>{}],
 ['Crossfire','Weapon','Primary hits deal 35% more damage during a drift.','crossfire',1,()=>{}],
 ['Eagle eye','Targeting','Extend secondary lock range by 15%.','reach',3,()=>{}],
 ['Salvage','Missiles','Recover one extra launch on each successful missile defense.','salvage',1,()=>{}],
 ['Quick release','Equipment','Reduce bomb reload by 12% per rank.','reload',3,()=>{}],
 ['Deep pockets','Equipment','Bombing a gear pad restores one extra use.','supply',1,()=>{}],
 ['Overclock','Equipment','Kills while gear is active add 0.5s each, up to 3s per use.','reset',1,()=>{}],
 ['Encore','Style','Add 0.8 seconds to the style hold timer on varied moves.','encore',3,()=>{}],
 ['Combat Roll','Movement','Roll to vent all gun heat and reset the primary reload. Roll cooldown drops 37%.','roll',1,r=>r.rollDelay=.63],
 ['Reclamation','Armor','A successful parry repairs the hull for the missile damage your armor would have let through.','reclaim',1,()=>{}],
 ['Slingshot','Movement','Extend a charged drift launch by 80%.','sling',1,r=>r.sling=1],
 ['Overpressure','Drift','Increase the launch impulse of a charged drift by 15%.','pressure',1,()=>{}],
 ['Slipstream','Pursuit','Draft any MiG up to 360 m ahead. Gain 37 fuel/s and keep it for 1s after breaking away.','drafting',1,()=>{}],
 ['Close shave','Style','Pass within 65 m of a MiG or skim obstacles at cruise. Add 2s of style and 10 fuel.','razor',1,()=>{}],
 ['Rebound','Defense','A successful missile juke triggers a burst of speed.','rebound',1,()=>{}],
 ['Overdrive','Engine','Increase cruising and boost speed by 5%.','speed',3,r=>r.base*=1.05],
 ['Flux intake','Afterburner','Drifting generates 35% more fuel.','intake',4,r=>r.charge*=1.35],
 ['Twin-feed','Weapon','Raise primary fire rate by 22%.','rate',6,r=>r.rate*=1.22],
 ['Warhead rack','Missiles','Add one tube and cut secondary launch delay by 12%.','rack',5,r=>{r.rack++}],
 ['Hull plating','Armor','Add 25 max hull. Start each stage at full hull.','plate',8,r=>{r.maxHp+=25;r.hp=r.maxHp}],
 ['Reversal','Missiles','Reflected missiles deal 35% more damage.','reflect',3,r=>{}],
 ['Wideband','Targeting','Acquire locks 25% faster.','target',4,r=>{}],
 ['Supercell','Afterburner','Add 35 fuel capacity. Start each stage full.','cell',6,r=>r.maxFuel+=35],
 ['Vampire','Armor','Repair 2 hull per turret or jet destroyed.','vamp',3,r=>r.vamp+=2],
 ['Reserve bay','Equipment','Store one more use from bomb pads. Start each stage with three.','bay',2,r=>{r.capacity++}],
 ['Fast cycle','Equipment','Cut equipment cooldown by 18% per rank. Gear cannot overlap itself.','utility',4,r=>r.cool*=.82],
 ['Amplifier','Weapon','Increase damage by 25%, including primary and secondary hits.','damage',Infinity,r=>r.power*=1.25],
 ['Auxiliary jets','Movement','Turn and pitch 12% faster.','jets',3,r=>r.hand*=1.12],
 ['Reactor coil','Engine','Afterburners consume 12% less fuel.','coil',Infinity,r=>r.cost*=.88],
 ['Reinforced frame','Armor','Take 10% less collision and missile damage.','frame',Infinity,r=>r.armor*=.9],
 ['Emergency Reserves','Armor','Once per stage below 20% hull, repair 35 / 50 / 65% of max hull. Survive the hit first.','reserve',3,()=>{}]]
// Equipment occupies one draft slot while its path is unfinished.
const pathsGear=[
 [['Long trail','Stream flares for 2s longer.'],['Blast wave','Expand the detonation radius from 160 to 240 m and interception reach to 950 m.'],['Return fire','Catching an enemy missile also sends a return bolt at its attacker.']],
 [['Long salvo','Add 2s of free secondary fire.'],['Rapid cycle','Reduce launch delay by 40% during Barrage.'],['Double tap','Launch a pair with each trigger cycle.']],
 [['Deep field','Add 1.5s of hull protection.'],['Slip armor','Keep speed and avoid stagger on impacts. You still bounce.'],['Kinetic sink','Convert blocked damage into afterburner fuel.']],
 [['Long burn','Add 2s of free boost.'],['Redline','Raise top boost speed by 12% during Overburn.'],['Full authority','Retain full steering while boosting during Overburn.']],
 [['Long wave','Extend suppression by 2s.'],['Broadband','Expand the jam radius from 650 to 1050 m.'],['Feedback','Deal 50% more damage to jammed enemies during activation.']],
 [['Instant lock','Acquire targets immediately while the beam is online.'],['Multi-target','Sustain beams on up to three visible enemies at once.'],['Overdrive','Raise beam damage by 50% and extend the active window by 2s.']]
]
function equipmentName(short=false){return gear[run.gear][+short]}
function gearDuration(k=run.gear,l=run.tier){return T['window'+k]+((k===5?l>=3:l>0)?(k===2?1.5:2):0)}
function activeKit(g,k){return !!(g?.kitTime>0&&run?.gear===k)}
function absorbHit(g,n){
 if(!activeKit(g,2))return false
 if(run.tier>=3){g.fuel=min(run.maxFuel,g.fuel+n);g.dryTank=false}
 burst(g.p,8,0x60ffe1,.35)
 return true
}
function silence(g){
 for(const e of g.foes)if(e.hp>0&&(!e.kind||e.mount)&&dist(g.p,e.p)<=(run.tier>=2?1050:650)){
  e.jam=max(e.jam||0,.08);e.sweepFire=null;e.evade=0
 }
}
function nextGear(){
 const next=pathsGear[run.gear][run.tier]
 if(!next)return null
 return [next[0],gear[run.gear][0]+' / '+(run.tier+1),next[1],'kit',pathsGear[run.gear].length,r=>r.tier++]
}
const categories=['Armor','Speed','Firepower','Gear','Skills']
function sectionOf(u){
 return ['Armor'].includes(u[1])?0:['Afterburner','Engine','Drift','Movement'].includes(u[1])?1:['Weapon','Missiles','Targeting'].includes(u[1])?2:u[1]==='Equipment'?3:4
}
function bombDelay(){return T.bombDelay*Math.pow(.88,run.mods.reload||0)}
function kitLimit(r){
 let n=0,c=gear[r.gear][3]
 while(n<4&&c>gearDuration(r.gear,r.tier)){n++;c*=.82}
 return n
}
function drawChoices(){
 let pool=Upgrades.filter(u=>(run.mods[u[3]]||0)<(u[3]==='utility'?kitLimit(run):u[4]))
 const kit=nextGear()
 let picks=[]
 const focused=pool.filter(u=>sectionOf(u)===settings.focus)
 if(focused.length)picks.push(pool.splice(pool.indexOf(focused[floor(random()*focused.length)]),1)[0])
 while(picks.length<(kit?2:3)&&pool.length)picks.push(pool.splice(floor(random()*pool.length),1)[0])
 if(kit)picks.push(kit)
 return picks
}
function equip(u){
 u[5](run);run.mods[u[3]]=(run.mods[u[3]]||0)+1
 if(G.boss){chooseRoute();return}
 run.stage++;stageStart()
}
const TAU=PI*2,UP=[0,1,0],X=[1,0,0],Z=[0,0,1]
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],subV=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const move=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>Math.sqrt(dot(a,a)),unit=a=>mul(a,1/(norm(a)||1)),dist=(a,b)=>norm(subV(a,b)),mix=(a,b,t)=>move(a,subV(b,a),t)
const localPt=(p,b,x,y,z)=>move(move(move(p,b.r,x),b.u,y),b.f,z)
const axis=(a,b,v)=>add(mul(a,cos(v)),mul(b,sin(v)))
