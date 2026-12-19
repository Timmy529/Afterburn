'use strict'
const paths={
 wing:'<path d="M2 13 7 3l5 10-5-2zM12 21l5-10 5 10-5-2z"/>',
 start:'<path fill="currentColor" stroke="none" d="m1 3 11 9L1 21l4-9zM12 3l11 9-11 9 4-9z"/>',
 craft:'<path d="M2 20V8l10-5 10 5v12M5 20V10h14v10M5 14h14M5 17h14"/>',
 guide:'<path d="M4 4h16v16H4q-2 0-2-2V6q0-2 2-2ZM6 4v16M10 9h6M10 13h4"/>',
 gear:'<path d="m9.4 4 .7-2h3.8l.7 2 2.2 1.3 2.4-.35 1.9 3.35-1.4 1.8v3.8l1.4 1.8-1.9 3.35-2.4-.35-2.2 1.3-.7 2h-3.8l-.7-2-2.2-1.3-2.4.35-1.9-3.35 1.4-1.8v-3.8L2.9 8.3l1.9-3.35 2.4.35Z"/><circle cx="12" cy="12" r="3.4"/>',
 skip:'<path d="M5 5 15 12 5 19Z" fill="currentColor"/><path d="M19 5v14"/>',
 full:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 roll:'<path d="M5 5a9 9 0 1 1-2 10M4 1v6h6M8 14l4-5 4 5-4-1z"/>',
 intake:'<path d="m4 20 7-16h9l-7 16H4ZM1 16h4m13-7h4"/>',
 heal:'<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM8 11h8M12 7v8"/>',
 plate:'<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM7 7l5 2 5-2m-5 2v8"/>',
 rate:'<path d="m3 21 5-5m-6-1 4-4m3 11 4-4m-6-5 8-8 7-3-3 7-8 8zM14 7l3 3"/>',
 target:'<circle cx="12" cy="12" r="7"/><path d="M12 1v7m0 8v7M1 12h7m8 0h7"/>'}
const icon=(name,size='')=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" '+size+' aria-hidden="true">'+paths[name]+'</svg>'
let options=[['Endless run','start',()=>startRun()],['Wingman','wing',()=>localMenu(0)],['Dogfight','rate',()=>localMenu(1)],['Flight school','target',()=>startRun(false,4,12345,true)],['Hangar','craft',hangar],['Upgrades','guide',()=>inventory('home')],['Settings','gear',optionsPage],['Quit','close',quitGame]]
$('menu').innerHTML=options.map(([text,img],i)=>'<button data-item="'+i+'">'+icon(img)+text+'</button>').join('')
let active=0,sub='',pausedFrom='',draft=[],pointerTouch=false
const menuButtons=[...$('menu').children]
function focusMenu(i,noise=true){
 i=(i+options.length)%options.length
 if(noise&&i!==active)sfx('tick')
 active=i;$('brief').textContent=[
 'STRIKE & ESCAPE   /   '+presets[settings.jet].name+'   /   UPGRADES',
 'LOCAL 2-4P   /   CO-OP CAMPAIGN',
 'LOCAL 2-4P   /   ARENA + COMBAT RACE',
 'F-14   /   GUIDED TRAINING RACE',
 'AIRFRAMES    /    LIVERIES',
 'BUILD FOCUS    /    ALL UPGRADES',
 'CONTROLS    /    SOUND    /    VIDEO','SAVE CAREER    /    EXIT'][i]
 menuButtons.forEach((b,j)=>b.classList.toggle('chosen',i===j))
}
function choose(i){
 Radio.init();sfx('select');focusMenu(i,false);options[i][2]()
}
menuButtons.forEach((b,i)=>{
 b.onpointerenter=e=>{if(!padActive&&e.pointerType==='mouse')focusMenu(i)}
 b.onfocus=()=>focusMenu(i)
 b.onclick=()=>choose(i)
})
focusMenu(0)
for(let i=0;i<32;i++){
 let a=document.createElement('i')
 a.style.cssText='width:'+(1+random()*8)+'px;top:'+(random()*100)+'%;left:'+(random()*100)+'%;animation-duration:'+(2+random()*5)+'s;animation-delay:-'+(random()*9)+'s'
 $('embers').append(a)
}
function showMusic(){
 $('song').textContent=Radio.song.name;$('bpm').textContent=Radio.song.artist
 $('playMusic').classList.toggle('idle',!Radio.playing)
 $('playMusic').setAttribute('aria-label',Radio.playing?'Pause music':'Play music')
 $('playMusic').title=Radio.playing?'Pause music':'Play music'
}
$('playMusic').innerHTML='<span class="wave"><b></b><b></b><b></b><b></b><b></b></span>'
let heard=false
$('playMusic').onclick=()=>{Radio.init();if(heard)Radio.toggle();else heard=true;showMusic()}
$('skip').innerHTML=icon('skip')
$('skip').onclick=()=>{Radio.init();heard=true;if(!Radio.playing)Radio.toggle();if(Radio.idx===4)Radio.menu(2);else Radio.select(Radio.idx===Radio.menuId?0:Radio.idx+1);showMusic()}
// Updates. On Steam Deck the launcher installs newer GitHub releases in the
// background and leaves update-status.js beside the game file. The new file
// is already in place, so a reload starts the new version with the same saves.
const BUILD={version:document.querySelector?.('meta[name="afterburn-version"]')?.content||''}
const newerVersion=(a,b)=>{
 a=String(a).split('.').map(Number);b=String(b).split('.').map(Number)
 for(let i=0;i<max(a.length,b.length);i++)if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0)
 return false
}
let updateReady=''
window.afterburnUpdate=info=>{
 if(!info||!newerVersion(info.version,BUILD.version)||updateReady===info.version)return
 updateReady=info.version;$('update').hidden=false
 $('update').innerHTML='<b>Update ready</b> v'+info.version+'<span class="padonly"> &nbsp;[Y]</span><span class="keyonly"> &nbsp;[U]</span> Restart now'
}
function checkUpdate(){
 if(location.protocol!=='file:'||updateReady)return
 const s=document.createElement('script');s.src='update-status.js'
 s.onload=s.onerror=()=>s.remove();document.head.appendChild(s)
}
function applyUpdate(){
 if(!updateReady||mode!=='home'||sub)return
 save();location.reload()
}
$('update').onclick=applyUpdate
$('version').textContent=BUILD.version&&BUILD.version!=='{{version}}'?'v'+BUILD.version:''
if(location.protocol==='file:'){setTimeout(checkUpdate,3000);setInterval(()=>{if(mode==='home')checkUpdate()},15000)}
// Developer updates. The Deck launcher runs a helper on 127.0.0.1 while the
// game is open and announces its port and token in launcher.js beside the
// game file. Settings > Developer lists releases and installs any of them.
let launcherInfo=null,releaseState={busy:'',list:null,note:'',installed:''}
window.afterburnLauncher=info=>{if(info?.port&&info?.token)launcherInfo=info}
function loadLauncher(){
 if(location.protocol!=='file:')return
 const s=document.createElement('script');s.src='launcher.js'
 s.onload=s.onerror=()=>s.remove();document.head.appendChild(s)
}
async function helper(path,method='GET',query=''){
 if(!launcherInfo)throw new Error('no launcher')
 const r=await fetch('http://127.0.0.1:'+launcherInfo.port+path+'?token='+encodeURIComponent(launcherInfo.token)+query,{method,cache:'no-store'})
 const body=await r.json().catch(()=>({}))
 if(!r.ok)throw new Error(body.error||'Helper error '+r.status)
 return body
}
function releasePanel(){
 const r=releaseState,v=BUILD.version||'dev'
 let rows=''
 if(r.list)rows='<div class="releases">'+r.list.map(x=>{
  const here=x.version===v,kind=newerVersion(x.version,v)?'Upgrade':here?'Reinstall':'Downgrade'
  return '<div class="release'+(here?' here':'')+'"><b>v'+x.version+'</b><small>'+[x.date,x.prerelease?'Pre-release':'',here?'Installed':''].filter(Boolean).join(' · ')+'</small>'+
   (launcherInfo&&!here?btn(kind,'relInstall:'+x.version):'')+'</div>'
 }).join('')+'</div>'
 const pinned=r.pinned?'<p class="palette-note">Pinned to v'+r.pinned+'. Automatic updates are paused.</p>':''
 const helperNote=location.protocol!=='file:'?'Installs need the Steam Deck launcher. This copy runs from the web.':
  !launcherInfo?'The launcher on this device is older than v40. Run Install-Afterburn.sh from the latest release once to install updates from here.':''
 return '<div class="eyebrow" style="margin-top:22px">Developer</div>'+
 '<div class="option"><strong>Version</strong><small>v'+v+(launcherInfo?' · Launcher v'+launcherInfo.launcher:'')+'</small></div>'+
 '<div class="option"><strong>Releases</strong><div class="toggles">'+btn(r.busy==='check'?'Checking…':'Check for updates','relCheck')+(r.pinned&&launcherInfo?btn('Resume auto updates','relResume'):'')+'</div></div>'+
 pinned+(r.note?'<p class="palette-note" id="relNote">'+r.note+'</p>':'')+
 (r.installed?actions(btn('Restart into v'+r.installed,'relRestart',true)):'')+rows+
 (helperNote?'<p class="palette-note">'+helperNote+'</p>':'<p class="palette-note">Installing an older release pins it until you resume automatic updates. Older versions may ignore newer settings. Your career stays saved.</p>')
}
function refreshSettings(focus){
 if(sub!=='settings')return
 const y=$('overlay').scrollTop;optionsPage();$('overlay').scrollTop=y
 const el=$('panel').querySelector('[data-act="'+focus+'"]')||$('panel').querySelector('[data-act="relCheck"]')
 if(padActive)padFocus(el);else el?.focus({preventScroll:true})
}
async function releaseAction(id){
 const r=releaseState
 if(r.busy)return
 if(id==='relRestart'){save();location.reload();return}
 try{
  if(id==='relCheck'){
   r.busy='check';r.note='';refreshSettings(id)
   if(launcherInfo){
    const res=await helper('/releases');r.list=res.releases;r.pinned=res.pinned
   }else{
    const repo=document.querySelector('meta[name="afterburn-repo"]')?.content
    const res=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=40',{headers:{Accept:'application/vnd.github+json'}})
    if(!res.ok)throw new Error('GitHub answered '+res.status)
    r.list=(await res.json()).filter(x=>!x.draft&&x.assets?.some(a=>a.name==='Afterburn.html')).map(x=>({version:x.tag_name.replace(/^v/i,''),date:(x.published_at||'').slice(0,10),prerelease:x.prerelease}))
   }
   const top=r.list.find(x=>!x.prerelease)
   r.note=!r.list.length?'No releases yet.':top&&newerVersion(top.version,BUILD.version)?'v'+top.version+' is available.':'You have the latest release.'
  }else if(id.startsWith('relInstall:')){
   const v=id.split(':')[1];r.busy='install';r.note='Installing v'+v+'…';refreshSettings(id)
   const res=await helper('/install','POST','&version='+encodeURIComponent(v))
   r.installed=res.installed;r.pinned=res.pinned;r.note='v'+res.installed+' is installed. Restart to play it.'
  }else if(id==='relResume'){
   r.busy='install';refreshSettings(id)
   const res=await helper('/resume','POST');r.pinned=null
   if(res.installed){r.installed=res.installed;r.note='v'+res.installed+' is installed. Restart to play it.'}
   else r.note='Automatic updates are back on.'
  }
 }catch(e){r.note=(launcherInfo?'The launcher did not answer: ':'Could not reach GitHub: ')+e.message}
 r.busy='';refreshSettings(id==='relCheck'?'relCheck':'relRestart')
}
loadLauncher()
async function syncLauncher(){
 if(!launcherInfo)return
 try{const st=await helper('/status');releaseState.pinned=st.pinned}catch{launcherInfo=null}
}
setTimeout(syncLauncher,1500)

