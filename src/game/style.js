// Score rewards variety. Repeating an action gives diminishing chain credit.
const styleRanks=['D','C','B','A','S','SS','SSS','MAX']
const maxStyle=g=>g.combo.value>=7
const clockHeld=g=>g.race&&!g.boss&&!g.swarm&&maxStyle(g)
function style(label,weight=1){
 const a=G.combo
 const repeat=a.history.filter(s=>s===label).length
 const prev=a.value
 a.value=min(7.95,a.value+weight/(1+T.repeat*repeat))
 a.history=[label,...a.history.slice(0,3)]
 a.hold=repeat>=3?.94:T.hold+.8*(run.mods.encore||0);a.count++;a.text=label;a.age=0
 if(prev<7&&a.value>=7){sfx('pass');tell(G.race?'MAX   /   CLOCK HELD':'MAX   /   FUEL +',lime,1.15)}
 G.topStyle=max(G.topStyle,floor(a.value))
 run.peakStyle=max(run.peakStyle,G.topStyle)
 run.longest=max(run.longest,a.count)
}
function factor(){return 1+T.multi*floor(G.combo.value)}
function tickStyle(dt){
 let a=G.combo
 a.age+=dt;a.hold-=dt
 if(a.hold<=0){
  a.value=max(0,a.value-dt*T.decay)
  if(!a.value){a.history=[];a.count=0}
 }
 if(maxStyle(G)){
  // Never sustain a burn, even with stacked coil upgrades or dev tuning.
  G.fuel=min(run.maxFuel,G.fuel+min(4,run.cost*T.cost*.12)*dt)
 }
}
function loseStyle(chip=false){
 let a=G.combo
 a.value=chip?max(0,a.value-.19):a.value*.5
 a.hold=min(a.hold,chip?1.38:.4)
 if(!chip){a.text='HIT';a.count=0;a.age=0}
}
