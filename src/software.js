// Compact perspective-correct, depth-tested rasterizer for browsers without WebGL.
let pixels,zbuf,rgba,sw,sh
function beginSoftware(){
 if(screen3.width!==sw||screen3.height!==sh){
  sw=screen3.width;sh=screen3.height;pixels=fallback.createImageData(sw,sh)
  zbuf=new Float32Array(sw*sh);rgba=new Uint32Array(pixels.data.buffer)
 }
 zbuf.fill(0);rgba.fill(0)
}
function blendToward(c,fg,a){
 return ((c>>16)+a*((fg>>16)-(c>>16))<<16)|((c>>8&255)+a*((fg>>8&255)-(c>>8&255))<<8)|(c&255)+a*((fg&255)-(c&255))
}
function bytes(c){return 0xff000000|((c&255)<<16)|(c&0xff00)|(c>>16)}
// Match the grid fragment shader, retaining the sky canvas underneath.
function netPixel(i,u,v,z,col){
 const x=u-net.u,y=v-net.v,h=net.h
 const d2=x*x+y*y+h*h
 if(d2>490000)return
 const dx=abs(u-64*round(u/64)),dy=abs(v-64*round(v/64))
 const px=z*net.px
 const wx=.20+min(6,Math.sqrt(1+x*x/(h*h))*px)
 const wy=.20+min(6,Math.sqrt(1+y*y/(h*h))*px)
 const line=max(0,1-min(dx/wx,dy/wy))
 const t=clamp((5-max(dx,dy))/3,0,1),bar=t*t*(3-2*t)
 const f=clamp((700-Math.sqrt(d2))/505,0,1)
 const a=(.028+.60*line+.14*bar+.21*line*bar)*net.alpha*f*f*(3-2*f)
 if(a<.003)return
 if(bar)col=blendToward(col,0xffffff,bar*.66)
 if(!zbuf[i]){
  rgba[i]=(bytes(col)&0xffffff)|(round(a*255)<<24)
 }else{
  const old=rgba[i],bg=((old&255)<<16)|(old&0xff00)|((old>>16)&255)
  rgba[i]=bytes(blendToward(bg,col,a))
 }
}
function raster(a,b,c,col,mat){
 // Vertices carry view-space position and two procedural texture coordinates.
 const D=sh*cam.f,mid=sw*.5,h=sh*cam.cy
 const za=1/a[2],zb=1/b[2],zc=1/c[2]
 let xa=mid+D*a[0]*za,xb=mid+D*b[0]*zb,xc=mid+D*c[0]*zc
 let ya=h-D*a[1]*za,yb=h-D*b[1]*zb,yc=h-D*c[1]*zc
 if(min(xa,xb,xc)>=sw||max(xa,xb,xc)<0||min(ya,yb,yc)>=sh||max(ya,yb,yc)<0)return
 let dx1=xb-xa,dx2=xc-xa,dy1=yb-ya,dy2=yc-ya,det=dx1*dy2-dx2*dy1
 if(abs(det)<.05)return
 let ua=a[3]*za,va=a[4]*za,ub=b[3]*zb-ua,vb=b[4]*zb-va,uc=c[3]*zc-ua,vc=c[4]*zc-va
 let zx=((zb-za)*dy2-(zc-za)*dy1)/det,zy=(dx1*(zc-za)-dx2*(zb-za))/det
 let ux=(ub*dy2-uc*dy1)/det,uy=(dx1*uc-dx2*ub)/det,vx=(vb*dy2-vc*dy1)/det,vy=(dx1*vc-dx2*vb)/det
 let ax=xa,ay=ya
 if(ya>yb){let t=ya;ya=yb;yb=t;t=xa;xa=xb;xb=t}
 if(ya>yc){let t=ya;ya=yc;yc=t;t=xa;xa=xc;xc=t}
 if(yb>yc){let t=yb;yb=yc;yc=t;t=xb;xb=xc;xc=t}
 let y0=max(0,Math.ceil(ya-.5)),y1=min(sh,Math.ceil(yc-.5))
 if(y0>=y1)return
 const slopeA=(xc-xa)/(yc-ya),slopeB=(xb-xa)/(yb-ya),slopeC=(xc-xb)/(yc-yb)
 const base=bytes(col),shade=bytes(tint(col,.69)),soft=bytes(tint(col,.9)),hi=bytes(tint(col,1.16))
 const lamp=bytes(blendToward(palette.win,col,.41)),lamp2=bytes(blendToward(palette.d,col,.39))
 for(let y=y0;y<y1;y++){
  let Y=y+.5,X1=xa+(Y-ya)*slopeA,X2=Y<yb?xa+(Y-ya)*slopeB:xb+(Y-yb)*slopeC
  let lo=max(0,Math.ceil(min(X1,X2)-.5)),end=min(sw,Math.ceil(max(X1,X2)-.5))
  let dx=lo+.5-ax,dy=Y-ay,depth=za+zx*dx+zy*dy,u=ua+ux*dx+uy*dy,v=va+vx*dx+vy*dy
  for(let i=y*sw+lo,last=y*sw+end;i<last;i++,depth+=zx,u+=ux,v+=vx){
   if(depth<=zbuf[i])continue
   if(mat===6){
    const z=1/depth
    if(z<520){
     const x=u*z,y=v*z,a=abs(x-round(x)),b=abs(y-round(y)),line=max(0,1-min(a,b)/(.012+.000105*z))
     const alpha=net.alpha*min(1,(520-z)/410)*(.025+.74*line+(max(a,b)<.052?.2:0))
     if(!zbuf[i])rgba[i]=(base&0xffffff)|(round(alpha*255)<<24)
     else{
      const old=rgba[i],bg=((old&255)<<16)|(old&0xff00)|((old>>16)&255)
      rgba[i]=bytes(blendToward(bg,col,alpha))
     }
    }
    continue
   }
   if(mat===5){netPixel(i,u/depth,v/depth,1/depth,col);continue}
   zbuf[i]=depth
   let color=base
   if(mat&&depth>.00128){
    let U=abs(u/depth),B=abs(v/depth)
    if(mat===2){
     let ix=U*.39,iy=B*.33,k=ix|0,j=iy|0,hsh=Math.imul((k*719^j*1137),1533625321)>>>27
     if(k%6===0||j%9===0)color=soft
     if(ix-k<.71&&iy-j<.29)color=hsh>29?lamp2:hsh>(G.biome===1?22:26)?lamp:shade
     if(iy-j>.935&&j%7===0)color=shade
    }else if(mat===1){
     let a=U*.22,b=B*.13
     if(a-(a|0)<.018||b-(b|0)<.012)color=shade
     else if(((a|0)^(b|0))&1)color=soft
    }else if(mat===3){
     let k=(B*.45)|0,t=k*13%7
     color=t===1?hi:t<4?soft:base
    }else{
     if((U*1.5)%1<.028||(B*1.23)%1<.021)color=shade
     else if(((U*8|0)^(B*6|0))%6===0)color=soft
    }
   }
   rgba[i]=color
  }
 }
}
function softwareFace(a,b,c,col,mat,u,v,d){
 let n=1.6
 if(a[2]<n&&b[2]<n&&c[2]<n&&(!d||d[2]<n))return
 let z=(a[2]+b[2]+c[2]+(d?d[2]:0))/(d?4:3)
 let q=clamp((z-115)/1475,0,1)
 if(mat<5&&q>0)col=blendToward(col,palette.fog,q*q*(3-2*q))
 let A=[...a,0,0],B=[...b,u,0],C=[...c,u,v],D=d?[...d,0,v]:null
 if(a[2]>=n&&b[2]>=n&&c[2]>=n&&(!d||d[2]>=n)){
  raster(A,B,C,col,mat);if(d)raster(A,C,D,col,mat);return
 }
 let ps=d?[A,B,C,D]:[A,B,C],verts=[],prev=ps[ps.length-1]
 for(const p of ps){
  if((p[2]>=n)!==(prev[2]>=n)){
   let r=(n-prev[2])/(p[2]-prev[2]);verts.push(prev.map((v,i)=>lerp(v,p[i],r)))
  }
  if(p[2]>=n)verts.push(p)
  prev=p
 }
 for(let i=1;i<verts.length-1;i++)raster(verts[0],verts[i],verts[i+1],col,mat)
}