// Steam Deck launcher mode (#deck): no fullscreen button, no right-click menu,
// no zoom, hidden cursor and scroll bars. Pad use hides the cursor anywhere.
const deckMode=/(^|[#&])deck\b/.test(location.hash)
document.documentElement.classList.toggle('deck',deckMode)
function fullscreenNow(){return !!document.fullscreenElement||matchMedia('(display-mode: fullscreen)').matches||(innerHeight>=screen.height-1&&innerWidth>=screen.width-1)}
function updateFullButton(){$('full').hidden=deckMode||!document.fullscreenEnabled||fullscreenNow()}
window.addEventListener('resize',updateFullButton);document.addEventListener('fullscreenchange',updateFullButton)
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('dragstart',e=>e.preventDefault())
window.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})
window.addEventListener('keydown',e=>{if(deckMode&&(e.ctrlKey||e.metaKey)&&['Equal','Minus','Digit0','NumpadAdd','NumpadSubtract','KeyR','KeyP','KeyS','KeyF','KeyG','KeyU'].includes(e.code))e.preventDefault()},true)
let cursorTimer=0
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 document.documentElement.classList.remove('nocursor');clearTimeout(cursorTimer)
 if(deckMode)cursorTimer=setTimeout(()=>document.documentElement.classList.add('nocursor'),1600)
},{passive:true})
if(deckMode)document.documentElement.classList.add('nocursor')
function fullScreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{})
}
$('full').innerHTML=icon('full');$('full').onclick=fullScreen
updateFullButton()
$('pause').innerHTML=icon('pause');$('pause').onclick=pause
Radio.menu(2);showMusic();$('playMusic').setAttribute('aria-label','Play music');$('playMusic').title='Play music'
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&!pointerTouch){pointerTouch=true;setTouch()}
 if(!e.target.closest('#playMusic')){Radio.init();heard=true;showMusic()}
},{passive:true})
function setTouch(){
 touch=!mp&&!padActive&&(pointerTouch||matchMedia('(pointer:coarse)').matches||settings.touch)
 $('app').classList.toggle('touch',touch);$('drift').hidden=false;$('roll').hidden=false
 $('yawL').hidden=$('yawR').hidden=!settings.manualSteer
 $('gun').textContent='Gun'
 $('gear').textContent='Gear'
}
function panel(name,eyebrow,title,body,narrow=false,close=true){
 Radio.menu(['hangar','loadout','draft','results','inventory'].includes(name)?1:0)
 const previous=sub
 sub=name;$('overlay').classList.toggle('transfer',['results','draft','localPick'].includes(name));$('title').inert=true;$('flight').inert=true;clearKeys();$('overlay').hidden=false;$('panel').className=narrow?'narrow':''
 $('panel').innerHTML='<div class="head"><div><div class="eyebrow">'+eyebrow+'</div><h2>'+title+'</h2></div>'+(close?'<button aria-label="Back" class="close" data-act="back">'+icon('close')+'</button>':'')+'</div>'+body
 $('overlay').scrollTop=0
 openControls(name,previous)
}
const btn=(label,id,main=false)=>'<button class="btn '+(main?'main':'')+'" data-act="'+id+'">'+label+'</button>'
const actions=(...a)=>'<div class="actions">'+a.join('')+'</div>'
const stats=(...pairs)=>'<div class="readout">'+pairs.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
function quitGame(){
 panel('confirmExit','Afterburn','Quit game?','<p>Your career and settings stay on this device.</p>'+actions(btn('Cancel','back',true),btn('Quit','closeGame')),true,false)
 if(!padActive)$('panel').querySelector('[data-act="back"]').focus({preventScroll:true})
}
function mainMenu(){
 if(mp)closeLocal()
 if(mode==='closed')Radio.level(settings.music,settings.fx)

 chooseVista()
 Radio.menu(2)
 $('title').inert=false;$('flight').inert=false
 mode='home';sub='';run=G=null;clearKeys();Radio.thrust(0,0);$('title').hidden=false;$('flight').hidden=true;$('overlay').hidden=true;focusMenu(0,false);showMusic()
}
let shelfFrom='home',shelf=0,sheet=0
function inventory(from=shelfFrom,category=shelf,page=0){
 shelfFrom=from;shelf=category
 const live=from!=='home'&&run
 const have=live?run.mods:{}
 let list=Upgrades.filter(u=>sectionOf(u)===category).map(([name,type,info,key,cap])=>{
  if(live&&key==='utility')cap=max(kitLimit(run),have[key]||0)
  const rank=have[key]||0
  return [name,info,(rank>=cap?'MAX':rank+' / '+(cap===Infinity?'∞':cap)),rank>0]
 })
 if(category===3)pathsGear.forEach((path,i)=>path.forEach(([name,info],j)=>{
  const equipped=live&&i===run.gear
  list.push([name,presets[i].name+' · '+gear[i][0]+' · '+info,equipped&&j<run.tier?'FITTED':'TIER '+(j+1),equipped&&j<run.tier])
 }))
 const pages=Math.ceil(list.length/4)
 sheet=(pages+page)%pages
 const tabs=categories.map((k,i)=>'<button class="switch '+(category===i?'on':'')+'" data-act="cat'+i+'" aria-pressed="'+(category===i)+'">'+(settings.focus===i?'★ ':'')+k+'</button>').join('')
 const rows=list.slice(sheet*4,sheet*4+4).map(([name,info,rank,owned])=>'<div><strong style="color:'+(owned?'#b6ff49':'#80f8ff')+'">'+name+' &nbsp; · &nbsp; '+rank+'</strong><p>'+info+'</p></div>').join('')
 const title=live?run.jet.name+'  /  '+Object.values(have).reduce((a,v)=>a+v,0)+' upgrades':'Upgrade inventory'
 panel('inventory',categories[category]+'   /   '+(sheet+1)+' of '+pages,title,
 '<div class="toggles" style="flex-wrap:wrap">'+tabs+'</div><div class="guide">'+rows+'</div>'+
 actions(btn('Previous','sPrev'),btn('Next','sNext'),btn(settings.focus===category?'★ Clear focus':'Favor '+categories[category],'favor',true),btn('Back','back'))+
 '<p class="devhelp">★ One card in future drafts comes from your focus while eligible upgrades remain. Your jet’s equipment path keeps its own slot. Ranks reset each run.</p>')
}
function back(){
 if(sub==='localScore'||sub==='localPick')return
 if(sub==='lobby'){mainMenu();focusMenu(lobbyState.rule?2:1,false);return}
 if(sub==='graduate'){mainMenu();return}
 if(sub==='confirmExit'||sub==='closed'){mainMenu();return}
 if(sub==='inventory'){
  if(shelfFrom==='draft')showDraft()
  else if(shelfFrom==='pause')pausePanel()
  else mainMenu()
  return
 }
 if(sub==='careerConfirm'){optionsPage();return}

 if(sub==='draft'){showResults();return}
 if(sub==='results')return
 if(sub==='capture'){finishCapture();return}
 if(sub==='padTest'){padRec=null;controlPanel('','bindTest');return}
 if(sub==='seatHud'){lobby();return}
 if(sub==='bindings'){if(bindFrom==='lobby'){bindFrom='';lobby()}else optionsPage();return}
 if(sub==='bindConfirm'){controlPanel();return}
 if(sub==='loadout'){hangar();return}
 if(sub==='devConfirm'){showDev();return}
 if(sub==='dev'){devFrom==='pause'?pausePanel():optionsPage();return}
 if(sub==='pause'){resume();return}
 if(sub==='quit'){pausePanel();return}
 if(sub==='over'||sub==='fork')return
 if(mode==='paused')pausePanel()
 else{$('overlay').hidden=true;$('title').inert=false;sub='';Radio.menu(2);showMusic()}
}
function pause(){
 if(mp&&sub)return
 if(mode!=='play'&&mode!=='count')return
 if(G.drift)cancelDrift(G)
 G.pausedTrack=trackFor(G);G.pausedAt=Radio.position(G.pausedTrack)
 Radio.preload(G.pausedTrack)
 pauseChoice='back';pausedFrom=mode;mode='paused';Radio.thrust(0,0);pausePanel()
}
function flightTimes(g){
 if(g.boss)return '<p>'+bossOrder(g.boss)+' · '+timeStr(g.timer)+'</p><p>Break the turrets. For each of three links, fly through cyan at least once. More passes and MiG kills shorten the shield timer. Shoot the exposed link. '+(g.boss.air?'Shoot both engines.':'Bomb each open deck.')+' Escape through green.</p><p>Bomb the red pad for 35% of max hull or violet for gear. Fly through gold for ammo or blue for fuel. Clearing the turrets repairs 14 hull. Supplies reset in 42 seconds.</p>'
 if(!g.race)return ''
 const site=g.phase==='attack'?timeStr(g.timer):'Passed'
 const exit=g.phase==='escape'?timeStr(g.timer):timeStr(g.escapeBudget)+' held'
 return '<p><b>'+(g.deadline?'SAM deadlines':'Pace goals')+'</b> &nbsp; / &nbsp; Site '+site+' &nbsp; · &nbsp; Exit '+exit+'</p>'
}
function schoolResults(g){
 mode='paused';Radio.thrust(0,0);Radio.menu(1)
 panel('graduate','Flight school   /   F-14','Course clear',stats(['Time',timeStr(g.clock)],['Gates',g.log.centers],['Parries',g.parries])+ '<p>'+ (g.target.done?'Site destroyed':'Site bypassed')+' · '+g.school.skips+' skipped · Practice scores do not affect your career.</p><p>In Endless run, choose an upgrade after each stage. SAM deadlines begin on stage 3. A boss guards every third exit.</p>'+actions(btn('Main menu','schoolHome',true),btn('Fly again','flySchool')),true,false)
}
function pausePanel(){
 if(mp){
  Pads.poll()
  const seats=mp.seats||(mp.seats=mp.devices.map(dev=>({dev,src:dev})))
  const lost=seats.map((x,k)=>seatPad(seats,k)===undefined?'P'+(k+1):'').filter(Boolean)
  panel('pause',mp.coop?'Wingman':'Dogfight','Paused',(lost.length?'<p style="color:var(--hot)">'+lost.join(' and ')+' controller disconnected. Reconnect it, or press a button on another controller, then choose Resume.</p>':'')+actions(btn('Resume','back',true),btn('End match','lpLeave')),true);return
 }
 if(G.school){
  panel('pause','Flight school   /   '+drills[G.school.i],'Paused','<p>Practice with the F-14. Damage stops at 1 hull. Career progress stays unchanged.</p>'+actions(btn('Resume','back',true),G.school.i<17?btn('Skip lesson','schoolSkip'):'',btn('Settings','options'),btn('Restart','flySchool'),btn('Main menu','schoolHome')),true)
  return
 }
 let upgrades=Object.keys(run.mods).filter(k=>k!=='kit').map(k=>Upgrades.find(u=>u[3]===k)[0]+(run.mods[k]>1?' ×'+run.mods[k]:'')).join(' · ')
 panel('pause','Stage '+pad(run.stage)+' / '+routeTitle(G),'Paused',stats(['Hull',run.hp+'/'+run.maxHp],['Score',scoreText(run.score)],['Track',G.key])+flightTimes(G)+'<p>'+(G.boss?(G.boss.dead?'Fly to the exit':'Destroy '+G.boss.name)+'<br>':G.phase==='attack'?'Bomb '+G.target.label+' and escape.<br>':'Reach the exit.<br>')+run.jet.name+' · '+itemName(0,run.primary)+' · '+itemName(1,run.secondary)+' ×'+run.rack+' · '+equipmentName()+' ×'+G.charges+' / '+run.capacity+' · Bomb '+(G.bombCD?Math.ceil(G.bombCD)+'s':'ready')+'</p><p>Flight music · '+Radio.tracks[trackFor(G)].name+' / '+Radio.tracks[trackFor(G)].bpm+' BPM</p>'+progressBlock()+(upgrades?'<p>'+upgrades+'</p>':'')+actions(btn('Resume','back',true),btn('Upgrades','inventory'),btn('Settings','options'),btn('Dev tuning','dev'),btn('End run','quit')),true)
}
function resume(){
 if(mp){mp.sized='';mp.players.forEach(p=>p.buttons=new Set(['KeyP']));relinkSeats()}
 const track=trackFor(G)
 Radio.select(track,track===G.pausedTrack?G.pausedAt:0)
 Radio.preload(trackFor(forecast(run.stage)));$('flight').inert=false;sub='';$('overlay').hidden=true;mode=pausedFrom;clearKeys();resize();last=performance.now()}
