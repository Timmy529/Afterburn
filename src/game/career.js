// Record only comparable course times. Keep the previous time for history.
if(settings.courseRev!==6){
 settings.previousBest=settings.duelBest;settings.duelBest=0;settings.courseRev=6;settings.duelSeed=null
}
delete settings.manual;delete settings.overdrive
settings.manualSteer=settings.manualSteer===true
const migrated=settings.fleetVersion!==3
if(!Number.isSafeInteger(settings.career)||settings.career<0)settings.career=0
if(migrated){
 // Carry forward every earned slot, including the former delta, and convert
 // leftover fifths to 65ths. Each new score point is worth 10/65 credits.
 const oldCosts=settings.fleetVersion===2?[0,115000,25000,1000000,560000,300000]:[0,18000,3500,165000,90000,48000]
 settings.keptJets=oldCosts.reduce((mask,cost,i)=>settings.career>=cost?mask|(1<<i):mask,settings.keptJets||0)
 if(settings.fleetVersion!==2)settings.creditCarry=13*clamp(floor(settings.creditCarry||0),0,4)
}
if(!settings.pixabayMix||!channelNames[settings.station])settings.station=3
settings.pixabayMix=true
if(!settings.palette29){
 const remap=[1,0,3,2,1,4,5],old=settings.theme
 settings.theme=remap[old]??1
 settings.accent=remap[settings.accent]??(old===4?0:settings.theme)
 settings.palette29=true
}
if(!themes[settings.theme])settings.theme=1
if(!themes[settings.accent])settings.accent=settings.theme
settings.highlight=settings.highlight===1?1:0
settings.skins=[0,1,4,5,2,4].map((s,i)=>skins[settings.skins?.[i]]?settings.skins[i]:s)
delete settings.arena;delete settings.hour;delete settings.kits
stockKits.forEach(Object.freeze);Object.freeze(stockKits)
if(!available(settings.jet))settings.jet=0
settings.fleetVersion=3
function resetCareer(){
 Object.assign(settings,{career:0,creditCarry:0,keptJets:0,jet:0,logs:[],peak:0,best:0,duelBest:0,previousBest:0,duelSeed:null})
 save()
}
function save(){try{localStorage.setItem('afterburn-rebuild-v1',JSON.stringify(settings))}catch{}}
if(migrated)save()
Radio.level(settings.music,settings.fx)
