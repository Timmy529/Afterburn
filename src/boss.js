// Boss arenas keep a clear volume for the moving carrier. Deck colliders,
// gun positions, launch points and order markers share one transform.
function startBoss(g,r,spawn){
 const id=g.bossId,cycle=floor(g.level/9),air=id===1,sea=id===2
 const b=g.boss={id,spawn,cycle,air,sea,name:bossNames[id],t:0,p:[0,0,0],hull:[],nodes:[],ports:[],wave:0,next:1.15,dead:false,
  width:[166,265,96][id],length:[146,117,271][id],tint:[0xff365b,0x40edff,0xff2a80][id]}
 g.timer=max(285,T.bossTime-3*cycle,202+(sea?2:air?0:1)*T.bombDelay)
 b.phase=1;b.round=0;b.relays=[];b.supply=[]
 for(const [x,z,kind,color] of [[-710,0,'HULL',0xff6982],[710,0,'AMMO',0xffdb52],[260,-680,'GEAR',0xc597ff],[260,680,'FUEL',0x4beaff]]){
  if(kind==='GEAR'||kind==='HULL'){
   b.supply.push({kind:'BOMB',label:kind,supply:kind.toLowerCase(),cache:true,p:[x,12,z],zone:T.zone*.9,radius:36,c:color,ready:0});continue
  }
  b.supply.push({kind:'REACH',label:kind,p:[x,110,z],radius:86,c:color,ready:0,num:99})
 }
 function hull(x,y,z,w,h,d){
  let o={kind:'flagship',offset:[x,y,z],s:[w,h,d],p:[0,0,0],size:hypot(w,h,d)}
  b.hull.push(o);g.solids.push(o)
 }
 hull(0,-(air?15:sea?12:24),0,b.width,air?15:sea?12:24,b.length)
 if(sea)hull(64,22,41,22,22,37)
 if(air)hull(0,-34,0,59,15,91)
 if(!sea)for(let s of [-1,1])hull(s*(b.width-26),14,0,21,14,28)
 b.armor=min(6,cycle)
 let mounts=[[[0,-116],[-138,1],[138,1]],[[-115,-82],[115,-82],[-238,0],[238,0]],[[-70,-196],[68,-102],[-70,116],[61,207]]][id]
 if(cycle)mounts.unshift([-505,-296],[505,-265])
 if(cycle)mounts.push([0,b.length-13])
 for(let [x,z] of mounts){
  let e=spawn('Turret',[0,0,0],b.nodes.length),raised=!sea&&abs(x)>b.width-50
  const side=abs(x)>350
  e.hp=e.max=round(.85*((side?228:T.bossHP)+min(75,T.bossScale*g.level)+b.armor*47))
  e.outpost=side
  e.variantGun=b.nodes.length%3===1?'missile':'gun'
  e.label=e.variantGun==='missile'?'SAM':'GUN'
  if(side){
   const mast={p:[0,0,0],kind:'flagship',offset:[x,1,z],s:[36,24,35],size:62}
   b.hull.push(mast);g.solids.push(mast)
  }
  Object.assign(e,{kind:'GUN',offset:[x,side||raised?40:23,z],c:0xff4064,done:false,mount:true,num:g.marks.length+1,cd:1.4+.52*b.nodes.length})
  b.nodes.push(e);g.marks.push(e)
 }
 for(let [x,z] of [[[-76,-38],[76,55]],[[-133,6],[133,6]],[[0,-170],[-26,-1],[0,171]]][id]){
  let m={kind:'BOMB',c:missionColors.BOMB,offset:[x,9,z],done:false,sealed:true,num:g.marks.length+1,zone:(sea?T.deck*.85:T.deck)-min(15,cycle*4)}
  if(air){
   Object.assign(m,{kind:'SHOOT',type:'Relay',label:'ENGINE',offset:[x,44,z],c:0xff365b,hp:268+b.armor*35,max:268+b.armor*35,hit:0})
   g.foes.push(m)
  }
  b.ports.push(m);g.marks.push(m)
 }
 for(let i=0;i<3;i++){
  const hp=round((air?390:310)*(1+.1*b.armor))
  const m={kind:'SHOOT',type:'Relay',label:'LINK '+(i+1),p:[0,135,0],c:0xff4b76,hp,max:hp,hit:0,done:false,sealed:true,link:true,num:g.marks.length+1}
  b.relays.push(m);g.foes.push(m);g.marks.push(m)
 }
 g.quota=g.marks.length
 g.exit={kind:'EXIT',c:missionColors.EXIT,p:[-440,133,742],radius:87-21*g.tight,done:false,num:g.quota+1}
 g.marks.push(g.exit);g.nav=g.marks[0]
 locateBoss(b)
 // Outer ring and staggered breakwaters funnel passes toward the deck.
 for(let i=0;i<105;i++){
  let a=i*2.399,rad=665+r()*750-90*g.tight,x=sin(a)*rad,z=cos(a)*rad
  if((abs(x)<183&&z<0)||hypot(x+440,z-742)<215)continue
  if(b.supply.some(m=>hypot(x-m.p[0],z-m.p[2])<230)||rad<655)continue
  let w=22+r()*45,h=23+r()*(sea?90:175)+max(0,rad-800)*.43
  g.solids.push({kind:g.biome===2?'rock':'tower',t:r(),p:[x,h/2,z],s:[w,h/2,w],size:hypot(w,h/2,w),id:i%2})
 }
 for(let sign of [-1,1]){
  let o={p:[0,g.ceiling*.5,742],s:[12,g.ceiling*.5,15],kind:'shutter',size:g.ceiling,t:.4}
  g.solids.push(o);g.walls.push({o,m:g.exit,sign,i:0})
 }
 addRoofColliders(g);shiftWalls(g)
}
function locateBoss(b){
 let t=b.t
 b.p=b.air?[153*sin(t*.255),110+24*sin(.61*t),63*cos(t*.29)]:
     b.sea?[54*sin(t*.22),24+1.8*sin(t*1.7),161*sin(t*.195)]:[111*sin(t*.157),48,27*sin(t*.32)]
 for(let a of [...b.hull,...b.nodes,...b.ports])a.p=add(b.p,a.offset)
}
function bossRing(g){
 const b=g.boss,i=b.round*2+b.passes*3
 const a=i*PI/4+(b.id+1)*.43
 b.gate={kind:'REACH',p:[510*sin(a),min(g.ceiling-42,92+(i%3)*36),510*cos(a)],radius:94-10*g.tight,c:0x56ffed,num:90}
 g.nav=b.gate
}
function startLink(g){
 const b=g.boss
 b.phase=2;b.shield=60;b.passes=0;b.credit=0
 bossRing(g);tell('LINK '+(b.round+1)+'   /   FLY THROUGH CYAN',ink(),1.6)
}
function reduceShield(b,amount){
 const cut=min(21-b.credit,amount,b.shield)
 b.credit+=cut;b.shield-=cut
}
function collectBossGate(g){
 const b=g.boss
 b.passes++;reduceShield(b,5)
 g.fuel=min(run.maxFuel,g.fuel+16);style('LINK BREAK',.9);sfx('pass')
 burst(b.gate.p,22,b.gate.c,1.4);bossRing(g)
}
function serviceBoss(g,dt){
 const b=g.boss
 for(const m of b.supply)if(!m.cache&&g.clock>=m.ready&&dist(m.p,g.p)<m.radius){
  let gain=0
  if(m.label==='AMMO')gain=loadAmmo(g)
  if(m.label==='FUEL'){gain=min(run.maxFuel-g.fuel,.8*run.maxFuel);g.fuel+=gain}
  if(gain>0){
   m.ready=g.clock+42;burst(m.p,23,m.c,1.1);sfx('pass')
   tell(m.label+'   +'+round(gain),hex(m.c),1.15)
  }
 }
 if(b.phase!==2)return
 const m=b.relays[b.round]
 const a=b.t*(b.air?.32:b.sea?-.17:.12)+b.round*TAU/3
 m.p=[sin(a)*390,min(g.ceiling-28,132+32*sin(a*2)),cos(a)*390]
 if(!b.gate)return
 b.shield=max(0,b.shield-dt)
 if(!b.shield&&b.passes){
  b.gate=null;m.sealed=false;g.nav=m;sfx('go')
  tell('LINK EXPOSED   /   FIRE',red,1.3)
 }
}
function bossOrder(b){
 if(b.dead)return 'EXIT OPEN'
 if(b.phase===1)return '1/3   TURRETS'
 if(b.phase===3)return '3/3   '+(b.air?'ENGINES':b.sea?'BOMB BAYS':'BOMB DECK')
 return '2/3   LINK '+(b.round+1)+'/3   '+(b.gate?(b.passes?'DRAIN ':'FLY RING ')+Math.ceil(b.shield)+'s':'FIRE')
}
function advanceBoss(g,m){
 let b=g.boss
 if(m.mount){
  if(b.nodes.every(e=>e.done)){
   run.hp=min(run.maxHp,run.hp+14);startLink(g)
   shock(.084,.91,.44);sfx('boom')
  }else tell('TURRET DOWN',ink(),.65)
 }else if(m.link){
  b.round++;shock(.07,.75,.25)
  if(b.round<3)startLink(g)
  else{
   b.phase=3;b.ports.forEach(p=>p.sealed=false)
   b.next=g.clock+1;g.timer=max(g.timer,35+(b.air?0:(b.ports.length-1)*T.bombDelay+g.bombCD))
   tell(b.air?'ENGINES EXPOSED':b.sea?'BOMB LAUNCH BAYS':'DECK OPEN  /  BOMB','#ffe456',1.46)
  }
 }else if(b.ports.every(e=>e.done)){
  b.dead=true;b.phase=4;b.fall=g.clock;g.phase='escape';g.timer=max(13,24-2*b.cycle)
  g.log.boss=true
  earn(1800);shock(.14,1.76,.73);sfx('boom')
  for(let m of [...b.nodes,...b.ports])burst(m.p,37,0xff355c,2.7)
  g.bolts=g.bolts.filter(a=>a.kind)
  tell('BOSS DOWN   /   EXIT','#b6ff49',2)
 }else{
  if(b.sea)b.next=max(b.next,g.clock+8)
  tell(b.air?'ENGINE DOWN':b.sea?'LAUNCH DELAYED':'DECK HIT   +'+T.bonus+' SEC','#ffdf57',.94)
 }
}
function updateBoss(g,dt){
 let b=g.boss
 if(!b.dead){
  b.t+=dt*T.bossMotion*(b.phase===3?1.32:1);locateBoss(b);serviceBoss(g,dt)
  if(g.clock>=b.next){
   for(let i=g.foes.length-1;i>=0;i--)if(g.foes[i].type==='Jet'&&g.foes[i].hp<=0)g.foes.splice(i,1)
   let cap=min(T.wing,1+b.phase+min(1,b.cycle)),count=g.foes.filter(e=>e.type==='Jet'&&e.hp>0).length
   let launches=min(cap-count,b.phase===3||b.sea||b.wave%3===2?2:1)
   for(let i=0;i<launches;i++){
    let side=++b.wave%2?1:-1,loc=add(b.p,[side*(b.sea?29:46),15,-b.length*.39])
    let e=b.spawn('Jet',loc,b.wave)
    e.b=basis(unit([side*.32,.29,-1]));e.hunting=true;e.launch=.94;e.cd=1.1
    burst(loc,14,b.tint,1)
   }
   if(launches){sfx('swarm');if(!g.noticeT)tell('MiG LAUNCH','#ff608c',.73)}
   b.next=g.clock+(launches?max(2,T.wave-.17*g.level)-(b.phase===3?1:b.phase===2?.45:0):1.3)
  }
 }else if(g.clock-b.fall>1.35&&!b.gone){
  b.gone=true;g.solids=g.solids.filter(o=>o.kind!=='flagship')
  for(let e of b.ports)burst(e.p,51,0xff5068,3.5)
  sfx('boom')
 }
 if(!b.gone&&g.clock>=(b.smoke||0)){
  b.smoke=g.clock+.063
  for(let e of [...b.nodes,...b.ports])if(e.done){
   particle(e.p,[(random()-.5)*17,27+random()*26,10],random()>.44?0x191a34:0xff3655,4+random()*8,1.17,2)
  }
 }
}
function seaFloor(g){
 let t=g.clock
 for(let x=-2100;x<2100;x+=105)for(let z=-2100;z<2100;z+=105){
  if(!visible([x,0,z],90))continue
  let col=blendToward([0x126495,0x392967,0x092443][g.day],palette.fog,.13+.075*sin(.12*z+.04*x+t*2))
  let v=(a,b)=>view([x+a,0,z+b])
  tri(v(0,0),v(105,0),v(0,105),col);tri(v(105,0),v(105,105),v(0,105),tint(col,1.13))
  let zz=z+52+39*sin(x+z+t*1.19)
  beam([x+13,1,zz],[x+35+17*cos(t+z*x),1,zz-3],.53,0x86c4ea)
 }
}
function flagship(b){
 if(b.gone||!visible(b.p,405))return
 const w=b.width,l=b.length,t=b.t,c=b.dead?0x402334:b.tint,metal=0x343951,steel=0x596078,under=0x101327
 function P(x,y,z){return add(b.p,[x,y,z])}
 function B(x,y,z,w,h,d,col,m=1){box(P(x,y,z),[w,h,d],col,m)}
 function L(a,d,size,col){beam(P(...a),P(...d),size,col)}
 B(0,-13,0,w,13,l,metal)
 B(0,-6,0,w+1,1.8,l+1,c,0)
 B(0,-.2,0,49,.6,l,under)
 for(let i=-4;i<=4;i++)B(0,.65,i*l/5,1,.22,l/21,0xcad2ed,0)
 for(let s of [-1,1]){
  B(s*48,1,0,1,.4,l,0xb6d7dc,0)
  for(let i=0;i<11;i++){
   B(s*(w-5),1,(i-5)*l*.18,2,.9,7,i%2?c:0xd4f1fd,0)
   B(s*(w+1),-16,(i-5)*l*.18,2,6,l*.065,under)
  }
  if(b.air){
   B(s*72,-31,0,40,19,75,under)
   for(let x of [78,174,231]){
    let p=P(s*x,-25,-l-7)
    B(s*x,-23,0,29,21,l+4,steel)
    loop(p,20,X,UP,6,under,12);loop(p,13,X,UP,5,c,12)
    loop(move(p,Z,-2),4,X,UP,8,0xb9ffff,8,3,t*4)
    L([s*x,-24,-l],[s*x,-24,-l-48-7*sin(t*22)],7,c)
   }
   let p=P(s*192,6,0)
   loop(p,42,X,Z,6,under,18);loop(p,39,X,Z,2,c,18)
   for(let j=0;j<4;j++)beam(p,move(p,axis(X,Z,j*PI/2+t*3*s),37),4,steel)
  }else if(b.sea){
   // Tapered bow and split white wake.
   tri(view(P(-w,0,l)),view(P(w,0,l)),view(P(0,-4,l+50)),steel,1)
   tri(view(P(s*w,0,l)),view(P(0,-4,l+50)),view(P(s*w,-26,l)),under,1)
   for(let i=0;i<14;i++){
    let z=l-((i*46+t*68)%640)
    L([s*(w+5),-19,z],[s*(w+22),-22,z-62],2.3,0xa8f4ff)
   }
  }else{
   B(s*124,-31,0,46,18,l+8,under)
   for(let j=-3;j<=3;j++){
    let p=P(s*172,-30,j*40)
    loop(p,7,UP,Z,10,steel,10);loop(p,5,UP,Z,3,c,10,3,t)
    B(s*110,-17,j*40,54,13,17,0x444664)
    B(s*75,1,j*40,16,1,12,under)
   }
   B(s*60,-32,0,42,16,114,metal)
  }
  if(!b.sea){
   B(s*(w-26),14,0,21,14,28,steel)
   B(s*(w-26),21,0,22,2,29,c,0)
  }
 }
 if(b.sea){
  B(64,22,41,22,22,37,steel);B(64,34,41,24,6,39,under)
  B(64,36,41,25,2,40,c,0);B(64,59,41,2,17,2,0xcad5e8)
  let p=P(64,76,41),v=axis(X,Z,t)
  beam(move(p,v,-18),move(p,v,18),2,0xfef9ee)
 }else if(b.air)B(0,-34,0,59,15,91,metal)
 for(let e of b.nodes){
  const [x,y,z]=e.offset
  if(e.outpost){
   B(x,1,z,36,24,35,metal);B(x,19,z,37,3,36,e.done?under:c,0)
   B(x,26,z,28,5,28,steel)
   if(b.air)L([x,0,z-25],[x,0,z-75],4,c)
  }
  B(x,y-10,z,21,4,21,under)
  loop(move(e.p,UP,-5),18,X,Z,3,e.done?0x282a35:0xff2145,12,4,t)
 }
 for(let m of b.ports)if(m.sealed||m.done){
  let [x,y,z]=m.offset
  B(x,3,z,32,3,32,under)
  if(!m.done)for(let i=-2;i<=2;i++)B(x+i*12,7,z,4,1,29,steel)
 }
}
