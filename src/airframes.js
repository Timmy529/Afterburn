// Stylized arcade airframes. Local X right, Y up, Z forward. Every stripe
// on the flying surfaces shares vertices with the adjacent metal panels.
function airframe(i,sweep,paint,draw,skin=null){
 const cat=i===0,eagle=i===1,falcon=i===2,raptor=i===3
 const delta=i===5,mig=i>=6,pair=cat||eagle||raptor||i===7||i===8
 const engineX=[1.35,.99,0,1.03,0,0,0,.94,1.31][i], radius=pair?.72:.95
 const dark=0x111326,graphite=0x242940,slate=0x475574,steel=skin?skin[3]:0x8494af,ash=skin?blendToward(skin[2],steel,.72):0xb0bddd
 const white=skin?skin[2]:0xf5f3e6,pearl=skin?blendToward(white,steel,.325):0xd9dfed
 const mix=(a,b,f)=>a+(b-a)*f
 const dye=(a,b,t)=>[16,8,0].reduce((n,k)=>n|(mix(a>>k&255,b>>k&255,t)|0)<<k,0)
 const ink=dye(paint,dark,.46),edge=dye(paint,white,.27)
 const tips=[]
 const yaw=cat?.788*Math.max(0,Math.min(1,sweep)):0,cs=Math.cos(yaw),sn=Math.sin(yaw)
 const cx=[1.64,1.2,.88,1.35,1.05,1.01,.72,1.31,1.44][i]
 const span=[7,6.22,5.48,6.15,5.64,5.62,5.17,5.96,6.84][i]
 const [rootF,rootB,tipF,tipB]=[[1.46,-1.48,-.52,-2.05],[2.16,-3.75,-2.04,-3.47],[1.78,-3.66,-2.12,-3.5],[3.15,-5.3,-1.97,-3.64],[2.02,-4.15,-1.3,-3.12],[4.76,-5.30,-4.35,-5.24],[2.6,-3.9,-2.61,-3.38],[2.35,-3.75,-1.63,-3.56],[1.8,-4.07,-2.75,-3.94]][i]
 const shell=[1.06,1.09,.94,1.48,1.4,1.05,.95,1.24,1.52][i], nose=[9.72,9.3,8.8,9.25,8.45,11.65,10.71,9.64,10.15][i]
 for(const s of [-1,1]){
  const sun=s<0,lit=sun?white:pearl,silver=sun?pearl:ash
  const p=(x,y,z)=>[s*x,y,z]
  const q=(a,b,c,d,col,m=0)=>draw(a,b,c,col,m,d)
  const t=(a,b,c,col,m=0)=>draw(a,b,c,col,m)
  // Cross-sections of the central spine. The wide stealth noses use the
  // same joints but a lower, harder bevel.
  let prev
  for(const [z,w,cap,rim,keel] of [
    [nose,0,.08,.08,.08],[6.91,.49,.47,.06,-.32],[4.27,.89,.77,.02,-.62],
    [1.49,shell,1,.04,-.96],[-2.98,shell*1.13,.95,.09,-.90],[-5.78,pair?.9:1.07,.72,.01,-.64]
  ]){
   const a=[p(0,cap,z),p(w*.63,mix(cap,rim,raptor?.52:.29),z),p(w,rim,z),p(w*.6,mix(keel,rim,.26),z),p(0,keel,z)]
   if(prev){
    const c=z===6.91?(delta?graphite:paint):z===-2.98?lit:silver
    const fac=[c,z===6.91?ink:sun?ash:steel,sun?slate:graphite,graphite]
    for(let u=0;u<4;u++){
     if(prev[0][2]===nose)t(prev[0],a[u],a[u+1],fac[u])
     else q(prev[u],a[u],a[u+1],prev[u+1],fac[u],u===1?4:0)
    }
   }
   prev=a
  }
  for(let u=1;u<4;u++)t(prev[0],prev[u],prev[u+1],graphite)
  // One-piece, hard-edged smoked crystal canopy
  let last
  const rear=cat?-.97:delta?1.02:falcon?.7:.12
  for(const [z,w,h,b] of [[5.68,0,.67,.67],[4.42,.6,1.33,.57],[2.99,.8,1.76,.63],[1.6,.79,1.56,.68],[rear,.43,1.13,.78]]){
   let a=[p(0,h,z),p(w*.73,mix(b,h,.77),z),p(w,b,z)]
   if(last){
    const sky=z===4.42?0xabeffd:z===2.99?(sun?0x54daef:0x498ecc):z===1.6?(sun?0x236aa6:0x173364):0x182643
    const shade=z===2.99&&sun?0x295995:0x101931
    if(z===4.42){t(last[0],a[0],a[1],sky);t(last[0],a[1],a[2],0x438ab1)}
    else {q(last[0],last[1],a[1],a[0],sky);q(last[1],last[2],a[2],a[1],shade)}
   }
   last=a
  }
  t(last[0],last[1],p(0,.97,rear-.59),dark);t(last[1],last[2],p(0,.97,rear-.59),graphite)
  q(p(0,1.02,rear-.3),p(.32,.97,rear-.5),p(.23,.88,-4.71),p(0,.95,-5.86),sun?paint:ink)
  t(p(.23,.88,-4.71),p(0,.95,-5.86),p(.42,.55,-5.82),ink)
  // Swept main plane with integral race livery
  const wing=(u,v,e=0)=>{
   const z=mix(mix(rootF,tipF,u),mix(rootB,tipB,u),v)
   return p(cx+u*span*cs+(z-rootF)*sn,.17-(.29-.34*sn)*u-.09*v+e,rootF+(z-rootF)*cs-u*span*sn)
  }
  const tile=(f,u,v,uu,vv,col,m=0)=>q(f(u,v),f(uu,v),f(uu,vv),f(u,vv),col,m)
  tile(wing,0,0,1,.1,sun?ash:steel)
  if(skin===skins[4]||skin===skins[2]){
   for(let a=0;a<4;a++)for(let k=0;k<3;k++)tile(wing,.13*a,.1+.23*k,.13*(a+1),k===2?.8:.1+.23*(k+1),(k+a)%2===0?lit:skin[3])
  }else if(skin===skins[1]||skin===skins[3]){
   for(let a=0;a<4;a++)tile(wing,a*.13,.1,(a+1)*.13,.8,a===2?ink:a===3?paint:lit)
  }else tile(wing,0,.1,.52,.8,lit,4)
  tile(wing,.52,.1,.66,.8,paint)
  tile(wing,.66,.1,.71,.8,lit)
  tile(wing,.71,.1,.756,.8,graphite)
  tile(wing,.756,.1,.91,.8,lit)
  tile(wing,.91,.1,1,.8,paint)
  tile(wing,0,.8,1,.845,graphite)
  tile(wing,0,.845,.45,1,silver)
  tile(wing,.45,.845,.88,1,sun?steel:slate,4)
  tile(wing,.88,.845,1,1,ink)
  q(wing(0,1),wing(1,1),wing(1,1,-.1),wing(0,1,-.21),dark)
  q(wing(0,0),wing(1,0),wing(1,0,-.1),wing(0,0,-.21),steel)
  q(wing(1,0),wing(1,1),wing(1,1,-.1),wing(1,0,-.1),ink)
  q(wing(0,0,-.21),wing(1,0,-.1),wing(1,1,-.1),wing(0,1,-.21),slate)
  if(falcon){
   q(p(6.22,-.07,-1.15),p(6.53,-.1,-1.2),p(6.53,-.1,-3.86),p(6.22,-.07,-3.93),paint)
   q(p(6.53,-.1,-1.2),p(6.53,-.1,-3.86),p(6.53,-.33,-3.86),p(6.53,-.33,-1.2),dark)
  }
  // Blended shoulder and rectangular side openings
  const wide=[2.32,2.07,1.14,2.23,1.68,1.41,1.08,2.23,2.42][i]
  const aft=pair?engineX+radius:1.03
  const chord=cat?2.72:falcon?3.8:raptor?3.35:2.85
  const peak=cat?3.56:falcon?2.45:wide+.68
  const A=p(.64,.51,4.2),B=p(wide,.43,chord-.97),C=p(peak,.24,cat?.22:-.49),D=p(aft,.43,-5.73)
  const E=p(.36,.88,1.3),F=p(.42,.72,-5.77)
  t(A,B,E,silver);t(B,C,E,lit);t(C,D,E,silver,4);t(D,E,F,lit,4)
  q(A,B,p(wide,-.57,chord-1.63),p(.65,-.42,3.83),graphite)
  q(B,C,p(peak,-.12,cat?.22:-.49),p(wide,-.57,chord-1.63),slate)
  q(C,D,p(aft,-.62,-5.71),p(peak,-.12,cat?.22:-.49),steel)
  q(p(wide,-.57,chord-1.63),p(peak,-.12,cat?.22:-.49),p(aft,-.62,-5.71),p(.6,-.82,-5.65),slate)
  q(p(.65,-.42,3.83),p(wide,-.57,chord-1.63),p(.6,-.82,-5.65),p(.27,-.91,1.29),graphite)
  t(A,p(wide,.47,chord-.97),p(.88,.85,2.02),paint)
  t(p(wide,.46,chord-.97),p(peak,.27,cat?.22:-.49),p(1.19,.76,1.4),paint)
  // Racing numbers reduced to speed bars and dark cooling slits
  if(!falcon){
   const slat=(u,v)=>p(.65+u*.57,.93-u*.095-v*.027,-.63-v*2.51)
   tile(slat,0,0,1,1,dark)
   for(let n=0;n<4;n++){
    const strip=(u,v)=>{const a=slat(u,v); a[1]+=.04; return a}
    tile(strip,0,.11+n*.23,1,.205+n*.23,n===0?paint:slate)
   }
  }
  if(delta){
   // A white star and bars follow the actual slope of the delta panels.
   const center=wing(.315,.50)[2],navy=0x1c3159
   const mark=(dx,dz,e=.045)=>{
    const u=.315+dx/span,lead=mix(rootF,tipF,u)
    return wing(u,(center+dz-lead)/(mix(rootB,tipB,u)-lead),e)
   }
   const bar=(w,h,e,color)=>q(mark(-w,h,e),mark(w,h,e),mark(w,-h,e),mark(-w,-h,e),color)
   bar(1.12,.23,.035,navy)
   bar(1.02,.14,.049,0xf4f8fa)
   const point=(n,r,h)=>mark(Math.sin(n*Math.PI/5)*r,Math.cos(n*Math.PI/5)*r,h)
   for(let k=0;k<10;k++){
    t(mark(0,0,.065),point(k,.66,.065),point(k+1,.66,.065),navy)
    t(mark(0,0,.085),point(k,k%2?.24:.575,.085),point(k+1,k%2?.575:.24,.085),0xf4f8fa)
   }
  }
  if(mig){
   const mark=(u,v)=>wing(u,v,.058)
   t(mark(.29,.14),mark(.15,.65),mark(.42,.65),0xff0b39)
   t(mark(.29,.32),mark(.20,.6),mark(.38,.6),0xffecda)
  }
  if(raptor){
   // F-22 aft booms join the fin roots to the stabilators.
   const boom=(u,v)=>p(1.61+u*.94,.47-.38*u-.28*v,mix(-2.15,-7.22+.53*u,v))
   tile(boom,0,0,1,1,silver)
   q(boom(1,0),boom(1,1),p(2.55,-.38,-6.69),p(2.55,-.38,-2.15),slate)
   q(boom(0,1),boom(1,1),p(2.55,-.38,-6.69),p(1.61,-.42,-7.22),graphite)
   q(boom(0,0),boom(0,1),p(1.61,-.42,-7.22),p(1.61,-.42,-2.15),dark)
   q(p(1.61,-.42,-7.22),p(2.55,-.38,-6.69),p(2.55,-.38,-2.15),p(1.61,-.42,-2.15),graphite)
   // Clipped, swept stabilators with a kink at the trailing apex.
   const stab=(u,v,e=0)=>p(1.88+3.19*u,-.12-.09*u-.08*v+e,
     mix(-4.12-2.41*u,u<.36?mix(-7.29,-8.13,u/.36):mix(-8.13,-6.98,(u-.36)/.64),v))
   for(const [l,r] of [[0,.36],[.36,.82],[.82,1]]){
    tile(stab,l,0,r,.1,slate)
    tile(stab,l,.1,r,.78,l>.8?paint:lit,4)
    tile(stab,l,.78,r,.83,graphite)
    tile(stab,l,.83,r,1,silver)
    tile((u,v)=>stab(u,v,-.13),l,0,r,1,slate)
    for(const v of [0,1])q(stab(l,v),stab(r,v),stab(r,v,-.13),stab(l,v,-.13),graphite)
   }
   q(stab(1,0),stab(1,1),stab(1,1,-.13),stab(1,0,-.13),ink)
  }else if(!delta){
  // Tailplane
  const length=cat?4.83:eagle?4.44:falcon?3.55:4.03
  const inner=pair?engineX+.4:.72
  const tail=(u,v)=>p(mix(inner,length,u),-.33-u*.14-.06*v,mix(mix(-3.04,-5.89,u),mix(-6.45,-7.52,u),v))
  tile(tail,0,0,1,.16,slate)
  tile(tail,0,.16,.7,.79,silver)
  tile(tail,.7,.16,1,.79,paint)
  tile(tail,0,.79,1,1,graphite)
  const under=(u,v)=>{const a=tail(u,v);a[1]-=.1;return a}
  tile(under,0,0,1,1,graphite)
  q(tail(0,1),tail(1,1),p(length,-.62,tail(1,1)[2]),p(inner,-.57,-6.45),dark)
  }
  // High-contrast fins with separately colored trailing faces
  if(!(falcon||delta||i===6)||sun){
   let base=[1.61,1.46,-.105,1.98,.97,-.1,-.1,1.4,1.82][i],lean=[.78,.21,0,1.48,1.21,0,0,.49,.33][i],height=[3.04,3.41,3.99,3.43,2.72,4.85,4.25,3.43,3.48][i]
   const fin=(u,v,e=0)=>raptor?
    p(base+u*lean+e,.12+height*u,mix(-1.58-2.62*u,-6.27+.34*u,v)):
    p(base+u*lean+e,.39+u*height,mix(mix(delta?-.66:falcon?-1.4:-1.94,delta?-4.15:-4.44,u),mix(delta?-5.87:-6.11,delta?-5.72:eagle?-6.16:-6.08,u),v))
   tile(fin,0,0,.28,1,graphite)
   tile(fin,.28,0,.68,.78,sun?pearl:ash)
   tile(fin,.28,.78,.68,1,ink)
   tile(fin,.68,0,.77,1,dark)
   tile(fin,.77,0,1,1,paint)
   q(fin(0,1),fin(.68,1),fin(.68,1,.1548),fin(0,1,.25),ink)
   q(fin(.68,1),fin(.77,1),fin(.77,1,.1422),fin(.68,1,.1548),dark)
   q(fin(.77,1),fin(1,1),fin(1,1,.11),fin(.77,1,.1422),paint)
   q(fin(0,0),fin(1,0),fin(1,0,.11),fin(0,0,.25),edge)
   const exterior=(u,v)=>fin(u,v,.25-.14*u)
   tile(exterior,0,0,.28,1,dark)
   tile(exterior,.28,0,.68,1,sun?ink:paint)
   tile(exterior,.68,0,.77,1,white)
   tile(exterior,.77,0,1,1,sun?paint:ink)
   q(fin(1,0),fin(1,1),fin(1,1,.11),fin(1,0,.11),white)
  }
  // Low-poly exhaust petals. Flares are added by the caller.
  if(raptor){
   // Flat two-dimensional nozzle with opposed ramps and recessed throat.
   const lip=(u,v,z)=>p(engineX+u,-.05+v,z)
   for(const side of [-1,1]){
    const ramp=(u,v)=>lip((u*2-1)*mix(.92,.82,v),side*mix(.68,.33,v),-5.27-v*1.72)
    tile(ramp,0,0,1,.52,slate)
    tile(ramp,0,.52,1,.61,graphite)
    tile(ramp,0,.61,1,.94,steel)
    tile(ramp,0,.94,1,1,dark)
    q(lip(.92*side,.68,-5.27),lip(.92*side,-.68,-5.27),lip(.82*side,-.33,-6.99),lip(.82*side,.33,-6.99),graphite)
   }
   q(lip(-.82,.33,-6.98),lip(.82,.33,-6.98),lip(.82,-.33,-6.98),lip(-.82,-.33,-6.98),dark)
   q(lip(-.74,.23,-7),lip(.74,.23,-7),lip(.74,-.23,-7),lip(-.74,-.23,-7),0x3667b7)
   tips.push(lip(0,0,-7.02))
  }else if(pair||sun){
   const n=8
   const ring=(k,r,z)=>{
    const a=(k+.5)*2*Math.PI/n
    return p(engineX+Math.cos(a)*radius*r,Math.sin(a)*radius*r-.05,z)
   }
   const end=p(engineX,-.05,-6.96)
   tips.push(end)
   const metal=[slate,steel,slate,graphite,dark,dark,graphite,slate]
   for(let k=0;k<n;k++){
    q(ring(k,1.26,-5.19),ring(k+1,1.26,-5.19),ring(k+1,.99,-6.83),ring(k,.99,-6.83),metal[k*8/n])
    q(ring(k,.99,-6.83),ring(k+1,.99,-6.83),ring(k+1,.78,-6.94),ring(k,.78,-6.94),dark)
    t(ring(k,.78,-6.94),ring(k+1,.78,-6.94),end,0x3667b7)
   }
  }
 }
 return tips
}

