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
return 'pads passed'
})()
