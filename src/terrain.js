// The flight volume is independent of the scenery. Close objects stand
// clear of the entire swept edge, including the inside of a hairpin.
function initRock(g,r){
 const rand=rng(g.seed^0x6e6513bd)
 g.banks=[];g.horizon=[]
 const forest=g.biome===2,city=g.biome===1
 const step=40
 const clear=(s,z,d)=>{
  let outer=-Infinity
  for(let t=z-d;t<=z+d+8;t+=8)outer=max(outer,s*raceMid(g,t)+raceWidth(g,t))
  return s*outer
 }
 for(let i=-32;i<=Math.ceil(g.courseEnd/step)+32;i++){
  const z=step*i,w=raceWidth(g,z),x=raceMid(g,z),y=raceHeight(g,z)
  const turn=g.bends.find(a=>a.degree>46&&z>=a.a-125&&z<=a.b)
  const b={x,z,w,y,t:rand(),i,turn,edge:[]}
  for(const s of [-1,1]){
   const mass=.5+.5*sin(.0035*z+s*2.7+.7*g.biome)
   const slope=(.2+.8*mass)*(116+rand()*28)
   // Offsets drift independently of the route in each valley.
   const bank=21+mass*64+18*sin(z*.0048+s)
   const shelves=[[bank-24,0],[bank,6],[82+mass*73,slope*.48],[223,slope],[467,slope*.6],[1000,-2]]
   b.edge.push(shelves.map(([u,v])=>[x+s*(w+u),v,z]))
   const addScenery=(kind,offset,wy,h,d,t=rand())=>{
    const px=clear(s,z,d+6)+s*(offset+wy+6)
    g.horizon.push({kind,p:[px,h/2,z],s:[wy,h/2,d],t,id:i%3,size:h/2+wy+d})
   }
   if(forest){
    if(i%2===0||mass>.48){
     for(let n=0;n<8;n++){
      const off=rand()*.97+.03,u=floor(off*3)+1,l=off*3%1
      let [xx,yy,zz]=mix(b.edge.at(-1)[u],b.edge.at(-1)[u+1],l)
      const size=(24+rand()*57)*(mass*.45+.77)
      g.horizon.push({kind:'fir',p:[xx,max(1,yy-9),zz],s:[0,size,0],t:rand(),size:size+17})
     }
    }
    if(i%7===0&&mass>.4)addScenery('spur',54,68+rand()*42,60+mass*175,86)
    if(i%6===0)addScenery('peak',252+rand()*320,185+rand()*135,242+mass*376+rand()*124,183)
   }else if(city){
    if(i%3===0&&rand()>.21){
     const skyline=mass>.52&&rand()>.34
     addScenery('tower',rand()*102,30+rand()*25,skyline?178+rand()*291:34+rand()*103,34+rand()*17)
    }
    if(i%4===0)addScenery('tower',168+rand()*170,41+rand()*40,77+rand()*380,51)
    if(i%5===0)addScenery('tower',446+rand()*236,60+rand()*55,130+rand()*500,79)
   }else{
    if(i%4===0&&mass>.22)addScenery('tower',20+rand()*54,41+rand()*39,54+mass*254*rand(),57)
    if(i%7===0)addScenery('shard',102+rand()*328,50+rand()*72,100+rand()*470,73)
    if(i%9===0)addScenery('spire',403+rand()*260,98,324+rand()*496,94)
   }
  }
  g.banks.push(b)
 }
}
function paintGate(g,m,n){
 const at=m.p,col=m.kind==='EXIT'?0xbcff74:theme(),r=m.radius
 const end=m.kind==='EXIT',near=m===g.nav
 const point=(x,y)=>[at[0]+x,at[1]+y,at[2]]
 if(end){
  const k=raceWidth(g,at[2])
  for(let s of [-1,1]){
   box(point(s*(k+5),0),[12,135,22],palette.a)
   box(point(s*k,0),[2.4,125,24],col,0)
  }
  for(let i=-10;i<10;i++)for(let j=0;j<2;j++)box(point((i+.5)*k/10,courseTop(g,at[2])-at[1]+20+j*16),[k/20,8,6],(i+j)%2?0xe4f8ff:0x0c1023,0)
 }
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   const g1=point(r*s,t*r*.44),g2=point(r*s,t*r*.72),g3=point(r*s*.73,t*r*.97),g4=point(r*s*.46,t*r*.97)
   // Back-swept corner tabs give the brackets depth as they pass the wings.
   if(near&&!end&&abs(at[2]-cam.p[2])<690){
    const along=unit(subV(midPt(g,at[2]+8),midPt(g,at[2]-8))),lead=move(g2,along,-37),back=move(g2,along,19)
    beam(lead,back,2.3,0x0e2238)
    beam(move(lead,X,-s*1.1),move(back,X,-s*1.1),1.15,accentColor())
    beam(move(g1,Z,-11),move(g1,Z,12),.94,paletteShine())
   }
   for(const [a,b] of [[g1,g2],[g2,g3],[g3,g4]]){
    if(near)beam(a,b,3.25,0x0b253a)
    beam(move(a,Z,-.50),move(b,Z,-.50),near?1.85:1.3,col)
   }
  }
 }
}

