(()=>{
Math.random=rng(718)
settings.theme=1;settings.accent=4;settings.jet=3;settings.highlight=0
settings.paint[3]=[5,8,7]
chooseVista()
function frame(file,w,h,x,y,d,tilt,t,day){
 W=hud.width=w;H=hud.height=h;aspect=w/h;scale=1
 screen3.width=sky.width=round(w/(aspect>2.6?4:2));screen3.height=sky.height=round(h/(aspect>2.6?4:2))
 let g=G=vista;Object.assign(g,{day,track:3+day,biome:1,clock:t,burn:w<h?.24:.405})
 palette=lighting(g)
 cam={p:[0,140,t*120],b:banked(basis(unit([.15,-.11,1])),tilt),f:1.38,cy:.52}
 d*=1.43;g.p=localPt(cam.p,cam.b,d*(x-.5)*aspect/cam.f,d*(cam.cy-y)/cam.f,d)
 g.b=banked(basis(unit(localPt([0,0,0],cam.b,1,.54,.42))),.47)
 background();beginDraw();let old=g.solids;g.solids=old.filter(o=>(o.p[0]>0&&(w>h||o.p[2]<cam.p[2]+400||o.p[0]>270))||o.p[2]>cam.p[2]+(w<h?950:550));landscape();g.solids=old
 const port=w<h,wide=aspect>2.6
 function point(x,y,z){return localPt(cam.p,cam.b,z*(x-.5)*aspect/cam.f,z*(cam.cy-y)/cam.f,z)}
 let depot=point(port?.39:wide?.38:.27,port?.472:.82,port?790:file==="Wide"?460:430)
 box(move(depot,UP,-102),[99,96,54],palette.a,1)
 objective({p:depot,zone:59,c:0xff355d,kind:'BOMB'})
 for(let s of [-1,1]){
 let p=move(depot,X,81*s)
 enemy({type:'Turret',variantGun:s===1?'gun':'missile',p,b:basis(unit(subV(g.p,p))),hp:1})
 }
 for(let [a,b,z,r] of (port?[[.21,.32,224,.59],[.78,.28,230,-.51]]:[[.36,.195,145,.58],[.84,.16,175,-.55]])){
 enemy({type:'Jet',variant:r>0?6:7,p:point(a,b,z),b:basis(unit(localPt([0,0,0],cam.b,r*1.5,-.2,1))),bank:r,hp:1})
 }
 flush()
 aircraft(g.p,g.b,3,livery(3),0,1,true)
 flush(true)
 fallback.putImageData(pixels,0,0)
 ctx.clearRect(0,0,W,H);ctx.save();ctx.globalCompositeOperation='lighter'
 const cells=createCanvas(sky.width,sky.height),plasma=cells.getContext("2d")
 for(let {a0,a1,color,hero,r} of lights){
  if(a0[2]<.5||a1[2]<.5)continue
  let A=screen(a0),B=screen(a1)
  if(!hero){line(...A.slice(0,2),...B.slice(0,2),'#ff244aaf',2);glow(a0,r*3,color,.64);continue}
  // Use the same projected cell centers and widths as the flight renderer.
  glow(a0,r*2.18,0x41baff,.29)
  glow(a1,r*2.17,color,.34)
  const x=a1[0]-a0[0],y=a1[1]-a0[1],d=hypot(x,y)
  const P=(s,n=0)=>screen([a0[0]+x*s-y*n*r/d,a0[1]+y*s+x*n*r/d,lerp(a0[2],a1[2],s)])
  const pix=H/sky.height
  const pt=(s,n=0)=>P(s,n).slice(0,2).map(v=>round(v/pix))
  const gem=(t,l,w,col)=>{
    const v=[pt(t-l),pt(t-.4*l,-.74*w),pt(t,-w),pt(t+.4*l,-.74*w),pt(t+l),pt(t+.4*l,.74*w),pt(t,w),pt(t-.4*l,.74*w)]
    plasma.beginPath();for(let [x,y] of v)plasma.lineTo(x,y)
    plasma.closePath();plasma.fillStyle=col;plasma.fill()
  }
  for(const [t,l,w] of [[.27,.136,.95],[.52,.116,.78],[.74,.101,.58],[.91,.081,.32]]){
   gem(t,l,w,'#aceeffa6')
   gem(t,l,.56*w,'#ff96359d')
   gem(t,l*.89,.33*w,'#ffffec')
   glow(mix(a0,a1,t),r*w*1.65,0xffaa60,.086)
  }
 }
 ctx.restore()
 let out=createCanvas(w,h),k=out.getContext('2d')
 k.imageSmoothingEnabled=false;for(let layer of [sky,screen3])k.drawImage(layer,0,0,w,h)
 k.drawImage(cells,0,0,w,h);k.globalCompositeOperation='lighter';k.drawImage(hud,0,0,w,h)
 fs.writeFileSync('art/'+file+'.png',out.toBuffer('image/png'))
}
frame('Wide',920,430,.724,.475,19,.25,1,1)
frame('Cover',1280,720,.73,.52,22,.26,3,2)
frame('Portrait',600,900,.53,.682,32,.29,1,1)
frame('Hero',3840,1240,.65,.47,20,.19,2,1)
})()
