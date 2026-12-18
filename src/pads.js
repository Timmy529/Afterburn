// Gamepad layer. Every connected device is read once per frame and rewritten
// into the W3C standard layout (17 buttons, 4 stick axes), whatever mapping
// the browser reports. Steam Deck notes:
// - Chromium on SteamOS often reports Steam Input's virtual pad without the
//   "standard" mapping. Its raw Linux order puts the triggers and D-pad on
//   axes and Start on button 7, so the menu, fire and pause buttons all moved.
// - The browser also sees devices that never send input (the Deck's raw
//   controls while Steam owns them) and physical pads that Steam mirrors on a
//   virtual pad. Code picks devices by recent activity, never by list order.
const Pads=(()=>{
 const seen=new Map()
 let list=[],stamp=-1
 const on=v=>!!v&&(v.pressed||v.value>.35)
 const num=v=>Number.isFinite(v)?v:0
 function hat(A,i){return A.length>i+1?[num(A[i]),num(A[i+1])]:[0,0]}
 function trigger(rec,A,i){
  // Linux trigger axes rest at -1. Until a resting value shows up, only a
  // clear pull counts, so a centered axis never reads as a held trigger.
  const v=num(A[i])
  if(v<-.5)rec.rest[i]=true
  return rec.rest[i]?v>-.3:v>.5
 }
 function layout(p,rec){
  const B=Array.from(p.buttons,on),A=Array.from(p.axes,num),b=new Array(17).fill(false)
  if(p.mapping==='standard'){
   for(let i=0;i<17;i++)b[i]=!!B[i]
   return {b,axes:[A[0]||0,A[1]||0,A[2]||0,A[3]||0],kind:'standard'}
  }
  const id=p.id.toLowerCase(),deck=/28de/.test(id)&&/1205/.test(id)
  if(deck||B.length>=17){
   // Linux hid-steam and other evdev pads with digital triggers and D-pad:
   // A B X Y LB RB LT RT View Menu Guide L3 R3 Up Down Left Right.
   const order=[0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,10]
   order.forEach((src,i)=>b[i]=!!B[src])
   const sticks=deck||A.length<6?[0,1,2,3]:[0,1,3,4]
   return {b,axes:sticks.map(i=>A[i]||0),kind:deck?'deck':'evdev'}
  }
  if(B.length>=13){
   // Evdev pads with digital trigger buttons and a hat switch.
   for(let i=0;i<10;i++)b[i]=!!B[i]
   b[16]=!!B[10];b[10]=!!B[11];b[11]=!!B[12]
   const [hx,hy]=hat(A,A.length>=8?6:A.length-2)
   b[12]=hy<-.5;b[13]=hy>.5;b[14]=hx<-.5;b[15]=hx>.5
   return {b,axes:(A.length>=6?[0,1,3,4]:[0,1,2,3]).map(i=>A[i]||0),kind:'evdev'}
  }
  // Linux xpad order (Xbox pads and Steam Input's virtual pad):
  // buttons A B X Y LB RB View Menu Guide L3 R3,
  // axes LX LY LT RX RY RT HatX HatY.
  for(let i=0;i<6;i++)b[i]=!!B[i]
  b[8]=!!B[6];b[9]=!!B[7];b[16]=!!B[8];b[10]=!!B[9];b[11]=!!B[10]
  if(A.length>=6){
   b[6]=trigger(rec,A,2);b[7]=trigger(rec,A,5)
   const [hx,hy]=hat(A,6)
   b[12]=hy<-.5;b[13]=hy>.5;b[14]=hx<-.5;b[15]=hx>.5
   return {b,axes:[A[0],A[1],A[3],A[4]],kind:'xpad'}
  }
  return {b,axes:[A[0]||0,A[1]||0,A[2]||0,A[3]||0],kind:'generic'}
 }
 function label(id){
  let name=String(id||'').replace(/\s*\((?:[^()]*?(?:STANDARD GAMEPAD|Vendor:)[^()]*)\)\s*/gi,' ').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim()
  if(/28de/i.test(id)&&/11ff|1205|1142/i.test(id))name=/1205/.test(id)?'Steam Deck':'Steam Input pad'
  if(/x-?box 360|xinput/i.test(name)&&!/steam/i.test(name))name='Xbox controller'
  name=name.replace(/\s+pad\s*\d*$/i,' pad').replace(/\s{2,}/g,' ')
  return (name||'Controller').slice(0,24)
 }
 function poll(now=performance.now()){
  if(now===stamp)return list
  stamp=now
  let raw=[]
  try{raw=Array.from(navigator.getGamepads?.()||[])}catch{raw=[]}
  const next=[]
  for(const p of raw){
   if(!p?.connected||p.buttons.length<10)continue
   let rec=seen.get(p.index)
   if(!rec||rec.id!==p.id){
    rec={index:p.index,id:p.id,name:label(p.id),rest:{},b:[],prev:new Array(17).fill(false),axes:[0,0,0,0],lastActive:0,lastPress:0,mirror:null,primed:false}
    seen.set(p.index,rec)
   }
   const {b,axes,kind}=layout(p,rec)
   rec.prev=rec.b.length?rec.b:rec.prev
   rec.fresh=b.map((v,i)=>v&&!rec.prev[i])
   rec.freshAny=rec.fresh.some(Boolean)
   // Activity means a new press or a stick crossing the halfway mark.
   // Devices with a stuck axis never take over the menus.
   const crossed=rec.primed&&axes.some((v,i)=>Math.abs(v)>.5&&Math.abs(rec.axes[i])<=.5)
   rec.b=b;rec.axes=axes;rec.kind=kind;rec.raw=p;rec.primed=true
   if(rec.freshAny)rec.lastPress=now
   if(rec.freshAny||crossed)rec.lastActive=now
   next.push(rec)
  }
  for(const k of [...seen.keys()])if(!next.some(r=>r.index===k))seen.delete(k)
  list=next
  return list
 }
 const byIndex=i=>i==null?null:list.find(r=>r.index===i)||null
 function latest(exclude=[]){
  let best=null
  for(const r of list)if(r.lastActive&&!exclude.includes(r.index)&&(!best||r.lastActive>best.lastActive))best=r
  return best
 }
 return {poll,byIndex,latest,label,get list(){return list}}
})()
