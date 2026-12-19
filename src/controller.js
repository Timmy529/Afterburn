// Menu and solo flight input. Pads (pads.js) rewrites every device into the
// standard layout, so button numbers here always mean the same physical button.
let padActive=false,controllerKeys=new Set(),lastButtons=[],navAt=0,prevDir=0,padSlot=-1
let pauseChoice='back',waitForCenter=false
function panelItems(){
 return Array.from($('panel').querySelectorAll('button:not(.close):not(:disabled),input:not(:disabled)')).filter(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'))
}
function menuDirection(b,x,y){
 if(b[12])return -1
 if(b[13])return 1
 if(b[14])return -2
 if(b[15])return 2
 if(max(abs(x),abs(y))<.35){waitForCenter=false;return 0}
 if(waitForCenter)return 0
 if(prevDir&&Math.sign(prevDir)*(abs(prevDir)===1?y:x)>.4&&abs(abs(y)-abs(x))<.23)return prevDir
 if(max(abs(x),abs(y))<(prevDir?.4:.58))return 0
 return abs(y)>=abs(x)?Math.sign(y):2*Math.sign(x)
}
// Follow visible rows and columns. Vertical travel enters a toggle group
// at its saved value, horizontal travel never spills into another row.
function menuNeighbor(items,el,dir){
 if(!el||!items.includes(el))return items[0]
 const vertical=abs(dir)===1,sign=Math.sign(dir)
 if(sub==='pause')return vertical?items[clamp(items.indexOf(el)+sign,0,items.length-1)]:el
 const rect=b=>{
  const r=b.getBoundingClientRect()
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}
 }
 const a=rect(el)
 let score=Infinity,best=el
 for(let b of items){
  if(b===el)continue
  const t=rect(b),dx=t.x-a.x,dy=t.y-a.y
  const forward=sign*(vertical?dy:dx)
  if(forward<4)continue
  const sameRow=abs(dy)<min(a.h,t.h)*.58
  if(vertical===sameRow)continue
  const cross=vertical?abs(dx):abs(dy)
  const gap=vertical?max(0,cross-(a.w+t.w)*.5):cross
  const cost=forward+gap*.28+cross*.045
  if(cost<score){score=cost;best=b}
 }
 if(vertical&&best!==el){
  const group=best.closest('.toggles')
  const on=group?.querySelector('button.on')
  if(on&&items.includes(on)&&abs(rect(on).y-rect(best).y)<8)best=on
 }
 return best
}
function openControls(name,previous){
 const root=$('panel')
 if(name==='pause'){
  root.classList.add('pause-panel')
  const info=document.createElement('div')
  info.className='pause-info'
  for(const node of [...root.children])if(!node.matches('.head,.actions'))info.append(node)
  root.insertBefore(info,root.querySelector('.actions'))
  if(previous!=='pause'&&previous!=='settings'&&previous!=='guide'&&previous!=='dev'&&previous!=='quit')pauseChoice='back'
 }
 if(name!==previous){
  waitForCenter=true;prevDir=navAt=0
 }
 if(name==='lobby'){padFocus(null);return}
 if(!padActive&&name!=='pause')return
 const first=name==='pause'?root.querySelector('.actions [data-act="'+pauseChoice+'"]'):null
 const next=first||panelItems()[0]
 if(padActive){padFocus(next);if(name==='guide')$('overlay').scrollTop=0}
 else next?.focus({preventScroll:true})
}
function padFocus(el){
 document.querySelectorAll('.padfocus').forEach(b=>b.classList.remove('padfocus'))
 if(el){if(sub==='pause')pauseChoice=el.dataset.act;el.classList.add('padfocus');el.focus({preventScroll:true});revealItem(el)}
}
// Keep the panel title reachable: the first item scrolls to the very top and
// the last to the very bottom. In between, show the item with some context.
function revealItem(el){
 const items=panelItems(),box=$('overlay')
 if(el===items[0])box.scrollTop=0
 else if(el===items[items.length-1])box.scrollTop=box.scrollHeight
 else el.scrollIntoView({block:'nearest'})
}
function switchDevice(on){
 if(padActive===on)return
 padActive=on;padFocus(null);controllerKeys.clear();stick.x=stick.y=stick.rudder=stick.throttle=0
 $('app').classList.toggle('pad',on);setTouch()
 if(on&&sub)padFocus(panelItems().includes(document.activeElement)?document.activeElement:panelItems()[0])
}
function padDisconnect(){
 if(padActive){switchDevice(false);pause()}
 padSlot=-1;lastButtons=[];prevDir=0
}
function padPoll(now){
 if(document.hidden||!navigator.getGamepads)return
 Pads.poll(now)
 if(sub==='padTest'){
  padTestTick()
  // While recording a report, controllers only feed the recording.
  if(padRec&&!padRec.done){reportTick(now);lastButtons=(Pads.byIndex(padSlot)||Pads.latest())?.b?.slice()||[];return}
 }
 // A pad capture reads its own controller, whichever pad drives the menus.
 if(sub==='capture'&&captureSlot?.col===2){
  capturePoll()
  // Held buttons stay held when the list comes back, so the press that was
  // just bound does not also select the slot again.
  lastButtons=(Pads.byIndex(padSlot)||Pads.latest())?.b?.slice()||[]
  return
 }
 let device=Pads.byIndex(padSlot)
 if(!device&&padSlot!==-1)padDisconnect()
 // Follow whichever pad was used last. Idle or mirrored devices never steal focus.
 const owner=draftOwner()
 if(owner!==undefined){
  // A local draft listens only to the drafting pilot's controller.
  if(!owner)return
  if(owner!==device)lastButtons=owner.prev.slice()
  device=owner
 }else{
  const recent=Pads.latest()
  if(recent&&recent!==device&&recent.lastActive>(device?.lastActive||0)){
   device=recent;lastButtons=recent.prev.slice()
  }
 }
 if(!device)return
 padSlot=device.index
 if(sub==='lobby'){
  if(!padActive&&Pads.list.some(r=>r.freshAny))switchDevice(true)
  lobbyPoll(now);lastButtons=device.b;return
 }
 const b=device.b,fresh=i=>b[i]&&!lastButtons[i]
 let x=device.axes[0]||0,y=device.axes[1]||0
 const dead=a=>abs(a)<T.dead/100?0:Math.sign(a)*min(1,(abs(a)-T.dead/100)/(1-T.dead/100))
 if(!padActive&&(b.some((v,i)=>v&&!lastButtons[i])||hypot(x,y)>.36))switchDevice(true)
 if(!padActive){lastButtons=b;return}
 if(b.some((v,i)=>fresh(i))){Radio.init();heard=true;showMusic()}
 if(sub==='capture'){
  lastButtons=b
  return
 }
 let nextKeys=new Set()
 const dir=menuDirection(b,x,y)
 let nav=!!dir&&(dir!==prevDir||now>navAt)
 if(nav)navAt=now+(dir===prevDir?155:375)
 prevDir=dir
 if(sub){
  // Right stick scrolls long panels without moving the selection.
  const ry=device.axes[3]||0
  if(abs(ry)>.25)$('overlay').scrollTop+=Math.sign(ry)*(abs(ry)-.25)*34
  const confirm=fresh(0),cancel=fresh(1)||fresh(9)
  const slot=document.activeElement?.dataset?.act||''
  if(sub==='bindings'&&fresh(3)&&/^bind-\d+-\d$/.test(slot))clearSlot(slot)
  else if(cancel)back()
  else if(nav||confirm){
   const items=panelItems(),el=items.includes(document.activeElement)?document.activeElement:items[0]
   if(confirm&&el&&el.tagName!=='INPUT'){
    const old=sub,ix=items.indexOf(el)
    el.click()
    if(sub===old&&sub){
     const freshItems=panelItems()
     padFocus(freshItems.find(b=>el.dataset.act&&b.dataset.act===el.dataset.act)||freshItems[ix]||freshItems[0])
    }
   }else if(nav&&abs(dir)===2&&el?.tagName==='INPUT'){
    el.value=clamp(+el.value+Math.sign(dir)*(el.dataset.tune?+el.step:5),+el.min,+el.max)
    el.dispatchEvent(new Event('input',{bubbles:true}))
   }else if(nav&&el){
    const target=menuNeighbor(items,el,dir)
    if(target!==el){padFocus(target);sfx('tick')}
    else if(abs(dir)===1)$('overlay').scrollBy(0,dir*120)
   }
  }
 }else if(mode==='home'){
  if(nav)focusMenu(active+Math.sign(dir))
  if(fresh(0)||fresh(9))choose(active)
  if(fresh(5))$('skip').click()
  if(fresh(3))applyUpdate()
  if(fresh(2))$('playMusic').click()
 }else if(mode==='play'||mode==='count'){
  const buttons=settings.binds[2],keyFor=k=>buttons[actionIndex(k)]
  if(fresh(padPauseButton(buttons)))pause()
  else{
   const [turn,pitch,yaw,gas]=settings.axes.map(a=>dead(device.axes[abs(a)-1]||0)*Math.sign(a))
   const turning=b[keyFor('KeyG')]
   const shared=(abs(settings.axes[2])<=2)===(abs(settings.axes[3])<=2)
   stick.rudder=!turning&&(!shared||abs(yaw)>abs(gas)*1.12)?yaw||0:0
   stick.throttle=!turning&&(!shared||abs(gas)>abs(yaw)*1.12)?-gas||0:0
   stick.x=turn||0;stick.y=-pitch||0
   for(let n=0;n<flightActions.length;n++){
    const i=buttons[n]
    if(i==null||!b[i])continue
    let k=flightActions[n][0]
    nextKeys.add(k)
    if(fresh(i))pressed.add(k)
   }
  }
 }
 controllerKeys=nextKeys;lastButtons=b
}
window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===padSlot&&!mp)padDisconnect()})
window.addEventListener('keydown',()=>switchDevice(false))
window.addEventListener('pointerdown',()=>switchDevice(false))