function applyCRT(){document.documentElement.classList.toggle('crt',settings.crt===true)}
applyCRT()
function applyTheme(){
 const held=hudOverride;hudOverride=null
 try{menuTheme()}finally{hudOverride=held}
}
function menuTheme(){
 let root=document.documentElement.style,a=theme(),b=monoPalette()?themes[settings.theme][3]:accentColor()
 let hi=hex(paletteShine())
 root.setProperty('--secondary',hex(accentColor()))
 let meterStyle=$('meterStyle')
 if(!meterStyle){
  meterStyle=document.createElement('style');meterStyle.id='meterStyle';document.head.appendChild(meterStyle)
  meterStyle.textContent='.meter i,.career u,.specs u{background:linear-gradient(90deg,var(--hot) 0 65%,var(--secondary) 100%)}.specs u{mask-image:repeating-linear-gradient(90deg,black 0 10px,transparent 10px 12px)}'
 }
 let contrast=$('paletteContrast')
 if(!contrast){
  contrast=document.createElement('style');contrast.id='paletteContrast';document.head.appendChild(contrast)
 }
 contrast.textContent=settings.highlight?'.draftPrompt,.gradeBadge b{color:white}.padfocus{outline-color:white!important}#menu button.chosen:before{background:linear-gradient(#000 0 6%,var(--hot) 6% 94%,var(--low) 94%)}.gradeBadge{background:var(--hot)}':''
 for(let [k,v] of Object.entries({hot:ink(),low:hex(b),hi,cool:settings.highlight?ink():hi}))root.setProperty('--'+k,v)
 document.querySelectorAll('#flame stop').forEach((s,i)=>s.setAttribute('stop-color',(classicPlume()?['#fff','#ff862e','#a445ff','#633aff']:monoPalette()?[hi,ink(),hex(b),ink()]:[hi,hex(b),ink(),hex(b)])[i]))
}
applyTheme()
let previewTime=0,previewAngle=1.05,spinDrag=false
function drawHangar(now,force=false){
 if(!force&&now-previewTime<32)return
 if(!spinDrag)previewAngle+=min(.05,(now-previewTime)/1000)*.43
 previewTime=now
 if(sub==='lobby'){
  for(const el of document.querySelectorAll('.lpView')){
   const k=+el.dataset.seat,i=lobbyState.jets[k]
   renderJet(el,i,livery(i,k),previewAngle+(k?PI*.55:0),now)
  }
  return
 }
 const el=$('preview')
 if(el)renderJet(el,inspected,flightSkin(inspected),previewAngle,now)
}
function renderJet(el,i,skin,a,now){
 let c=el.getContext('2d')
 // Reuse the game rasterizer with a small transparent back buffer.
 let old=[sw,sh,cam,palette,zbuf,rgba]
 sw=el.width;sh=el.height;cam={f:1.51,cy:.515};palette=worlds[0]
 let p=el.frame??=c.createImageData(sw,sh)
 zbuf=el.depth??=new Float32Array(sw*sh);rgba=el.colors??=new Uint32Array(p.data.buffer)
 zbuf.fill(0);rgba.fill(0)
 let b=basis(unit([sin(a),-.57,cos(a)])),place=v=>move(see(b,v),Z,24.2)
 airframe(i,.5+.5*sin(now*.0013),skin[1],(a,b,c,col,mat,d)=>{
  softwareFace(place(a),place(b),place(c),col,mat,3,2,d&&place(d))
 },skin)
 c.putImageData(p,0,0)
 ;[sw,sh,cam,palette,zbuf,rgba]=old
}
function picker(prefix,selected,items){
 return '<div class="toggles '+(prefix==='accent'||prefix==='highlight'?'theme':prefix)+'" '+(prefix==='station'||prefix==='theme'||prefix==='accent'?'style="flex-wrap:wrap"':'')+'>'+items.map(([name,a,b,d],i)=>{
  let color=a!=null?'<span class="swatch" style="background:linear-gradient(110deg,'+hex(b||a)+' 0 38%,'+hex(a)+' 38% 70%,'+hex(d||a)+' 70%)"></span>':''
  return '<button aria-pressed="'+(selected===i)+'" data-act="'+prefix+i+'" class="switch '+(selected===i?'on':'')+'">'+color+name+'</button>'
 }).join('')+'</div>'
}
function detailStats(slot,i){
 const secs=v=>(v*T.lock/.4).toFixed(2)+'s'
 if(slot===0)return ' Gun lock '+secs(gunTimes[i])+' · '+mains[i][5]+' m.'
 if(slot===1){
  const [role,ground,air,range]=rackProfiles[i]
  return ' '+role+' · Air '+secs(air)+' / Ground '+secs(ground)+' · '+round(T.range*range)+' m.'
 }
 return ' '+gearDuration(i,0)+'s active · 3 uses per stage · '+max(gearDuration(i,0),gear[i][3])+'s cooldown. Upgrades in order · '+pathsGear[i].map(p=>p[0]).join(' / ')+'.'
}
function loadout(){
 const j=settings.jet
 const rows=stockKits[j].map((value,i)=>{
  let name=['Primary','Secondary','Equipment'][i]
  return '<div class="fixedGear"><div class="eyebrow">'+name+'</div><h3>'+itemName(i,value,true)+'</h3><p>'+catalogs[i][value][2]+detailStats(i,value)+(i===1?' Restock +'+restockCount(value,presets[j].rack)+' of '+presets[j].rack+' per missile defense.':'')+'</p></div>'
 }).join('')
 panel('loadout',presets[j].name+' / '+presets[j].id,'Fixed loadout',rows+
 '<p class="devhelp">Starting kits are fixed. Pick the third card after a stage to advance your equipment for this run.</p>'+
 actions(btn('Endless run','start',true),btn('Hangar','back')),true)
}
let inspected=0
function progressBlock(target=fleet.find(i=>!available(i))){
 const pts=settings.career.toLocaleString('en-US'),next=presets[target]
 const message=next?next.name+'  /  '+costs[target].toLocaleString('en-US'):'All six jets unlocked'
 const newJets=run?.unlocks?.map(i=>presets[i].name).join(' · ')
 return '<div class="career"><div><span>Career &nbsp; '+pts+' PTS</span><b>'+(next?'Next &nbsp; ':'')+message+'</b></div><i><u style="width:'+(next?100*settings.career/costs[target]:100)+'%"></u></i>'+(newJets?'<strong>Unlocked this run &nbsp; '+newJets+'</strong>':'')+'</div>'
}
function hangar(i=settings.jet){
 inspected=i
 let j=presets[i],s=settings.skins[i],v=round(j.boost*3.6*T.pace*T.burn*T.raceTop),kit=stockKits[i],free=available(i)
 let bars=[['Top speed',v+' km/h',j.boost/277],['Handling',j.handling,j.handling/100],['Agility',j.agility,j.agility/100],['Boost fuel',j.fuel,j.fuel/132],['Hull',j.hp,j.hp/135],['Firepower',round(j.power*100)+'%',j.power/1.24]]
 let ships=fleet.map(n=>'<button data-act="jet'+n+'" aria-pressed="'+(i===n)+'" class="switch '+(i===n?'on ':'')+(available(n)?'ready':'locked')+'">'+presets[n].name+'<small>'+(available(n)?(n===settings.jet?'Flying':'Ready'):'Lock '+(costs[n]===1000000?'1M':costs[n]/1000+'k'))+'</small></button>').join('')
 panel('hangar','Airframe select  //  '+pad(fleet.indexOf(i)+1)+' of 06','Hangar','<div class="toggles jet">'+ships+'</div>'+
 '<div class="bay"><div class="turntable"><canvas id="preview" width="366" height="192" aria-label="Rotate jet preview"></canvas><small>'+j.name+' // '+j.id+'</small><b>'+j.weapon+'</b></div><div class="specs"><h3>'+mains[kit[0]][1]+'  /  '+subs[kit[1]][1]+' ×'+j.rack+'  /  '+gear[kit[2]][1]+'</h3><p>'+j.desc+'</p>'+
 bars.map(([name,value,frac])=>'<div><span>'+name+'</span><i><u style="width:'+round(frac*100)+'%"></u></i><em>'+value+'</em></div>').join('')+'</div></div>'+
 (free?'<div class="eyebrow">Livery &nbsp; / &nbsp; '+j.name+'</div>'+picker('skin',paintFor(i)?-1:s,skins)+paintRows(i,0):
 '<div class="eyebrow">'+(costs[i]-settings.career).toLocaleString('en-US')+' points to unlock &nbsp; // &nbsp; '+presets[settings.jet].name+' equipped</div>')+
 progressBlock(free?undefined:i)+
 (free?actions(btn('Endless run','start',true),btn('Kit details','loadout'),btn('Back','back')):actions(btn('Return to '+presets[settings.jet].name,'equipped',true),btn('Back','back'))))
 let el=$('preview')
 spinDrag=false
 el.onpointerdown=e=>{spinDrag=true;el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(spinDrag)previewAngle+=e.movementX*.015}
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>{spinDrag=false}
 drawHangar(performance.now(),true)
}
function steeringNote(){
 const x=touch?'Left and right':padActive?axisName(0):keyPair('KeyA','KeyD')
 const pitch=touch?'Up and down':padActive?axisName(1):keyPair('KeyW','KeyS')
 const yaw=touch?'Yaw buttons':padActive?axisName(2):keyPair('KeyZ','KeyX')
 return settings.manualSteer?
  '<b>'+x+'</b> rolls the jet. Use <b>'+pitch+'</b> to pitch through a bank. Full loops and inverted flight. Use <b>'+yaw+'</b> for yaw.':
  '<b>'+x+'</b> banks and turns. Use <b>'+pitch+'</b> to climb or dive. The camera stays near level. You control the flight path through every turn and climb.'
}
function driftNote(){
 const press=inputHint('Space','Drift')
 return 'Hold <b>'+press+'</b> and steer sideways. The dashed line marks your path. Holding at least 5° builds fuel and exit power. With stock gear, a 5° slide fills the bar in '+T.driftSlow+' s, an 80° slide in '+T.driftFast+' s. Each drift earns up to '+T.driftCap+'% fuel.'+(T.sling?' After '+T.apexHold+' s at an angle in a race or '+T.driftHold+' s in an arena, let go of <b>'+press+'</b> to launch. A fuller bar gives a stronger, longer burst, even with a full tank.':'')
}
let captureSlot=null,bindTab=0,bindTimer=0,bindFrom=''
// Tabs: 0 keyboard and mouse, 1 controller for P1 and solo, 2 controller for P2.
const bindPlayer=()=>max(0,bindTab-1)
function controlPanel(msg='',focus=''){
 clearTimeout(bindTimer);captureSlot=null
 const pad=bindTab>0,player=bindPlayer(),prof=padProfile(player)
 const row=(label,items)=>'<div class="controlLine"><span>'+label+'</span>'+items.join('')+'</div>'
 const slot=(id,text,title)=>'<button class="slot" data-act="'+id+'" aria-label="'+title+'">'+text+'</button>'
 const lines=flightActions.map(([id,name],i)=>{
  if(pad&&flightActions[i][4]==null)return ''
  return row(name,(pad?[2]:[0,1]).map(c=>{
   let k=pad?prof.binds[i]:settings.binds[c][i],btn=pad?padName(k):keyName(k)
   return slot('bind-'+i+'-'+c,btn,name+' · '+(pad?'P'+(player+1)+' pad':c?'Alternate':'Primary')+' · '+(k===''||k==null?'None':btn))
  }))
 }).filter(Boolean)
 if(pad)axisActions.forEach((name,i)=>lines.push(row(name,[
  slot('bindAxis'+i,axisNames[abs(prof.axes[i])-1],name+' axis · '+axisNames[abs(prof.axes[i])-1]),
  slot('bindFlip'+i,prof.axes[i]<0?'Inverted':'Normal',name+' direction · '+(prof.axes[i]<0?'Inverted':'Normal'))
 ])))
 const half=Math.ceil(lines.length/2)
 const follows=padFollows(player)
 const note=msg||(follows?'P'+(player+1)+' follows P1 until you change something':pad?'P'+(player+1)+' layout · saved on this device':'Saved on this device')
 panel('bindings',bindFrom==='lobby'?'Local multiplayer   /   Inputs':'Flight deck   /   Inputs','Controls',
  '<div class="bindTop"><div class="toggles">'+['Keys + mouse','Pad P1','Pad P2','Pad P3','Pad P4'].map((name,i)=>'<button class="switch '+(i===bindTab?'on':'')+'" data-act="bindTab'+i+'" aria-pressed="'+(i===bindTab)+'">'+name+'</button>').join('')+'</div><span role="status">'+note+'</span></div>'+
  '<div class="bindGrid"><div>'+lines.slice(0,half).join('')+'</div><div>'+lines.slice(half).join('')+'</div></div>'+
  '<p class="devhelp">'+(pad?'Select a button to rebind it, or press Y on it to set it to None. Select an axis to swap sticks or reverse its direction. A and B still select and go back in menus. '+(player?'P'+(player+1)+' uses this layout in Wingman and Dogfight.':'P1 uses this layout in Wingman and Dogfight, and in solo runs.'):'Select either slot, then press a key or mouse button. Delete sets the selected slot to None. Occupied inputs swap. Esc always pauses and the wheel changes throttle. In local multiplayer, whichever pilot joins with the keyboard uses these keys.')+'</p>'+
  actions(btn('Done','back',true),btn('Restore defaults','bindReset'),pad?btn('Test controllers','bindTest'):'',player&&!follows?btn('Match P1','bindMatch'):''))
 if(focus){
  let el=$('panel').querySelector('[data-act="'+focus+'"]')
  if(el){if(padActive)padFocus(el);else el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
 }
}
// undefined cancels; '' (keys) and null (pad) set the slot to None.
function finishCapture(value,from=''){
 const slot=captureSlot
 if(!slot)return
 const msg=value===undefined?'Cancelled':assignControl(slot.i,slot.col,value,slot.player)
 controlPanel(msg+(from&&value!=null?'  /  '+padName(value)+' on '+from:''),slot.id)
}
// Set a slot to None straight from the controls list.
function clearSlot(id){
 const [,i,col]=id.split('-').map(Number)
 if(!Number.isInteger(i)||!Number.isInteger(col))return
 captureSlot={i,col,id,player:col===2?bindPlayer():0}
 finishCapture(col===2?null:'')
}
// Which controller a pad capture listens to. From a lobby seat, that pilot's
// own controller. From P1's page, the controller that opened the prompt.
// Otherwise the first controller pressed, which then holds the prompt. Only
// one controller ever counts, so a second controller, or Steam's virtual
// copy of the same one read with another layout, cannot slip a press in.
function captureDevice(player){
 const seat=lobbyState.seats[player]
 if(bindFrom==='lobby'&&seat&&seat.dev!=null&&seat.dev!==KB)return {seat:player}
 if(player||!padActive)return null
 let r=Pads.byIndex(padSlot)
 if(Pads.isShadow(r))r=Pads.byIndex(r.shadow)
 return r?{index:r.index}:null
}
const captureSource=c=>c.seat!=null?seatPad(lobbyState.seats,c.seat)||null:Pads.byIndex(c.index)
function captureName(c){
 if(!c)return 'any controller'
 const d=captureSource(c)
 return d?(d.name||'controller')+' (#'+d.index+')':'a disconnected controller'
}
// Called every frame while a pad capture is open.
function capturePoll(){
 const slot=captureSlot
 if(!slot||slot.col!==2)return
 slot.prev??={}
 const sources=slot.dev?[captureSource(slot.dev)].filter(Boolean):Pads.list.filter(r=>!Pads.isShadow(r))
 for(const d of sources){
  const key=d.members?'deck':d.index,prev=slot.prev[key]
  slot.prev[key]=d.b.slice()
  if(!prev)continue
  const hits=d.b.map((v,k)=>v&&!prev[k]&&k!==16&&k<32?k:-1).filter(k=>k>=0)
  if(!hits.length)continue
  if(hits.length>1){const g=$('grab');if(g)g.textContent='Press one button at a time ('+hits.map(padName).join(' + ')+')';continue}
  finishCapture(hits[0],(d.name||'controller')+' #'+d.index)
  return
 }
}
// Live view of every controller: what the browser sends and how the game
// reads it, with a layout override per controller model for pads read wrong.
const kindNames={auto:'Auto',standard:'Browser',xpad:'Xbox (Linux)',evdev:'Linux',gapped:'Linux 15 / 8BitDo',dinput:'D-input',deck:'Steam Deck',generic:'Generic',hat:'D-input / hat'}
let testSig=''
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
function padTest(focus=''){
 testSig=''
 panel('padTest',(bindFrom==='lobby'?'Local multiplayer':'Flight deck')+'   /   Inputs','Controller test',
  (padRec&&!padRec.done?'<div id="recPrompt" class="recPrompt" role="status"></div><p class="devhelp">Recording every controller. Press each button it asks for on the one controller that misbehaves. A step with no press moves on after 9 seconds. Menus ignore the controllers until you stop.</p>'+actions(btn('Skip step','bindRecSkip'),btn('Stop','bindRecStop',true)):
   padRec?.done?'<p class="devhelp">Report ready. Copy it into the chat, save it to Downloads, or open it as a GitHub issue I can read.</p><textarea id="recText" class="recText" readonly></textarea><p id="recNote" role="status"></p>'+actions(btn('Copy report','bindRecCopy',true),btn('Save file','bindRecSave'),btn('Open GitHub issue','bindRecIssue'),btn('New recording','bindRecord')):
   '<p class="devhelp">Press buttons to see how each controller reads. The game binds the names on the Reads as line. If a controller reads wrong, for example a trigger shows as View, pick another layout for it. The choice is kept for that controller model on this device. Record a report walks through every button and writes down what each device sends, to share for a fix.</p>')+
  '<div id="padTestList" class="padTest"></div>'+actions(btn('Done','back',!padRec),padRec?'':btn('Record a report','bindRecord')))
 if(padRec?.done)$('recText').value=reportText()
 padTestTick(focus||'-')
}
function padTestTick(focus=''){
 const box=sub==='padTest'&&$('padTestList')
 if(!box)return
 const list=Pads.list,sig=list.map(r=>r.index+r.id+r.kind+(Pads.forced(r.id)||'')+r.shadow+'~'+r.via).join('|')
 if(sig!==testSig||focus){
  const keep=focus&&focus!=='-'?focus:document.activeElement?.dataset?.act
  testSig=sig
  box.innerHTML=list.length?list.map(r=>{
   const force=Pads.forced(r.id)||'auto',flags=[r.virtual?'Steam virtual pad':'',r.deckRaw?'Deck controls':'',Pads.isShadow(r)?'Steam copy of #'+r.shadow:'',r.via!=null?'read through Steam copy #'+r.via:''].filter(Boolean)
   return '<div class="padCard"><div><b>#'+r.index+'  '+esc(r.name)+'</b><small>'+esc(r.id.slice(0,64))+'</small><small>Browser mapping: '+(r.mapping||'none')+'  /  Read as: '+(kindNames[r.kind]||r.kind)+(flags.length?'  /  '+flags.join(', '):'')+'</small></div>'+
    '<div class="padLive" data-live="'+r.index+'"></div>'+
    '<div class="toggles" role="group" aria-label="Layout for #'+r.index+'">'+Pads.KINDS.map(k=>'<button class="switch '+(k===force?'on':'')+'" aria-pressed="'+(k===force)+'" data-act="bindKind-'+r.index+'-'+k+'">'+kindNames[k]+'</button>').join('')+'</div></div>'
  }).join(''):'<p>No controllers found. Press a button on one to wake it.</p>'
  const el=keep&&box.parentNode.querySelector('[data-act="'+keep+'"]')
  if(el){if(padActive)padFocus(el);else el.focus({preventScroll:true})}
 }
 for(const r of list){
  const el=box.querySelector('[data-live="'+r.index+'"]')
  if(!el)continue
  const raw=r.raw,held=r.b.map((v,i)=>v?(i===16?'Guide':padName(i)):'').filter(Boolean)
  const rawB=raw?Array.from(raw.buttons).map((b,i)=>b.pressed||b.value>.35?i:-1).filter(i=>i>=0):[]
  const text='Reads as: '+(held.join(' ')||'nothing held')+'\nRaw buttons: '+(rawB.join(' ')||'none')+'\nRaw axes: '+(raw?Array.from(raw.axes,v=>(v>=0?' ':'')+v.toFixed(2)).join(' '):'')
  if(el.textContent!==text)el.textContent=text
 }
}
// Controller report: a guided recording of what every connected device
// sends while one button at a time is pressed, and what the game reads from
// it. The text can be copied, saved, or opened as a GitHub issue to share.
const reportSteps=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-up','D-down','D-left','D-right','Left stick right','Left stick down','Right stick right','Right stick down']
let padRec=null
function rawPads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected)}catch{return []}}
const rawSnap=p=>({b:Array.from(p.buttons,b=>!!(b.pressed||b.value>.35)),a:Array.from(p.axes,v=>Number.isFinite(v)?v:0)})
function startReport(){
 const now=performance.now(),devices=rawPads().map(p=>({index:p.index,id:p.id,mapping:p.mapping,buttons:p.buttons.length,axes:p.axes.length,rest:Array.from(p.axes,v=>+(+v||0).toFixed(2))}))
 padRec={step:0,start:now,stepAt:now,quietAt:0,seen:false,devices,base:{},prev:{},events:[],
  steps:reportSteps.map(name=>({name,raw:new Set(),read:new Set()}))}
 // Buttons already down when recording starts are listed, then ignored
 // until released, so a stuck one cannot hold a step open.
 padRec.stuck={}
 for(const p of rawPads()){const s=rawSnap(p);padRec.base[p.index]=s.a;padRec.prev[p.index]=s;padRec.stuck[p.index]=s.b.slice()
  const d=padRec.devices.find(d=>d.index===p.index);if(d)d.held=s.b.map((v,i)=>v?i:-1).filter(i=>i>=0)}
 padTest('bindRecStop')
}
function reportTick(now){
 const R=padRec
 if(!R||R.done)return
 const step=R.steps[R.step]
 let active=false
 const note=(idx,tag)=>{
  step.raw.add('#'+idx+' '+tag)
  if(R.events.length<600)R.events.push([round(now-R.start),idx,tag])
 }
 for(const p of rawPads()){
  const s=rawSnap(p),prev=R.prev[p.index]||{b:[],a:[]},base=R.base[p.index]||(R.base[p.index]=s.a.slice())
  if(!R.devices.some(d=>d.index===p.index&&d.id===p.id))R.devices.push({index:p.index,id:p.id,mapping:p.mapping,buttons:p.buttons.length,axes:p.axes.length,rest:s.a.map(v=>+v.toFixed(2)),late:true})
  const stuck=R.stuck[p.index]||(R.stuck[p.index]=[])
  s.b.forEach((v,i)=>{if(!v)stuck[i]=false;else if(!stuck[i]){active=true;if(!prev.b[i])note(p.index,'b'+i)}})
  s.a.forEach((v,i)=>{
   const off=v-(base[i]||0),was=(prev.a[i]??base[i])-(base[i]||0)
   if(abs(off)>.5){active=true;if(abs(was)<=.5)note(p.index,'a'+i+(off>0?'+':'-'))}
  })
  R.prev[p.index]=s
  const rec=Pads.byIndex(p.index)
  if(rec)rec.b.forEach((v,i)=>{if(v)step.read.add('#'+p.index+' '+(i===16?'Guide':padName(i)))})
  if(rec)rec.axes.forEach((v,i)=>{if(abs(v)>.5)step.read.add('#'+p.index+' '+axisNames[i]+(v>0?'+':'-'))})
 }
 if(active){R.seen=true;R.quietAt=now}
 const idle=R.seen?now-R.quietAt>380:now-R.stepAt>9000
 if(!idle&&now-R.stepAt>12000)step.raw.add('(step timed out with input held)')
 if(idle||now-R.stepAt>12000)nextReportStep(now)
 const el=$('recPrompt')
 if(el){
  const text=R.done?'':'Step '+(R.step+1)+' of '+R.steps.length+':  press '+R.steps[R.step].name+'  on ONE controller, then let go'
  if(el.textContent!==text)el.textContent=text
 }
}
function nextReportStep(now){
 const R=padRec
 R.step++;R.seen=false;R.stepAt=now
 if(R.step>=R.steps.length){R.done=true;padTest('bindRecCopy')}
}
// Presses that land on two devices within 60 ms: a controller and Steam's
// copy of it, which the game should treat as one controller.
function reportPairs(R){
 const presses=R.events.filter(e=>e[2][0]==='b'||e[2].length>2)
 const pairs=new Map()
 for(const a of presses)for(const b of presses){
  if(b[1]<=a[1]||abs(a[0]-b[0])>=60)continue
  const k='#'+a[1]+' + #'+b[1];pairs.set(k,(pairs.get(k)||0)+1)
 }
 const count=i=>presses.filter(e=>e[1]===i).length
 return [...pairs].map(([k,n])=>{const [x,y]=k.match(/\d+/g).map(Number);return k+': '+n+' together ('+count(x)+' and '+count(y)+' presses)'})
}
function reportText(){
 const R=padRec
 const version=document.querySelector('meta[name="afterburn-version"]')?.content||'?'
 const lines=['Afterburn v'+version+' controller report  '+new Date().toISOString(),'Browser: '+navigator.userAgent,'','Devices:']
 for(const d of R.devices){
  const rec=Pads.byIndex(d.index)
  lines.push(' #'+d.index+'  '+d.id,'     mapping='+(d.mapping||'none')+'  buttons='+d.buttons+'  axes='+d.axes+'  read as='+(rec?rec.kind:'skipped')+(rec?.virtual?'  steam-virtual':'')+(rec?.deckRaw?'  deck-raw':'')+(Pads.isShadow(rec)?'  copy-of-#'+rec.shadow+'('+rec.linkBy+')':'')+(rec?.via!=null?'  read-via-#'+rec.via:'')+(Pads.deckMember(rec)?'  deck-member':'')+(d.late?'  joined-late':''),'     resting axes: '+d.rest.join(' ')+(d.held?.length?'   held at start: b'+d.held.join(' b'):''))
 }
 lines.push('','Steps (raw input per device  /  what the game read):')
 for(const s of R.steps)lines.push(' '+s.name+':  '+([...s.raw].join(', ')||'nothing')+'   /   '+([...s.read].join(', ')||'nothing'))
 const pairs=reportPairs(R)
 lines.push('','Same-moment presses on two devices:',...(pairs.length?pairs.map(p=>' '+p):[' none']))
 lines.push('','Layout overrides: '+JSON.stringify(settings.padLayouts||{}),'Lobby seats: '+JSON.stringify(lobbyState.seats.map(x=>x.dev)))
 return lines.join('\n')
}
function reportAction(id){
 if(id==='bindRecord'){startReport();return}
 if(id==='bindRecSkip'){if(padRec&&!padRec.done)nextReportStep(performance.now());return}
 if(id==='bindRecStop'){padRec=null;padTest('bindRecord');return}
 const text=reportText()
 if(id==='bindRecCopy'){
  navigator.clipboard?.writeText(text).then(()=>tellReport('Copied. Paste it into the chat.'),()=>{const t=$('recText');t?.select();tellReport('Select all and copy the text below.')})
 }
 if(id==='bindRecSave'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}))
  a.download='afterburn-controllers-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.txt';document.body.appendChild(a);a.click();a.remove()
  tellReport('Saved to Downloads as '+a.download)
 }
 if(id==='bindRecIssue'){
  const repo=document.querySelector('meta[name="afterburn-repo"]')?.content||'timmy529/afterburn'
  // Long prefilled links get refused, so trim the text to fit about 7 KB.
  let n=text.length,body=''
  do{body=encodeURIComponent('```\n'+text.slice(0,n)+(n<text.length?'\n[cut, use Save file for the rest]':'')+'\n```');n=floor(n*.85)}while(body.length>7000&&n>200)
  window.open('https://github.com/'+repo+'/issues/new?title='+encodeURIComponent('Controller report')+'&body='+body,'_blank')
  tellReport('Opened GitHub. Sign in if asked, then select Create.')
 }
}
function tellReport(t){const el=$('recNote');if(el)el.textContent=t}
// Opened from a lobby seat: that pilot's controller page, or the keyboard page.
function seatBindings(k){
 const seat=lobbyState.seats[k]
 bindFrom='lobby';bindTab=seat.dev===KB?0:k+1;sfx('select')
 controlPanel('',bindTab?'bind-'+flightActions.findIndex(a=>a[4]!=null)+'-2':'bind-0-0')
}
function configure(id){
 if(id==='bindings'){bindFrom='';bindTab=+padActive;controlPanel();return}
 if(id.startsWith('bindTab')){bindTab=Number(id.slice(-1));controlPanel('',id);return}
 if(id==='bindReset'){
  panel('bindConfirm','Controls','Restore defaults?','<p>Restore the original '+(bindTab?'controller buttons and axes for P'+bindTab:'keyboard and mouse bindings')+' on this device.</p>'+actions(btn('Cancel','back',true),btn('Restore','bindRestore')),true)
  return
 }
 if(id==='bindRestore'){
  if(bindTab>=2)settings.padSeats[bindTab-1]={binds:defaultsFor(2),axes:[1,2,3,4]}
  else if(bindTab){settings.binds[2]=defaultsFor(2);settings.axes=[1,2,3,4]}
  else{settings.binds[0]=defaultsFor(0);settings.binds[1]=defaultsFor(1)}
  save();controlPanel('Defaults restored');return
 }
 if(id==='bindMatch'){settings.padSeats[bindPlayer()]=null;save();controlPanel('P'+bindTab+' now matches P1','bindTab'+bindTab);return}
 if(id==='bindClear'){finishCapture(captureSlot?.col===2?null:'');return}
 if(id==='bindTest'){padRec=null;padTest();return}
 if(id.startsWith('bindRec')){reportAction(id);return}
 if(id.startsWith('bindKind-')){
  const [,ix,kind]=id.split('-'),r=Pads.byIndex(Number(ix))
  if(r){
   settings.padLayouts??={}
   if(kind==='auto')delete settings.padLayouts[r.id];else settings.padLayouts[r.id]=kind
   save();Pads.reset();Pads.poll(performance.now()+.001)
  }
  padTest(id);return
 }
 if(/^bind(Axis|Flip)/.test(id)){
  const i=+id.slice(-1),axes=ownPad(bindPlayer()).axes
  if(id.startsWith('bindFlip'))axes[i]*=-1
  else{
   const next=abs(axes[i])%4+1,j=axes.findIndex(x=>abs(x)===next)
   axes[j]=Math.sign(axes[j])*abs(axes[i]);axes[i]=Math.sign(axes[i])*next
  }
  save();controlPanel('Axes saved',id);return
 }
 let [,i,col]=id.split('-');i=Number(i);col=Number(col)
 const player=col===2?bindPlayer():0,dev=col===2?captureDevice(player):null
 captureSlot={i,col,id,player,dev}
 panel('capture',col===2?'Gamepad P'+(player+1):'Keyboard + mouse',flightActions[i][1],
  '<div id="grab" role="status">'+(col===2?'Press a button on '+captureName(dev):'Press a key or click here with a mouse button')+'</div><p class="devhelp">'+(col===2?'Only '+captureName(dev)+' is listened to. ':'')+'Press Esc to cancel. Reusing an input swaps the two actions, or moves it here if this slot is None. This prompt closes after 12 seconds.</p>'+
  actions(btn('Cancel','back',true),btn('Set to None','bindClear')),true)
 bindTimer=setTimeout(()=>finishCapture(),12000)
}
window.addEventListener('pointerdown',e=>{
 if(sub!=='capture'||captureSlot?.col===2||e.pointerType!=='mouse'||e.target.closest('[data-act]')||e.button>4)return
 e.preventDefault();e.stopPropagation()
 finishCapture('Mouse'+e.button)
},true)
window.addEventListener('contextmenu',e=>{if(sub==='capture'||sub==='bindings')e.preventDefault()})
function optionsPage(){
 const toggle=(name,key,a='Off',b='On')=>'<div class="option"><strong>'+name+'</strong><div class="toggles" role="group" aria-label="'+name+'">'+[a,b].map((t,i)=>'<button aria-pressed="'+(+settings[key]===i)+'" class="switch '+(+settings[key]===i?'on':'')+'" data-act="set-'+key+'-'+i+'">'+t+'</button>').join('')+'</div></div>'
 const slider=(name,k)=>'<label class="option"><strong>'+name+'</strong><input aria-label="'+name+'" type="range" step="1" min="0" max="100" data-prop="'+k+'" value="'+round(settings[k]*100)+'"><small>'+round(settings[k]*100)+'%</small></label>'
 panel('settings','Flight deck','Settings',
  '<div class="option"><strong>Flight controls</strong>'+btn('Edit controls','bindings')+'</div>'+
  toggle('Steering mode','manualSteer','Easy','Manual')+'<p class="flight-note">'+steeringNote()+'</p>'+
  '<p class="flight-note"><b>Drift</b> · '+driftNote()+'</p>'+
  '<p class="flight-note">Start each stage with full hull and three equipment uses. Bomb red crosses to restore 35% of max hull. Bomb violet pads for more. MAX pauses site and escape timers while you maintain it.</p>'+
  toggle('Primary heat','gunHeat')+'<p class="flight-note">Fire in bursts. A hot gun vents for 1.2s. Combat Roll clears heat instantly. The F-106 beam uses its own timer.</p>'+
  toggle('CRT filter','crt')+'<p class="flight-note">Scanlines, RGB phosphors and darker corners. No flicker.</p>'+
  toggle('Impact flashes','flash')+toggle('Hit-stop','hitStop')+toggle('Screen shake','shake')+
  '<div class="option themes"><strong>Primary</strong>'+picker('theme',settings.theme,themes.map(([name,c])=>[name,c]))+'</div>'+
  '<div class="option themes"><strong>Secondary</strong>'+picker('accent',settings.accent,themes.map(([name,,c])=>[name,c]))+'</div>'+
  '<div class="option themes"><strong>Highlights</strong>'+picker('highlight',settings.highlight,[['White',0xffffff],['Black',0x000000]])+'</div>'+
  '<p class="palette-note">'+(settings.theme===1&&settings.accent===0?'Liberty · ':'')+'Secondary colors turns, fuel and incoming missiles. Supply colors stay fixed. Purple + Orange restores the original two-tone afterburners.</p>'+
  '<div class="option radioSet"><strong>Flight music</strong>'+picker('station',settings.station,channelNames.map(n=>[n]))+'</div><p class="palette-note">'+(settings.station===3?'All six Musinova tracks play once before reshuffling.':'Musinova · '+channelNames[settings.station])+ ' &nbsp; / &nbsp; Boss · Celestial Butterfly by u_199xuihodk &nbsp; / &nbsp; Menu · Final Message by Eberthfern'+'</p>'+slider('Music','music')+slider('Effects','fx')+toggle('HUD detail','fullHUD','Focus','Full')+toggle('Reticle cues','centerCues')+toggle('Health vignette','vignette')+toggle('Enemy directions','contacts')+toggle('Artificial horizon','horizon')+toggle('Closing motion','ring')+toggle('Retro shader','retro')+(!pointerTouch&&!matchMedia('(pointer:coarse)').matches?toggle('Touch controls','touch'):'')+releasePanel()+actions(btn('Done','back',true),btn('Dev tuning','dev'),document.fullscreenEnabled&&!deckMode?btn('Fullscreen','full'):'',btn(Radio.playing?'Mute music':'Play music','mute'),deckMode?'':btn('Export game','export'),deckMode?'':btn('Flight log · JSON','exportLog'),mode==='home'?btn('Reset career','careerReset'):'')+(deckMode?'':'<p id="exportInfo" style="margin-top:16px">Export a standalone HTML copy with all arenas, jets and music. Career progress and settings stay on this device.</p>'),true)
}
function gradeReport(g){return scoreReport(g)}
function gradeHistory(){
 return '<div class="eyebrow resultsLabel">Stage grades</div><div class="gradeHistory">'+
  run.grades.map((rank,i)=>'<span>'+pad(i+1)+'<b class="'+(rank==='F'?'lost':'')+'">'+rank+'</b></span>').join('')+'</div>'
}
let selectedMod=0,viewStats=0
function pitStop(){
 mode='draft';draft=drawChoices();Radio.preload(trackFor(G.goNext))
 selectedMod=0;showResults()
}
function showResults(){
 const g=G
 panel('results',routeTitle(g)+'  /  '+timeStr(g.result.time),'Stage '+pad(run.stage)+' results',
 gradeReport(g)+progressBlock()+stats(['Hull',run.hp+' / '+run.maxHp],['Next hull',run.maxHp+' / '+run.maxHp],['Kills',g.kills],['Parries',g.parries])+
 actions(btn('Compare upgrades','compare',true)),false,false)
 if(!padActive)$('panel').querySelector('[data-act="compare"]').focus({preventScroll:true})
}
// Whether the next flight is an arena: a boss stage, or a Dogfight round.
const nextIsArena=()=>G.goNext?G.goNext.bossId>=0:!!mp?.arena
function projected(u){
 const r={...run,jet:{...run.jet},mods:{...run.mods},charges:3,hp:run.maxHp}
 if(u){
  u[5](r);r.mods[u[3]]=(r.mods[u[3]]||0)+1

 }
 return r
}
function readouts(r){
 const j=r.jet,m=r.mods,g=mains[r.primary],s=subs[r.secondary],k=r.gear,l=r.tier
 const arena=nextIsArena()
 const cruise=r.base*T.pace*(arena?.84:T.racePace)*(1+min(T.top,run.stage*T.growth)*.004)
 const lock=T.lock*Math.pow(.75,m.target||0)/.4,profile=rackProfiles[r.secondary]
 const mult=(key,base)=>Math.pow(base,m[key]||0),pct=x=>round(x*100)+'%',sec=x=>x.toFixed(2)+'s'
 const gun=g[4]*r.power,fire=.79*(r.primary===0?g[3]*.9:r.primary===3?(g[3]+.098)/3:g[3])/r.rate
 const missile=s[4]*r.power,fuel=r.maxFuel/(T.cost*r.cost)
 const gearStats={'Active time':sec(gearDuration(k,l)),...[
  {'Blasts / sec':10,'Blast radius':l>=2?'240 m':'160 m','Reach':l>=2?'950 m':'680 m','Return fire':l>=3?'On':'Off'},
  {'Ammo cost':0,'Cycle time':sec(s[5]*mult('rack',.88)*(l>=2?.6:1)),'Volley':l>=3?2:1},
  {'Hull damage':0,'Impact loss':l>=2?'None':'Speed','Damage to fuel':l>=3?'1:1':'Off'},
  {'Fuel cost':0,'Top boost':l>=2?'+12%':'Stock','Boost turn':l>=3?'100%':pct(T.burnTurn)},
  {'New launches':'Off','Jam radius':l>=2?'1050 m':'650 m','Jam damage':l>=3?'+50%':'Stock'},
  {'Charge':'0.4s','Beam lock':l?'Instant':sec(gunTimes[r.primary]*lock),'Linked targets':l>=2?3:1,'DPS per beam':round(beamPower(r)*r.power)}
 ][k]}
 return [
  {'Hull':r.hp+' / '+r.maxHp,'Impact resist':pct(1-r.armor),'Gun resist':pct(1-mult('skin',.78)),'Repair per kill':r.vamp,'Repair pad':'+'+round(r.maxHp*.35),
  'Cruise km/h':round(cruise*3.6),'Boost km/h':round(cruise*3.6*j.boost/j.speed*T.burn*(arena?1:T.raceTop/T.racePace)),
  'Fuel tank':r.maxFuel,'Full burn':sec(fuel),'Burn per sec':(T.cost*r.cost).toFixed(1),'Firepower':pct(r.power),
  'Emergency repair':pct(reserveFraction(m.reserve)),'Last stand':m.last?'Once':'Off','Nanoforge':m.regen?'1 HP/s':'Off'},
  {'Handling':j.handling,'Agility':j.agility,'Turn rate':round(r.hand*j.agility/83*T.turn*(arena?1:1.21)*180/PI)+'°/s','Drift charge':pct(r.charge),
  'Drift burst':sec(T.sling*(r.sling?1.8:1)*(j.i===5?1.4:1)),'Impulse':pct(T.slingKick*.01*(m.pressure?1.15:1)),
  'Roll delay':sec(T.rollCD*r.rollDelay),'Roll vent':m.roll?'Full':'Off','Flip delay':sec(T.flipCD*mult('flip',.8)),
  'Parry hit':sec(T.success*mult('spin',.84)),'Parry miss':sec(T.miss*mult('spin',.84)),
  'Parry window':sec(parryWindow()),'Style hold':sec(T.hold+.8*(m.encore||0))},
  {'Hit damage':gun.toFixed(1),'Drift hit':(gun*(m.crossfire?1.35:1)).toFixed(1),'Shots / sec':(1/fire).toFixed(2),'Peak DPS':round(gun*(r.primary===1?T.scatter:1)/fire),
   'Gun lock':sec(gunTimes[r.primary]*lock),'Range':g[5]+'m','Shot count':r.primary===1?T.scatter:r.primary===3?3:1,'Heat limit':settings.gunHeat?'~4s':'Off'},
  {'Ammo':G.ammo+' / '+r.rack,'Defense refill':'+'+min(r.rack,restockCount(r.secondary,r.rack)+(m.salvage||0)),
   'Air hit':(missile*(r.secondary===1?1.43:1)).toFixed(1),'Ground hit':missile.toFixed(1),
   'Air lock':sec(profile[2]*lock),'Ground lock':sec(profile[1]*lock),'Range':round(T.range*profile[3]*mult('reach',1.15))+'m',
   'Free links':m.payload||0,...(r.secondary===0?{'Max streak hit':(missile*1.75).toFixed(1)}:{}),'Delay':sec(s[5]*mult('rack',.88)),'Volley':r.secondary===2?T.micro:1,'Reflect':round(T.returnHit*(1+.35*(m.reflect||0))*r.power)},
  {'Charges':r.charges+' / '+r.capacity,'Tier':l+' / '+pathsGear[k].length,'Cooldown':sec(max(gearDuration(k,l),gear[k][3]*r.cool)),
   'Gear refill':'+'+(2+(m.supply||0)),'Bomb reload':sec(T.bombDelay*mult('reload',.88)),'Time per kill':m.reset?'+0.5s':'Off',...gearStats},
  Object.fromEntries(['reclaim','drafting','razor','rebound','kick','crossfire','last','regen','reset'].map(k=>[Upgrades.find(u=>u[3]===k)[0],m[k]?'On':'Off']))
 ]
}
function fitPreview(index,tab){
 const u=draft[index]
 if(!u||!$('fitData'))return
 selectedMod=index
 const before=readouts(projected()),after=readouts(projected(u))
 const changed=i=>Object.keys(before[i]).some(key=>before[i][key]!==after[i][key])
 viewStats=tab??max(0,before.findIndex((_,i)=>changed(i)))
 const cards=$('panel').querySelectorAll('[data-fit]')
 cards.forEach((el,i)=>{el.classList.toggle('picked',index===i);el.setAttribute('aria-pressed',index===i)})
 const bar=$('panel').querySelectorAll('[data-stat]')
 bar.forEach((el,i)=>{el.classList.toggle('on',viewStats===i);el.classList.toggle('delta',changed(i));el.setAttribute('aria-pressed',viewStats===i)})
 const values=before[viewStats],preview=after[viewStats]
 const label=[nextIsArena()?'Next arena':'Next race','Flight controls',itemName(0,run.primary,true),itemName(1,run.secondary,true),equipmentName(),'Unlocked abilities'][viewStats]
 $('fitData').innerHTML='<div class="fitTitle">'+label+' &nbsp; / &nbsp; Current → Preview</div><div class="numbers">'+Object.entries(values).map(([k,v])=>'<div><span>'+k+'</span><b>'+v+(v!==preview[k]?'<em> → '+preview[k]+'</em>':'')+'</b></div>').join('')+'</div>'
 $('commitMod').textContent='Install '+u[0]
}
// The upgrade bay. Solo runs open it between stages; local multiplayer opens
// the same bay for each pilot who drafts, with Skip in place of Results.
function showDraft(local=null){
 const j=run.jet
 inspected=j.i
 const choices=draft
 const cards=choices.map(([name,type,info,k,cap],i)=>'<button data-act="pick'+i+'" data-fit="'+i+'" class="card"><span class="tag">'+(i+1)+' / '+type+(k==='kit'?'':' · '+((run.mods[k]||0)+1)+' / '+(cap===Infinity?'∞':k==='utility'?kitLimit(run):cap))+'</span><h3>'+name+'</h3><p>'+info+'</p></button>').join('')
 panel(local?'localPick':'draft',local?local.eyebrow:'Stage '+pad(run.stage+1)+'  /  '+(G.boss?'Route choice':routeTitle(G.goNext)),local?local.title:'Upgrade bay',
 '<div class="fitBox"><div class="turntable"><canvas id="preview" width="366" height="192" aria-label="Equipped fighter"></canvas><small>'+j.name+' / '+j.id+'</small><b>'+flightSkin(j.i)[0]+'</b></div><div class="fitRight"><div class="toggles">'+['Jet','Flight','Primary','Secondary','Gear','Skills'].map((t,i)=>'<button class="switch" data-stat="'+i+'" data-act="stat'+i+'">'+t+'</button>').join('')+'</div><div id="fitData" aria-live="polite"></div></div></div>'+
 '<div class="grid fitCards">'+cards+'</div><div class="actions"><button id="commitMod" class="btn main" data-act="install">Install</button>'+(local?btn('Skip','lpPick9'):btn('Results','back')+btn('Inventory','inventory'))+'</div>',false,false)
 for(const el of $('panel').querySelectorAll('[data-fit]')){
  el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!padActive)fitPreview(+el.dataset.fit)}
  el.onfocus=()=>fitPreview(+el.dataset.fit)
 }
 const pick=$('panel').querySelector('[data-fit="'+selectedMod+'"]')
 fitPreview(selectedMod);drawHangar(performance.now(),true)
 if(padActive)padFocus(pick);else pick.focus({preventScroll:true})
}
function gameOver(){
 mode='over';panel('over','Stage '+pad(run.stage)+'  /  '+G.reason,'Run over',stats(['Score',scoreText(run.score)],['Best',scoreText(settings.best)],['Stage',pad(run.stage)])+stats(['Bosses',run.bosses],['Hostiles',run.kills],['Parries',run.parries])+gradeHistory()+'<p>Best style &nbsp; '+styleRanks[run.peakStyle]+' &nbsp; · &nbsp; Longest chain &nbsp; '+run.longest+'</p>'+progressBlock()+actions(btn('Retry','start',true),btn('Hangar','fleet'),btn('Main menu','home')),true,false)
}
let exportURL,preparing=false
async function exportGame(){
 const info=$('exportInfo')
 if(preparing||!info)return
 preparing=true
 info.textContent='Packing the game and soundtrack…'
 try{
  if(!exportURL){
   if(window.OFFLINE_EDITION)exportURL=location.href
   else{
    const pieces=await Promise.all([0,1,2,3,4].map(async i=>{
     let r=await fetch('cartridge-'+i+'.bin')
     if(!r.ok)throw Error('Failed to load part '+i)
     return r.blob()
    }))
    const body=new Blob(pieces,{type:'text/html;charset=utf-8'})
    if(!(await body.slice(0,2048).text()).includes('name="afterburn-offline"'))throw Error()
    exportURL=URL.createObjectURL(new Blob([body],{type:'text/html;charset=utf-8'}))
   }
  }
  if(!info.isConnected)return
  const a=document.createElement('a')
  a.href=exportURL;a.download='Afterburn.html';a.style.color='#79faff'
  a.textContent='Save Afterburn.html'
  info.textContent='';info.append(a,' and open it in a browser to play offline.')
  a.click()
 }catch{
  info.textContent='Download interrupted. Check your connection and select Export game again.'
 }finally{preparing=false}
}
// Only named numeric tuning values cross this boundary. No custom kit, save or code fields.
let tuningTab=0,devFrom='',writeFailed=false
function storeTunes(){
 try{localStorage.setItem(tuneKey,JSON.stringify(tuneProfile()));writeFailed=false}
 catch{writeFailed=true}
}
function showDev(message=''){
 const group=tuneBook[tuningTab]
 const changed=f=>T[f.id]!==f.base
 const chips=tuneBook.map((v,i)=>'<button data-act="devtab'+i+'" aria-pressed="'+(i===tuningTab)+'" class="switch '+(i===tuningTab?'on':'')+'">'+v.name+'<i>'+(v.rows.some(changed)?' *':'')+'</i></button>').join('')
 const rows=group.rows.map(f=>'<label class="dial '+(changed(f)?'edited':'')+'"><span>'+f.label+'</span><output>'+T[f.id]+'</output><input aria-label="'+f.label+'" data-tune="'+f.id+'" type="range" min="'+f.low+'" max="'+f.high+'" step="'+f.step+'" value="'+T[f.id]+'"><small>Stock '+f.base+'</small></label>').join('')
 panel('dev','Local profile   /   '+controls.size+' parameters','Dev tuning',
  '<div class="devtabs">'+chips+'</div><div class="devhead"><b>'+group.name+'</b><span id="devInfo" role="status">'+(writeFailed?'Session only':message||group.timing+'   /   Auto-save')+'</span></div><div class="dials">'+rows+'</div>'+
  actions(btn('Done','back',true),btn('Reset group','devGroup'),btn('Reset all','devClear'),btn('Export JSON','devSave'),btn('Import JSON','devRead'))+
  '<p class="devhelp">Live changes take effect when you resume. The encounter, terrain and boss settings apply on the next stage. Jet stats apply on the next run. Stock kits stay locked.</p>')
}
function tuneAction(id){
 if(id==='dev'){devFrom=sub;showDev();return}
 if(id.startsWith('devtab')){
  tuningTab=Number(id.slice(6));showDev()
  if(padActive)padFocus($('panel').querySelector('[data-act="'+id+'"]'))
  return
 }
 if(id==='devGroup'){
  for(const f of tuneBook[tuningTab].rows)setTune(f.id,f.base)
  storeTunes();showDev('Group reset');return
 }
 if(id==='devClear'){
  panel('devConfirm','Local profile','Restore defaults?','<p>Reset all tuning values. Your unlocked jets, scores, skins and settings will stay intact.</p>'+actions(btn('Cancel','back',true),btn('Reset tuning','devReset')),true)
  return
 }
 if(id==='devReset'){
  readProfile({format:1,values:{}});storeTunes();showDev('Defaults restored');return
 }
 if(id==='devSave'){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(tuneProfile(),null,2)],{type:'application/json'}))
  a.href=url;a.download='Afterburn-Tuning.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);return
 }
 if(id==='devRead'){
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
   const file=input.files?.[0];if(!file)return
   try{
    if(file.size>65536)throw Error()
    const data=JSON.parse(await file.text())
    if(sub!=='dev')return
    if(!readProfile(data))throw Error()
    storeTunes();showDev('Profile imported')
   }catch{if(sub==='dev')$('devInfo').textContent='Invalid file. No changes.'}
  }
  input.click()
 }
}
function tuneInput(el){
 const k=el.dataset.tune
 setTune(k,el.valueAsNumber);storeTunes()
 el.previousElementSibling.textContent=T[k]
 el.closest('label').classList.toggle('edited',T[k]!==controls.get(k).base)
 const section=tuneBook[tuningTab]
 $('panel').querySelector('.devtabs .on i').textContent=section.rows.some(f=>T[f.id]!==f.base)?' *':''
 $('devInfo').textContent=writeFailed?'Session only':section.timing+'   /   Saved'
}
function action(id){
 if(id.startsWith('lp')){localAction(id);return}
 if(id==='flySchool'){startRun(false,4,12345,true);return}
 if(id==='schoolHome'){mainMenu();return}
 if(id==='schoolSkip'){nextDrill(G,true);resume();return}
 if(sub==='confirmExit'&&id==='closeGame'){
  save();mode='closed'
  let saved=false
  try{saved=localStorage.getItem('afterburn-rebuild-v1')===JSON.stringify(settings)}catch{}
  panel('closed','Afterburn',saved?'Career saved':'Game stopped','<p>You can close this tab or window. On Steam Deck, press Steam and select Exit game.</p>'+actions(btn('Return to menu','home',true)),true,false)
  Radio.level(0,0);window.close()
  return
 }

 if(id.startsWith('rel')){releaseAction(id);return}
 if(id.startsWith('shud')){seatHudAction(id);return}
 if(id==='inventory'){inventory(sub);return}
 if(sub==='inventory'&&(/^cat[0-4]$/.test(id)||['sPrev','sNext','favor'].includes(id))){
  if(id==='favor'){settings.focus=settings.focus===shelf?-1:shelf;save()}
  inventory(shelfFrom,id.startsWith('cat')?+id.slice(-1):shelf,id.startsWith('cat')?0:sheet+(id==='sNext'?1:id==='sPrev'?-1:0))
  let button=$('panel').querySelector('[data-act="'+id+'"]')
  if(padActive)padFocus(button);else button?.focus({preventScroll:true})
  return
 }
 if(id==='careerReset'&&sub==='settings'&&mode==='home'){
  panel('careerConfirm','This device   /   '+settings.career.toLocaleString('en-US')+' PTS','Reset career?',
   '<p>Erase career points, jet unlocks, records and flight history on this device. You will restart in the F-14. Controls, liveries, tuning and preferences stay saved.</p><p>This cannot be undone.</p>'+
   actions(btn('Keep career','back',true),btn('Erase career','eraseCareer')),true)
  return
 }
 if(id==='eraseCareer'&&sub==='careerConfirm'&&mode==='home'){
  resetCareer();mainMenu();hangar(0);return
 }
 if(id==='compare'&&sub==='results'){showDraft();return}
 if(sub==='draft'||sub==='localPick'){
  if(/^pick[0-2]$/.test(id)){fitPreview(+id.slice(-1));return}
  if(/^stat[0-5]$/.test(id)){fitPreview(selectedMod,+id.slice(-1));return}
  if(id==='install'){
   const u=draft[selectedMod]
   if(!u)return
   if(sub==='localPick'){localAction('lpPick'+selectedMod);return}
   sub='';equip(u);return
  }
 }
 if(id==='bonus'||id==='safe'){selectRoute(id==='bonus');return}


 if(id==='exportLog'){
  const a=document.createElement('a'),blob=new Blob([JSON.stringify(settings.logs,null,2)],{type:'application/json'})
  a.href=URL.createObjectURL(blob);a.download='Afterburn-Flight-Log.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return
 }
 sfx('select')
 if(id.startsWith('bind')){configure(id);return}
 if(id==='equipped'){hangar();return}
 if(id==='fleet'){mainMenu();hangar();return}
 if(id.startsWith('dev')){tuneAction(id);return}
 if(id.startsWith('station')){
  const scroll=$('overlay').scrollTop
  settings.station=+id.slice(-1)
  if(G)Radio.preload(trackFor(G))
  save();showMusic();optionsPage();$('overlay').scrollTop=scroll
  if(!padActive)$('panel').querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true})
  return
 }
 if(/^(skin|jet|theme|accent|highlight)/.test(id)){
  const num=+id.slice(-1),scroll=$('overlay').scrollTop
  if(/^(theme|accent|highlight)/.test(id)){
   settings[id.slice(0,-1)]=num
   applyTheme()
   if(G){
    for(const m of G.checkpoints||[])if(m.kind==='REACH')m.c=theme()
    resize();render()
   }
   optionsPage()
  }
  else{if(id.startsWith('skin')){delete settings.paint[settings.jet];settings.skins[settings.jet]=num}else if(available(num))settings.jet=num
   hangar(id.startsWith('jet')?num:settings.jet)
  }
  save();$('overlay').scrollTop=scroll
  const choice=$('panel').querySelector('[data-act="'+id+'"]')
  if(!padActive)choice?.focus({preventScroll:true})
  else if(/^(theme|accent|highlight)/.test(id))padFocus(choice)
  return
 }
 if(id.startsWith('set-')){
  let [,k,v]=id.split('-')
  if(k==='manualSteer')selectSteering(v==='1')
  else settings[k]=v==='1'
  if(k==='crt')applyCRT()
  if(k==='gunHeat'&&G&&!settings.gunHeat)G.heat=G.vent=0
  if(k==='hitStop'&&!settings.hitStop&&G)G.freeze=0
  save();setTouch()
  const y=$('overlay').scrollTop;optionsPage();$('overlay').scrollTop=y
  if(!padActive)$('panel').querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true})
  return
 }
 if(id==='quit'){panel('quit','End run','Return to menu?','<p>This clears run upgrades. Career points and jets stay unlocked.</p>'+actions(btn('Keep flying','back',true),btn('End run','end')),true);return}
 if(id==='end'){record();mainMenu();return}
 if(id==='export'){exportGame();return}
 if(id==='mute'){Radio.toggle();optionsPage();return}
 ;({back,home:mainMenu,start:()=>{sub='';startRun()},options:optionsPage,loadout,full:fullScreen}[id])?.()
}
$('panel').onclick=e=>{let b=e.target.closest('[data-act]');if(b)action(b.dataset.act)}
$('panel').oninput=e=>{
 if(e.target.dataset.tune){tuneInput(e.target);return}
 let k=e.target.dataset.prop;if(!k)return
 settings[k]=e.target.value/100;e.target.nextElementSibling.textContent=e.target.value+'%'
 if(k==='music'&&!Radio.playing)Radio.toggle()
 Radio.level(settings.music,settings.fx);save()
}
function keydown(e){
 if(sub==='localPick'&&!draftKeyboard()){e.preventDefault();return}
 if(sub==='lobby'&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&lobbyKey(e))return
 if(sub==='capture'){
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='Escape'){finishCapture();return}
  if(captureSlot.col===2)return
  if(e.code==='Delete'){finishCapture('');return}
  let k=normalizeCode(e.code)
  if(canBind(k))finishCapture(k)
  else $('grab').textContent='Reserved key. Try another input or press Esc.'
  return
 }
 if(e.metaKey||e.altKey||e.code==='Tab')return
 if(sub==='bindings'&&(e.code==='Delete'||e.code==='Backspace')&&/^bind-\d+-\d$/.test(document.activeElement?.dataset?.act||'')){e.preventDefault();clearSlot(document.activeElement.dataset.act);return}
 let k=e.code
 if(k==='Escape'||sub==='pause'&&k!=='Enter'&&k!=='Space'&&lookupAction(normalizeCode(k))==='KeyP'){
  if(e.repeat)return
  if(sub)back();else pause()
  e.preventDefault();return
 }
 if(e.target.tagName==='INPUT'&&!['ArrowUp','ArrowDown'].includes(k))return
 Radio.init();heard=true
 if(sub){
  if(['draft','localPick'].includes(sub)&&/^Digit[123]$/.test(k)&&!e.repeat){e.preventDefault();action('pick'+(Number(k.slice(-1))-1));return}
  if(sub==='results'&&k==='Enter'&&!e.repeat){e.preventDefault();action('compare');return}
  if(k==='Enter'&&sub==='over'&&e.target===document.body){e.preventDefault();action('start');return}
  if(k.startsWith('Arrow')){
   e.preventDefault()
   const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:-2,ArrowRight:2}[k]
   const el=menuNeighbor(panelItems(),document.activeElement,dir)
   if(el&&el!==document.activeElement){
    el.focus({preventScroll:true});revealItem(el)
    if(sub==='pause')pauseChoice=el.dataset.act
    sfx('tick')
   }else if(abs(dir)===1)$('overlay').scrollBy(0,dir*120)
  }
  return
 }
 if(mode==='home'){
  if(['ArrowUp','KeyW','ArrowDown','KeyS'].includes(k)){
   e.preventDefault();focusMenu(active+(k==='KeyW'||k==='ArrowUp'?-1:1));menuButtons[active].focus({preventScroll:true})
  }else if((k==='Enter'||k==='Space')&&!e.repeat&&!e.target.closest('footer')&&e.target.id!=='update'){e.preventDefault();choose(active)}
  else if(k==='KeyU'&&!e.repeat)applyUpdate()
  return
 }
 if(['play','count'].includes(mode)){
  e.preventDefault();if(!e.repeat)flightPress(k)
 }
}
window.addEventListener('keydown',keydown)
window.addEventListener('keyup',e=>flightRelease(e.code))
window.addEventListener('blur',()=>{clearKeys();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Radio.level(0,0)}else if(mode!=='closed')Radio.level(settings.music,settings.fx)})
window.addEventListener('resize',()=>{resize();setTouch();if(G&&mode!=='home'){camera();render()}})
$('flight').oncontextmenu=e=>e.preventDefault()
hud.addEventListener('wheel',e=>{
 if(mode==='play'||mode==='count'){e.preventDefault();throttle(-Math.sign(e.deltaY)*5)}
},{passive:false})
hud.onmousedown=e=>{e.preventDefault();flightPress('Mouse'+e.button)}
window.addEventListener('mouseup',e=>flightRelease('Mouse'+e.button))
for(let b of document.querySelectorAll('#touch button')){
 const key=b.dataset.key
 b.onpointerdown=e=>{e.preventDefault();keys.add(key);pressed.add(key);b.classList.add('down');b.setPointerCapture(e.pointerId)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{keys.delete(key);b.classList.remove('down')}
}
let joy=$('stick')
function steer(e){
 let b=joy.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=max(b.width*.33,hypot(x,y))
 stick.x=clamp(x/d,-1,1);stick.y=clamp(-y/d,-1,1)
 joy.firstElementChild.style.transform='translate('+stick.x*b.width*.3+'px,'+-stick.y*b.width*.3+'px)'
}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);steer(e)}
joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))steer(e)}
joy.onlostpointercapture=joy.onpointerup=joy.onpointercancel=()=>{stick.x=stick.y=0;joy.firstElementChild.style.transform=''}
let last=performance.now(),lastSync=last,lastDraft=0
function animate(now){
 if(now<=last)return
 if(mp&&['count','play'].includes(mode)){localFrame(now);return}
 padPoll(now)
 if(mode==='home'&&!sub)flyBy(now)
 if(['hangar','draft','lobby'].includes(sub))drawHangar(now)
 if(sub==='lobby')lobbyTick(now)
 if(mode==='draft'&&now-lastDraft>42){lastDraft=now;G.clock+=.044;render()}
 let dt=clamp((now-last)/1000,0,.1);last=now
 if(['count','play','clear','down'].includes(mode)){
  while(dt>0&&['count','play','clear','down'].includes(mode)){
   let t=min(dt,1/90);step(t);pressed.clear();dt-=t
  }
  if(mode==='count')Radio.thrust(.42,0)
  if(mode==='play'){
   const near=G.nav?clamp(1-dist(G.nav.p,G.p)/580,0,1):0
   const objective=G.progress===G.quota?1:.32*G.progress/G.quota+.42*near+(G.nav?.kind==='SHOOT'&&G.locked?.25:0)
   Radio.thrust(G.v/G.base,G.burn,G.danger,G.race?raceMix(G,near):objective)
   if(touch)for(let [id,cd,name] of [['gear',G.gearCD,'Gear ×'+G.charges],['bomb',G.bombCD,'Bomb'],...settings.manualSteer?[]:[['turn',G.turnCD,'Turn']],['roll',G.rollCD,'Roll'],['parry',G.parryCD,'Parry']]){
    $(id).textContent=id==='gear'&&G.dewCharge?'CHG':id==='gear'&&G.kitTime>0?equipmentName(true)+' '+G.kitTime.toFixed(1)+'s':cd?((id==='gear'||id==='bomb')?(id==='gear'?'G×'+G.charges:'B')+' '+Math.ceil(cd)+'s':cd.toFixed(cd<2?1:0)+'s'):name;$(id).classList.toggle('wait',!!cd)
   }
  }
  render()
 }
}
function frame(){lastSync=performance.now();if(lastSync-last>3)animate(lastSync);requestAnimationFrame(frame)}
// Some embedded browsers present animation frames below the physics update rate.
setInterval(()=>{
 if(!document.hidden&&performance.now()-lastSync>44&&performance.now()-last>13)animate(performance.now())
},16)
setTouch();resize();requestAnimationFrame(frame)
$('unlock').onclick=()=>Radio.init()
setInterval(()=>{$('unlock').hidden=!Radio.blocked},500)


