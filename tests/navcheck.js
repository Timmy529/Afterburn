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
const phys=mk(0,'Xbox'),virt=mk(1,'Steam virtual'),dead=mk(3,'Steam Deck'),two=mk(2,'Second')
let pads=[phys,virt,dead,two],now=5000
Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>pads},configurable:true,writable:true})
const press=(...list)=>{now+=300;for(const p of list)p.buttons[0].pressed=true;tick();for(const p of list)p.buttons[0].pressed=false;tick()}
const tick=()=>{now+=16;Pads.poll(now);lobbyPoll(now)}
lobbyState.seats.forEach(x=>Object.assign(x,{dev:null,ready:false}));localMenu(1);tick()
press(phys,virt)
assert.equal(lobbyState.seats[0].dev,0);assert.equal(lobbyState.seats[1].dev,null)
press(two);assert.equal(lobbyState.seats[1].dev,2)
const jet=lobbyState.jets[1];two.buttons[15].pressed=true;tick();two.buttons[15].pressed=false;tick()
assert.notEqual(lobbyState.jets[1],jet)
two.buttons[13].pressed=true;tick();two.buttons[13].pressed=false;tick();assert.equal(lobbyState.seats[1].row,1)
two.buttons[15].pressed=true;tick();two.buttons[15].pressed=false;tick();assert(settings.wingPaint[lobbyState.jets[1]])
press(phys,virt,two)
assert(lobbyState.seats.every(x=>x.ready));assert(lobbyState.launchAt>0)
two.buttons[1].pressed=true;tick();two.buttons[1].pressed=false;tick()
assert(!lobbyState.seats[1].ready);assert.equal(lobbyState.launchAt,0)
two.buttons[1].pressed=true;tick();two.buttons[1].pressed=false;tick();assert.equal(lobbyState.seats[1].dev,null)
// Keyboard joins the open seat with Enter.
lobbyKey({code:'Enter',repeat:false,preventDefault(){}});assert.equal(lobbyState.seats[1].dev,-1)
stockPaint(1)
`)
return 'menu checks passed'
})()
