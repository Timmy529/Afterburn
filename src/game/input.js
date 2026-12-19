// Bind physical inputs to stable action IDs. Touch buttons use the same IDs.
const flightActions=[
 ['KeyW','Pitch up','KeyW','ArrowUp',null],
 ['KeyS','Pitch down','KeyS','ArrowDown',null],
 ['KeyA','Turn / roll left','KeyA','ArrowLeft',14],
 ['KeyD','Turn / roll right','KeyD','ArrowRight',15],
 ['KeyZ','Yaw left','KeyZ','',null],
 ['KeyX','Yaw right','KeyX','',null],
 ['KeyE','Throttle up','KeyE','Equal',12],
 ['KeyQ','Throttle down','KeyQ','Minus',13],
 ['ShiftLeft','Afterburner','ShiftLeft','',0],
 ['KeyC','Air brake','KeyC','ControlLeft',1],
 ['Space','Drift','Space','',6],
 ['KeyF','Dodge roll','KeyF','',3],
 ['KeyG','Quick turn','KeyG','Mouse3',11],
 ['KeyJ','Primary fire','KeyJ','Mouse0',7],
 ['KeyK','Secondary fire','KeyK','Mouse2',5],
 ['KeyB','Bomb','KeyB','KeyR',2],
 ['KeyL','Parry','KeyL','Mouse1',4],
 ['KeyV','Equipment','KeyV','',10],
 ['KeyT','Next order','KeyT','',8],
 ['KeyP','Pause','KeyP','',9]
]
const padNames=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-up','D-down','D-left','D-right']
const axisNames=['LS X','LS Y','RS X','RS Y']
const axisActions=['Turn / roll','Pitch','Yaw','Throttle']
const defaultsFor=i=>flightActions.map(a=>a[i+2])
function canBind(code){
 return typeof code==='string'&&/^(Key[A-Z]|Digit[0-9]|Numpad([0-9]|Add|Subtract|Multiply|Divide|Enter|Decimal)|Arrow(Up|Down|Left|Right)|Mouse[0-4]|ShiftLeft|ControlLeft|Space|Enter|Backspace|Minus|Equal|Comma|Period|Slash|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|CapsLock|PageUp|PageDown|Home|End|Insert)$/.test(code)
}
const normalizeCode=k=>k==='ShiftRight'?'ShiftLeft':k==='ControlRight'?'ControlLeft':k
const keyNames={Space:'Space',ShiftLeft:'Shift',ControlLeft:'Ctrl',Mouse0:'LMB',Mouse1:'MMB',Mouse2:'RMB',Mouse3:'M4',Mouse4:'M5',Minus:'−',Equal:'=',Comma:',',Period:'.',Slash:'/',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Backquote:'~',CapsLock:'Caps',Backspace:'Bksp',PageDown:'PgDn',PageUp:'PgUp',Insert:'Ins'}
function keyName(k){return keyNames[k]||k.replace(/^(Key|Digit|Arrow)/,'').replace('Numpad','Num ')||'—'}
function checkPad(b){
 if(!Array.isArray(b)||b.length!==flightActions.length)return false
 const p=b.filter(i=>i!=null)
 // Stick-driven rows stay null. Any button row can be null too: None.
 return b.every((k,i)=>k===null||flightActions[i][4]!=null&&Number.isInteger(k)&&k>=0&&k<32&&k!==16)&&new Set(p).size===p.length
}
const checkAxes=a=>Array.isArray(a)&&a.length===4&&a.every(Number.isInteger)&&a.map(Math.abs).sort().join()==='1,2,3,4'
function checkBinds(b){
 if(!Array.isArray(b)||b.length!==3||!b.every(v=>Array.isArray(v)&&v.length===flightActions.length))return false
 const both=[...b[0],...b[1]].filter(Boolean)
 return b[0].every(k=>k===''||canBind(k))&&b[1].every(k=>k===''||canBind(k))&&new Set(both).size===both.length&&checkPad(b[2])
}
if(!checkBinds(settings.binds))settings.binds=[0,1,2].map(defaultsFor)
if(!checkAxes(settings.axes))settings.axes=[1,2,3,4]
// P2 to P4 keep their own controller layouts. Until one is edited it follows
// P1, which also flies solo, so an existing setup carries over to every seat.
{
 const ok=v=>v&&checkPad(v.binds)&&checkAxes(v.axes)
 const old=Array.isArray(settings.padSeats)?settings.padSeats:[null,settings.pad2]
 settings.padSeats=[0,1,2,3].map(k=>k&&ok(old[k])?old[k]:null)
 delete settings.pad2
}
const padProfile=player=>player&&settings.padSeats[player]||{binds:settings.binds[2],axes:settings.axes}
const padFollows=player=>!!player&&!settings.padSeats[player]
function ownPad(player){
 if(!player)return padProfile(0)
 return settings.padSeats[player]??={binds:settings.binds[2].slice(),axes:settings.axes.slice()}
}
const axisName=i=>axisNames[abs(settings.axes[i])-1]+(settings.axes[i]<0?' INV':'')
const padName=i=>i==null?'None':padNames[i]||'P'+(i+1)
// The pad button that pauses: the bound one, or Menu when pause is set to
// None and Menu does nothing else, so a pad can always reach the menu.
function padPauseButton(binds){
 const i=binds[actionIndex('KeyP')]
 return i!=null?i:binds.includes(9)?-1:9
}
const actionIndex=k=>flightActions.findIndex(a=>a[0]===k)
function binding(k,pad=padActive){
 const i=actionIndex(k)
 if(!pad)return keyName(settings.binds[0][i]).toUpperCase()
 const idx=settings.binds[2][i]
 if(idx!=null)return padName(idx).toUpperCase()
 return flightActions[i][4]==null?axisName(k==='KeyW'||k==='KeyS'?1:2):'—'
}
function inputHint(k,t){return touch?t:binding(k)}
function keyPair(l,r){return binding(l,false)+' / '+binding(r,false)}
function lookupAction(code){
 const i=settings.binds[0].indexOf(code),j=i<0?settings.binds[1].indexOf(code):i
 return j<0?'':flightActions[j][0]
}
// Multiple physical inputs can hold the same action. Releasing one must
// not interrupt another still held (e.g. mouse and keyboard fire).
const physicalKeys=new Map()
function flightPress(code){
 if(physicalKeys.has(code))return
 let action=lookupAction(normalizeCode(code))
 if(!action)return
 if(action==='KeyP'){pause();return}
 physicalKeys.set(code,action)
 if(!keys.has(action))pressed.add(action)
 keys.add(action)
}
function flightRelease(code){
 const action=physicalKeys.get(code)
 physicalKeys.delete(code)
 if(action&&![...physicalKeys.values()].includes(action))keys.delete(action)
}
function moved(row,old,value){
 if(value==null||value==='')return 'Set to None'
 if(row<0)return 'Assigned'
 return old==null||old===''?flightActions[row][1]+' is now None':'Swapped with '+flightActions[row][1]
}
function assignControl(i,col,value,player=0){
 if(col===2&&player){
  const b=padProfile(player).binds.slice(),old=b[i]
  if(old===value)return 'Unchanged'
  const row=value==null?-1:b.indexOf(value)
  if(row>=0)b[row]=old
  b[i]=value
  if(!checkPad(b))return 'Pick another input'
  ownPad(player).binds=b;save()
  return moved(row,old,value)
 }
 const b=settings.binds.map(a=>a.slice()),old=b[col][i]
 if(old===value)return 'Unchanged'
 let swap=''
 for(let j of col===2?[2]:[0,1]){
  const row=value===''||value==null?-1:b[j].indexOf(value)
  if(row<0)continue
  if(!old&&j===0&&col===1){
   if(!b[1][row])return 'Already assigned. Select a primary slot to swap.'
   b[0][row]=b[1][row];b[1][row]=''
  }else b[j][row]=old
  swap=moved(row,old,value)
 }
 b[col][i]=value
 if(!checkBinds(b))return 'Pick another input'
 settings.binds=b;save()
 return swap||moved(-1,old,value)
}
const keys=new Set(),pressed=new Set(),stick={x:0,y:0}
const held=(...ks)=>ks.some(k=>keys.has(k)||(!mp&&typeof controllerKeys!=="undefined"&&controllerKeys.has(k))),tap=(...ks)=>ks.some(k=>pressed.has(k))
function clearKeys(){if(G)G.buffer=null;physicalKeys.clear();keys.clear();pressed.clear();stick.x=stick.y=stick.rudder=stick.throttle=0;document.querySelectorAll('#touch .down').forEach(b=>b.classList.remove('down'));$('stick').firstElementChild.style.transform=''}