// Local lobby for two to four pilots. Each pilot joins with their own device
// and drives their own card: a controller with A, the keyboard with Enter. Seats remember devices
// between matches. dev: null = open seat, -1 = keyboard, n = gamepad index.
const lobbyState={rule:0,about:false,bestOf:5,vertical:false,jets:[settings.jet,0,2,1],seats:[0,1,2,3].map(()=>({dev:null,row:0,ready:false})),launchAt:0}
const joinedSeats=()=>lobbyState.seats.map((x,k)=>x.dev!=null?k:-1).filter(k=>k>=0)
const KB=-1
// Seats hold null (open), KB, a gamepad index, or 'deck': the Steam Deck's
// built-in controls, which Steam can move between virtual pads at any time.
const boundPads=(seats,k)=>seats.filter((x,j)=>j!==k&&Number.isInteger(x.dev)&&x.dev>=0).map(x=>x.dev)
function seatPad(seats,k){
 const x=seats[k]
 if(x.dev==null||x.dev===KB)return null
 if(x.dev==='deck'){
  const g=Pads.deck(boundPads(seats,k),x.src)
  if(g)x.src=g.index
  return g||undefined
 }
 return Pads.byIndex(x.dev)||undefined
}
// While a pilot drafts, only their device drives the upgrade bay. draftOwner
// gives their controller, null when they fly with the keyboard, and
// undefined outside a draft. The keyboard works only for its own pilot, or
// for anyone when no pilot flies with it.
function draftOwner(){
 if(sub!=='localPick'||!mp?.seats)return undefined
 return seatPad(mp.seats,mp.players[mp.active].id)??null
}
function draftKeyboard(){
 const seats=mp?.seats
 return !seats||seats[mp.players[mp.active].id]?.dev===KB||!seats.some(x=>x.dev===KB)
}
function seatOf(r){
 const seats=lobbyState.seats
 let k=seats.findIndex(x=>x.dev===r.index)
 if(k>=0)return k
 k=seats.findIndex(x=>x.dev==='deck')
 return k>=0&&Pads.deckMember(r)&&Pads.deck(boundPads(seats,k),seats[k].src)?.members.includes(r)?k:-1
}
const joinKey=r=>Pads.deckMember(r)&&!lobbyState.seats.some(x=>x.dev==='deck')?'deck':r.index
const paintNames=['Body','Stripe','Panels']
// Each mode has a one-line summary under the rules and a longer description
// that opens when the selected rule is clicked again, or with L3 or I.
const ruleInfo=[
 ['Co-op campaign','Fly the campaign together in one shared world. Share targets and the clock, and pick your own upgrades after each stage. Bomb a red repair pad to bring back a downed wingman. The wing is lost only when every pilot is down.'],
 ['First to five round wins','Every round is a fresh dogfight in a new arena. The last pilot flying takes the round, or the most hull left when the two-minute clock runs out. Everyone starts each round repaired and rearmed. First to five round wins takes the match.'],
 ['Best of five, one life a round','A shorter match: first to three round wins. You get one life per round, and a downed pilot watches whoever shot them down until the round ends. No upgrades, just flying.'],
 ['Everyone upgrades every round','First to five round wins. After every round each pilot drafts an upgrade in the upgrade bay, so loadouts build up as the match goes on.'],
 ['One race, weapons live','A single race through a course with weapons live. First across the exit wins, or the last jet still flying.'],
 ['The round loser drafts an upgrade','Whoever loses a round drafts an upgrade in the upgrade bay, so a pilot who falls behind keeps getting stronger. LT and RT pick best of 3, 5 or 7.']]
