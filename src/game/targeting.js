// Durations are relative to the tuning slider. Each sight keeps a separate ready state.
const gunTimes=[.16,.10,.34,.18,.20,.22]
const rackProfiles=[
 ['Strike',.29,.62,1.08],['Pursuit',.43,.18,1],['Salvo',.26,.26,.78],
 ['Suppression',.18,.38,.91],['Chain',.39,.27,.94],['Drain',.48,.48,1.23]
]
const airContact=e=>e?.type==='Jet'||e?.type==='Ace'||e?.type==='Engine'
const ewActive=g=>activeKit(g,4)
const gunTime=()=>gunTimes[run.primary]*run.lock/.4
function lockTime(g,e=g.enemy){return rackProfiles[run.secondary][airContact(e)?2:1]*run.lock/.4}
function rackRange(){return T.range*rackProfiles[run.secondary][3]*Math.pow(1.15,run.mods.reach||0)}
function lockRange(){return max(mains[run.primary][5],rackRange())}
function inScreen(g,p){
 if(cam&&cam.b){
  const [x,y,z]=screen(view(p))
  return z>1&&x>=0&&x<=W&&y>=0&&y<=H
 }
 const [x,y,z]=see(g.b,subV(p,g.p))
 return z>0&&abs(x)<z*aspect*.62&&abs(y)<z*.56
}
function aim(){
 let g=G,top=Infinity,best=null
 const beam=activeKit(g,5),wide=beam&&run.tier>=2
 g.links.length=0
 for(let e of g.foes){
  if(e.sealed||e.protect>0||e.finish||e.hp<=0||e.done||!g.level&&!g.progress&&g.nav?.kind==='REACH'&&g.clock<4&&g.marks.includes(e))continue
  let [x,y,z]=see(g.b,subV(e.p,g.p))
  if(z<2)continue
  if(activeKit(g,5)&&(e===g.target||e.kind==='BOMB'||e.cache))continue
  const kept=e===g.enemy,margin=kept?1.13:1
  const reach=e===g.target?35:4
  const inside=beam?abs(x)<=T.width*z*beamBox&&abs(y)<=T.height*z*beamBox:abs(x)<=(T.width*z+reach)*margin&&abs(y)<=(T.height*z+reach)*margin
  if(!(beam?inside&&z<=mains[run.primary][5]&&inScreen(g,e.p):inside&&z<=lockRange())||blocked(g.p,e.p))continue
  if(wide)g.links.push(e)
  const cost=hypot(x,y)/z+z/5200+(inside?0:1.3)-(e.pattern==='joust'?.13:0)-(kept?.16:0)-(e===g.target?.82:e===g.nav?.45:e.kind?.2:0)
  if(cost<top){top=cost;best=e}
 }
 if(wide){
  g.links.sort((a,b)=>a===best?-1:b===best?1:dist(a.p,g.p)-dist(b.p,g.p))
  g.links.splice(3)
  for(const e of g.links)e.seen=e.wasLocked=true
 }
 return best
}
function updateSight(g,e,dt){
 const prev=g.locked
 g.gunLocked=g.locked=false
 if(!e&&g.enemy&&g.enemy.hp>0&&!g.enemy.done&&!g.enemy.finish&&g.lockGrace>0){
  g.lockGrace=max(0,g.lockGrace-dt);return
 }
 const changed=e!==g.enemy
 if(changed){g.enemy=e;g.lock=0}
 if(!e)return
 g.lockGrace=T.lockGrace
 const instant=activeKit(g,5)&&run.tier>=1
 const z=dot(subV(e.p,g.p),g.b.f)
 g.lock=instant?max(lockTime(g),gunTime()):g.lock+dt
 g.gunLocked=g.lock>=gunTime()&&z<=mains[run.primary][5]
 g.locked=g.lock>=lockTime(g)&&z<=rackRange()
 if(g.gunLocked||g.locked)e.seen=e.wasLocked=true
 if(g.locked&&(!prev||changed)&&(!g.lockSound||g.clock>=g.lockSound)){sfx('lock');g.lockSound=g.clock+.17}
}
function bombSite(){
 const t=G.target
 if(t&&!t.done&&!t.pending&&abs(t.p[2]-G.p[2])<175&&abs(t.p[0]-G.p[0])<135&&G.p[1]>t.p[1]+8)return t
 if(G.boss&&!G.boss.dead)for(const pad of G.boss.supply)if(pad.cache&&!pad.pending&&G.clock>=pad.ready&&G.p[1]>pad.p[1]+9&&hypot(pad.p[0]-G.p[0],pad.p[2]-G.p[2])<pad.zone)return pad
 return G.marks.find(m=>!m.done&&!m.pending&&!m.sealed&&m.kind==='BOMB'&&hypot(m.p[0]-G.p[0],m.p[2]-G.p[2])<(m.zone||T.zone)&&G.p[1]>(m.zone?m.p[1]+9:19))
}
