// Granular metal hits and pressure bursts. Each voice has a different
// transient, pitched body, grit, damping profile and short stereo reflections.
function makeHit(id,rate,seed=17361){
 // A pitched flyby drops into a filtered noise tail. The shorter ascending
 // version marks a perfect gate, with no high beeps over the warning tone.
 if(id==='flyby'||id==='apex'){
  const pass=id==='flyby',dur=pass?.69:.34,out=new Float32Array(Math.ceil(dur*rate))
  let phase=0,w=0,h=0,b=0
  for(let i=0;i<out.length;i++){
   const t=i/rate,u=t/dur,r=(seed=Math.imul(seed,1664525)+1013904223|0)/2147483648
   const tilt=pass?.5-.5*Math.tanh((u-.20)*9):1-(1-u)**3
   phase+=Math.PI*2*(pass?61+105*tilt:72+96*tilt)/rate
   w+=(r-w)*(.17+tilt*.29);h+=(w-h)*.049;b+=(h-b)*.011
   const air=(w-h)*.63+(h-b)*4
   const core=.36*Math.sin(phase)+.21*Math.sin(phase*2.02)+.09*Math.sin(phase*5.13)
   const env=pass?Math.min(1,15*u)*Math.exp(-4.3*Math.abs(u-.16)):Math.min(1,u*29)*Math.exp(-3.85*u)
   out[i]=Math.tanh((air+core)*1.49)*env*Math.min(1,12*(1-u))*(pass?.58:.42)
  }
  return out
 }
 const voices={
  // length, body pitch, low end, metal, noise, drive, flakes, output, time scale
  flak:[.12,141,.4,.27,.81,3.8,2,.21,.041],
  nick:[.105,302,.53,.81,.85,3,2,.34,.041],
  gun:[.14,151,.73,.41,.69,3.7,2,.39,.052],
  twin:[.24,115,.9,.54,.71,4.3,3,.48,.087],
  burst:[.16,192,.74,.47,.84,3.1,1,.39,.066],
  scatter:[.57,100,1,.63,.96,3.6,7,.74,.15],
  beam:[.16,242,.48,.69,.06,3.4,1,.19,.10],
  vent:[.45,92,.2,.37,1.1,2.1,1,.45,.14],
  lance:[.73,208,1.14,.98,.91,4.6,3,.69,.19],
  pulse:[.22,289,.7,.69,.49,2.9,2,.44,.088],
  missile:[.53,127,.76,.21,1,3.5,3,.61,.21],
  swarm:[.53,156,.7,.38,.88,3.7,6,.59,.089],
  wreck:[.9,118,1.28,1.18,1.32,5.53,9,.91,.24],
  boom:[.99,95,1.17,.24,1.07,3.85,6,.83,.35],
  hurt:[.57,121,1,.89,.89,4.37,4,.71,.19],
  slide:[.57,189,.36,.41,1.1,2.73,5,.43,.32],
  boost:[.82,96,1.13,.51,.97,3.92,4,.85,.27],
  reflect:[.83,158,1.2,1.13,.84,5.65,4,.98,.28],
  miss:[.23,201,.51,.42,.88,2.34,2,.44,.08],
  flarePop:[.18,124,.91,.19,.64,3.2,1,.24,.06],
  flare:[.5,167,.39,.66,.95,3.7,8,.52,.082],
  scan:[.48,343,.46,.92,.37,2.5,2,.41,.27],
  cell:[.38,110,.91,.48,.75,3,3,.47,.16],
  pass:[.28,188,.48,.59,.34,3.2,3,.47,.107],
  clear:[1.29,84,.97,.42,.85,3.45,3,.64,.48],
  lock:[.105,546,.07,.93,.19,2.76,2,.25,.045],
  ping:[.098,690,0,.95,.045,1.6,1,.24,.039],
  alarm:[.29,292,.24,.92,.18,3.9,2,.32,.08],
  count:[.13,218,.36,.47,.8,2.9,1,.32,.05],
  go:[.42,103,.86,.39,.93,3.26,3,.52,.16],
  select:[.12,172,.39,.6,.58,4.5,2,.27,.067],
  tick:[.055,374,.22,.33,.91,3.4,1,.2,.022]
 }
 const [length,f,sub,metal,hiss,drive,n,amp,dec]=voices[id]||voices.tick
 const {sin,exp,PI,tanh,min,max}=Math
 const N=Math.ceil(length*rate),out=new Float32Array(N),rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2147483648-1
 let l=0,h=0,y=0,previous=0,body=0,friction=0,p=0,s=0,feedback=0,held=0
 let grit=['gun','twin','scatter','reflect','lance','burst','hurt','wreck'].includes(id)
 let long=id==='boost'||id==='slide'||id==='clear'||id==='missile',repeating=id==='swarm'||id==='flare'||id==='alarm'
 let offset=repeating?(id==='alarm'?.142:.052):min(.028,dec*.22)
 const delay=Math.round(rate*.0211),delay2=Math.round(rate*.0473)
 for(let i=0;i<N;i++){
  let t=i/rate,q=t/length,x=rand()
  l+=.087*(x-l);h+=.52*(x-h);y+=.015*(l-y)
  let slow=exp(-t/dec),snap=exp(-t*89),pitch=f*(.339+.73*exp(-t*26)+2.71*exp(-t*165))
  p+=pitch*2*PI/rate;s+=f*(1.91+.69*slow+rand()*.053)*2*PI/rate
  let a=t-min(n-1,Math.floor(t/offset))*offset
  let crack=exp(-a*(repeating?26:187))*(repeating?1:exp(-t*9))
  if(i%(grit?4:2)===0)held=x
  body=sin(p+sin(p*1.93)*.33)*slow*sub
  friction=(h-l)*(.48*slow+crack*.91)+y*(2.2*slow)+held*.32*snap
  let clang=(.45*sin(s)+.26*sin(s*2.696)+.37*sin(s*4.39+held*.46))
  let edge=metal*clang*(crack*.65+slow*(id==='reflect'?.43:grit?.14:.29))
  if(id==='alarm'||id==='lock')edge=metal*(sin(t*f*13.1)+sin(t*f*17.8))*.47*exp(-a*38)
  if(id==='reflect'||id==='lance')edge+=(.42*sin(7931*t)+.27*sin(11643*t)+.18*sin(13898*t))*exp(-t*6.5)
  if(id==='scan')edge+=sin(1864*t+13004*t*t)*slow*.63
  if(long)friction+=(l-y)*min(1,12*t)*exp(-3.65*t)*(1.61+sin(39*t)*.51)
  if(id==='boost')body+=.47*sin(2*PI*(49*t+112*t*t))*min(1,t*8)*exp(-t*4.4)
  let raw=tanh(drive*(body+edge+friction*hiss))
  feedback=raw-previous+.993*feedback;previous=raw
  let value=feedback*(.39+.31*slow+.21*snap)
  value+=(i>delay?out[i-delay]*.22:0)+(i>delay2?out[i-delay2]*.13:0)
  out[i]=tanh(value*1.38)*amp*min(1,t*4000,(length-t)*70)*(1-q*q)
 }
 return out
}
const Radio=(()=>{
 const tracks=[
  {name:'Digital Elements',artist:'Musinova',bpm:174,start:7.7772,end:101.5701,gain:0.87,parts:['audio/digital.mp3']},
  {name:'Cyber Breaks',artist:'Musinova',bpm:178,start:8.0766,end:70.098,gain:0.77,parts:['audio/cyber.mp3']},
  {name:'Hyper Garden',artist:'Musinova',bpm:174,start:10.4172,end:104.2105,gain:0.8,parts:['audio/hyper.mp3']},
  {name:'Ultra Speed',artist:'Musinova',bpm:174,start:7.6172,end:112.44455,gain:0.65,parts:['audio/ultra.mp3']},
  {name:'Celestial Butterfly',artist:'u_199xuihodk',bpm:180,start:15.06,end:281.7265,gain:1.08,parts:['audio/celestial.mp3']},
  {name:'Final Message',artist:'Eberthfern',bpm:174,start:5.6372,end:138.0568,gain:0.96,parts:['audio/final.mp3']},
  {name:'Clear Horizons',artist:'Musinova',bpm:172,start:5.574,end:5.574+208*60/172,gain:.93,parts:['audio/clear.mp3']},
  {name:'Wandering Stars',artist:'Musinova',bpm:173,start:5.54,end:5.54+256*60/173,gain:.79,parts:['audio/stars.mp3']}
 ]
 const menuId=5,menuGain=[.46,.72,1]
 let menuMix=2,menuOffset=0
 function playhead(n,t){
  const {start,end}=tracks[n]
  return t<end?Math.max(t,0):start+(t-start)%(end-start)
 }
 let ac,master,music,fx,engine,filter,wind,vca,vibration,group=null,idx=menuId,playing=true,ev=.6,vol=.48,revision=0,preview=-1
 const cache=new Map(),hits=new Map()
 function gain(to,v){let g=ac.createGain();g.gain.value=v;g.connect(to);return g}
 function fetchTrack(n){
  if(!cache.has(n)){
   let promise=Promise.all(tracks[n].parts.map(async path=>{
    const response=await fetch(path)
    if(!response.ok)throw Error('Track unavailable')
    const buffer=await ac.decodeAudioData(await response.arrayBuffer())
    // Blend into the audio immediately preceding the return beat.
    const {start,end}=tracks[n],hz=buffer.sampleRate,a=Math.round(start*hz),b=Math.round(end*hz),fade=Math.round(hz*.014)
    for(let c=0;c<buffer.numberOfChannels;c++){
     let data=buffer.getChannelData(c)
     for(let i=1;i<=fade;i++)data[b-i]=data[b-i]*(i/fade)+data[a-i]*(1-i/fade)
    }
    return buffer
   })).catch(e=>{cache.delete(n);throw e})
   cache.set(n,promise)
  }
  return cache.get(n)
 }
 function preload(n){
  preview=n
  if(ac&&playing)fetchTrack(n).catch(()=>{})
  for(let a of cache.keys())if(a!==menuId&&a!==idx&&a!==n&&a!==group?.id)cache.delete(a)
 }
 async function spin(offset=0){
  const rev=++revision,n=idx
  if(!ac||!playing)return
  try{
   const audio=await fetchTrack(n)
   if(rev!==revision||!playing)return
   let t=ac.currentTime+.039,length=group?((n===menuId||group.id===menuId) ? .48 : 1.03):.27
   if(group){
    if(group.id===menuId)menuOffset=playhead(menuId,t-group.t)
    let out=group.bus.gain
    out.cancelScheduledValues(t);out.setValueAtTime(out.value,t);out.linearRampToValueAtTime(0,t+length)
    group.sources.forEach(s=>s.stop(t+length+.04))
   }
   if(n===menuId)offset=menuOffset
   const track=tracks[n],src=ac.createBufferSource(),bus=gain(music,0)
   const lev=gain(bus,track.gain*(n===menuId?menuGain[menuMix]:1))
   const eq=ac.createBiquadFilter()
   eq.type='highshelf';eq.frequency.value=3100;eq.gain.value=n===menuId?[-6,-2,0][menuMix]:0
   bus.gain.setValueAtTime(0,t);bus.gain.linearRampToValueAtTime(1,t+length)
   src.buffer=audio[0];src.loop=true;src.loopStart=track.start;src.loopEnd=track.end
   src.connect(eq);eq.connect(lev);offset=playhead(n,offset);src.start(t,offset)
   group={id:n,levels:[lev.gain],bus,sources:[src],eq,t:t-offset,audio}
   preload(preview<0?n:preview)
  }catch{if(rev===revision){playing=false;showMusic()}}
 }
 function init(){
  if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
  if(!window.AudioContext&&!window.webkitAudioContext)return
  ac=new (window.AudioContext||window.webkitAudioContext)()
  master=ac.createDynamicsCompressor()
  master.threshold.value=-12;master.knee.value=6;master.ratio.value=5
  master.attack.value=.002;master.release.value=.12;master.connect(ac.destination)
  music=gain(master,vol*.95);fx=gain(master,ev)
  let buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=buf.getChannelData(0),z=0
  for(let i=0;i<a.length;i++){z+=.28*(Math.random()*2-1-z);a[i]=z}
  wind=ac.createBufferSource();wind.buffer=buf;wind.loop=true;filter=ac.createBiquadFilter()
  filter.type='bandpass';filter.Q.value=.53;wind.connect(filter)
  vca=gain(fx,0);filter.connect(vca);wind.start()
  engine=ac.createOscillator();engine.type='triangle';vibration=gain(vca,.16);engine.connect(vibration);engine.start()
  spin()
 }
 function stutter(){
  if(!playing||!group||group.id===menuId)return
  let t=ac.currentTime,buf=group.audio[0],d=.043,at=max(0,playhead(group.id,t-group.t)-d)
  // Gate the bus while repeating the last 43 ms of the actual mix.
  const gate=group.bus.gain
  gate.cancelScheduledValues(t);gate.setValueAtTime(gate.value,t);gate.linearRampToValueAtTime(.055,t+.004)
  for(let k=0;k<4;k++){
   let s=ac.createBufferSource(),g=gain(music,0),a=t+d*k
   s.buffer=buf;s.connect(g);s.playbackRate.value=1-.125*k
   g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.88,a+.002);g.gain.linearRampToValueAtTime(.05,a+d-.001)
   s.start(a,at);s.stop(a+d)
  }
  gate.setValueAtTime(.055,t+4*d);gate.linearRampToValueAtTime(1,t+4*d+.038)
 }
 function proximity(urgent){
  const t=ac.currentTime,node=ac.createOscillator(),level=gain(fx,0)
  node.type='sine';node.frequency.value=urgent?1310:920;node.connect(level)
  level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(.003*T.beep,t+.003)
  level.gain.setValueAtTime(.0026*T.beep,t+.039);level.gain.linearRampToValueAtTime(0,t+.062)
  node.start(t);node.stop(t+.064)
 }
 function sound(id,position){
  if(!ac)return
  if(id==='reflect')stutter()
  if(ev===0)return
  if(id==='ping'||id==='urgent'){proximity(id==='urgent');return}
  if(!hits.has(id)){
   let data=makeHit(id,ac.sampleRate),buf=ac.createBuffer(1,data.length,ac.sampleRate)
   buf.copyToChannel(data,0);hits.set(id,buf)
  }
  let src=ac.createBufferSource();src.buffer=hits.get(id)
  src.playbackRate.value=.955+.09*Math.random()
  let pan=ac.createStereoPanner?.()
  if(pan){pan.pan.value=position??(Math.random()-.5)*.35;src.connect(pan);pan.connect(fx)}else src.connect(fx)
  src.start()
 }
 function level(m,e){
  vol=m;ev=e
  if(ac){music.gain.setTargetAtTime(playing?vol*.95:0,ac.currentTime,.04);fx.gain.setTargetAtTime(ev,ac.currentTime,.04)}
 }
 function thrust(power,boost,danger=0,goal=0){
  if(!ac)return
  let t=ac.currentTime
  vca.gain.setTargetAtTime(power?.2+boost*.185:0,t,.076)
  engine.frequency.setTargetAtTime(31+power*35,t,.091)
  filter.frequency.setTargetAtTime(280+power*616+boost*340,t,.097)
  if(group&&group.id!==menuId){
   const energy=boost*.12+goal*.06-danger*.06
   group.levels[0].setTargetAtTime(tracks[group.id].gain*(1+energy),t,.12)
   group.eq.gain.setTargetAtTime(1.75*boost-1.6*danger+.7*goal,t,.105)
  }
 }
 function menu(mix){
  if(idx===menuId&&menuMix===mix)return
  menuMix=mix
  if(idx!==menuId)select(menuId)
  if(group?.id!==menuId)return
  group.levels[0].setTargetAtTime(tracks[menuId].gain*menuGain[mix],ac.currentTime,.1)
  group.eq.gain.setTargetAtTime([-6,-2,0][mix],ac.currentTime,.1)
 }
 function position(n){
  return group?.id===n?playhead(n,ac.currentTime-group.t):0
 }
 function select(n,offset=0){
  n=(n+tracks.length)%tracks.length
  if(n===idx)return
  idx=n;spin(offset)
 }
 return {init,level,sound,thrust,select,position,preload,menu,menuId,tracks,get song(){return tracks[idx]},get idx(){return idx},get playing(){return playing},get blocked(){return !!ac&&ac.state==='suspended'},toggle(){
  playing=!playing;level(vol,ev);if(playing&&group?.id!==idx)spin()
 }}
})()

