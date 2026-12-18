function projectiles(dt){
 let g=G
 for(let a of g.bolts){
  if(a.dead)continue
  a.t+=dt
  let from=a.p,to=a.kind?a.e.p:g.p,l=dist(from,to)
  if(!a.kind){
   flyHostile(g,a,dt)
   if(!a.pass&&!a.inbound&&!a.final&&!a.decoy&&a.t>T.life)a.dead=true
   continue
  }else{
   a.p=mix(a.p,to,min(1,a.speed*dt/max(1,l)))
   if(a.kind===1&&a.j===2&&a.t<.32&&l>60){
    let s=sin(a.t*19+a.i*.31)
    a.p=localPt(a.p,a.b,dt*a.wing*(105+60*s),dt*111*cos(a.i+a.t*15),0)
   }
   if(l<a.speed*dt+4){
    if(a.kind===2){
     if(a.m&&!a.m.done){if(a.m.cache)raidCache(g,a.m);else if(a.m===g.target){a.m.pending=false;hurtFoe(a.m,a.m.hp,true)}else markDone(a.m)}
     burst(to,88,0xff4924,1.72);sfx('boom');shock(.069,.94,.48)
     for(let e of g.foes)if(!e.kind&&dist(e.p,to)<137)hurtFoe(e,126)
    }else if(a.kind===3)hurtFoe(a.e,T.returnHit*(1+.35*(run.mods.reflect||0)))
    else detonate(a)
    a.dead=true
   }
  }
  if(a.t>3.7){a.dead=true;if(a.m)a.m.pending=false}
  if(!a.dead)trace(from,a.p,a.c,.15,a.kind?1.25:1.8)
 }
 g.bolts=g.bolts.filter(a=>!a.dead)
}
