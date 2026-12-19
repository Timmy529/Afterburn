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
 // A hat axis counts only once it has been seen centered. Some controllers
 // put a trigger, resting at -1, where the hat should be, which otherwise
 // reads as D-pad up held for the whole match.
 function hat(rec,A,i){
  if(A.length<=i+1)return [0,0]
  return [i,i+1].map(j=>{
   const v=num(A[j])
   if(Math.abs(v)<.5)rec.rest['h'+j]=true
   return rec.rest['h'+j]?v:0
  })
 }
 function trigger(rec,A,i){
  // Linux trigger axes rest at -1. Until a resting value shows up, only a
  // clear pull counts, so a centered axis never reads as a held trigger.
  const v=num(A[i])
  if(v<-.5)rec.rest[i]=true
  return rec.rest[i]?v>-.3:v>.5
 }
 // Layouts a player can force from the pad test page, per controller name,
 // when the guess below reads a controller wrong.
 const KINDS=['auto','standard','xpad','evdev','gapped','hat']
 const forced=id=>{try{const k=settings.padLayouts?.[id];return KINDS.includes(k)&&k!=='auto'?k:''}catch{return ''}}
 function layout(p,rec){
  const B=Array.from(p.buttons,on),A=Array.from(p.axes,num),b=new Array(17).fill(false)
  const force=forced(p.id)
  if(force==='standard'||!force&&p.mapping==='standard'){
   for(let i=0;i<17;i++)b[i]=!!B[i]
   return {b,axes:[A[0]||0,A[1]||0,A[2]||0,A[3]||0],kind:'standard'}
  }
  const id=p.id.toLowerCase(),deck=/28de/.test(id)&&/1205/.test(id)
  if(force==='evdev'||!force&&(deck||B.length>=17)){
   // Linux hid-steam and other evdev pads with digital triggers and D-pad:
   // A B X Y LB RB LT RT View Menu Guide L3 R3 Up Down Left Right.
   const order=[0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,10]
   order.forEach((src,i)=>b[i]=!!B[src])
   const sticks=deck||A.length<6?[0,1,2,3]:[0,1,3,4]
   return {b,axes:sticks.map(i=>A[i]||0),kind:deck?'deck':'evdev'}
  }
  if(force==='gapped'||!force&&B.length>=15&&B.length<17){
   // Generic Linux HID pads fill the 15 gamepad codes in order, which leaves
   // gaps at 2 and 5 (BTN_C, BTN_Z): A B _ X Y _ LB RB LT RT View Menu
   // Guide L3 R3. 8BitDo pads in D-input mode report exactly this.
   const order=[0,1,3,4,6,7,8,9,10,11,13,14]
   order.forEach((src,i)=>b[i]=!!B[src]);b[16]=!!B[12]
   const [hx,hy]=hat(rec,A,A.length>=8?6:A.length-2)
   b[12]=hy<-.5;b[13]=hy>.5;b[14]=hx<-.5;b[15]=hx>.5
   return {b,axes:[0,1,2,3].map(i=>A[i]||0),kind:'gapped'}
  }
  // Xbox-style pads (the xpad driver, Steam's virtual pad) report exactly
  // 11 buttons. Twelve is the classic D-input pad: LT and RT as buttons 6 and
  // 7, then View, Menu, L3, R3, with no Guide. Read with the Xbox layout,
  // its LT showed up as View.
  if(force==='hat'||!force&&B.length>=12){
   // Evdev pads with digital trigger buttons and a hat switch.
   for(let i=0;i<10;i++)b[i]=!!B[i]
   if(B.length===12){b[10]=!!B[10];b[11]=!!B[11]}
   else{b[16]=!!B[10];b[10]=!!B[11];b[11]=!!B[12]}
   const [hx,hy]=hat(rec,A,A.length>=8?6:A.length-2)
   b[12]=hy<-.5;b[13]=hy>.5;b[14]=hx<-.5;b[15]=hx>.5
   return {b,axes:(A.length>=8?[0,1,3,4]:[0,1,2,3]).map(i=>A[i]||0),kind:B.length===12?'dinput':'evdev'}
  }
  // Linux xpad order (Xbox pads and Steam Input's virtual pad):
  // buttons A B X Y LB RB View Menu Guide L3 R3,
  // axes LX LY LT RX RY RT HatX HatY.
  for(let i=0;i<6;i++)b[i]=!!B[i]
  b[8]=!!B[6];b[9]=!!B[7];b[16]=!!B[8];b[10]=!!B[9];b[11]=!!B[10]
  if(A.length>=6||force==='xpad'){
   b[6]=trigger(rec,A,2);b[7]=trigger(rec,A,5)
   const [hx,hy]=hat(rec,A,6)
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
    const id=p.id.toLowerCase()
    rec={index:p.index,id:p.id,name:label(p.id),rest:{},b:[],prev:new Array(17).fill(false),axes:[0,0,0,0],lastActive:0,lastPress:0,primed:false,
     events:new Array(21).fill(-1e9),recent:[],pairs:{},shadow:null,suspect:null,
     // Steam Input's virtual pads. Older clients name them "X-Box 360 pad N".
     virtual:(/28de/.test(id)&&/11ff/.test(id))||/x-?box 360 pad \d/.test(id),
     deckRaw:/28de/.test(id)&&/1205/.test(id)}
    seen.set(p.index,rec)
   }
   const {b,axes,kind}=layout(p,rec)
   rec.mapping=p.mapping
   // Presses are timed on the device's own layout (lb), even when its
   // buttons are read through Steam's copy of it below.
   const lprev=rec.lb||rec.prev
   rec.prev=rec.b.length?rec.b:rec.prev
   rec.fresh=b.map((v,i)=>v&&!lprev[i])
   rec.freshAny=rec.fresh.some(Boolean)
   // Activity means a new press or a stick crossing the halfway mark.
   // Devices with a stuck axis never take over the menus.
   const la=rec.la||rec.axes
   const crossed=axes.map((v,i)=>rec.primed&&Math.abs(v)>.5&&Math.abs(la[i])<=.5)
   rec.fresh.forEach((v,i)=>{if(v)rec.events[i]=now})
   crossed.forEach((v,i)=>{if(v)rec.events[17+i]=now})
   rec.moved=crossed.some(Boolean)
   rec.b=b;rec.lb=b;rec.axes=axes;rec.la=axes;rec.kind=kind;rec.raw=p;rec.primed=true
   if(rec.freshAny)rec.lastPress=now
   if(rec.freshAny||rec.moved){rec.lastActive=now;rec.recent.push(now);if(rec.recent.length>10)rec.recent.shift()}
   rec.via=null
   next.push(rec)
  }
  for(const k of [...seen.keys()])if(!next.some(r=>r.index===k))seen.delete(k)
  list=next
  link(now)
  return list
 }
 // A Steam virtual pad that reports the same press or stick move as a
 // physical controller within 60 ms is that controller's shadow. Steam can
 // reassign its virtual pads when a controller connects, so a shadow whose
 // input stops matching is released again.
 const WINDOW=60
 const external=r=>!r.virtual&&!r.deckRaw
 // Same buttons held and sticks close: what a shadow looks like. Two players
 // who happen to press together still differ somewhere, so they do not link.
 const same=(v,r)=>v.b.every((x,i)=>x===r.b[i])&&v.axes.every((x,i)=>Math.abs(x-r.axes[i])<.35)
 // Steam's copy of a controller often uses a different layout from the
 // browser's raw view of the same controller, so their held buttons differ.
 // Timing still matches: every press lands on both within 60 ms. Each
 // virtual pad keeps a score per physical controller, settled 90 ms after
 // each press: a press on both raises it, a press on only one drops it.
 // Three in a row link them, and two lone presses in a row release them.
 function score(v,r,now){
  const st=v.pairs[r.index]??={score:0,v:0,r:0}
  const settle=now-90
  const judge=(a,b,key)=>{
   for(const t of a.recent){
    if(t<=st[key]||t>settle)continue
    st[key]=t
    if(b.recent.some(u=>Math.abs(u-t)<WINDOW))st.score=Math.min(st.score+1,8)
    else st.score=st.score>0?st.score-3:st.score-1
   }
  }
  judge(v,r,'v');judge(r,v,'r')
  return st
 }
 function link(now){
  for(const v of list){
   if(!v.virtual)continue
   for(const k of Object.keys(v.pairs))if(!list.some(r=>r.index===+k&&external(r)))delete v.pairs[k]
   let shadow=v.shadow!=null?list.find(r=>r.index===v.shadow&&external(r)):null
   if(v.shadow!=null&&!shadow){v.shadow=null;v.apart=0;v.linkBy=null}
   for(const r of list){
    if(!external(r))continue
    const st=score(v,r,now)
    if(r===shadow)continue
    // Same layout: one identical press is enough.
    for(let i=0;i<21;i++){
     const fresh=v.events[i]===now||r.events[i]===now
     if(fresh&&Math.abs(v.events[i]-r.events[i])<WINDOW&&same(v,r)){v.shadow=r.index;v.linkBy='same';v.suspect=null;v.apart=0;shadow=r;st.score=Math.max(st.score,3);break}
    }
    if(r!==shadow&&st.score>=3&&(!shadow||st.score>(v.pairs[shadow.index]?.score||0))){v.shadow=r.index;v.linkBy='timing';v.apart=0;v.suspect=null;shadow=r}
   }
   if(!shadow)continue
   const st=v.pairs[shadow.index]
   if(v.linkBy==='timing'){
    if(st.score<3){v.shadow=null;v.linkBy=null}
    continue
   }
   // Linked by identical input: release a shadow that acts alone or whose
   // held buttons disagree, unless the timing has since proven the pair.
   if(st&&st.score>=3&&v.linkBy==='same'&&shadow.kind!==v.kind){v.linkBy='timing';continue}
   if(!v.suspect)for(let i=0;i<21;i++)if(v.events[i]===now&&Math.abs(shadow.events[i]-now)>=WINDOW){v.suspect={i,at:now};break}
   if(v.suspect&&now-v.suspect.at>WINDOW*1.5){
    if(Math.abs(shadow.events[v.suspect.i]-v.suspect.at)>=WINDOW){v.shadow=null;v.linkBy=null}
    v.suspect=null
   }
   if(v.shadow==null)continue
   if(v.b.every((x,i)=>x===shadow.b[i]))v.apart=0
   else if(!v.apart)v.apart=now
   else if(now-v.apart>150){v.shadow=null;v.apart=0;v.linkBy=null;if(st)st.score=0}
  }
  // A controller the browser reads with a guessed layout is read through
  // Steam's copy of it instead, which always uses the Xbox layout. Its own
  // index stays, so seats do not move. A forced layout turns this off.
  for(const v of list){
   if(!v.virtual||v.linkBy!=='timing')continue
   const r=list.find(o=>o.index===v.shadow)
   if(!r||r.mapping==='standard'||forced(r.id))continue
   r.b=v.b.slice();r.axes=v.axes.slice();r.via=v.index
   r.fresh=r.b.map((x,i)=>x&&!r.prev[i]);r.freshAny=r.fresh.some(Boolean)
  }
 }
 const isShadow=r=>!!r&&r.virtual&&r.shadow!=null&&list.some(o=>o.index===r.shadow)
 const deckMember=r=>!!r&&(r.deckRaw||(r.virtual&&!isShadow(r)))
 // The Deck's built-in controls as one logical device: every Steam pad that
 // shadows no physical controller. Without a physical controller to compare
 // with, Steam pads cannot be told apart, so the seat keeps its own pad.
 function deck(exclude=[],src=null){
  let m=list.filter(r=>deckMember(r)&&!exclude.includes(r.index))
  if(!m.length)return null
  if(!list.some(external)){
   const own=m.find(r=>r.index===src)||m.reduce((a,r)=>r.lastActive>(a?a.lastActive:-1)?r:a,null)
   m=[own]
  }
  const b=new Array(17).fill(false),axes=[0,0,0,0]
  for(const r of m){
   r.b.forEach((v,i)=>{if(v)b[i]=true})
   r.axes.forEach((v,i)=>{if(Math.abs(v)>Math.abs(axes[i]))axes[i]=v})
  }
  const lead=m.reduce((a,r)=>r.lastActive>a.lastActive?r:a,m[0])
  return {b,axes,members:m,index:lead.index,raw:lead.raw,name:list.some(r=>r.deckRaw)?'Steam Deck controls':'Steam Input pad'}
 }
 const byIndex=i=>i==null?null:list.find(r=>r.index===i)||null
 function latest(exclude=[]){
  let best=null
  for(const r of list)if(r.lastActive&&!exclude.includes(r.index)&&(!best||r.lastActive>best.lastActive))best=r
  return best
 }
 // Forget a controller's records so a new forced layout starts clean.
 const reset=()=>{seen.clear();stamp=-1}
 return {poll,byIndex,latest,label,deck,deckMember,isShadow,external,reset,KINDS,forced,get list(){return list}}
})()