const face3=(a,b,c,d,color,mat=0,u=1,v=1)=>quad(view(a),view(b),view(c),view(d),color,mat,u,v)
function alpineColors(){
 return [
 [0x183f49,0x236258,0x49896a,0x97b96b,0x627387,0xa8b7bc,0xfffbef,0x218f9f],
 [0x1d1b37,0x263447,0x446258,0x96814e,0x674960,0xc28377,0xffd8b9,0x493969],
 [0x0a1226,0x0d2d3e,0x184557,0x25676a,0x293355,0x546997,0x91b7d7,0x12355a]
 ][G.day]
}
function conifer(o,c){
 const [x,y,z]=o.p,h=o.s[1],v=(dx,dy,dz)=>view([x+dx*h,y+dy*h,z+dz*h])
 const far=abs(cam.p[2]-z)>460
 if(!far)beam([x,y-4,z],[x,y+.42*h,z],1.35,0x362430)
 const side=unit([cam.b.r[0],0,cam.b.r[2]])
 for(let i=far?1:0;i<2;i++){
  const base=far?.08:.16+.31*i,w=far?.30:.29-i*.07
  const tip=v(0,far?1:.78+i*.22,0),b=v(0,base+.055,0)
  tri(v(-side[0]*w,base,-side[2]*w),b,tip,c[1+i])
  tri(v(side[0]*w,base,side[2]*w),b,tip,c[o.t>.53?1:0])
 }
}
function mountain(o,c){
 const [x,h,z]=o.p,[w,,d]=o.s,peak=o.kind==='peak',seed=o.t
 const loc=(a,height,r)=>[x+w*(cos(a)*r+(seed-.5)*height),h*2*height,z+d*(sin(a)*r-.12*height)]
 const ridge=i=>{
  const a=i*TAU/7+seed*6,f=sin(a*3+seed*35)
  return [loc(a,-.06,1),loc(a,.32+f*.095,.76),loc(a,.69+f*.12,.43-f*.088),loc(a,1,.025)]
 }
 for(let j=0;j<7;j++){
  const a=ridge(j),b=ridge(j+1)
  for(let i=0;i<3;i++){
   const tone=i===2&&peak?c[6]:i===1||peak?c[4]:c[2],k=.8+.19*cos(j*TAU/7+seed*6)
   tri(view(a[i]),view(b[i]),view(b[i+1]),tint(tone,k))
   tri(view(a[i]),view(a[i+1]),view(b[i+1]),tint(tone,k+.16))
  }
 }
}
function brokenCore(o){
 let [x,h,z]=o.p,[w,,d]=o.s,p=palette
 const tall=o.kind==='spire',r=o.t
 const orient=banked(basis(Z),(r-.5)*(tall?.14:.58))
 const pos=(u,v,l)=>localPt(o.p,orient,u,v,l)
 box(pos(0,-.21*h,0),[w,h*.88,d],p.a,1,orient)
 for(let j=0;j<4;j++){
  const th=(.29+.64*abs(sin(j*51+r*71)))*h
  box(pos((j-1.5)*.44*w,th*.5,0),[w*.175,th*.5,d*.87],j%2?p.c:p.b,1,orient)
 }
 for(let j=-2;j<=3;j++){
  const a=j*h*.22
  box(pos(0,a,0),[w*1.16,5,d*1.04],j%2?p.b:p.c,1,orient)
  if(!(j%3))box(pos(0,a-4,0),[w*1.18,1.6,d*1.07],p.d,0,orient)
 }
 if(tall){
  for(let j=0;j<3;j++)beam(pos(j*w*.43,.6*h,d),pos(w*(2+j*.35),-.19*h,d+93),3,p.a)
 }
}
// The lip is shared with the collider. All supports grow from terrain
// outside the flight envelope, except the existing central fork pillar.
function drawCrossing(g,o,p,c,rail){
 const [x,y,z]=o.p,[w,h,d]=o.s,ridge=o.kind==='ridge',tube=o.kind==='tunnel'
 const forest=g.biome===2,city=g.biome===1,top=y+h,bottom=y-h
 const rim=ridge?top:bottom,near=z-d,far=z+d
 const anchor=side=>x+side*(w-19)
 const openEnd=side=>o.kind!=='bridge'||abs(anchor(side)-raceMid(g,z))>raceWidth(g,z)
 if(forest){
  // A faceted shelf of continuous rock. The rim is flat where the jet
  // passes, with grass, fractured faces and asymmetric flanks beyond it.
  const count=max(5,Math.ceil(w/24)),depth=min(h*.65,16)
  const col=c[4],moss=c[2]
  let last
  for(let i=0;i<=count;i++){
   const t=i/count,xx=x+w*(2*t-1),k=.5+.5*sin(i*41+o.t*19)
   const a=[xx,bottom,near],b=[xx,top,near],u=[xx,bottom,far],v=[xx,top,far]
   const shoulder=[xx,lerp(bottom,top,.41+.32*k),near-2-depth*k]
   if(last){
    const [A,B,U,V,M]=last
    face3(A,a,shoulder,M,tint(col,.61+.23*k),3)
    face3(M,shoulder,b,B,tint(col,.87+.33*k),3)
    face3(A,U,u,a,tint(col,.61),3)
    face3(B,b,v,V,ridge?moss:tint(c[3],.9+.14*k),3)
    face3(U,V,v,u,tint(col,.83),3)
    if(!tube){
     const stem=[xx,top-3,near+2]
     face3([B[0],top-1,near+2],[B[0],top-4,near-1],move(stem,Z,-3),move(stem,UP,2),moss)
    }
   }
   last=[a,b,u,v,shoulder]
  }
  for(const side of [-1,1])if(openEnd(side)){
   const xx=anchor(side)
   const inner=xx-side*19,outer=xx+side*(tube?75:127),summit=top+23+51*o.t
   const foot=[inner-side*5,-4,near-8],lip=[inner,bottom,near-4],peak=[xx+side*29,summit,near-8]
   const cliff=[outer,-3,near-25],high=[outer+side*17,summit*.72,near+8]
   face3(foot,[foot[0],-4,far+3],[inner,bottom,far+2],lip,tint(col,.68),3)
   face3(foot,lip,peak,cliff,col,3)
   face3(lip,[inner,bottom,far+2],[peak[0],summit,far+8],peak,tint(c[3],.89),3)
   face3(cliff,peak,high,[outer,-3,far+18],tint(col,.8),3)
   if(!tube)conifer({p:[peak[0],summit-5,z],s:[0,37+o.t*28,0],t:o.t},c)
  }
 }else{
  // Skyways terminate in tower cores. Ruin spans use exposed trusses.
  box(o.p,o.s,city?(ridge?p.b:p.road):p.a,city&&ridge?2:1)
  for(const side of [-1,1])if(openEnd(side)){
   const xx=anchor(side),height=top+(tube?10:city?54+o.t*96:27)
   box([xx,height*.5,z],[18,height*.5,d+9],p.b,city?2:1)
   box([xx,top-3,z],[20,3,d+11],p.c,1)
   if(!tube)box([xx,top+3,z],[19,1,d+10],city?p.win:rail,0)
  }
  if(city&&!tube){
   for(const s of [-1,1]){
    beam([x-w,top+1,z+s*d],[x+w,top+1,z+s*d],1.35,p.c)
    for(let j=0;j<3;j++){
     const car=x-w+((g.clock*(s>0?76:59)+o.t*123+j*2*w/3)%(w*2))
     box([car,top+2.5,z+s*d*.49],[7,2.5,3],p.a,1)
     box([car,top+3,z+s*d*.49-3],[5,1,.25],p.win,0)
    }
   }
  }else if(!tube){
   for(let j=-5;j<5;j++)beam([x+j*w/5,ridge?top-24:bottom,near-1],[x+(j+1)*w/5,top,near-1],2,p.c)
   beam([x-w,top-4,near-2],[x+w,top-4,near-2],2,p.b)
  }
 }
 if(tube){
  for(let s of [-1,1])box([raceMid(g,z)+s*62,bottom-.7,z],[2,.6,d*.72],forest?0x86dfdc:s>0?0xff3383:0x61ebff,0)
 }else{
  const center=clamp(raceMid(g,near),x-w*.43,x+w*.43)
  for(let side of [-1,1]){
   const a=[center+side*min(w*.24,70),rim,near-2]
   beam(a,move(a,X,side*min(44,w*.22)),1.55,ridge?rail:0xff4063)
  }
 }
}
function raceLandscape(g){
 const p=palette,c=alpineColors(),forest=g.biome===2,city=g.biome===1,z0=cam.p[2]
 const a=g.banks
 const ground=forest?c[7]:city?p.road:g.day===0?0x5f6477:g.day===1?0x553949:0x1c2340
 const rail=theme(),whiteLight=paletteShine()
 // Large, level tiles extend beyond the visible horizon. Streets, lakes
 // and contaminated flats continue beneath the racing line.
 const bx=floor(cam.p[0]/365),bz=floor(z0/365)
 for(let i=bx-5;i<=bx+5;i++)for(let j=bz-5;j<=bz+5;j++){
  if(!visible([(i+.5)*365,0,(j+.5)*365],275))continue
  let x=i*365,z=j*365
  face3([x,-1,z],[x+365,-1,z],[x+365,-1,z+365],[x,-1,z+365],ground,forest?0:4,48,48)
  if(city){
   face3([x,0,z],[x+52,0,z],[x+52,0,z+365],[x,0,z+365],p.a)
   face3([x,0,z],[x,0,z+52],[x+365,0,z+52],[x+365,0,z],p.a)
   for(let k=0;k<9;k++){
    beam([x+26,.8,z+k*40],[x+26,.8,z+k*40+16],1.1,p.win)
    beam([x+k*40,.8,z+23],[x+k*40+23,.8,z+23],1,p.d)
   }
  }
 }
 for(let i=max(1,floor(z0/40)-13);i<min(a.length,Math.ceil(z0/40)+78);i++){
  const q=a[i-1],b=a[i]
  if(!visible([q.x,q.y,q.z],q.w+446))continue
  const pt=(o,dx,y)=>[o.x+dx,y,o.z]
  const delta=abs(z0-q.z),bore=enclosed(g,q.z)
  for(let j=0;j<2;j++){
   const s=j?1:-1,A=q.edge[j],B=b.edge[j]
   if(forest){
    for(let k=0;k<5;k++){
     const stone=k===2&&q.t>.7
     const col=stone?c[4]:[c[5],c[3],c[2],c[2],c[1]][k]
     const m=.84+.10*j+q.t*.14
     tri(view(A[k]),view(B[k]),view(B[k+1]),tint(col,m))
     tri(view(A[k]),view(A[k+1]),view(B[k+1]),tint(col,m-.09))
    }
    if(delta<717){
     const sparkle=pt(q,s*(14+q.t*62),.27)
     beam(sparkle,move(sparkle,X,q.t*11+4),.48,i%3?0x71d9db:0xffefe3)
    }
   }else if(!city&&delta<910){
    const o=pt(q,s*(q.w+54),0)
    if(i%2===0)box(o,[11+q.t*49,5+q.t*19,18],p.b,1)
    if(i%5===0)box(pt(q,s*(q.w+77),12),[4,35,4],p.c)
   }
   // A continuous tube is reserved for the short cave or expressway.
   if(bore&&forest){
    const rock=o=>[0,.23,.58,.88,1].map((f,k)=>pt(o,s*(o.w+[1,22*o.t,6+15*(1-o.t),2,0][k]),(o.y+86)*f))
    const l=rock(q),r=rock(b)
    for(let j=0;j<4;j++){
     tri(view(l[j]),view(r[j]),view(l[j+1]),tint(c[4],.42+.49*q.t))
     tri(view(r[j]),view(r[j+1]),view(l[j+1]),tint(c[4],.36+.42*b.t))
    }
    if(i%3===0)for(let n=0;n<3;n++){
     const v=pt(q,s*(q.w+2),9)
     tri(view(v),view(move(v,Z,11)),view(move(v,[s*3,34*q.t+6+n*7,4+n*10],1)),n===0?0x55dbd0:0x3b88a0)
    }
    const a=pt(q,s*(q.w+32),q.y+77),b1=pt(b,s*(b.w+32),b.y+77)
    const top=o=>pt(o,0,o.y+152+o.t*115)
    tri(view(a),view(b1),view(top(q)),tint(c[4],.65+q.t*.45))
    tri(view(b1),view(top(q)),view(top(b)),tint(c[4],.64+b.t*.32))
    if(g.tubes.some(([a,end])=>q.z===a||b.z===end)){
     const o=g.tubes.some(([a])=>q.z===a)?q:b
     tri(view(pt(o,s*(o.w+54),o.y+87)),view(top(o)),view(pt(o,0,o.y+82)),c[4])
     const edge=pt(o,s*o.w,o.y+75)
     tri(view(pt(o,s*o.w,0)),view(edge),view(pt(o,s*(o.w+105),15)),tint(c[4],.74))
     tri(view(edge),view(pt(o,s*(o.w+105),15)),view(pt(o,s*(o.w+72),o.y+130)),c[4])
    }
   }else if(bore){
    const rim=(o,h,k=0)=>pt(o,s*(o.w+k),h)
    const wall=forest?c[4]:p.a
    face3(rim(q,-2),rim(b,-2),rim(b,b.y+116),rim(q,q.y+116),tint(wall,.74+q.t*.39),forest?3:1,13,28)
    beam(rim(q,16,-2),rim(b,16,-2),1.8,rail)
    if(i%3===0){
     const h=q.y+47
     beam(rim(q,0,-3),rim(q,h,-3),4,forest?c[5]:p.c)
     beam(rim(q,h,-3),rim(q,h,-37),3,whiteLight)
    }
   }
   if(delta>900)continue
   const guide=(o,k=0,h=0)=>pt(o,s*(o.w-k),o.y+h)
   // Isolated retroreflective gates replace solid race walls.
   if(i%4===0&&!bore){
    let pos=guide(q,3,-20)
    beam(pos,move(pos,UP,38),2.8,0x0c182d)
    beam(move(pos,[-s*.5,3,-1.2],1),move(pos,[-s*.5,34,-1.2],1),1.35,rail)
    beam(move(pos,UP,38),move(pos,[-s*9,38,0],1),1.8,whiteLight)
    if(i%6===0)beam(guide(q,7,-49),guide(q,26,-49),1.05,rail)
   }
   if(q.z>g.courseEnd-820&&i%3===0){
    for(let u=0;u<6;u++)box(guide(q,3,u*10-28),[2,5,8],(i+u)%2?0xf7ffff:p.a,0)
   }
   const bend=q.turn
   if(bend&&delta<770&&bend.dir===-s&&i%2===0){
    const paint=accentColor()
    const band=(f,y,k=4)=>[lerp(q.x,b.x,f)+s*(lerp(q.w,b.w,f)-k),lerp(q.y,b.y,f)+y,q.z+40*f]
    face3(band(.04,-19),band(.93,-19),band(.93,19),band(.04,19),0x101329)
    for(let f of [.07,.46])for(let h of [-14,14])
     face3(band(f,h,6),band(f+.17,h,6),band(f+.41,0,6),band(f+.24,0,6),paint)
   }
  }
 }
 for(const o of g.horizon){
  if(abs(z0-o.p[2])>1830||!visible(o.p,o.size))continue
  if(o.kind==='fir'){if(abs(z0-o.p[2])<1060)conifer(o,c)}
  else if(o.kind==='peak'||o.kind==='spur')mountain(o,c)
  else if(o.kind==='shard'||o.kind==='spire')brokenCore(o)
  else structure(o)
 }
 for(const o of g.solids){
  if(o.kind==='deck'||abs(z0-o.p[2])>1610||!visible(o.p,o.size)||dEye(o,cam.p)<2)continue
  const [x,y,z]=o.p,[w,h,d]=o.s
  if(['ridge','span','bridge','tunnel'].includes(o.kind)){
   drawCrossing(g,o,p,c,rail)
  }else if(o.kind==='pylon'){
   const col=rail
   if(forest){
    box(o.p,o.s,c[4],3)
    box([x,y+h-2,z],[w+1,2,d+1],c[2])
    for(let side of [-1,1]){
     const u=[x+side*w,y-h,z-d],v=[x+side*w,y+h-4,z-d]
     face3(u,v,[x,y+h-13,z-d-2],[x,y-h,z-d-6],tint(c[4],side>0?.8:1.15),3)
     beam(move(v,UP,-min(44,h)),v,1.5,rail)
    }
    continue
   }
   if(y>h){
    if(forest)mountain({kind:'spur',p:[x,(y-h)*.65,z],s:[w,(y-h)*.65,d*1.15],t:.50},c)
    else box([x,(y-h)*.5,z],[w*.87,(y-h)*.5,d*.8],p.b,city?2:1)
   }
   box(o.p,o.s,forest?c[4]:p.b,forest?3:city?2:1)
   for(let s of [-1,1]){
    box([x+s*(w-4),y,z],[2.4,h,d+1],col,0)
    for(let j=0;j<4;j++){
     const a=[x+s*8,y+h*(j/2-.81),z-d-3]
     beam(a,move(a,[s*18,17,0],1),2.7,col)
    }
   }
  }else structure(o)
 }
 for(const m of g.caches)if(m.p[1]>16&&visible(m.p,153)){
  const [x,h,z]=m.p
  box([x,(h-7)/2,z],[46,(h-7)/2,44],forest?c[4]:p.b,forest?3:city?2:1)
 }
 for(const rotor of g.rotors)if(visible(rotor.p,135)){
  for(let i=0;i<3;i++){
   const dir=blade(rotor,i),b=basis(dir,rotor.upright?Z:UP)
   box(move(rotor.p,dir,58),[9,6,59],p.a,1,b)
   box(move(rotor.p,dir,58),[4,7,57],0xf32157,0,b)
   box(move(rotor.p,dir,109),[10,8,8],0xff376a,0,b)
  }
  box(rotor.p,rotor.upright?[20,20,11]:[20,11,20],p.b)
 }
 district(g,z0,p,c)
 for(let i=g.progress;i<min(g.progress+2,g.checkpoints.length);i++){
  let n=g.checkpoints[i]
  if(z0<n.p[2]&&visible(n.p,160))paintGate(g,n,i)
 }
}
// Regional landmarks sit outside the playable envelope.
function district(g,z0,p,c){
 const city=g.biome===1,forest=g.biome===2
 if(!city&&!forest)for(let z of [1170,4920,11360,14700,18400,20950,24900,27700,30500,37200,39800]){
  if(abs(z-z0)>1710)continue
  const width=raceWidth(g,z)
  const r=width+133+42*sin(z),h=raceHeight(g,z)+63,x=raceMid(g,z)
  const hub=[x,h,z],b=basis(unit([.113,.05,1]))
  // A broken orbital bearing. Spokes are missing in different places.
  loop(hub,r,b.r,b.u,53,p.a,38,7,g.clock*.037)
  loop(hub,r-4,b.r,b.u,4,p.rail,38,7,g.clock*.037)
  loop(move(hub,Z,36),r+9,b.r,b.u,15,p.b,30,6,-.079*g.clock)
  for(let i=0;i<13;i++){
   const a=TAU*i/13+g.clock*.037
   if(i%5===1)continue
   const v=axis(b.r,b.u,a),pt=move(hub,v,r+37)
   box(pt,[29,27,36],p.b,1);box(pt,[30,4,38],p.d,0)
   if(!(i%3))beam(pt,move(pt,v,127),9,p.c)
  }
  for(let s of [-1,1]){
   const u=x+s*(r+42)
   box([u,h/2,z],[28,h*.5,27],p.a,1)
   beam([u,h-32,z],[u+s*373,69,z+315],5,p.a)
   beam([u,h-63,z],[u+s*373,49,z+315],1.5,p.d)
  }
 }
 if(city)for(let z of [540,3580,5820,9950,13110,17000,19200,23200,26900,29600,32500,35500,38200,40300]){
  if(abs(z-z0)>1530)continue
  const x=raceMid(g,z),h=courseTop(g,z)+94,w=raceWidth(g,z)+148
  for(let s of [-1,1]){
   const xx=x+s*w
   box([xx,h*.5,z],[21,h*.5,27],p.b,1)
   box([xx,h+12,z],[33,22,31],p.a,2)
   box([xx,h-55,z],[22,3,29],p.d,0)
   beam([xx,h+35,z],[x,h,z],3,p.c)
  }
  box([x,h,z],[w+250,5,13],p.a,1)
  box([x,h-3,z],[w+250,1.3,14],p.rail,0)
  const t=((g.clock*132+z*17)%(w*2+830))-w-420
  for(let i=0;i<5;i++){
   const px=x+t+i*52
   box([px,h+14,z],[24,9,11],p.c,1)
   box([px,h+15,z],[20,4,11.4],i?0xff6194:p.win,0)
  }
 }
 if(forest){
  for(const z of [790,3870,6550,11360,14400,17840,20840,25320,30630,34720,40640]){
   if(abs(z-z0)>1710)continue
   const x=raceMid(g,z),s=sin(z)>0?1:-1
   for(let i=0;i<3;i++){
    const xx=x+s*(raceWidth(g,z)+416+223*i),h=231+106*sin(z+i)
    const base=[xx,h,z+i*66]
    beam(base,[xx,6,z+i*66],4,c[5])
    for(let j=0;j<3;j++){
     const angle=TAU*j/3+g.clock*.92+z
     const v=[cos(angle),sin(angle),0],u=[-v[1],v[0],0]
     tri(view(move(base,u,-6)),view(move(base,u,6)),view(move(base,v,82)),c[6])
    }
   }
  }
 }
}

