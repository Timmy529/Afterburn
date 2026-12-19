const white='#f9fdff',red='#ff4766',lime='#b1ff72',dark='#050d22de'
function label(s,x,y,px,col=white,align='left',font='Display'){
 let c=ctx;if(font==='Mono'||font==='Display'){px*=font==='Display'?.833:.97;font='LCD';s=String(s).toUpperCase().replaceAll('−','-')}c.font=px+'px '+font+',sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.shadowColor='#03081eda';c.shadowBlur=3;c.shadowOffsetY=1.3;c.fillText(s,x,y);c.shadowBlur=0;c.shadowOffsetY=0
}
function line(x,y,X,Y,col,w=1){
 let c=ctx;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function poly(pts,col){
 ctx.fillStyle=col;ctx.beginPath();for(const p of pts)ctx.lineTo(...p);ctx.closePath();ctx.fill()
}
function plate(x,y,w,h,col=dark,d=11){
 poly([[x,y],[x+w,y],[x+w,y+h-d],[x+w-d,y+h],[x,y+h]],col)
}
const secondaryInk=()=>hex(accentColor())
const dimMeter=()=>hex(blendToward(0x091326,accentColor(),.24))
function bar(x,y,w,h,p,col,n=20){
 const fill=w*clamp(p,0,1),tip=col===ink()?secondaryInk():ink()
 ctx.fillStyle=dimMeter();ctx.fillRect(x,y,w,h)
 ctx.fillStyle=col;ctx.fillRect(x,y,fill,h)
 const cap=min(fill,max(2,w*.055))
 ctx.fillStyle=tip;ctx.fillRect(x+fill-cap,y,cap,h)
 ctx.fillStyle='#ffffff61';ctx.fillRect(x,y,w*clamp(p,0,1),h*.23);ctx.fillStyle='#091326e5'
 for(let j=1;j<n;j++)ctx.fillRect(x+w*j/n,y,1.6,h)
}
function corners(x,y,w,h,col,l,thick){
 let c=ctx;c.lineWidth=thick;c.strokeStyle=col
 c.beginPath()
 for(let s of [-1,1])for(let t of [-1,1]){
  let a=x+w*s,b=y+h*t;c.moveTo(a-l*s,b);c.lineTo(a,b);c.lineTo(a,b-l*t)
 }c.stroke()
}
// Four L brackets on a square of half size d, turned by angle a. At 45°
// they read as a diamond, upright as a box with the crosshair lines cut.
function brackets(x,y,d,a,col,l,thick){
 const c=ctx,p=k=>{const t=a+PI/4+k*PI/2;return [x+Math.SQRT2*d*cos(t),y+Math.SQRT2*d*sin(t)]}
 c.lineWidth=thick;c.strokeStyle=col;c.lineCap='square';c.beginPath()
 for(let k=0;k<4;k++){
  const [ax,ay]=p(k),[bx,by]=p(k+1),[zx,zy]=p(k+3),f=l/(2*d)
  c.moveTo(ax+(zx-ax)*f,ay+(zy-ay)*f);c.lineTo(ax,ay);c.lineTo(ax+(bx-ax)*f,ay+(by-ay)*f)
 }
 c.stroke();c.lineCap='butt'
}
// Lock colors follow the loadout: one per primary (its tracer hue) and one
// per secondary (its missile hue). When a pairing lands too close, missile
// lock goes white so the two never read alike.
const gunInks=['#ffd84a','#ff6f9a','#5ff2ff','#ffa43a','#c08cff','#b1ff72']
const missileInks=['#ff4a3a','#ffffff','#4a9bff','#b46bff','#36ffc8','#ff55ce']
const gunInk=()=>gunInks[run.primary]||lime
function rackInk(){
 const a=gunInk(),b=missileInks[run.secondary]||'#ffed71'
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),[p,q]=[rgb(a),rgb(b)]
 return hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<120?white:b
}
// Target marks, no text needed. Tracking: a thin diamond. Gun lock: the
// diamond turns upright into a box of four green L's. Missile lock: a
// crosshair with a dot on the target inside it.
function lockMarks(g,x,y,d,hot,lock){
 const gun=g.gunLocked||g.locked,turn=gun?easeIn(clamp((g.lock-gunTime())/.14,0,1)):0
 const a=PI/4*(1-turn),size=d*(1.06-.16*turn)
 brackets(x,y,size,a,'#050d22b0',d*.55,gun?6:4.5)
 brackets(x,y,size,a,gun?gunInk():hot,d*.55,gun?3.2:1.8)
 if(!g.locked)return
 const r0=d*.22,r1=d*.62
 for(const [s,t] of [[1,0],[-1,0],[0,1],[0,-1]]){
  line(x+s*r0,y+t*r0,x+s*r1,y+t*r1,'#050d22b0',5)
  line(x+s*r0,y+t*r0,x+s*r1,y+t*r1,lock,2.6)
 }
 ctx.beginPath();ctx.arc(x,y,max(2.6,d*.075),0,TAU);ctx.fillStyle=lock;ctx.fill()
 ctx.lineWidth=1.5;ctx.strokeStyle='#050d22b0';ctx.stroke()
}
function ring(x,y,r,col,l=1,s=-PI/2,t=PI*1.5){
 ctx.beginPath();ctx.arc(x,y,r,s,t);ctx.strokeStyle=col;ctx.lineWidth=l;ctx.stroke()
}
function throttleTag(g){
 if(g.drift)return T.sling?'DRIFT '+round((g.bankCharge||0)*100)+'%':'DRIFT'
 return g.boost?'BURN':g.release?'SLING':'THR '+round(run.throttle)+'%'
}
function rushFX(g,color){
 let c=ctx,q=max(g.burn,g.driftT*.75,g.snap*2.1,g.parryFx*1.85),t=g.clock
 let x=W*.5,y=H*cam.cy,s=min(W,H)
 if(g.hurt>0||q>.03||g.whiff){
  let a=g.hurt||g.whiff?red:color,k=c.createRadialGradient(x,y,s*.18,x,y,hypot(W,H)*.53)
  k.addColorStop(0,a+'00');k.addColorStop(.58,a+'10');k.addColorStop(1,a+'fa')
  c.globalAlpha=clamp(max(.54*q,g.hurt*2.1,g.whiff*2.7),0,1);c.fillStyle=k;c.fillRect(0,0,W,H);c.globalAlpha=1
 }
 if(g.race&&T.lines&&mode==='play'){
  // Faint, speed-locked streaks occupy only the far left and right edges.
  const motion=clamp((g.v/g.base-.36)/.68,0,1)
  const depth=g.pathLength*.004
  for(let i=0;i<min(16,T.lines*.32);i++){
   const f=(depth*(1+i%4*.13)+.618*i)%1,d=.62+.46*f*f
   const dx=(i%2?1:-1)*W*.5,dy=H*(.66*sin(i*2.13)+.09)
   const tail=d+motion*(.04+.17*f)
   c.globalAlpha=(1-min(1,q))*.47*motion*f
   line(x+dx*d,y+dy*d,x+dx*tail,y+dy*tail,i%3?white:color,s/490)
  }
  c.globalAlpha=1
 }
 if(q>.03){
  for(let i=0;i<T.lines;i++){
   let a=3.8832*i+g.bank*.18,r=((t*(1.2+i%6*.21)+i*.754877)%1)
   let d=.28+r*r*.82,dx=cos(a)*W*.68,dy=sin(a)*H*.72
   let b=d+(.02+r*.15)*(q+g.snap)
   c.globalAlpha=min(.88,q*r)
   line(x+dx*d,y+dy*d,x+dx*b,y+dy*b,i%4?color:white,(1.2+(i%3))*s/720)
  }
  c.globalAlpha=1
 }
 // One sharp pink-white exposure and a red decay, behind the instruments.
 const hitAge=g.clock-(g.missileHit??-1)
 if(settings.flash&&T.flash&&hitAge>=0&&hitAge<.23){
  const k=hitAge/.23
  c.save()
  c.fillStyle=hitAge<.044?'#ffe4e9':'#ff184b'
  c.globalAlpha=(hitAge<.044?.78:.57)*T.flash*.01*(1-k)**1.55
  c.fillRect(0,0,W,H)
  c.restore()
 }else if(settings.flash&&g.impact>.03){
  c.globalAlpha=g.impact*.0034*T.flash;c.fillStyle=g.hurt?red:white;c.fillRect(0,0,W,H);c.globalAlpha=1
 }

}
function radar(x,y,r){
 let g=G,c=ctx,a=Math.atan2(g.b.f[0],g.b.f[2]),C=cos(a),S=sin(a)
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=dark;c.fill();c.clip()
 ring(0,0,r-1,ink(),3);ring(0,0,r*.55,'#cee9ff55')
 line(0,-r,0,r,'#cee9ff33');line(-r,0,r,0,'#cee9ff33')
 poly([[0,0],[-.73*r,-r],[.73*r,-r]],ink()+'22')
 function at(p,bound=false){
  let d=subV(p,g.p),k=r/(bound?max(800,hypot(d[0],d[2])*1.12):800)
  return [(d[0]*C-d[2]*S)*k,-(d[0]*S+d[2]*C)*k]
 }
 for(let b of g.solids){
  let [x,y]=at(b.p)
  if(hypot(x,y)>r+10)continue
  c.save();c.translate(x,y);c.rotate(-a);c.fillStyle=b.p[1]+b.s[1]>g.p[1]?'#96a7d477':'#99a9eb2b'
  c.fillRect(-b.s[0]*r/800,-b.s[2]*r/800,2*b.s[0]*r/800,2*b.s[2]*r/800);c.restore()
 }
 for(let e of g.foes)if(e.hp>0&&!e.kind&&!e.finish){
  let [x,y]=at(e.p);c.fillStyle=e.type==='Ace'?'#ff8dea':red;c.fillRect(x-2.5,y-2.5,5,5)
 }
 for(let shot of g.bolts)if(!shot.kind&&!shot.chip){
  let [x,y]=at(shot.p,true);ring(x,y,4,red,2)
 }
 for(const m of supplyPads(g)){
  let [x,y]=at(m.p,true),ready=m.ready<=g.clock,c=ready?hex(m.c):'#748399'
  ring(x,y,7,c,2);label(ready?m.label[0]:Math.ceil(m.ready-g.clock)+'',x,y,10,c,'center','Mono')
 }
 for(let m of openGoals()){
  let [x,y]=at(m.p,true),b=m===g.nav?6:4
  poly([[x-b,y],[x,y-b],[x+b,y],[x,y+b]],hex(m.c))
  if(b===6)ring(x,y,9,white,1.7)
 }
 poly([[-6,7],[0,-9],[6,7],[0,4]],white);c.restore()
}
function aimVisible(g,e){return !g.lockGrace||g.lockGrace>=T.lockGrace}
// Low hull darkens the periphery gradually without flashing over the target.
function hullEdges(g){
 if(!settings.vignette||mode!=='play'||run.hp>=run.maxHp*.45)return
 const k=clamp(1-run.hp/(.45*run.maxHp),0,1)
 ctx.save()
 ctx.translate(W*.5,H*.5);ctx.scale(W*.5,H*.5)
 const grad=ctx.createRadialGradient(0,0,.55,0,0,1.32)
 grad.addColorStop(0,'#a8001800');grad.addColorStop(.35,'#c801260f')
 grad.addColorStop(.62,'#e9043791');grad.addColorStop(1,'#790022f7')
 ctx.globalAlpha=Math.sqrt(k)*(.82+(settings.flash?.07*sin(g.clock*4.2):0))
 ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2)
 ctx.restore()
}
// Seen contacts are navigation hints only. Lock logic still needs a clear shot.
function contactVectors(g,w,h){
 if(!settings.contacts)return []
 const rx=min(w*.258,h*.302),ry=h*.198,rows=[]
 for(let e of g.foes){
  if(g.race&&dist(e.p,g.p)>740)continue
  if(!(e.hp>0)||e.finish||e.done||e.kind&&!e.mount)continue
  const v=view(e.p),z=v[2],distance=norm(v)
  const sx=v[0]*h*cam.f/max(z,1),sy=-v[1]*h*cam.f/max(z,1)
  const visible=z>2&&z<1560&&abs(sx)<w*.5&&sy>-cam.cy*h&&sy<h*(1-cam.cy)&&distance>=24
  const clear=visible&&!blocked(cam.p,e.p)
  if(clear)e.seen=true
  if(!e.seen||e===g.enemy&&aimVisible(g,e)&&clear)continue
  if(clear&&hypot(sx/rx,sy/ry)<1.03)continue
  let dx=v[0],dy=-v[1]
  const rear=z<=0
  // A contact dead astern stays at six o'clock instead of oscillating left/right.
  if(rear)dy+=(-z)*clamp(1-hypot(dx,dy)/max(1,-z),0,1)*.62
  if(abs(dx)+abs(dy)<.01)dy=1
  let angle=Math.atan2(dy/ry,dx/rx)
  const x=rx*cos(angle)
  let y=ry*sin(angle)
  if(abs(x)<104&&y>0)y=h*(g.bolts.some(b=>!b.kind&&!b.chip&&!b.pass&&!b.dead)?.246:.143)
  rows.push({x,y,angle:Math.atan2(dy,dx),distance,rear,locked:!!e.wasLocked,ace:e.type==='Ace'})
 }
 rows.sort((a,b)=>b.locked-a.locked||a.distance-b.distance)
 const shown=[]
 for(const r of rows){
  if(shown.some(o=>hypot(r.x-o.x,r.y-o.y)<34))continue
  shown.push(r)
 }
 return shown
}
function drawContacts(g,w,h){
 const c=ctx
 for(const r of contactVectors(g,w,h)){
  const col=r.locked?'#ffe268':r.ace?'#ff89d4':'#ff686b'
  c.save();c.translate(w/2+r.x,h*cam.cy+r.y);c.rotate(r.angle)
  c.globalAlpha=r.locked?1:.84
  for(let j=0;j<(r.locked?2:1);j++){
   c.beginPath();c.moveTo(-5,-8);c.lineTo(5,0);c.lineTo(-5,8)
   c.lineJoin='miter';c.strokeStyle='#04132c';c.lineWidth=6;c.stroke()
   c.strokeStyle=col;c.lineWidth=2.85;c.stroke();c.translate(-8,0)
  }
  if(r.rear){c.fillStyle=white;c.fillRect(-4,-2,4,4)}
  c.restore()
 }
}
// A single instrument stays at the sight even under missile pressure.
// Fixed vertical bars flank the pitch ladder. Each pip is one launch.
function gearGauge(g){
 if(g.dewCharge)return 1-g.dewCharge/beamWarmup
 if(g.kitTime)return g.kitTime/(gearDuration()+(g.extended||0))
 if(g.gearCD)return clamp(1-g.gearCD/max(.001,g.coolSpan),0,1)
 return g.charges?1:0
}
function sightCues(g,w,h){
 if(!settings.centerCues&&!g.school)return
 const c=ctx,cx=w/2,cy=h*cam.cy,ratio=run.hp/run.maxHp,gas=activeKit(g,3)?1:g.fuel/run.maxFuel
 const hot=ink(),accent=secondaryInk(),navy='#041127ef',empty=dimMeter()
 const threat=g.bolts.some(a=>!a.kind&&!a.chip&&!a.dead&&!a.decoy)
 const fresh=g.restock!=null&&g.clock-g.restock<.46
 c.save();c.translate(cx,cy);c.lineJoin='round'
 // Inner thermal gauge and four independent bomb jaws.
 const loaded=!g.bombCD,ready=loaded&&bombSite()
 const offset=2+20*g.bombCD/max(.01,g.bombSpan||0)
 const color=ready?lime:loaded?accent:hot
 ring(0,0,16,navy,5,-PI/2,1.5*PI-.001)
 ring(0,0,16,empty,2.6,-PI/2,1.5*PI-.001)
 if(g.heat>0&&settings.gunHeat)ring(0,0,16,g.vent?accent:hex(blendToward(theme(),accentColor(),g.heat)),3,-PI/2,-PI/2+(TAU-.001)*g.heat)
 for(let j=0;j<4;j++){
  const a=(j+.5)*PI/2,x=cos(a),y=sin(a)
  c.save();c.translate(Math.sign(x)*offset,Math.sign(y)*offset)
  for(const [paint,width] of [[navy,4.5],[color,loaded?2.4:1.7]]){
   ring(0,0,21,paint,width,a-.56,a+.56)
   line(x*21,y*21,x*29,y*29,paint,width)
  }
  c.restore()
 }
 const online=g.kitTime>0,charging=g.dewCharge>0
 for(let i=0;i<run.capacity;i++){
  const x=(i-(run.capacity-1)/2)*15,y=-30
  const diamond=(size,color)=>poly([[x,y-size],[x+size,y],[x,y+size],[x-size,y]],color)
  diamond(7,navy)
  diamond(5.5,charging||online?hot:i<g.charges?accent:dimMeter())
  if(i>=g.charges)diamond(3.1,navy)
 }
 if(charging||online||g.gearCD){
  const k=gearGauge(g),n=run.capacity*7.5
  line(-n,-41,n,-41,navy,5)
  if(k>0)line(-n,-41,-n+n*2*k,-41,charging||online?hot:accent,2.6)
 }
 const armor=hot,fuel=accent
 for(const side of [-1,1]){
  const x=side*158,p=clamp(side<0?ratio:gas,0,1)
  c.fillStyle=navy;c.fillRect(x-5,-34,10,68)
  c.fillStyle=empty;c.fillRect(x-3,-32,6,64)
  c.fillStyle=side<0?armor:fuel;c.fillRect(x-3,32-p*64,6,64*p)
  c.fillStyle=side<0?fuel:armor;c.fillRect(x-3,32-p*64,6,min(3,p*64))
  if(p<(side<0?.31:.19)&&sin(g.clock*12)>0)corners(x,0,7,36,c.fillStyle,4,2)
  c.fillStyle=navy
  for(const y of [-16,0,16])c.fillRect(x-3,y-1,6,2)
 }
 if(run.mods.regen&&run.hp<floor(run.maxHp/2)&&g.clock-(g.lastHit||0)>=9){
  line(-174,0,-166,0,lime,2);line(-170,-4,-170,4,lime,2)
 }
 if(maxStyle(g)){
  const y=28-(g.clock*66)%55
  for(let i=0;i<2;i++){
   line(166,y+4+i*8,170,y+i*8,lime,2)
   line(170,y+i*8,174,y+4+i*8,lime,2)
  }
 }
 const cell=min(10,96/run.rack)
 for(let i=0;i<run.rack;i++){
  const full=activeKit(g,1)||i<g.ammo,newRound=fresh&&full&&i>=g.ammo-g.gained
  const x=round((i-(run.rack-1)*.5)*cell)
  c.fillStyle=navy;c.fillRect(x-4,24,8,11)
  c.fillStyle=full?(newRound||g.locked||activeKit(g,1)?accent:g.missCD?hex(blendToward(theme(),0x081227,.43)):hot):empty
  c.fillRect(x-2,26,4,7)
  if(newRound)line(x-3,37,x+3,37,accent,2)
 }
 if(g.gun>0&&g.gunSpan>.13&&!g.vent){
  const t=clamp(1-g.gun/g.gunSpan,0,1)
  for(const s of [-1,1]){
   line(s*38,0,s*61,0,dark,5)
   line(s*38,0,s*(38+23*t),0,hot,2)
  }
 }
 if(g.drift&&T.sling){
  const power=g.bankCharge||0,ready=driftReady(g)
  c.fillStyle=navy;c.fillRect(-43,40,86,8)
  bar(-41,42,82,4,power,ready?accent:hot,8)
  if(ready)corners(0,44,46,5,accent,4,2)
 }
 if(!threat){
  const site=bombSite()
  const text=site&&!g.bombCD?inputHint('KeyB','TAP')+(site.cache?'  '+padCaption(site):'  BOMB'):
   g.locked&&(activeKit(g,1)||g.ammo)&&!g.missCD?inputHint('KeyK','FIRE'):null
  if(text){
   const n=max(33,text.length*5.1+8),color=site?.cache?hex(site.c):'#ffda58'
   plate(-n,60,n*2,23,navy,5)
   label(text,0,72,16,color,'center','Mono')
  }
 }
 c.restore()
}
function guidance(g,w,h,u){
 let cx=w/2,cy=h*cam.cy,hot=ink(),mult=activeKit(g,5)||g.dewCharge?beamBox:1,bw=h*cam.f*T.width*mult,bh=h*cam.f*T.height*mult,lock=g.locked?rackInk():hot
 let alertY=g.boss?max(146,h*.19):h*.164
 let center=(s,y,p=22,col=white)=>label(s,cx,y,p,col,'center')
 if(mult!==1||settings.fullHUD||g.school||g.enemy||g.fire)corners(cx,cy,bw,bh,'#081b32a8',24,5)
 if(mult!==1||settings.fullHUD||g.school||g.enemy||g.fire)corners(cx,cy,bw,bh,lock,24,2.3)
 const glint=hex(paletteShine())
 if(uiHighlight()){
  line(cx-12,cy,cx-5,cy,white,4);line(cx+5,cy,cx+12,cy,white,4);line(cx,cy-7,cx,cy+5,white,4)
 }
 line(cx-12,cy,cx-5,cy,glint,2);line(cx+5,cy,cx+12,cy,glint,2);line(cx,cy-7,cx,cy+5,glint,2)
 if(g.hit)for(let s of [-1,1])for(let t of [-1,1])line(cx+12*s,cy+12*t,cx+21*s,cy+21*t,'#ffef9a',3)
 if(!g.race)for(let m of openGoals()){
  if(!settings.fullHUD&&m!==g.nav)continue
  let a=m===g.nav,d=view(m.p),[x,y,z]=screen(d);x/=u;y/=u
  let off=z<1||x<55||x>w-55||y<74||y>h-91,col=hex(m.c)
  if(off&&!a)continue
  if(off){
   let dx=d[0],dy=-d[1]
   if(z<0&&abs(dx)<abs(z)*.24)dx=(Math.sign(dx)||1)*abs(z)*.24
   let mag=hypot(dx,dy)||1;dx/=mag;dy/=mag
   let k=min((w/2-99)/(abs(dx)||.001),(dy>0?h-cy-182:cy-155)/(abs(dy)||.001))
   x=cx+dx*k;y=cy+dy*k
   if(x>w-301||x<320)y=clamp(y,touch&&x<320?348:214,h-193)
   ctx.save();ctx.translate(x,y-18);ctx.rotate(Math.atan2(dy,dx))
   for(let j=0;j<2;j++)poly([[13+j*13,-14],[31+j*13,0],[13+j*13,14],[19+j*13,0]],j?col:white)
   ctx.restore()
  }else if(m.kind!=='REACH'&&m.kind!=='EXIT'||z>600){
   let r=a?14:9
   ctx.save();ctx.translate(x,y);ctx.rotate(PI*.25);corners(0,0,r,r,col,8,a?3:1.6);ctx.restore()
  }else y-=min(cy*.54,h*cam.f*m.radius/z*.94)
  if(a){
   let tx=clamp(x,87,w-87),ty=clamp(y-(off?0:29),55,h-72)
   if(off)ty+=22
   if(!off&&m===g.enemy)continue
   if(abs(tx-cx)<204){
    if(ty<(g.boss?130:107))ty=g.boss?133:111
    if(g.noticeT&&abs(ty-h*.18)<34)ty=h*.18+45
    if(abs(ty-(cy+bh+24))<31)ty=cy+bh-12
   }
   if(tx<375&&ty<129)ty=135
   if(tx>w-321&&ty<198)ty=202
   plate(tx-73,ty-13,146,25,'#020a20b8',6)
   label(m.kind+' '+round(dist(m.p,g.p))+'M',tx,ty,20,col,'center','Mono')
  }
 }
 let markers=0
 for(let e of g.foes){
  const linked=activeKit(g,5)&&g.links.includes(e)
  if(!e.hp||e.finish||e.done||e.kind&&e!==g.enemy&&!linked)continue
  let [x,y,z]=screen(view(e.p));x/=u;y/=u
  if(z<3||!linked&&z>(g.scan?1620:lockRange())||x<10||x>w-10||y<10||y>h-10)continue
  if(e===g.enemy&&aimVisible(g,e)){
   let d=clamp(h*cam.f*11/z,20,58)
   lockMarks(g,x,y,d,hot,lock)
   if((z<=rackRange()+T.chase||linked)&&!g.locked)ring(x,y,d*1.18,rackInk(),2,-PI/2,-PI/2+TAU*min(1,g.lock/lockTime(g)))
   bar(x-28,y-d*1.18-11,56,5,e.hp/e.max,secondaryInk(),1)
   if((abs(x-cx)>159||!g.bolts.some(a=>!a.kind&&!a.chip&&!a.pass))&&(abs(x-cx)>159||abs(y-d-23-h*.18)>36||!g.noticeT))label((g.locked||g.gunLocked?'':(e.pattern==='joust'?'HEAD ON':(e.label||e.type).toUpperCase())+' ')+round(dist(e.p,g.p))+'M',x,y-d*1.18-23,19,lock,'center','Mono')
   }else if(linked){
    corners(x,y,12,12,'#6bffec',6,2)
    line(x-3,y,x+3,y,'#ffe567',2)
   }else if(g.scan||!blocked(g.p,e.p)){
   if(!g.scan&&!settings.fullHUD&&((e.type==='Ace'&&!g.race)||z>645||markers++>=T.markers))continue
   let c=e.type==='Ace'?'#ff86f5':red,y0=y-clamp(h*cam.f*9/z,10,50)
   if(g.scan||e.jam>0||e.variantGun==='missile')label(e.jam>0?'JAM':(e.label||e.type).toUpperCase()+' '+round(z)+'M',x,y0-19,15,e.jam>0?'#ba94ff':white,'center','Mono')
   poly([[x-8,y0-7],[x,y0],[x+8,y0-7],[x,y0-4]],c)
  }
 }
 drawContacts(g,w,h)
 sightCues(g,w,h)
 warnings(g,w,h,u)
 let site=bombSite()
 let prompt=(s,col)=>{plate(cx-121,cy+bh+9,242,29,dark,7);center(s,cy+bh+24,22,col)}
 if(!settings.centerCues&&!g.bolts.some(a=>interceptable(g,a))){
  if(site&&!g.bombCD)prompt((site.cache?padCaption(site)+' ':'DROP BOMB ')+(touch?'':'['+binding('KeyB')+']'),site.cache?hex(site.c):'#ffe252')
  else if(g.locked)prompt('LOCK  '+(touch?'':'['+binding('KeyK')+'] ')+subs[run.secondary][1].toUpperCase(),lock)
 }
 if(g.ping)ring(cx,cy,h*(1-g.ping),hot,3)
 if(g.altitudeTime>0||g.radarShot){
  const fired=g.radarShot,cy=g.boss?max(154,h*.20):h*.177
  const left=radarRemaining(g),live=!!g.altitudeTime
  const message=fired?'RADAR SAM   /   LOCKED':g.radarArmed?'DIVE   /   NEXT SAM':'RADAR   /   DIVE'
  const p=fired?1-fired.age/radarSpan:left/radarInterval(g)
  plate(cx-177,cy-19,354,38,fired?'#970a2efa':'#5e0a25f2',7)
  label(message,cx+(fired?0:-38),cy,21,white,'center','Mono')
  if(live&&!fired)label(left.toFixed(2)+'s',cx+164,cy,19,'#ffc9a7','right','Mono')
  bar(cx-177,cy+16,354,4,p,secondaryInk(),12)
 }else if(g.oob>.91)center('TURN BACK',h*.22,33,red,'center')
 else if(g.impactT>0){plate(cx-135,alertY-18,270,36,'#9b1230ee');center((g.impactSource||'IMPACT')+'  -'+g.impactLoss+' HULL',alertY,24)}
 else if((!g.race||!g.reward||g.clock-g.reward.at>1.1)&&g.noticeT>0&&(!g.locked||settings.fullHUD||g.race)&&!g.bolts.some(a=>!a.kind&&!a.chip&&!a.pass)){if(g.notice!=='GO')plate(cx-157,alertY-17,314,34,'#020a20b0',7);center(g.notice,alertY,g.notice==='GO'?60:27,g.ink)}
 if(mode==='clear'||mode==='down'){
  let s=mode==='count'?Math.ceil(g.count):mode==='clear'?'STAGE CLEAR':'SIGNAL LOST'
  label(s,cx,cy,mode==='count'?96:65,white,'center','Race')
 }
}
function storesHUD(g,w,h){
 const x=w-267,y=h-114
 const fresh=g.gearFlash!=null&&g.clock-g.gearFlash<.72
 plate(x,y,244,91,'#051022df',11)
 for(let i=0;i<2;i++){
  const key=binding(i?'KeyV':'KeyB'),cy=y+18+42*i
  const active=i&&g.kitTime>0,cd=active?g.kitTime:i?g.gearCD:g.bombCD,empty=i&&!active&&!g.charges&&!g.dewCharge
  const span=g.bombSpan
  const col=i&&!active?secondaryInk():ink()
  const status=i&&g.dewCharge?'CHG':empty&&!cd?'OUT':cd>0?(cd<10?max(.1,cd).toFixed(1):Math.ceil(cd))+'s':'RDY'
  const name=i?equipmentName(true):'Bomb'
  plate(x+12,cy-10,41,20,'#23304b',4)
  label(key,x+32,cy,min(15,58/max(1,key.length)),col,'center','Mono')
  label(name,x+58,cy,min(17,100/name.length),white,'left','Mono')
  label(status,x+229,cy,16,active?lime:empty?red:cd?white:lime,'right','Mono')
  if(i){
   const start=x+171-(run.capacity-1)*10
   for(let j=0;j<run.capacity;j++){
    const px=start+j*10
    poly([[px,cy-6],[px+5,cy],[px,cy+6],[px-5,cy]],j>=g.charges?dimMeter():fresh&&j>=g.charges-g.gearGain?ink():col)
   }
  }
  bar(x+13,cy+14,216,5,i?gearGauge(g):cd?1-cd/max(.01,span):1,col,14)
 }
}
function drawHUD(){
 let g=G,c=ctx,hot=ink(),u=scale,w=W/u,h=H/u
 rushFX(g,hot);hullEdges(g)
 if(mode==='clear'||mode==='draft'||(mode==='count'&&g.intro>0)){transit(g,u);return}
 c.save();c.scale(u,u)
 if(mode==='count'){
  let cx=w/2
  plate(cx-196,32,392,75,dark)
  label(pad(run.stage)+'   /   '+(g.boss?.name||(stages[g.biome])).toUpperCase(),cx,56,30,hot,'center','Race')
  label((g.boss?'TURRETS   /   LINKS   /   CORE':mp?.arena?rules[mp.rule].toUpperCase()+(g.arenaName?'   /   '+g.arenaName.toUpperCase():''):dayNames[g.day].toUpperCase()+'   /   '+(g.lapMeters/1000).toFixed(1)+' KM')+'   /   '+Math.ceil(g.count),cx,86,19,white,'center','Mono')
  bar(cx-186,98,372,4,1-g.count/g.lead,hot,3)
  c.restore();return
 }
 if(g.school||settings.horizon!==false)attitudeHUD(g,w,h)
 vectorPip(g,w,h)
 guidance(g,w,h,u)
 if(g.kitTime>0&&!touch){
  const extra=activeKit(g,5)?g.links.length?'  /  '+g.links.length+' LINKED':'  /  '+inputHint('KeyJ','FIRE'):''
  label(equipmentName(activeKit(g,5)).toUpperCase()+'  ON'+extra+(g.extended?'  +'+g.extended+'s':''),w-34,h-151,15,lime,'right','Mono')
 }
 if(g.swarm){
  plate(w/2-180,h*.26-25,360,52,'#290926e0',6)
  label('SAM SWARM',w/2,h*.26,38,red,'center','Race')
  c.restore();return
 }
 if(g.race){raceHUD(g,w,h);if(g.school)schoolHUD(g,w,h);else if(mode==='play'&&!g.oob&&!g.impactT&&!g.altitudeTime&&!g.radarShot)battleCue(g,w,h);c.restore();impactCel(g);return}
 let ord=pad(run.stage),title=(g.boss?.name||(stages[g.biome])).toUpperCase()
 plate(24,24,307,90);c.fillStyle=hot;c.fillRect(24,24,6,90)
 label(ord+'  /  '+title,44,47,30,white,'left','Race')
 label(mp?.arena?'RIVAL':('ORDERS  '+g.progress+'/'+g.quota),45,78,19,hot,'left','Mono')
 label((g.nav.pilot!=null?g.nav.label:g.nav.kind==='EXIT'?'EXIT':g.nav.kind)+' '+round(dist(g.nav.p,g.p))+'M',314,78,19,hex(g.nav.c),'right','Mono')
 bar(45,97,260,5,mp?.arena?g.nav.hp/g.nav.max:g.progress/g.quota,hot,mp?.arena?12:g.quota)
 plate(24,116,307,26,dark,5)
 label(dayNames[g.day].toUpperCase(),44,129,17,hot,'left','Mono')
 label('ALT '+round(g.p[1])+' / '+g.ceiling+'M',312,129,17,g.altitudeTime?red:white,'right','Mono')
 let timer=max(0,g.timer)
 plate(w/2-127,24,254,56)
 label(g.boss?(g.boss.dead?'EXIT':'BOSS'):mp?.arena?'DOGFIGHT':'HUD',w/2-119,52,mp?.arena?17:g.boss?26:36,g.boss?red:hot,'left','Race');line(w/2-31,36,w/2-31,69,'#ffffff5c')
 label(pad(floor(timer/60))+':'+pad(floor(timer%60))+'.'+floor(timer*10)%10,w/2+46,53,30,timer<15?red:white,'center','Mono')
 radar(w-170,105,80)
 let x=25,y=touch?151:h-151
 plate(x,y,306,125)
 label(round(g.v*3.6),x+15,y+31,49,white,'left','Race')
 label('KM/H',x+118,y+39,18,hot,'left','Mono')
 let tag=throttleTag(g),charging=g.drift&&T.sling>0,accent=charging&&driftReady(g)?secondaryInk():hot
 label(tag,x+282,y+29,24,accent,'right','Race')
 bar(x+198,y+45,84,5,charging?g.bankCharge||0:run.throttle/100,accent,10)
 for(let i of [0,1]){
  let py=y+71+i*31,n=i?g.fuel:run.hp,m=i?run.maxFuel:run.maxHp
  label(i?'FUEL':'HULL',x+16,py,20,white,'left','Mono')
  bar(x+75,py-7,161,13,n/m,i?secondaryInk():hot,16)
  label(Math.ceil(n),x+285,py,19,white,'right','Mono')
 }
 if(!touch){
  storesHUD(g,w,h)
  plate(w-267,h-190,244,72,dark,6)
  const extras=[['J',activeKit(g,5)?'DEW':run.jet.weapon,'∞'],['K',subs[run.secondary][1],activeKit(g,1)?'∞':'×'+pad(g.ammo)]]
  if(settings.fullHUD)extras.push(['L','Parry',g.parryCD?g.parryCD.toFixed(1):'RDY'])
  extras.forEach(([k,s,v],i)=>{
   const py=h-190+(i+.5)*72/extras.length
   label(binding('Key'+k)+'  '+s,w-253,py,16,white,'left','Mono')
   label(v,w-39,py,17,hot,'right',i?'Mono':'sans-serif')
  })
 }else label('MSL '+(activeKit(g,1)?'∞':'×'+pad(g.ammo))+(g.parryCD?'   WAIT':'   PARRY RDY'),44,y+147,20,white,'left','Mono')

 if(settings.fullHUD&&!g.drift&&(g.boost||g.release>.03||run.roll)){
  let text=g.boost?'AFTERBURNER':g.release>.03?'SLINGSHOT':g.rollCD?'ROLL   '+g.rollCD.toFixed(1):'ROLL   '+(touch?'RDY':'['+binding('KeyF')+']')
  label(text,w/2,h-64,26,hot,'center','Race');bar(w/2-96,h-43,192,7,g.fuel/run.maxFuel,secondaryInk(),24)
 }
 combatHUD(g,w,h)
 c.restore()
 impactCel(g)
}
// Hand-inked speed lines change in discrete cels while the simulation pauses.
function impactCel(g){
 if(!settings.flash||!T.flash||!g.cut)return
 let t=g.cutTime,parry=g.cut==='parry',len=parry?.142:.088
 if(t>=len||!parry&&g.cut!=='beam')return
 let c=ctx,n=floor(t/len*3),rand=rng(n*195+43)
 let inverse=n===1,paper=inverse?'#eefaff':'#030414',pen=inverse?'#04051a':'#f3ffff',spot=ink()
 let [x,y,z]=(parry||g.cut==='kill')&&g.impactPoint?screen(view(g.impactPoint)):[W*.5,H*(g.cut==='slide'?.69:.56),1],s=min(W,H)
 if(z<.1||!Number.isFinite(x+y)){x=W*.5;y=H*.52}
 x=clamp(x,0,W);y=clamp(y,0,H)
 if(g.cut==='crash')spot='#ff184f'
 if(g.cut==='beam'){spot='#61f9ff';x=W/2;y=H*cam.cy}
 if(g.cut==='sling')spot='#ffdb45'
 c.save()
 c.globalAlpha=(n===2?.39:1)*T.flash/100*(parry?1:g.cut==='slide'?.34:g.cut==='kill'?.53:.67)
 c.fillStyle=paper;c.fillRect(0,0,W,H)
 c.translate(x,y);c.scale(s,s);c.rotate(g.bank*.25)
 if(g.cut==='beam'){
  for(const side of [-1,1])poly([[0,-.025],[side*.66,-.11],[side*.81,-.055],[side*.12,0],[side*.53,.044],[side*.61,.09],[0,.02]],spot)
  ring(0,0,.074+n*.032,pen,.008)
 }
 if(g.cut==='slide')c.scale(1.8,.42)
 if(g.cut==='sling')c.rotate(.52*g.cutSide)
 if(g.cut==='kill'||g.cut==='crash')for(let i=0;i<22;i++){
  const a=i*TAU/22,r=.072+rand()*.31
  poly([[0,0],[.065*cos(a-.33),.065*sin(a-.33)],[r*cos(a),r*sin(a)]],i%2?spot:pen)
 }
 for(let i=0;i<116;i++){
  let a=TAU*i/116+rand()*.04,tip=(.16+rand()*.41)*(n===1?.69:1)
  let w=.001+rand()**3*.036,pt=(r,d=0)=>[r*cos(a+d),r*sin(a+d)]
  poly([pt(tip),pt(1.66,-w),pt(1.67,w)],i%6===0?spot:pen)
 }
 if(parry){
  c.save();c.scale(g.cutSide,1);c.rotate(-.39+.047*n)
  for(let j=0;j<3;j++){
   let r=.088+.087*j+.019*n
   ring(0,0,r,j===1?spot:pen,j===1?.011:.004,-1.69,3.13)
  }
  for(let i=0;i<16;i++){
   let a=TAU*i/16,r=i%4===0?1.13:.13+rand()*.19
   poly([[0,0],[.055*cos(a-.41),.055*sin(a-.41)],[r*cos(a),r*sin(a)],[.048*cos(a+.37),.048*sin(a+.37)]],i%3===0?spot:pen)
  }
  for(let j=0;j<7;j++){
   let y=(rand()-.5)*.084
   poly([[-1.2,y+.08],[-.11,y-.018],[1.17,y-.085],[.06,y+.016]],j===6?pen:spot)
  }
  c.restore()
 }
 c.restore()
 // Project the actual selected jet and current wing sweep into an ink silhouette.
 let b=fighterPose(g),map=a=>screen(view(localPt(g.p,b,...a))).slice(0,2)
 let faces=[]
 airframe(run.jet.i,g.sweep,theme(),(a,b,d,col,m,e)=>{
  let pts=e?[a,b,d,e]:[a,b,d],z=pts.reduce((s,v)=>s+v[2],0)/pts.length
  faces.push({pts:pts.map(map),col,z})
 },flightSkin(run.jet.i))
 c.save()
 for(let {pts,col} of faces.sort((a,b)=>b.z-a.z)){
  let dark=(col>>16)+(col>>8&255)+(col&255)<350
  poly(pts,dark?spot:parry?paper:pen);c.lineWidth=s*.0019;c.strokeStyle=parry?pen:paper;c.stroke()
 }
 if(g.cut==='burn'||g.cut==='sling'||g.cut==='beam'){
  for(let k of [-1,1])poly([[x+k*s*.023,y+.14*s],[x+k*s*.04,y+.144*s],[x+k*s*.155,H*1.32]],spot)
 }
 c.restore()
}
function transit(g,u){
 let c=ctx,inbound=mode==='count'&&g.intro>0,out=mode==='clear'||mode==='draft'
 if(!inbound&&!out)return
 const phase=inbound?g.intro/.44:mode==='draft'?1:clamp(1-g.end/1.05,0,1)
 let t=mode==='draft'?1+g.clock*.15:inbound?2-phase:phase,x=W/2,y=H*.47
 c.save();c.translate(x,y);c.scale(H,H)
 c.globalAlpha=clamp(phase*1.75,0,1)
 c.fillStyle='#03061b';c.globalAlpha*=min(1,phase*1.3);c.fillRect(-aspect,-1,aspect*2,2)
 let a=ink()
 for(let i=0;i<12;i++){
  let q=(i/12+t*.93)%1,r=.034+q*q*1.48
  c.globalAlpha=clamp(phase*1.7,0,1)*q
  c.rotate(.071);ring(0,0,r,i%4===0?'#fafaff':a,.003+q*.008,0,TAU)
 }
 for(let i=0;i<92;i++){
  let p=i*2.4,r=.056+((i*.618+t*1.7)%1)**2
  c.globalAlpha=min(1,phase*1.9);line(cos(p)*r,sin(p)*r,cos(p)*r*1.5,sin(p)*r*1.5,i%4?a:white,.0015)
 }
 c.restore()
 if(mode==='draft')return
 let next=out?g.goNext:g
 c.save();c.globalAlpha=inbound?min(1,phase*4):1
 label(out?'STAGE CLEAR    /    '+g.result.grade:'STAGE '+pad(run.stage),x,y-27*u,44*u,white,'center','Race')
 label(run.duel?timeStr(g.result.time):(out?'NEXT   /   ':'')+routeTitle(next).toUpperCase(),x,y+20*u,25*u,ink(),'center','Mono')
 c.restore()
}

