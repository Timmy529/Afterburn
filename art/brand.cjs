const {loadImage,createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
;(async()=>{let logo=await loadImage('art/Logo.png')
for(let [name,x,y,w] of [['Wide',25,143,446],['Portrait',13,43,574]]){
let im=await loadImage('art/'+name+'.png'),c=createCanvas(im.width,im.height),k=c.getContext('2d')
k.drawImage(im,0,0);k.shadowColor='#000822';k.shadowBlur=13;k.shadowOffsetY=2;k.drawImage(logo,x,y,w,w*280/1280)
fs.writeFileSync('art/'+name+'.png',c.toBuffer('image/png'))}})()