const ruleTabs=['First to five',...rules.slice(2)]
const ruleNote=s=>s.rule===COMEBACK?'Best of '+s.bestOf+'. '+ruleInfo[COMEBACK][1]:ruleInfo[s.rule][1]
const glyph=t=>'<kbd class="glyph">'+t+'</kbd>'
function paintRows(i,slot){
 const kit=paintFor(i,slot)||[5,1,8]
 return '<div class="eyebrow" style="margin-top:12px">Custom paint  /  Independent of HUD</div>'+['Body','Stripe','Panels'].map((label,row)=>
 '<div class="option"><strong>'+label+'</strong><div class="toggles" style="flex-wrap:wrap">'+chips.map(([name,c],n)=>'<button class="switch '+(paintFor(i,slot)&&kit[row]===n?'on':'')+'" aria-label="'+label+' '+name+'" title="'+name+'" data-act="lpColor'+slot+row+n+'" style="padding:6px;flex:0 0 auto"><span style="display:block;width:21px;height:17px;background:'+hex(c)+';border:1px solid #ffffff5a"></span></button>').join('')+'</div></div>').join('')
}
function localMenu(rule){
 const s=lobbyState
 s.rule=rule;s.launchAt=0
 Pads.poll()
 for(const seat of s.seats){
  seat.ready=false;seat.row=0
  if(seat.dev!=null&&seat.dev!==KB&&seat.dev!=='deck'&&!Pads.byIndex(seat.dev))seat.dev=null
 }
 s.seats.forEach((seat,k)=>{if(seat.dev==='deck'&&!seatPad(s.seats,k))seat.dev=null})
 if(!rule)s.jets=s.jets.map((j,i)=>available(j)?j:i?0:settings.jet)
 s.seats.forEach(x=>{if(x.dev==null)x.info=false})
 // The controller that opened the lobby takes the first seat.
 let opener=padActive&&typeof padSlot!=='undefined'?Pads.byIndex(padSlot):null
 if(Pads.isShadow(opener))opener=Pads.byIndex(opener.shadow)
 if(opener&&s.seats.every(x=>x.dev==null))s.seats[0]={dev:joinKey(opener),src:opener.index,row:0,ready:false}
 lobby()
}
const jetChoices=()=>fleet.filter(n=>lobbyState.rule||available(n))
function cycleJet(k,d){
 const list=jetChoices(),s=lobbyState,at=max(0,list.indexOf(s.jets[k]))
 s.jets[k]=list[(at+d+list.length)%list.length]
}
function cyclePaint(k,row,d){
 const i=lobbyState.jets[k],paint=paintStore(k)
 if(!paint[i])paint[i]=[5,1,8]
 paint[i][row]=(paint[i][row]+d+chips.length)%chips.length
 save()
}
function stockPaint(k){delete paintStore(k)[lobbyState.jets[k]];save()}
function seatDevice(k){
 const seat=lobbyState.seats[k]
 if(seat.dev===KB)return '⌨ Keyboard'
 return '◉ '+(seatPad(lobbyState.seats,k)?.name||(seat.dev==='deck'?'Steam Deck controls':'Controller'))
}
const LOBBY_ROWS=7,HUD_ROW=4,CTL_ROW=5,READY_ROW=6
// Each seat keeps its own full HUD palette. P1 starts from the menu colors.
{
 const ok=v=>Array.isArray(v)&&v.length===3&&themes[v[0]]&&themes[v[1]]&&(v[2]===0||v[2]===1)
 const stock=[[settings.theme,settings.accent,settings.highlight],[4,1,0],[2,3,0],[3,4,0]]
 const hud=Array.isArray(settings.seatHud)?settings.seatHud:[]
 settings.seatHud=stock.map((v,k)=>ok(hud[k])?hud[k]:v)
}
function cycleHud(k,d){
 const h=settings.seatHud[k],n=themes.length,mono=h[0]===h[1]
 h[0]=(h[0]+d+n)%n;if(mono)h[1]=h[0]
 save()
}
function hudSwatch(k){
 const [a,b,c]=settings.seatHud[k]
 return '<button class="hudEdit" data-act="lpHud'+k+'"><i class="duo" style="background:linear-gradient(110deg,'+hex(themes[a][1])+' 0 45%,'+hex(themes[b][2])+' 45% 80%,'+hex(c?0x000000:0xffffff)+' 80%)"></i>'+themes[a][0]+(a===b?'':' / '+themes[b][0])+' <small>Edit ›</small></button>'
}
// A full HUD color page for one seat, with the Settings pickers.
let hudSeat=0
function seatHudPage(k,focus=''){
 hudSeat=k
 const [a,b,c]=settings.seatHud[k]
 const preview='<div class="hudPreview" style="--h1:'+hex(themes[a][1])+';--h2:'+hex(themes[b][2])+';--h3:'+(c?'#000':'#fff')+'"><i></i><b>P'+(k+1)+'</b><span><u></u></span><em>LOCK</em></div>'
 panel('seatHud','Local multiplayer   /   P'+(k+1)+' HUD','HUD colors',preview+
  '<div class="option themes"><strong>Primary</strong>'+picker('shudT',a,themes.map(([name,col])=>[name,col]))+'</div>'+
  '<div class="option themes"><strong>Secondary</strong>'+picker('shudA',b,themes.map(([name,,col])=>[name,col]))+'</div>'+
  '<div class="option themes"><strong>Highlights</strong>'+picker('shudH',c,[['White',0xffffff],['Black',0x000000]])+'</div>'+
  '<p class="palette-note">Only P'+(k+1)+'\'s half of the split screen uses these colors. Menus keep the Settings palette.</p>'+
  actions(btn('Done','back',true),btn('Use menu colors','shudMenu')))
 if(focus){const el=$('panel').querySelector('[data-act="'+focus+'"]');if(el){if(padActive)padFocus(el);else el.focus({preventScroll:true})}}
}
function seatHudAction(id){
 const h=settings.seatHud[hudSeat],n=+id.slice(5)
 if(id.startsWith('shudT'))h[0]=n
 else if(id.startsWith('shudA'))h[1]=n
 else if(id.startsWith('shudH'))h[2]=n
 else if(id==='shudMenu'){h[0]=settings.theme;h[1]=settings.accent;h[2]=settings.highlight}
 save();sfx('tick');seatHudPage(hudSeat,id)
}
// Y flips a seat between the turntable and a spec sheet, and the kit line
// below it opens up into the full armament list.
function seatSpecs(i){
 const j=presets[i],v=round(j.boost*3.6*T.pace*T.burn*T.raceTop)
 const rows=[['Top speed',v+' km/h',j.boost/277],['Handling',j.handling,j.handling/100],['Agility',j.agility,j.agility/100],['Boost fuel',j.fuel,j.fuel/132],['Hull',j.hp,j.hp/135],['Firepower',round(j.power*100)+'%',j.power/1.24]]
 return '<div class="specsheet">'+rows.map(([n,val,f])=>'<div><span>'+n+'</span><i><u style="width:'+round(clamp(f,0,1)*100)+'%"></u></i><b>'+val+'</b></div>').join('')+'<p>'+j.desc+'</p></div>'
}
function seatArms(i){
 const j=presets[i]
 return '<div class="arms">'+stockKits[i].map((value,slot)=>{
  const item=catalogs[slot][value]
  return '<div><span>'+['Primary','Secondary ×'+j.rack,'Equipment'][slot]+'</span><b>'+itemName(slot,value,true)+'</b><small>'+item[2]+'</small></div>'
 }).join('')+'</div>'
}
function seatCard(k){
 const s=lobbyState,seat=s.seats[k],i=s.jets[k],j=presets[i],skin=livery(i,k),kit=paintFor(i,k)
 const joined=seat.dev!=null,locked=!s.rule&&!available(i),cur=n=>joined&&!seat.ready&&seat.row===n?' cur':''
 // An open seat is just a join prompt. The full card appears once a pilot joins.
 if(!joined)return '<section class="seat open" style="--seat:'+seatTint[k]+'"><header><b class="tagP">P'+(k+1)+'</b><span class="dev">Open seat</span></header>'+
  '<div class="join"><i class="plus">+</i><strong>Press '+glyph('A')+' to join</strong><small>Any controller  /  Keyboard: Enter</small>'+
  (s.seats.some(x=>x.dev===KB)?'':'<button class="btn" data-act="lpJoin'+k+'">Join with keyboard</button>')+'</div></section>'
 const info=!!seat.info,kb=seat.dev===KB
 const nudge=(act,label,body)=>'<button class="nudge" data-act="'+act+'0" aria-label="Previous '+label+'">‹</button>'+body+'<button class="nudge" data-act="'+act+'1" aria-label="Next '+label+'">›</button>'
 const swatch=row=>{
  const c=[skin[2],skin[1],skin[3]][row]
  return '<b><i style="background:'+hex(c)+'"></i>'+(kit?chips[kit[row]][0]:'Stock')+'</b>'
 }
 const bars=[['Speed',j.boost/277],['Handling',j.handling/100],['Hull',j.hp/135],['Firepower',j.power/1.24]]
 const foot=seat.ready?'<button class="ready on" data-act="lpReady'+k+'">Ready ✓</button>':
  '<button class="ready" data-act="lpReady'+k+'">'+(padActive||!kb?glyph('A'):glyph('Enter'))+' Ready</button>'
 const layout=kb?'Keys + mouse':padFollows(k)?'Same as P1':'P'+(k+1)+' layout'
 return '<section class="seat joined'+(seat.ready?' isready':'')+(info?' info':'')+'" style="--seat:'+seatTint[k]+'">'+
  '<header><b class="tagP">P'+(k+1)+'</b><span class="dev">'+(joined?seatDevice(k):'Open seat')+'</span>'+(joined?'<button class="drop" data-act="lpDrop'+k+'" aria-label="Leave seat P'+(k+1)+'">Leave</button>':'')+'</header>'+
  '<div class="stage">'+(info?seatSpecs(i):'<canvas class="lpView" data-seat="'+k+'" width="366" height="192" aria-label="P'+(k+1)+' aircraft"></canvas>')+
  '<small>'+j.name+' // '+j.id+'</small>'+(locked?'<em>Locked</em>':'')+
  '<button class="flip" data-act="lpInfo'+k+'" aria-pressed="'+info+'">'+glyph(kb&&!padActive?'F':'Y')+(info?' Model':' Stats')+'</button></div>'+
  '<div class="lrow jetrow'+cur(0)+'">'+nudge('lpCycJ'+k,'jet','<b>'+j.name+' <small>'+j.weapon+'</small></b>')+'</div>'+
  (info?seatArms(i):
  '<p class="kit">'+mains[stockKits[i][0]][1]+' / '+subs[stockKits[i][1]][1]+' ×'+j.rack+' / '+gear[stockKits[i][2]][1]+'</p>'+
  '<div class="bars">'+bars.map(([n,f])=>'<div><span>'+n+'</span><i><u style="width:'+round(clamp(f,0,1)*100)+'%"></u></i></div>').join('')+'</div>')+
  paintNames.map((n,row)=>'<div class="lrow'+cur(row+1)+'"><span>'+n+'</span>'+nudge('lpCycP'+k+row,n,swatch(row))+'</div>').join('')+
  '<div class="lrow hudrow'+cur(HUD_ROW)+'"><span>HUD</span>'+nudge('lpCycH'+k,'HUD color',hudSwatch(k))+'</div>'+
  '<div class="lrow ctlrow'+cur(CTL_ROW)+'"><span>Controls</span><button class="ctl" data-act="lpBinds'+k+'">'+layout+' <small>Edit ›</small></button></div>'+
  '<div class="lrow readyrow'+cur(READY_ROW)+'">'+foot+'</div>'+
 '</section>'
}
function lobbyStatus(note){
 const s=lobbyState,joined=joinedSeats(),n=joined.length
 if(note)return '<span class="warn">'+note+'</span>'
 if(s.launchAt)return '<span class="go">All '+n+' pilots ready  /  Launching</span><i class="fuse"></i>'
 if(!n)return 'Each pilot presses '+glyph('A')+' on their controller, or Enter on the keyboard. Up to four.'
 if(n<2)return 'Waiting for a second pilot  /  Press '+glyph('A')+' on another controller or Enter on the keyboard.'
 const waiting=joined.filter(k=>!s.seats[k].ready).map(k=>'P'+(k+1))
 if(!waiting.length)return 'All pilots ready.'
 return (s.seats.some(x=>x.ready)?waiting.join(', ')+' still choosing.':'Pick a jet and paint, then ready up.')+(n<MAXP?'  More pilots can join with '+glyph('A')+'.':'')
}
// Cards for every pilot who joined, in seat order, then one join card while
// a seat is open. Two cards face off across VS; three or four go compact.
function lobbySeats(){
 const joined=joinedSeats(),open=lobbyState.seats.findIndex(x=>x.dev==null)
 const shown=open>=0?[...joined,open].sort((a,b)=>a-b):joined
 while(shown.length<2){const k=lobbyState.seats.findIndex((x,j)=>x.dev==null&&!shown.includes(j));if(k<0)break;shown.push(k)}
 const cards=shown.map(seatCard)
 const mid=shown.length===2?'<div class="versus">'+(lobbyState.rule?'VS':'+')+'</div>':''
 return '<div class="seats n'+shown.length+'">'+(mid?cards[0]+mid+cards[1]:cards.join(''))+'</div>'
}
function lobby(note=''){
 const s=lobbyState,n=joinedSeats().length
 inspected=s.jets[0];spinDrag=false
 const row=(list,key,value)=>'<div class="toggles">'+list.map((text,j)=>'<button class="switch '+(value===j?'on':'')+'" data-act="lp'+key+j+'">'+text+'</button>').join('')+'</div>'
 // Three pilots use the same choice: top/bottom is a T split, side by side an E.
 const screen=n>3?'<div class="opt"><span>'+glyph('View')+' Screen</span><b class="grid">2 × 2 grid</b></div>':
  '<div class="opt"><span>'+glyph('View')+' Screen</span>'+row(n>2?['T split','E split']:['Top / bottom','Side by side'],'Split',+s.vertical)+'</div>'
 panel('lobby',(s.rule?'Local multiplayer  /  Competitive':'Local multiplayer  /  Co-op campaign')+'  /  '+max(n,1)+' of '+MAXP+' pilots',s.rule?'Dogfight':'Wingman',
 '<div class="lobby">'+
 '<div class="lobbyTop">'+(s.rule?'<div class="opt"><span>'+glyph('LB')+glyph('RB')+' Rules</span>'+row(ruleTabs,'Rule',s.rule-1)+'</div>':'')+
 (s.rule===COMEBACK?'<div class="opt"><span>'+glyph('LT')+glyph('RT')+' Rounds</span>'+row(bestOfChoices.map(n=>'Best of '+n),'Best',bestOfChoices.indexOf(s.bestOf))+'</div>':'')+
 screen+
 '<div class="ruleLine"><b>'+ruleInfo[s.rule][0]+'</b><span>'+(s.about?'Click the rule or press ':'Details: click the selected rule or press ')+glyph(padActive?'L3':'I')+(s.about?' to close':'')+'</span></div>'+
 (s.about?'<div class="ruleAbout" role="note"><b>'+(s.rule?ruleTabs[s.rule-1]:'Wingman')+'</b><p>'+ruleNote(s)+'</p></div>':'')+
 '</div>'+
 lobbySeats()+
 '<div class="lobbyBar"><div class="status">'+lobbyStatus(note)+'</div>'+btn('Launch','lpGo',true)+btn('Back','back')+'</div>'+
 '<div class="lobbyHints"><span>'+glyph('A')+' Join / Ready</span><span>'+glyph('↕')+' Row</span><span>'+glyph('↔')+' Change</span><span>'+glyph('B')+' Unready / Leave</span><span>'+glyph('X')+' Stock paint</span><span>'+glyph('Y')+' Stats / kit</span>'+
 '<span class="kb">Keyboard '+glyph('WASD')+glyph('Enter')+glyph('Esc')+glyph('R')+' paint'+(s.rule?' '+glyph('Q')+glyph('E')+' rules':'')+(s.rule===COMEBACK?' '+glyph('Z')+glyph('C')+' rounds':'')+' '+glyph('V')+' screen '+glyph('F')+' stats '+glyph('I')+' rules</span></div>'+
 '</div>')
 if(document.activeElement?.blur&&document.activeElement!==document.body)document.activeElement.blur()
 drawHangar(performance.now(),true)
}
// One event from one device: step is ±1 rows or ±2 values.
// k is the seat the input belongs to, or -1. r is the pad, null for the keyboard.
function lobbyInput(k,c,r){
 const s=lobbyState
 if(k<0){
  if(c.a){
   const open=s.seats.findIndex(x=>x.dev==null)
   if(open<0){lobby('All four seats are taken. A pilot can press B to leave.');return}
   s.seats[open]={dev:r?joinKey(r):KB,src:r?r.index:null,row:0,ready:false}
   s.launchAt=0
   sfx('select');lobby()
  }else if(c.b)back()
  return
 }
 const seat=s.seats[k]
 if(c.b){
  s.launchAt=0
  if(seat.ready)seat.ready=false
  else s.seats[k]={dev:null,row:0,ready:false}
  sfx('tick');lobby();return
 }
 if(c.l3){s.about=!s.about;sfx('tick');lobby();return}
 if((c.lb||c.rb)&&s.rule){
  s.rule=(s.rule-1+(c.rb?1:4))%5+1;s.launchAt=0;s.seats.forEach(x=>x.ready=false)
  sfx('tick');lobby();return
 }
 if((c.lt||c.rt)&&s.rule===COMEBACK){
  const i=bestOfChoices.indexOf(s.bestOf),n=bestOfChoices.length
  s.bestOf=bestOfChoices[(i+(c.rt?1:n-1))%n];s.launchAt=0;s.seats.forEach(x=>x.ready=false)
  sfx('tick');lobby();return
 }
 if(c.view){s.vertical=!s.vertical;sfx('tick');lobby();return}
 if(c.y){seat.info=!seat.info;sfx('tick');lobby();return}
 if(seat.ready)return
 if(c.x){stockPaint(k);sfx('tick');lobby();return}
 if(c.step){
  if(abs(c.step)===1)seat.row=(seat.row+c.step+LOBBY_ROWS)%LOBBY_ROWS
  else if(seat.row===0)cycleJet(k,Math.sign(c.step))
  else if(seat.row<HUD_ROW)cyclePaint(k,seat.row-1,Math.sign(c.step))
  else if(seat.row===HUD_ROW)cycleHud(k,Math.sign(c.step))
  sfx('tick');lobby();return
 }
 if(c.a&&seat.row===CTL_ROW){seatBindings(k);return}
 if(c.a&&seat.row===HUD_ROW){sfx('select');seatHudPage(k,'shudT'+settings.seatHud[k][0]);return}
 if(c.a)readySeat(k)
}
function readySeat(k){
 const s=lobbyState
 if(!s.rule&&!available(s.jets[k])){lobby('That jet is locked. Wingman uses unlocked jets.');return}
 s.seats[k].ready=true;sfx('select')
 const joined=joinedSeats()
 if(joined.length>=2&&joined.every(k=>s.seats[k].ready))s.launchAt=performance.now()+1100
 lobby()
}
const lobbyNav=new Map()
function padStep(r,now){
 const b=r.b,[x,y]=r.axes
 let dir=b[12]?-1:b[13]?1:b[14]?-2:b[15]?2:0
 if(!dir&&max(abs(x),abs(y))>=.55)dir=abs(y)>=abs(x)?Math.sign(y):2*Math.sign(x)
 const nav=lobbyNav.get(r.index)||{dir:0,at:0}
 let step=0
 if(dir&&(dir!==nav.dir||now>=nav.at)){step=dir;nav.at=now+(dir===nav.dir?150:380)}
 nav.dir=dir;lobbyNav.set(r.index,nav)
 return step
}
// Steam virtual pads wait 60 ms. If a physical controller reports the same
// press in that time, the virtual pad is its shadow and the event is dropped.
const lobbyQueue=[]
function lobbyPoll(now){
 for(const r of [...Pads.list].sort((a,b)=>a.virtual-b.virtual)){
  const step=padStep(r,now)
  if(!r.freshAny&&!step)continue
  const f=r.fresh,c={step,a:f[0]||f[9],b:f[1],x:f[2],y:f[3],lb:f[4],rb:f[5],lt:f[6],rt:f[7],view:f[8],l3:f[10]}
  if(r.virtual){lobbyQueue.push({at:now,r,c});continue}
  lobbyInput(seatOf(r),c,r)
  if(sub!=='lobby'){lobbyQueue.length=0;return}
 }
 while(lobbyQueue.length&&now-lobbyQueue[0].at>=60){
  const {r,c}=lobbyQueue.shift()
  if(!Pads.list.includes(r)||Pads.isShadow(r))continue
  lobbyInput(seatOf(r),c,r)
  if(sub!=='lobby'){lobbyQueue.length=0;return}
 }
}
function lobbyKey(e){
 const k=e.code,steps={ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1,ArrowLeft:-2,KeyA:-2,ArrowRight:2,KeyD:2}
 const c={step:steps[k]||0,a:k==='Enter'||k==='Space',b:k==='Escape'||k==='Backspace',x:k==='KeyR',y:k==='KeyF'||k==='Tab',lb:k==='KeyQ',rb:k==='KeyE',lt:k==='KeyZ',rt:k==='KeyC',view:k==='KeyV',l3:k==='KeyI'}
 if(!Object.values(c).some(Boolean))return false
 e.preventDefault()
 if(e.repeat&&!c.step)return true
 Radio.init();heard=true
 lobbyInput(lobbyState.seats.findIndex(x=>x.dev===KB),c,null)
 return true
}
function lobbyTick(now){
 if(lobbyState.launchAt&&now>=lobbyState.launchAt){lobbyState.launchAt=0;startMatch()}
}
function closeLocal(){
 mp.canvas?.remove();mp=null;hudOverride=null;controllerKeys.clear();clearKeys();resize();setTouch()
}
function startMatch(){
 const s=lobbyState
 Pads.poll()
 s.seats.forEach((seat,k)=>{if(seatPad(s.seats,k)===undefined)Object.assign(seat,{dev:null,ready:false})})
 s.launchAt=0
 const joined=joinedSeats()
 if(joined.length<2)return lobby('At least two pilots must join. Press A on a controller or Enter on the keyboard.')
 if(!s.rule&&joined.some(k=>!available(s.jets[k])))return lobby('Select unlocked jets for Wingman. Dogfight includes every jet.')
 s.seats.forEach(x=>x.ready=false)
 const devs=joined.map(k=>s.seats[k].dev===KB?null:s.seats[k].dev)
 openLocal(s.rule,joined.map(k=>s.jets[k]),s.vertical,devs,s.bestOf,joined)
 mp.seats=joined.map(k=>({dev:s.seats[k].dev===KB?null:s.seats[k].dev,src:s.seats[k].src}))
 mp.palettes=settings.seatHud.map(h=>h.slice())
 const c=mp.canvas=document.createElement('canvas')
 c.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none'
 $('flight').appendChild(c);mp.ctx=c.getContext('2d')
 last=performance.now()
}
// After a pause, hand a disconnected pilot to the controller pressed most
// recently, or to the keyboard when no other pilot is using it.
function relinkSeats(){
 Pads.poll()
 const seats=mp.seats||(mp.seats=mp.devices.map(dev=>({dev,src:dev})))
 for(let i=0;i<seats.length;i++){
  if(seatPad(seats,i)!==undefined)continue
  const taken=boundPads(seats,i)
  const spare=Pads.list.filter(r=>!Pads.isShadow(r)&&!taken.includes(r.index)&&r.lastActive).sort((a,b)=>b.lastActive-a.lastActive)[0]
  if(spare)seats[i]={dev:seats.some(x=>x.dev==='deck')?spare.index:joinKey(spare),src:spare.index}
  else if(!seats.some(x=>x.dev==null))seats[i]={dev:null,src:null}
  mp.devices[i]=seats[i].dev
  const k=mp.players[i].seat
  lobbyState.seats[k].dev=seats[i].dev==null?KB:seats[i].dev;lobbyState.seats[k].src=seats[i].src
 }
}
function localScore(){
 const m=mp,o=m.outcome,w=o.winner,comeback=m.rule===COMEBACK,n=m.players.length
 mode='paused'
 if(w>=0)m.score[w]++
 m.finished=m.coop?w<0:m.score.some(x=>x>=m.goal)||comeback&&m.round>=m.bestOf
 if(!m.coop&&m.finished){
  const top=max(...m.score),leaders=m.players.filter(p=>m.score[p.id]===top)
  m.champ=leaders.length===1?leaders[0].id:-1
 }
 // Arms race: everyone drafts. Comeback: every pilot who lost the round
 // drafts. A drawn round gives nobody a pick.
 m.drafters=m.finished?[]:m.coop||m.rule===3?m.players.map(p=>p.id):comeback&&w>=0?m.players.filter(p=>p.id!==w).map(p=>p.id):[]
 const total=m.total??=m.players.map(()=>({dealt:0,hits:0,missiles:0}))
 m.tally.forEach((t,i)=>{for(const k in t)total[i][k]+=t[k]})
 const named=id=>pilotName(m.players[id])
 const title=m.coop?(w<0?'Wing lost':'Stage clear'):m.finished?(m.champ<0?'Match drawn':named(m.champ)+' takes the match'):w<0?'Round drawn':named(w)+' wins the round'
 const fallen=m.players.filter(p=>p.down).sort((a,b)=>(a.lastBy?.at??0)-(b.lastBy?.at??0)),last=fallen.at(-1)
 const reason=m.coop||!last?o.msg:causeText(last)
 const pips=id=>m.coop?'':'<div class="pips">'+Array.from({length:m.goal},(_,i)=>'<i class="'+(i<m.score[id]?'on':'')+'"></i>').join('')+'</div>'
 const card=p=>{
  const t=m.finished?total[p.id]:m.tally[p.id],hull=max(0,p.r.hp)/p.r.maxHp,win=m.coop?w>=0:(m.finished?m.champ:w)===p.id
  const rows=m.coop?[['Kills',p.r.kills],['Hull taken',round(p.g.damageTaken)]]:
   [['Damage dealt',round(t.dealt)],['Gun hits',t.hits],['Missile hits',t.missiles],['Hull taken',round(p.g.damageTaken)]]
  if(comeback||m.rule===3)rows.push(['Upgrades',m.upgrades[p.id]+(m.drafters.includes(p.id)?' +1 next':'')])
  return '<section class="rcard'+(win?' win':'')+(p.down?' down':'')+'" style="--seat:'+seatTint[p.seat]+'">'+
   '<header><b>'+pilotName(p)+'</b><span>'+p.r.jet.name+' // '+p.r.jet.id+'</span>'+(win?'<em>'+(m.finished&&!m.coop?'Champion':'Winner')+'</em>':p.down?'<em class="ko">Down</em>':'')+'</header>'+
   (m.coop?'':'<div class="big">'+m.score[p.id]+'</div>')+pips(p.id)+
   '<div class="hull"><span>Hull</span><i><u style="width:'+round(hull*100)+'%"></u></i><em>'+round(max(0,p.r.hp))+'</em></div>'+
   '<dl>'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl></section>'
 }
 const nextArena=m.arena&&!m.finished?'Next arena  /  '+arenaNames[(m.layout+1)%arenaNames.length]:''
 const d=m.drafters.length
 const draft=d===1?named(m.drafters[0])+' drafts an upgrade':d&&d===n?(n===2?'Both pilots':'Every pilot')+' drafts an upgrade':d?m.drafters.map(named).join(', ')+' draft upgrades':''
 const next=d===1?named(m.drafters[0])+' upgrade':d?'Choose upgrades':'Next round'
 const eyebrow=rules[m.rule]+'   /   '+(m.coop?'Stage ':'Round ')+m.round+(comeback?' of '+m.bestOf:'')+(m.arena&&mp.players[0].g.arenaName?'   /   '+mp.players[0].g.arenaName:'')
 const tint=m.coop||w<0&&!m.finished||m.finished&&m.champ<0?'#e6ecff':seatTint[m.players[m.finished?m.champ:w].seat]
 const cards=m.players.map(card)
 panel('localScore',eyebrow,title,
  '<div class="roundCard'+(m.finished?' final':'')+'" style="--seat:'+tint+'">'+
  '<p class="reason">'+reason+'</p>'+
  '<div class="rcards n'+n+'">'+(n===2?cards[0]+'<div class="rvs">'+(m.coop?'+':m.score.join('<i>:</i>'))+'</div>'+cards[1]:cards.join(''))+'</div>'+
  ((nextArena||draft)?'<p class="rnext">'+[draft,nextArena].filter(Boolean).join('   •   ')+'</p>':'')+
  '</div>'+
  actions(btn(m.finished?'Rematch':next,'lpNext',true),btn('Lobby','lpLeave'),btn('Main menu','home')),false,false)
}
function localDraft(){
 const m=mp,p=m.players[m.drafters?m.drafters[m.pick]:m.pick]
 seat(p);mode='paused';m.choices=draft=drawChoices();selectedMod=0
 const left=m.drafters?m.drafters.length-m.pick:0
 showDraft({eyebrow:rules[m.rule]+'   /   Round '+m.round+'   /   '+pilotName(p)+(left>1?'   /   '+(left-1)+' more to draft':''),title:pilotName(p)+' upgrade bay'})
}
function localAction(id){
 const s=lobbyState,n=+id.slice(-1),scroll=$('overlay').scrollTop
 if(id==='lpGo'){startMatch();return}
 if(id==='lpLeave'){mainMenu();lobby();return}
 if(id==='lpNext'){
  if(mp.finished){mainMenu();startMatch()}
  else if(mp.drafters?.length){mp.pick=0;localDraft()}
  else localStage()
  return
 }
 if(id.startsWith('lpPick')){
  let u=mp.choices[n]
  if(u){u[5](run);run.mods[u[3]]=(run.mods[u[3]]||0)+1;mp.upgrades[mp.active]++}
  if(mp.coop)run.stage++
  if(++mp.pick<(mp.drafters?.length??2))localDraft();else localStage()
  return
 }
 if(id.startsWith('lpBest')){s.bestOf=bestOfChoices[n];s.launchAt=0;s.seats.forEach(x=>x.ready=false)}
 if(id.startsWith('lpRule')){
  // Clicking the selected rule again opens or closes its description.
  if(s.rule===n+1)s.about=!s.about
  else{s.rule=n+1;s.launchAt=0;s.seats.forEach(x=>x.ready=false)}
 }
 if(id.startsWith('lpSplit'))s.vertical=!!n
 let m
 if((m=id.match(/^lpInfo(\d)$/))){const seat=s.seats[+m[1]];seat.info=!seat.info;lobby();$('overlay').scrollTop=scroll;return}
 if((m=id.match(/^lpBinds(\d)$/))){seatBindings(+m[1]);return}
 if((m=id.match(/^lpHud(\d)$/))){sfx('select');seatHudPage(+m[1],'shudT'+settings.seatHud[+m[1]][0]);return}
 if((m=id.match(/^lpCycH(\d)(\d)$/))){const k=+m[1];s.seats[k].row=HUD_ROW;cycleHud(k,+m[2]?1:-1);lobby();$('overlay').scrollTop=scroll;return}
 if((m=id.match(/^lp(CycJ|CycP|Ready|Join|Drop)(\d)/))){
  const k=+m[2],seat=s.seats[k]
  s.launchAt=0
  if(m[1]==='Join'&&!s.seats.some(x=>x.dev===KB)){if(seat.dev==null)s.seats[k]={dev:KB,row:0,ready:false}}
  else if(m[1]==='Drop')s.seats[k]={dev:null,row:0,ready:false}
  else if(m[1]==='Ready'){if(seat.ready)seat.ready=false;else if(seat.dev!=null){readySeat(k);return}}
  else if(m[1]==='CycJ'){seat.ready=false;seat.row=0;cycleJet(k,n?1:-1)}
  else if(m[1]==='CycP'){const row=+id.at(-2);seat.ready=false;seat.row=row+1;cyclePaint(k,row,n?1:-1)}
 }
 if(id.startsWith('lpColor')){
  const slot=+id.at(-3),row=+id.at(-2),jet=inspected
  const paint=slot?settings.wingPaint:settings.paint
  paint[jet]??=[5,1,8];paint[jet][row]=n;save()
 }
 if(sub==='hangar'){
  hangar(inspected);$('overlay').scrollTop=scroll
  if(!padActive)$('panel').querySelector('[data-act="'+id+'"]')?.focus({preventScroll:true})
 }else{lobby();$('overlay').scrollTop=scroll}
}
function localControls(p,device){
 let down=new Set(),edge=new Set(),axis={x:0,y:0,rudder:0,throttle:0}
 if(!device){down=new Set(keys);edge=new Set(pressed)}
 else{
  const dead=v=>abs(v)<T.dead/100?0:Math.sign(v)*min(1,(abs(v)-T.dead/100)/(1-T.dead/100))
  const prof=padProfile(p.seat??p.id)
  const [x,y,r,t]=prof.axes.map(a=>dead(device.axes[abs(a)-1]||0)*Math.sign(a))
  axis={x,y:-y,rudder:abs(r)>abs(t)?r:0,throttle:abs(t)>abs(r)?-t:0}
  prof.binds.forEach((b,i)=>{
   if(b!=null&&device.b[b]){
    const k=flightActions[i][0];down.add(k);if(!p.buttons.has(k))edge.add(k)
   }
  })
  const menu=padPauseButton(prof.binds)
  if(menu>=0&&device.b[menu]){down.add('KeyP');if(!p.buttons.has('KeyP'))edge.add('KeyP')}
  p.buttons=down
 }
 return {keys:down,pressed:edge,axis}
}
// Split-screen cards. The downed pilot's half dims to red and names who
// did it; the other half calls the round.
function causeText(p){
 const by=p.lastBy,foe=by&&mp.players[by.by]
 if(p.cause==='crash')return 'Crashed into '+(p.g.impactSource==='ROTOR'?'a rotor':'cover')
 if(p.cause==='forced')return 'Forced into cover by '+pilotName(foe)
 if(foe)return 'Shot down by '+pilotName(foe)+'  /  '+foe.r.jet.name+'  /  '+by.weapon
 return 'Airframe lost'
}
function cardText(k,text,x,y,size,color,font='Race'){
 k.font=size+'px '+font;k.textAlign='center';k.fillStyle='#030714';k.fillText(text,x+3,y+3);k.fillStyle=color;k.fillText(text,x,y)
}
function downCard(k,p){
 const m=mp,s=min(W/640,H/360,1.6)
 k.fillStyle='#3a0614a8';k.fillRect(0,0,W,H)
 k.fillStyle='#02060fd0';k.fillRect(0,H*.36,W,H*.3)
 k.fillStyle='#ff2453';k.fillRect(0,H*.36,W,3*s);k.fillRect(0,H*.66-3*s,W,3*s)
 cardText(k,m.coop?'PILOT DOWN':p.cause==='shot'?'SHOT DOWN':'WRECKED',W/2,H*.5,round(46*s),'#ff5577')
 k.font=round(14*s)+'px LCD';k.textAlign='center';k.fillStyle='#ffd9e0'
 k.fillText((m.coop?'Wingman: bomb a red repair pad to revive you':causeText(p)).toUpperCase(),W/2,H*.5+26*s)
 if(!m.coop){
  k.fillStyle=seatTint[p.seat]
  const sc=m.score.map((v,i)=>v+(m.outcome?.winner===i?1:0)),o=m.players.find(q=>q!==p)
  k.fillText(m.players.length===2?pilotName(p)+'   '+sc[p.id]+'  :  '+sc[o.id]+'   '+pilotName(o):pilotName(p)+'   '+sc[p.id]+' of '+m.goal+' wins',W/2,H*.5+48*s)
 }
}
function roundCallout(k,p){
 const m=mp,o=m.outcome,s=min(W/640,H/360,1.6),won=o.winner===p.id,draw=o.winner<0
 if(m.coop&&o.winner>=0)return cardText(k,'STAGE CLEAR',W/2,H*.3,round(40*s),seatTint[p.seat])
 const others=m.players.filter(q=>q!==p),wiped=others.every(q=>q.down)
 const title=draw?(m.coop?'WING LOST':'DRAW'):won?(wiped?'KNOCKOUT':'ROUND WON'):'ROUND LOST'
 cardText(k,title,W/2,H*.3,round(44*s),draw?'#e6ecff':won?seatTint[p.seat]:'#ff7893')
 // The last pilot this one shot down, if any, otherwise the round result.
 const victim=others.filter(q=>q.down&&q.lastBy?.by===p.id).sort((a,b)=>b.lastBy.at-a.lastBy.at)[0]
 const line=m.coop?o.msg:victim?'You shot down '+pilotName(victim)+'  /  '+victim.lastBy.weapon:!won&&o.winner>=0?pilotName(m.players[o.winner])+' wins the round':o.msg
 k.font=round(13*s)+'px LCD';k.textAlign='center';k.fillStyle='#e6ecff'
 k.fillText(line.toUpperCase(),W/2,H*.3+24*s)
}
// Screen windows, in CSS pixels, one per pilot in match order. Two pilots
// split top/bottom or side by side. Three use the same choice: top/bottom
// is a T (P1 across the top) and side by side an E (P1 down the left).
// Four get a 2 x 2 grid.
function paneRects(n,side,w,h){
 const W2=round(w/2),H2=round(h/2)
 if(n<=1)return [[0,0,w,h]]
 if(n===2)return side?[[0,0,W2,h],[W2,0,w-W2,h]]:[[0,0,w,H2],[0,H2,w,h-H2]]
 if(n===3)return side?[[0,0,W2,h],[W2,0,w-W2,H2],[W2,H2,w-W2,h-H2]]:[[0,0,w,H2],[0,H2,W2,h-H2],[W2,H2,w-W2,h-H2]]
 return [[0,0,W2,H2],[W2,0,w-W2,H2],[0,H2,W2,h-H2],[W2,H2,w-W2,h-H2]]
}
// Who a downed pilot watches until the round ends: whoever shot them down,
// or else the first pilot still flying.
function spectating(p){
 const by=p.lastBy&&mp.players[p.lastBy.by]
 return by&&!by.down?by:alivePilots()[0]||null
}
function localView(){
 const m=mp,c=m.canvas,k=m.ctx,n=m.players.length
 const rects=paneRects(n,m.vertical,innerWidth,innerHeight)
 // One 3D buffer at the widest pane's aspect serves every pane. The vertical
 // field of view is fixed, so a narrower pane shows the buffer's centre.
 const wide=max(...rects.map(r=>r[2]/r[3])),wh=round(min(n>2?(n>3?260:300):360,640/wide)),ww=round(wh*wide)
 const key=innerWidth+'x'+innerHeight+':'+n+(m.vertical?'s':'t')
 if(m.sized!==key){
  m.sized=key;c.width=innerWidth;c.height=innerHeight
  hud.width=max(...rects.map(r=>r[2]));hud.height=max(...rects.map(r=>r[3]))
  screen3.width=sky.width=ww;screen3.height=sky.height=wh
  k.imageSmoothingEnabled=false
 }
 for(const p of m.players){
  const [x,y,pw,ph]=rects[p.id]
  W=pw;H=ph;aspect=pw/ph;scale=min(H/710,W/1010)*T.hud/100
  k.save();k.translate(x,y);k.beginPath();k.rect(0,0,W,H);k.clip()
  const watch=p.down&&!m.outro?spectating(p):p
  if(watch){
   seat(watch);render()
   const cw=min(ww,wh*aspect),sx=(ww-cw)/2
   k.drawImage(sky,sx,0,cw,wh,0,0,W,H);k.drawImage(screen3,sx,0,cw,wh,0,0,W,H);k.drawImage(hud,0,0,W,H,0,0,W,H)
   if(watch!==p)spectateBar(k,p,watch)
   else if(p.down)downCard(k,p)
   else{
    if(m.outro)roundCallout(k,p)
    peerMarkers(k,p)
   }
  }else{
   k.fillStyle='#080f21';k.fillRect(0,0,W,H)
   downCard(k,p)
  }
  const wins=m.score[p.id]
  const status=m.coop?(alivePilots().length<n?'WING DOWN • RAID RED PAD':'STAGE '+p.r.stage):n===2?m.score.join(' : '):wins+(wins===1?' WIN':' WINS')
  const text=pilotName(p)+'  '+p.r.jet.name+'   '+status,tw=max(208,k.measureText(text).width+24)
  k.font='bold 12px monospace';k.textAlign='center';k.fillStyle='#02091bdf';k.fillRect(W/2-tw/2,H-19,tw,19);k.fillStyle=seatTint[p.seat];k.fillText(text,W/2,H-5)
  k.strokeStyle='#091125';k.lineWidth=4;k.strokeRect(0,0,W,H);k.restore()
 }
 const lead=alivePilots()[0]||m.players[0]
 const [,,lw,lh]=rects[lead.id];W=lw;H=lh;aspect=lw/lh;seat(lead)
}
// A tag over every other pilot in view, or on the edge when behind.
function peerMarkers(k,p){
 for(const q of mp.players){
  if(q===p||q.down)continue
  const v=view(q.g.p),d=round(dist(p.g.p,q.g.p)),a=screen(v),behind=v[2]<=1
  let tx=clamp(a[0],53,W-53),ty=clamp(a[1]-24,48,H-48)
  if(behind){tx=v[0]<0?54:W-54;ty=H*(.5+.08*q.id)}
  k.font='bold 12px monospace';k.textAlign='center';k.fillStyle='#030920df';k.fillRect(tx-49,ty-12,98,18)
  k.fillStyle=mp.coop?'#66ffcd':seatTint[q.seat];k.fillText((behind?'REAR ':'')+pilotName(q)+' '+d+'m',tx,ty+1)
 }
}
function spectateBar(k,p,watch){
 const s=min(W/640,H/360,1.6)
 k.fillStyle='#3a061470';k.fillRect(0,0,W,H)
 k.fillStyle='#02060fd8';k.fillRect(0,H*.12,W,52*s)
 k.fillStyle='#ff2453';k.fillRect(0,H*.12,W,2*s);k.fillRect(0,H*.12+52*s-2*s,W,2*s)
 cardText(k,mp.coop?'PILOT DOWN':p.cause==='shot'?'SHOT DOWN':'WRECKED',W/2,H*.12+26*s,round(24*s),'#ff5577')
 k.font=round(11*s)+'px LCD';k.textAlign='center';k.fillStyle='#ffd9e0'
 k.fillText((mp.coop?'Bomb a red repair pad to revive  /  ':causeText(p)+'  /  ')+'Watching '+pilotName(watch),W/2,H*.12+43*s)
}
function localFrame(now){
 const m=mp
 Pads.poll(now)
 const seats=m.seats||(m.seats=m.devices.map(dev=>({dev,src:dev})))
 const devices=seats.map((x,k)=>seatPad(seats,k))
 if(devices.includes(undefined)){pause();return}
 const controls=m.players.map(p=>localControls(p,devices[p.id]))
 if(controls.some(c=>c.pressed.has('KeyP'))){pause();return}
 if(m.outro&&now>=m.outroEnd){m.outro=false;localScore();return}
 const physical=[...keys]
 // A knockout plays out in slow motion before the round card.
 let dt=clamp((now-last)/1000,0,.1)*(m.outro?.32:1);last=now
 while(dt>0&&(!m.outcome||m.outro)){
  let t=min(dt,1/90);localTick(t,controls);dt-=t
  for(const c of controls)c.pressed.clear()
 }
 keys.clear();for(let k of physical)keys.add(k);pressed.clear()
 for(const p of m.players){
  if(p.g.hurt>.08&&!p.buzz){
   devices[p.id]?.raw?.vibrationActuator?.playEffect?.('dual-rumble',{duration:100,strongMagnitude:.48,weakMagnitude:.3})?.catch?.(()=>{})
  }
  p.buzz=p.g.hurt>.08
 }
 if(m.outcome&&!m.outroEnd){m.outro=true;m.outroEnd=now+(m.coop?1500:2400);sfx(m.outcome.winner>=0?'select':'tick')}
 Radio.thrust(G.v/G.base,G.burn,G.danger,.6);localView()
}
window.addEventListener?.('gamepaddisconnected',e=>{
 if(sub!=='lobby')return
 Pads.poll(performance.now()+.001)
 const seat=lobbyState.seats.find((x,k)=>x.dev===e.gamepad.index||x.dev==='deck'&&!seatPad(lobbyState.seats,k))
 if(seat){Object.assign(seat,{dev:null,ready:false,row:0});lobbyState.launchAt=0;lobby('A controller disconnected. Press A to rejoin.')}
})
