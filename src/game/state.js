function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function randAt(i){let v=Math.imul(i^run.seed,1597334677);v=Math.imul(v^(v>>>15),2246822519);return ((v^(v>>>13))>>>0)/4294967296}
let mode='home',run=null,G=null,W=1280,H=720,scale=1,aspect=16/9,touch=false
