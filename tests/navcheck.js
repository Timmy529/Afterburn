(()=>{
const navigator={getGamepads:()=>[]}
let inspected=0,spinDrag=false,markup=''
globalThis.drawHangar=()=>{}
globalThis.padActive=false
const src=fs.readFileSync('build/web/ui.js','utf8')
const panel=(name,over,title,body)=>{markup=title+' '+body;sub=name}
const btn=()=>'',actions=()=>'',drawHangar=()=>{}
eval(src.slice(src.indexOf("const lobbyState="))+`
localMenu(0);assert(markup.startsWith('Wingman'));assert(!markup.includes('lpRule'))
localMenu(1);assert(markup.startsWith('Dogfight'));assert(markup.includes('lpRule3'))
for(let n=0;n<4;n++){elements.panel={querySelector:()=>null};localAction('lpRule'+n);assert.equal(lobbyState.rule,n+1)}
`)
return 'menu checks passed'
})()