// Project world-up onto the camera so the ladder follows the actual horizon
// through banks, loops and inverted passes.
function attitudeHUD(g,w,h){
 const c=ctx,cx=w*.5,cy=h*cam.cy
 const [x,y,z]=see(cam.b,UP),ang=Math.atan2(x,y),pitch=Math.asin(clamp(z,-1,1))*180/PI
 const hot=ink(),inkLine='#081626d9'
 const rule=(x,y,a,b,c,width=1.6)=>{line(x,y,a,b,inkLine,width+2.1);line(x,y,a,b,c,width)}
 const limit=h*.139,room=min(w*.286,h*.342)
 c.save();c.globalAlpha=T.attitude/100
 c.translate(cx,cy);c.rotate(ang)
 const danger=g.bolts.some(a=>!a.kind&&!a.chip&&!a.pass&&!a.dead)
 for(let deg=-90;deg<=90;deg+=5){
  if(abs(pitch-deg)>16||(danger||g.race&&!settings.fullHUD&&abs(pitch)<7)&&deg)continue
  const dy=h*cam.f*Math.tan((pitch-deg)*PI/180)
  if(abs(dy)>limit)continue
  const col=deg?white:hot,len=deg===0?79:deg%10===0?58:39
  c.globalAlpha=T.attitude/100*(deg?(.81-.32*abs(dy)/limit):1)
  for(let s of [-1,1]){
   let a=s*58,b=s*(58+len)
   if(deg<0){rule(a,dy,a+s*len*.41,dy,col);rule(b-s*len*.41,dy,b,dy,col)}
   else rule(a,dy,b,dy,col,deg?1.6:2.5)
   if(deg%10===0){
    rule(b,dy,b,dy+(deg>=0?6:-6),col)
    if(deg){
     c.save();c.translate(b+s*22,dy);c.rotate(-ang)
     label((deg>0?'+':'')+deg,0,0,14,white,'center','Mono');c.restore()
    }
   }
  }
 }
 c.restore()
 if(y<-.04){
  plate(cx-55,cy-40,110,19,dark,4);label('INVERTED',cx,cy-30,15,'#ffe56b','center','Mono')
 }
 if(danger||touch||g.race&&!settings.fullHUD)return
 c.save();c.globalAlpha=min(1,T.attitude/100+.16)
 for(let s of [-1,1]){
  const x=cx+room*s,step=s<0?100:20,v=s<0?round(g.v*3.6):round(g.p[1]),col=s>0&&g.p[1]>g.ceiling?red:hot
  for(let j=-4;j<=4;j++){
   let n=(floor(v/step)+j)*step,yy=cy+(v-n)/step*25
   if(n<0||abs(yy-cy)>83||abs(yy-cy)<13)continue
   rule(x,yy,x+s*(j%2?7:12),yy,white)
  }
  plate(x+(s<0?-67:-6),cy-12,73,24,dark,4)
  label(String(v),x+s*32,cy,17,col,'center','Mono')
  label(s<0?'SPD':'ALT',x+s*24,cy-94,14,white,'center','Mono')
  poly([[x-s*3,cy-5],[x-s*11,cy],[x-s*3,cy+5]],col)
 }
 c.restore()
}
// A fixed chevron points out from the sight. The actual warning beat
// drives brightness and weight. The direction stays visible between beeps.
function missileInk(v){
 return urgentMissile(v)?secondaryInk():ink()
}
function closingMarks(g,w,h,v,ok,a){
 const c=ctx,front=v.facing>=0
 const roll=(front?v.eta<=T.rollTime:!!a?.final||v.d<=T.rollRange)&&!g.rollCD&&!g.roll&&!g.spinTime&&!g.turn
 const color=missileInk(v)
 const elapsed=a?.pingAt==null?Infinity:g.clock-a.pingAt
 const pulse=clamp(1-elapsed/min(.18,(a?.pingSpan||.32)*.68),0,1)
 const size=1+(settings.ring===false?0:T.ring*.0019*pulse)
 c.save();c.translate(w/2,h*cam.cy+(front?-55:62))
 c.scale(size,front?size:-size)
 c.lineJoin='miter';c.lineCap='butt'
 if(roll){
  c.beginPath();c.moveTo(-14,-9);c.lineTo(0,-19);c.lineTo(14,-9)
  c.strokeStyle='#070d20';c.lineWidth=8;c.stroke()
  c.strokeStyle=color;c.lineWidth=4;c.stroke()
 }
 c.beginPath();c.moveTo(-18,7);c.lineTo(0,-6);c.lineTo(18,7)
 c.strokeStyle='#070d20';c.lineWidth=10+2*pulse;c.stroke()
 c.globalAlpha=lerp(ok||roll?.8:.53,1,pulse)
 c.strokeStyle=color;c.lineWidth=(ok?9:5)+3*pulse;c.stroke()
 if(ok){
  c.globalAlpha=1;c.strokeStyle=white;c.lineWidth=4;c.stroke()
  poly([[-6,6],[0,1],[6,6],[0,11]],white)
 }
 if(pulse>0&&!ok){
  c.globalAlpha=pulse*.78;c.strokeStyle=color;c.lineWidth=2;c.stroke()
 }
 c.restore()
}
function warnings(g,w,h,u){
 const best=parryTarget(),near=leadingThreat(g)
 for(let a of g.bolts){
  if(a.dead||a.kind||a.chip||a.decoy)continue
  if(a.pass){
   const [sx,sy,depth]=screen(view(a.p)),x=sx/u,y=sy/u
   if(depth>14&&x>22&&x<w-22&&y>50&&y<h-70){
    const hit=interceptable(g,a),c=hit?lime:'#ffcb57'
    corners(x,y,16,16,c,9,3)
    const text=hit?(inputHint('KeyJ','GUN'))+'   /   INTERCEPT':a.tracking?'TRACKER':'PASS'
    plate(x-93,y-45,186,23,dark,5);label(text,x,y-33,16,c,'center','Mono')
   }
   if(a.tracking){
    plate(w/2-125,h-128,250,26,dark,7);label('TRACKER  /  RETURN',w/2,h-115,17,'#ffcb57','center','Mono')
   }
   continue
  }
  const v=threat(a)
  let [x,y,z]=screen(view(a.p));x/=u;y/=u
  if(v.facing<=0||z<2||x<30||x>w-30||y<42||y>h-65)continue
  const ok=best===a,c=ok?white:missileInk(v),d=ok?23:14
  corners(x,y,d,d,'#120425',ok?13:9,ok?8:5)
  corners(x,y,d,d,c,ok?13:9,ok?5:3)

 }
 if(!near)return
 const {a,v}=near,ok=best===a
 closingMarks(g,w,h,v,ok,a)
 // Mark the true bearing of off-axis frontal threats. A white cue only
 // appears when the input would be accepted on this frame.
 if(v.facing>=0&&v.facing<cos(T.cone*PI/180)){
  const r=see(cam.b,subV(a.p,g.p))
  const ang=Math.atan2(-r[1],r[0])
  ctx.save();ctx.translate(w/2,h*cam.cy);ctx.rotate(ang)
  poly([[85,-13],[106,0],[85,13],[92,0]],dark)
  poly([[89,-9],[102,0],[89,9],[95,0]],missileInk(v));ctx.restore()
 }
 if(settings.fullHUD||!settings.centerCues){
  const time=!Number.isFinite(v.eta)||v.eta>15?'OPEN':v.eta.toFixed(1)+'s'
  const y=h-(touch?178:101),x=w/2
  plate(x-147,y-14,294,29,dark,6)
  label((v.facing<0?'REAR':'FRONT')+(a.tracking?' TRK':' MSL')+'   '+round(v.d)+'M   '+time,x,y,17,ok?white:missileInk(v),'center','Mono')
 }
}
function combatHUD(g,w,h){
 const a=g.combo,r=floor(a.value),hot=ink()
 const x=w-291,y=touch?227:h-287
 if((settings.fullHUD||r>0||a.count>1)&&(a.count||a.value||a.age<1&&a.text)){
  const color=r===7?lime:r>=5?'#ffd858':r>=3?'#ff5280':hot
  plate(x,y,260,78,dark,9)
  label(styleRanks[r],x+13,y+24,32,color,'left','Race')
  label('×'+factor().toFixed(1),x+241,y+24,25,white,'right','Mono')
  label((r===7?'FUEL +':a.text||'STYLE')+'  /  '+pad(a.count),x+15,y+52,16,color,'left','Mono')
  bar(x+14,y+67,228,4,a.hold>0?a.hold/T.hold:a.value/8,secondaryInk(),14)
 }
 if(!touch){
  let right=binding('KeyG')
  label((!settings.fullHUD?(binding('KeyL'))+' PARRY '+(g.parryCD?g.parryCD.toFixed(1):'RDY')+'   ':'')+(binding('KeyF'))+' ROLL '+(g.rollCD?g.rollCD.toFixed(1):'RDY')+(settings.manualSteer?'':'    '+right+' TURN '+(g.turnCD?g.turnCD.toFixed(1):'RDY')),w*.5,h-22,16,white,'center','Mono')
 }
 if(g.arenaPads&&!g.boss)padTags(g,g.arenaPads,w,h)
 if(g.boss){
  const b=g.boss,group=b.phase===1?b.nodes:b.phase===2?b.relays:b.ports
  const value=group.reduce((n,m)=>n+(m.done?0:m.max?m.hp/m.max:1),0)
  const width=min(430,w*.43),x=(w-width)*.5,c=b.gate?'#56ffed':b.phase===3?'#ffdd5b':red
  plate(x,81,width,37,dark,5)
  label(bossOrder(b)+(b.phase===1||b.phase===3?'   '+group.filter(e=>e.done).length+'/'+group.length:''),w/2,96,17,b.dead?lime:c,'center','Mono')
  bar(x+9,108,width-18,5,b.gate?b.shield/60:value/group.length,b.gate?ink():secondaryInk(),b.gate?12:group.length)
  if(!b.dead)padTags(g,b.supply,w,h)
 }
}


// A tag over each nearby supply pad: what it gives, or seconds to recharge.
function padTags(g,pads,w,h){
 for(const m of pads){
  const [px,py,z]=screen(view(m.p)),u=w/W
  if(z<80||z>1150||px*u<60||px*u>w-60||py*u<156||py*u>h-65)continue
  let wait=Math.ceil(m.ready-g.clock)
  if(wait>0&&z>550)continue
  const y=py*u-min(120,h*cam.f*m.radius/z*.88)
  plate(px*u-43,y-11,86,22,dark,3)
  label(wait>0?wait+'s':m.cache?m.supply==='hull'?'HP +'+padRepair():'BOMB '+m.label:m.label,px*u,y,14,wait>0?'#97a6af':hex(m.c),'center','Mono')
 }
}
