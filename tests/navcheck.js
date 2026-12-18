(()=>{
const navigator={getGamepads:()=>[]}
let inspected=0,spinDrag=false,markup=''
globalThis.drawHangar=()=>{}
globalThis.padActive=false
const src=fs.readFileSync('build/web/ui.js','utf8')
const panel=(name,over,title,body)=>{markup=title+' '+body;sub=name}
const btn=()=>'',actions=()=>'',drawHangar=()=>{}
eval(src.slice(src.indexOf("const lobbyState="))+`
localMenu(0);assert(markup.startsWith('Wingman'));assert(!markup.includes('lpRule'))
localMenu(1);assert(markup.startsWith('Dogfight'));assert(markup.includes('lpRule3'))
for(let n=0;n<4;n++){elements.panel={querySelector:()=>null};localAction('lpRule'+n);assert.equal(lobbyState.rule,n+1)}
// Join by press. A physical pad mirrored by Steam's virtual pad is one pilot.
const mk=(index,id)=>({index,id:id+' (STANDARD GAMEPAD)',mapping:'standard',connected:true,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]})
const STEAM='Microsoft X-Box 360 pad (Vendor: 28de Product: 11ff)'
const phys=mk(0,'Xbox Wireless Controller'),virt=mk(1,STEAM),dead=mk(3,'Steam Deck (Vendor: 28de Product: 1205)'),two=mk(2,'DualSense Wireless Controller')
let pads=[phys,virt,dead,two],now=5000
Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>pads},configurable:true,writable:true})
const tick=()=>{now+=16;Pads.poll(now);lobbyPoll(now)}
const settle=()=>{for(let i=0;i<6;i++)tick()}
const hit=(i,...list)=>{now+=300;for(const p of list)p.buttons[i].pressed=true;tick();for(const p of list)p.buttons[i].pressed=false;settle()}
const press=(...list)=>hit(0,...list)
lobbyState.seats.forEach(x=>Object.assign(x,{dev:null,ready:false}));localMenu(1);tick()
press(phys,virt)
assert.equal(lobbyState.seats[0].dev,0,'the physical pad takes the seat, not its Steam shadow');assert.equal(lobbyState.seats[1].dev,null)
press(two);assert.equal(lobbyState.seats[1].dev,2)
const jet=lobbyState.jets[1];hit(15,two)
assert.notEqual(lobbyState.jets[1],jet)
hit(13,two);assert.equal(lobbyState.seats[1].row,1)
hit(15,two);assert(settings.wingPaint[lobbyState.jets[1]])
press(phys,virt,two)
assert(joinedSeats().every(k=>lobbyState.seats[k].ready)&&joinedSeats().length===2);assert(lobbyState.launchAt>0)
hit(1,two);assert(!lobbyState.seats[1].ready);assert.equal(lobbyState.launchAt,0)
hit(1,two);assert.equal(lobbyState.seats[1].dev,null)

// Steam Deck alone: its built-in controls reach the game through one Steam
// virtual pad. The silent raw Deck device never takes a seat.
const deckPad=mk(4,STEAM),deckRaw=mk(5,'Valve Software Steam Deck Controller (Vendor: 28de Product: 1205)')
pads=[deckPad,deckRaw];lobbyState.seats.forEach(x=>Object.assign(x,{dev:null,ready:false,src:null}));settle()
press(deckPad)
assert.equal(lobbyState.seats[0].dev,'deck');assert.equal(seatPad(lobbyState.seats,0).name,'Steam Deck controls')
// A DualSense connects. Steam now feeds the DualSense through the Deck's old
// virtual pad and moves the Deck to a new one. P1 must stay on the Deck.
const ds=mk(6,'Sony Interactive Entertainment DualSense Wireless Controller'),steam2=mk(7,STEAM)
pads=[deckPad,deckRaw,ds,steam2];settle()
press(ds,deckPad)
assert.equal(lobbyState.seats[1].dev,6,'the DualSense joins as P2 with its own device')
assert.equal(lobbyState.seats[0].ready,false,'the DualSense press did not reach P1')
press(steam2)
assert(lobbyState.seats[0].ready,'the Deck still drives P1 through its new virtual pad')
assert(!lobbyState.seats[1].ready)
// In flight, P1 reads only the Deck: the DualSense's shadow is excluded.
ds.axes[0]=-.9;deckPad.axes[0]=-.9;steam2.axes[0]=.7;settle()
const g=seatPad(lobbyState.seats,0)
assert.deepEqual(g.members.map(r=>r.index).sort(),[5,7]);assert.equal(g.axes[0],.7)
ds.axes[0]=deckPad.axes[0]=steam2.axes[0]=0
// Without any physical controller to compare with, Steam pads keep their index.
pads=[deckPad,steam2];lobbyState.seats.forEach(x=>Object.assign(x,{dev:null,ready:false,src:null}));settle()
press(deckPad);press(steam2)
assert.equal(lobbyState.seats[0].dev,'deck');assert.equal(lobbyState.seats[1].dev,7)
assert.deepEqual(seatPad(lobbyState.seats,0).members.map(r=>r.index),[4])
pads=[phys,virt,dead,two];lobbyState.seats.forEach(x=>Object.assign(x,{dev:null,ready:false,src:null}));settle()
// Keyboard joins the open seat with Enter.
lobbyKey({code:'Enter',repeat:false,preventDefault(){}});assert.equal(lobbyState.seats[0].dev,-1)
stockPaint(1)
`)
return 'menu checks passed'
})()