// Chunky silhouettes and a shared hot seam on every destructible surface.
function drawBattery(g){
 const t=g.target
 if(!visible(t.p,230))return
 const base=t.p,color=t.done?0x341d33:t.hit?0xffffff:0xff255c
 const P=(x,y,z)=>add(base,[x,y,z])
 const B=(x,y,z,w,h,d,c,m=1)=>box(P(x,y,z),[w,h,d],c,m)
 B(0,-70,0,83,42,68,0x24314b)
 for(let i=-2;i<=2;i++){
  B(i*32,-56,-68,12,26,4,0x515773)
  B(i*32,-38,-73,11,2,1,color,0)
 }
 for(const k of [-1,1]){
  B(k*59,-22,0,22,6,53,0x392e49)
  for(let j=-1;j<=1;j++){
   B(k*59,-15,j*31,16,1,12,color,0)
   for(let i=-2;i<=2;i++)B(k*59+6*i,-14,j*31,2,1,12,0x12192a)
  }
 }
 // Independent launch bays keep firing when the scoring core is down.
 if(t.launchedAt!=null){
  for(const k of [-1,1])for(let j=0;j<6;j++){
   let time=g.clock-t.launchedAt-.19*j-(k>0?.08:0)
   if(time<0||time>1.55)continue
   const at=v=>P(k*(55+8*(j%2)+(39+6*j)*v*v),-13+178*v,31*(j%3-1)+45*v*v)
   const tip=at(time)
   beam(tip,at(max(0,time-.49)),1.8,0xdb235b)
   beam(tip,at(max(0,time-.15)),1.3,0xff9e91)
   beam(tip,at(max(0,time-.052)),2.1,0xfff5dd)
  }
 }
 if(t.done){B(0,-26,0,38,3,34,0x150f21);return}
 B(0,-17,0,32,11,31,0x6b6a84)
 B(0,-4,0,26,12,24,color,0)
 for(let k=0;k<3;k++)loop(P(0,k*5-9,0),32,X,Z,2,k===1?0xffefc1:0x291f39,10,2,g.clock)
 loop(P(0,1,-27),37,X,UP,2.2,color,18,4,g.clock)
}
function drawSwarm(g){
 const t=1-g.swarm/.96
 for(let j=0;j<23;j++){
  const a=j*2.4,r=(1-clamp(t*1.5-j*.013,0,1))*(53+23*(j%4))
  const v=unit(localPt([0,0,0],g.b,cos(a),sin(a),-.29))
  const p=move(g.p,v,r)
  beam(p,move(p,v,21),1.1,0xff2245);beam(p,move(p,v,6),1.6,0xffefae)
 }
}
