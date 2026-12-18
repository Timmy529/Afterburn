function resupplyGear(g,amount=1){
 const gained=min(run.capacity-g.charges,amount+(run.mods.supply||0))
 if(gained>0){g.charges+=gained;g.gearFlash=g.clock;g.gearGain=gained}
 return gained
}
function gearStatus(g){
 return g.charges+' / '+run.capacity+(g.gearCD&&g.charges?'  '+Math.ceil(g.gearCD)+'s':'')
}
function loadAmmo(g,amount=Math.ceil(run.rack/2)){
 const gain=min(run.rack-g.ammo,amount)
 if(gain){g.ammo+=gain;g.gained=gain;g.restock=g.clock}
 return gain
}
// Each side strike belongs only to its flare. It never enters the hostile
// projectile list, so it cannot generate warnings, style or ammo.
function launchFlares(g){
 for(const side of [-1,1]){
  const p=localPt(g.p,g.b,side*6,1,5)
  g.cloud.push({side,p,age:0,impact:side<0?.20:.30})
 }
}
function driftFlares(g,dt){
 if(g.flareTime>0){
  g.flareNext-=dt
  if(g.flareNext<=1e-8&&g.flareTime>1e-6){launchFlares(g);g.flareNext+=.2}
 }
 for(const f of g.cloud){
  if(f.dead)continue
  const t=f.age+=dt,last=f.p
  // Follow the flight path through turns. Flare arcs cross the nose
  // and fall back to the wing line just before the side strike arrives.
  const u=min(1,t/f.impact),s=f.side
  const offset=6+27*u,height=1+11*sin(u*2.5),reach=5+52*sin(PI*u)+7*u
  f.p=localPt(g.p,g.b,s*offset,height,reach)
  if(blocked(g.p,f.p))f.p=localPt(g.p,g.b,s*9,2,5)
  if(dist(last,f.p)<52)trace(last,f.p,0xffcd74,.064,.21)
  if(f.assigned){f.strike=null;continue}
  const left=1-u
  f.strike=localPt(f.p,g.b,s*125*left,14*left,33*left)
  if(t+1e-7>=f.impact){
   f.dead=true
   flareBlast(g,f,true)
  }
 }
 g.cloud=g.cloud.filter(f=>!f.dead)
}
function flareBlast(g,f,scripted=false){
 const radius=run.tier>=2?240:160
 for(const e of g.foes.slice()){
  if(e.hp>0&&e!==g.target&&!e.cache&&e.kind!=='BOMB'&&dist(e.p,f.p)<=radius&&!blocked(f.p,e.p))hurtFoe(e,scripted?22:235)
 }
 if(scripted){
  burst(f.p,11,0xff5b43,1.85)
  particle(f.p,[0,0,0],0xfff6bd,1.7,.095,3)
  sfx('flarePop',f.side*.54)
 }else{
  burst(f.p,27,0xff5143,2.1)
  shock(.014,.31,.12)
 }
}
function flareContact(g,a,q,dt){
 if(!a.decoy){
  if(!g.flareTime||q.d>(run.tier>=2?950:680)||!Number.isFinite(q.eta)||blocked(g.p,a.p))return false
  const side=dot(subV(a.p,g.p),g.b.r)<0?-1:1
  const free=d=>!d.dead&&!d.assigned&&d.age<.35&&!blocked(g.p,d.p)
  const f=g.cloud.find(d=>d.side===side&&free(d))||g.cloud.find(free)
  if(!f)return false
  f.assigned=true;f.strike=null;a.decoy=f;a.divert=0
  a.divertSpan=clamp(q.d/1850,.085,.27)
 }
 const f=a.decoy,last=a.p
 const w=min(1,dt/max(.00001,a.divertSpan-a.divert))
 a.divert+=dt
 a.p=mix(move(last,g.vel,dt),f.p,w)
 if(blocked(last,a.p)){a.dead=true;f.assigned=false;return true}
 trace(last,a.p,a.c,.13,1.2)
 if(w>=1||dist(f.p,a.p)<=5){
  a.dead=f.dead=true;burst(f.p,35,0xffed9b,1.2);sfx('boom')
  flareBlast(g,f);g.response='flare';rewardDefense(g,a,'FLARE')
  if(run.tier>=3&&a.e?.hp>0)g.bolts.push({kind:3,e:a.e,p:f.p.slice(),t:0,c:theme(),speed:1360})
 }
 return true
}
