(()=>{
// Fake devices: Steam Input's virtual pad in raw Linux order, a pad with the
// standard mapping, and the Deck's own controls that Steam keeps silent.
const btns=n=>Array.from({length:n},()=>({pressed:false,value:0}))
const xpad={index:0,id:'Microsoft X-Box 360 pad 0 (Vendor: 28de Product: 11ff)',mapping:'',connected:true,buttons:btns(11),axes:[0,0,-1,0,0,-1,0,0]}
const std={index:1,id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',mapping:'standard',connected:true,buttons:btns(17),axes:[0,0,0,0]}
const deck={index:2,id:'Valve Software Steam Deck Controller (Vendor: 28de Product: 1205)',mapping:'',connected:true,buttons:btns(21),axes:[0,0,0,0,0,0,0,0]}
let devices=[xpad,std,deck],t=1000
Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>devices},configurable:true,writable:true})
const tick=()=>Pads.poll(t+=16)
tick()
let x=Pads.byIndex(0)
assert.equal(x.kind,'xpad');assert(!x.b.some(Boolean),'triggers at rest must not read as held')
assert.deepEqual(x.axes,[0,0,0,0])
xpad.axes[5]=1;xpad.buttons[7].pressed=true;xpad.axes[7]=-1;xpad.axes[3]=.8
tick();x=Pads.byIndex(0)
assert(x.b[7],'RT from axis 5');assert(x.b[9],'Start becomes Menu');assert(x.b[12],'hat up becomes D-up');assert.equal(x.axes[2],.8)
assert(x.fresh[7]&&x.fresh[9]);tick();assert(!Pads.byIndex(0).fresh[7])
xpad.axes[5]=-1;xpad.buttons[7].pressed=false;xpad.axes[7]=0;xpad.axes[3]=0
// A trigger axis that reports 0 before its first event is not a pull.
const fresh={index:3,id:'Generic X-Box pad (Vendor: 1234 Product: 5678)',mapping:'',connected:true,buttons:btns(11),axes:[0,0,0,0,0,0,0,0]}
devices=[xpad,std,deck,fresh];tick()
assert(!Pads.byIndex(3).b[6]&&!Pads.byIndex(3).b[7])
// Hid-steam order shifts Guide to button 10.
deck.buttons[10].pressed=true;deck.buttons[11].pressed=true;tick()
assert(Pads.byIndex(2).b[16]&&Pads.byIndex(2).b[10]&&!Pads.byIndex(2).b[11])
deck.buttons[10].pressed=deck.buttons[11].pressed=false
std.buttons[0].pressed=true;tick()
assert.equal(Pads.latest().index,1,'latest follows the last press')
std.buttons[0].pressed=false;tick()
assert.equal(Pads.byIndex(1).name,'Xbox Wireless Controller')
assert.equal(Pads.byIndex(0).name,'Steam Input pad')
// Two players who press A in the same frame stay separate when anything else
// differs. A real Steam shadow matches its controller exactly.
const sv={index:8,id:'Microsoft X-Box 360 pad 0 (STANDARD GAMEPAD Vendor: 28de Product: 11ff)',mapping:'standard',connected:true,buttons:btns(17),axes:[0,0,0,0]}
devices=[xpad,std,deck,sv];tick()
std.axes[0]=.8;tick()
std.buttons[0].pressed=sv.buttons[0].pressed=true;tick()
assert.equal(Pads.byIndex(8).shadow,null,'different stick positions: no link')
std.buttons[0].pressed=sv.buttons[0].pressed=false;std.axes[0]=0;tick();t+=300
std.buttons[2].pressed=sv.buttons[2].pressed=true;tick()
assert.equal(Pads.byIndex(8).shadow,1,'identical input links the Steam pad to the controller')
sv.buttons[2].pressed=false;tick();tick()
for(let i=0;i<14;i++)tick()
assert.equal(Pads.byIndex(8).shadow,null,'a shadow whose held buttons disagree is released')
// A trigger sitting where the hat should be rests at -1. It must never read
// as D-pad up held for a whole match.
const odd={index:5,id:'Odd pad (Vendor: 1111 Product: 2222)',mapping:'',connected:true,buttons:btns(11),axes:[0,0,-1,0,0,-1,0,-1]}
devices=[odd];tick();tick()
assert(!Pads.byIndex(5).b[12],'a hat axis resting at -1 is not D-up')
// A layout forced per controller model replaces the guess.
settings.padLayouts={[odd.id]:'standard'};Pads.reset()
odd.buttons[6].pressed=true;tick()
assert.equal(Pads.byIndex(5).kind,'standard');assert(Pads.byIndex(5).b[6],'forced browser order reads button 6 as LT')
odd.buttons[6].pressed=false;delete settings.padLayouts[odd.id];Pads.reset();tick()
assert.equal(Pads.byIndex(5).kind,'xpad')
// A classic 12-button D-input pad: LT is button 6, not View.
const di={index:6,id:'Generic USB Joystick (Vendor: 0079 Product: 0006)',mapping:'',connected:true,buttons:btns(12),axes:[0,0,0,0,0,0,0,-1]}
devices=[di];tick();di.buttons[6].pressed=di.buttons[11].pressed=true;tick()
assert.equal(Pads.byIndex(6).kind,'dinput')
assert.deepEqual(Pads.byIndex(6).b.map((v,i)=>v?i:-1).filter(i=>i>=0),[6,11],'LT and R3, and no D-up from the resting axis')
di.buttons[6].pressed=di.buttons[11].pressed=false
// An 8BitDo in D-input mode (15 buttons with gaps) and Steam's copy of it.
// Their layouts differ, so held buttons never match, but every press lands
// on both: after three presses they pair, the copy stops counting as Deck
// controls, and the 8BitDo reads through the copy.
{
 const bd={index:2,id:'8BitDo Pro 2 (Vendor: 2dc8 Product: 6006)',mapping:'',connected:true,buttons:btns(15),axes:[0,0,0,0,0,0,0,0]}
 const cp={index:3,id:'Microsoft X-Box 360 pad 1 (Vendor: 28de Product: 11ff)',mapping:'',connected:true,buttons:btns(11),axes:[0,0,-1,0,0,-1,0,0]}
 const dk={index:4,id:'Microsoft X-Box 360 pad 0 (Vendor: 28de Product: 11ff)',mapping:'',connected:true,buttons:btns(11),axes:[0,0,-1,0,0,-1,0,0]}
 devices=[bd,cp,dk];tick();tick()
 assert.equal(Pads.byIndex(2).kind,'gapped')
 bd.buttons[8].pressed=true;tick()
 assert(Pads.byIndex(2).b[6],'gapped layout: raw 8 is LT')
 bd.buttons[8].pressed=false;tick()
 const press=(rawB,rawC)=>{bd.buttons[rawB].pressed=true;cp.buttons[rawC].pressed=true;tick();bd.buttons[rawB].pressed=false;cp.buttons[rawC].pressed=false;for(let i=0;i<8;i++)tick()}
 press(0,0);press(3,2);press(4,3)
 assert.equal(Pads.byIndex(3).shadow,2,'timing pairs the copy with its controller')
 assert(!Pads.deckMember(Pads.byIndex(3)),'the copy is no longer Deck controls')
 assert(Pads.deckMember(Pads.byIndex(4)),'the Deck pad still is')
 bd.buttons[9].pressed=true;cp.axes[5]=1;tick()
 assert.equal(Pads.byIndex(2).via,3);assert(Pads.byIndex(2).b[7]&&Pads.byIndex(2).fresh[7],'RT read through the copy')
 bd.buttons[9].pressed=false;cp.axes[5]=-1;for(let i=0;i<8;i++)tick()
 // A second person pressing on the Deck pad alone never pairs it.
 for(let k=0;k<4;k++){dk.buttons[0].pressed=true;tick();dk.buttons[0].pressed=false;for(let i=0;i<8;i++)tick()}
 assert.equal(Pads.byIndex(4).shadow,null)
 // Two lone presses on the controller release the pair.
 for(let k=0;k<2;k++){bd.buttons[1].pressed=true;tick();bd.buttons[1].pressed=false;for(let i=0;i<8;i++)tick()}
 assert.equal(Pads.byIndex(3).shadow,null,'lone presses release the pair')
}
// Any button control can be None, and Menu still pauses when pause is None.
{
 const saved=JSON.stringify(settings.binds),seats=JSON.stringify(settings.padSeats)
 const air=actionIndex('KeyC'),drift=actionIndex('Space'),pause=actionIndex('KeyP')
 assert.equal(assignControl(air,2,null),'Set to None');assert.equal(settings.binds[2][air],null)
 assert(checkBinds(settings.binds))
 assert.equal(assignControl(drift,2,1),'Assigned',"B is free once air brake is None")
 assert.equal(assignControl(air,2,1),'Drift is now None','taking a button into a None slot leaves the other None')
 assert.equal(settings.binds[2][drift],null)
 assert.equal(assignControl(pause,2,null),'Set to None');assert.equal(padPauseButton(settings.binds[2]),9)
 assert.equal(assignControl(air,0,''),'Set to None');assert(checkBinds(settings.binds))
 assert.equal(assignControl(2,2,null,1),'Set to None');assert.equal(settings.padSeats[1].binds[2],null)
 assert(!checkPad(settings.binds[2].map((k,i)=>flightActions[i][4]==null?3:k)),'stick rows never take a button')
 settings.binds=JSON.parse(saved);settings.padSeats=JSON.parse(seats)
}
return 'pads passed'
})()
