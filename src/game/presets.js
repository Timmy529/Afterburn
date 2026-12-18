'use strict'
const $=s=>document.getElementById(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=(a,b,k,t)=>lerp(a,b,1-Math.exp(-k*t))
const {sin,cos,abs,PI,hypot,min,max,round,floor,random}=Math
const pad=n=>String(n).padStart(2,'0'),scoreText=n=>String(floor(n)).padStart(6,'0'),sfx=Radio.sound
const stages=['Cinder Array','Ion Sprawl','Alpine Rift']
// Arcade gear has independent per-airframe presets.
const dayNames=['Day','Sunset','Night']
const mains=[
 ['Minigun','Minigun','Spins up into a continuous stream of tracers.',.066,8,780,'gun'],
 ['Scatter Burst','Scatter','Ten pellets in a wide cone. Devastating up close.',.46,12,290,'scatter'],
 ['Lance Sniper','Lance','Single piercing shot. Tight aim at extreme range.',.92,122,1210,'lance'],
 ['Ripper Burst','Ripper','Each tap fires three heavy bursts in quick succession.',.26,15,780,'burst'],
 ['Pulse Driver','Pulse','Fast energy bolts jump to a nearby enemy.',.19,24,710,'pulse'],
 ['Twin Cannons','Twin cannon','Paired slugs hit together with heavy screen kick.',.139,22,655,'twin']]
const subs=[
 ['Hellfire','Hellfire','Repeated hits on one target gain 25% each, up to +75%. Switch targets or wait 4s to reset.',365,131,.83,25,0xff465c],
 ['Sidewinder','Sidewinder','Quick launch. Extra damage on aircraft.',740,73,.29,33,0xf5fbff],
 ['Micro Missiles','Micros','Six weaving rockets split across nearby targets.',462,23,.61,33,0x61edff],
 ['Blackout','Blackout','Jams nearby attackers and clears shots outside the final missile approach.',539,63,.67,25,0xc368ff],
 ['Chain Spark','Chain','Chains damage across up to three nearby targets.',580,69,.57,50,0xb8fc41],
 ['Leech','Leech','Repairs eight hull per direct hit.',467,51,.72,33,0xff55ce]]
const gear=[
 ['Flare screen','Flares','Side strikes detonate every flare for continuous area damage. Catch enemy missiles for extra damage and ammo.',8],
 ['Barrage','Salvo','Fire secondaries without spending ammo, even on an empty rack. Keep a lock and hold fire.',14],
 ['Aegis','Aegis','Take no hull damage from hits or collisions. Ceiling and time penalties still apply.',14],
 ['Overburn','Burn','Hold boost for unlimited afterburner, even on an empty tank.',13],
 ['Electronic warfare','Jam','Prevent new missile launches and jam nearby guns and evasions. Incoming shots stay live.',14],
 ['Directed Energy Weapon','DEW','Replaces the Lance after a 0.4s charge. Hold primary fire and track targets inside the expanded box.',13]]
const catalogs=[mains,subs,gear]
// Arcade model codes belong to the inventory, independent of the aircraft.
const designations=[['M61A2','SG-10B','XR-91','BR-33','PD-04','TC-22D'],['HF-71','SW-9X','MM-6A','EM-40','CS-3','LS-8']]
function itemName(slot,i,details=false){
 const label=catalogs[slot][i][0]
 if(!details&&slot===0&&i===0)return label
 const code=designations[slot]?.[i]
 return code?code+' '+label:label
}
const channelNames=['Digital Elements','Cyber Breaks','Hyper Garden','Shuffle','Ultra Speed','Clear Horizons','Wandering Stars']
const raceSongs=[0,1,2,3,6,7]

function trackFor(route){
 if(route.bossId>=0)return 4
 if(settings.station!==3)return raceSongs[settings.station-(settings.station>3?1:0)]
 const index=route.slot-floor(route.slot/5)
 // Preloading and resuming must return the same song for a stage.
 while(run.playlist.length<=index){
  const bag=raceSongs.slice()
  for(let i=bag.length-1;i>0;i--){
   const j=floor(random()*(i+1))
   ;[bag[i],bag[j]]=[bag[j],bag[i]]
  }
  if(bag[0]===run.playlist.at(-1))bag.push(bag.shift())
  run.playlist.push(...bag)
 }
 return run.playlist[index]
}
const bossNames=['Bastion','Seraph','Undertow']
const bossType=k=>k%3===2?floor(k/3)%3:-1
function randomSky(previous){
 let r=floor(random()*9)
 if(previous==null)return r
 const choices=[]
 for(let i=0;i<9;i++)if(floor(i/3)!==floor(previous/3)&&i%3!==previous%3)choices.push(i)
 return choices[floor(random()*choices.length)]
}
// Shuffle complete sets. Forecast, the draft preview and music all see the same draw.
function nextSet(previous){
 const order=[]
 function deal(prev){
  if(order.length===9)return true
  const deck=Array.from({length:9},(_,i)=>i).filter(i=>!order.includes(i)&&(prev==null||floor(i/3)!==floor(prev/3)&&i%3!==prev%3))
  while(deck.length){
   const n=deck.splice(floor(random()*deck.length),1)[0]
   order.push(n);if(deal(n))return true
   order.pop()
  }
  return false
 }
 deal(previous)
 return order
}
function forecast(k){
 while(run.skies.length<=k)run.skies.push(...nextSet(run.skies.at(-1)??settings.lastStage))
 const track=run.skies[k]
 return {slot:k,biome:floor(track/3),day:track%3,bossId:bossType(k),track,ceiling:max(T.bottom,T.ceiling-k*T.drop),tight:min(1,k/T.tight)}
}
function cruise(g){
 if(g.school)return 170
 return run.base*T.pace*(g.bossId<0?T.racePace:.84)*(1+min(T.top,g.level*T.growth)*.004)
}
function throttle(n){
 if(!G||!run)return
 run.throttle=clamp(run.throttle+n,T.floor,100)
}
function advanceIntro(g){
 const t=clamp(1-g.count/g.lead,0,1),smooth=t*t*(3-2*t)
 const span=min(330,g.lead*g.v),end=min(2.2,g.lead*g.v/span)
 const behind=span*(1-smooth+end*t*t*(1-t))
 const dest=g.approach||startP
 g.p=[dest[0],dest[1]+8*(1-smooth),dest[2]-behind]
 g.bank=.25*sin(t*PI*2)*(1-smooth)
 for(const e of g.rivals){
  e.startPoint??=e.p
  e.p=move(e.startPoint,Z,-behind)
 }
 if(!g.count){g.p=dest.slice();g.bank=0}
}
function routeTitle(p){return (p.bossId>=0?bossNames[p.bossId]+' / '+stages[p.biome]:stages[p.biome])+'  /  '+dayNames[p.day]}
const presets=[
 ['F-14','Tomcat','Fleet defense',115,112,105,232,84,81,6,1,'Swing wings sweep back under boost. Fly close to enemies to sweep them with repeating flare blasts.'],
 ['F-15','Eagle','Heavy strike',135,86,110,247,79,73,4,1.24,'Twin cannons hit 24% harder. Barrage keeps your four-shot rack firing through a boss opening.'],
 ['F-16','Falcon','Light multirole',90,105,113,246,100,94,4,.96,'Fastest stick response. Protect your light hull on risky inside lines.'],
 ['F-22','Raptor','Air superiority',92,88,121,277,97,95,4,.96,'Fastest in a straight line. Overburn carries your small tank through long exits.'],
 ['F-35','Lightning','Electronic strike',108,97,102,222,94,100,4,.98,'Pivot under braking. Silence nearby enemies to close into Scatter range.'],
 ['F-106','Delta Dart','Interceptor',92,132,115,262,76,72,3,1.03,'Drift bursts last 40% longer. Swap the Lance for a sustained beam. Hold fire and keep targets in the expanded box.']
].map(([name,id,weapon,hp,fuel,speed,boost,handling,agility,rack,power,desc],i)=>({i,name,id,weapon,hp,fuel,speed,boost,handling,agility,rack,power,desc}))
// Name, primary, secondary, menu shadow
const themes=[['Red',0xff6678,0xff475f,0xb50b3b],['Blue',0x32f5ff,0x409aff,0x246aff],['Green',0x76fa9a,0x51ed83,0x0aba76],['Purple',0xd79cff,0xcb85ff,0x6638ff],['Orange',0xffac57,0xff9635,0xec4814],['Gray',0xc6cfdb,0xb0b9c7,0x616c80]]
// Local 2P draws each half of the screen in that pilot's own HUD palette:
// [primary, secondary, highlight], the same three choices as Settings.
let hudOverride=null
const uiTheme=()=>hudOverride?hudOverride[0]:settings.theme,uiAccent=()=>hudOverride?hudOverride[1]:settings.accent
const uiHighlight=()=>hudOverride?hudOverride[2]:settings.highlight
const monoPalette=()=>uiTheme()===uiAccent()
const classicPlume=()=>uiTheme()===3&&uiAccent()===4
const accentColor=()=>themes[uiAccent()][2]
const paletteShine=()=>uiHighlight()?0x000000:0xffffff
const skins=[['Frost',0x00d4ff,0xf0f5ff,0x7584a8],['Artery',0xff2042,0x303349,0x121529],['Circuit',0xccff13,0x364662,0x18213a],['Reverb',0xff4bbf,0x7660f5,0x29215d],['Rally',0xed1537,0xfff9ef,0x244d89],['Ghost',0xedfcff,0x94abb9,0x384557]]
const stockKits=[[0,1,0],[5,0,1],[3,2,2],[4,4,3],[1,3,4],[2,5,5]]
const fleet=[0,5,2,1,4,3],costs=[0,300000,115000,1000000,560000,25000]
const available=i=>Number.isInteger(i)&&i>=0&&i<costs.length&&(costs[i]<=settings.career||!!(settings.keptJets&(1<<i)))
