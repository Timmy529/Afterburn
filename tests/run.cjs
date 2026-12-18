const fs=require('fs'),{createCanvas,GlobalFonts}=require('@napi-rs/canvas'),assert=require('assert')
const code=['software','render','game','airframes','map','hud','boss','race','terrain','overlay','pads'].map(f=>fs.readFileSync('build/web/'+f+'.js','utf8')).join('\n;\n')
const html=fs.readFileSync('build/web/index.html','utf8')
for(let m of html.matchAll(/font-family:(\w+);src:url\("data:font\/ttf;base64,([^"]*)/g))GlobalFonts.register(Buffer.from(m[2],'base64'),m[1])
const window={devicePixelRatio:1},innerWidth=1280,innerHeight=800,padActive=false,setTouch=()=>{}
let sub='',heard=false,controllerKeys=new Set()
const elements={}
for(let key of ['sky','world','hud']){
 let el=elements[key]=createCanvas(1280,800);el.addEventListener=()=>{}
 const get=el.getContext.bind(el)
 el.getContext=(name,...a)=>name==='webgl'?null:get(name,...a)
}
const document={getElementById:id=>elements[id]??=({firstElementChild:{style:{}}}),querySelectorAll:()=>[],createElement:()=>createCanvas(1280,800)}
const panel=(name)=>sub=name,btn=()=>"",actions=()=>"",stats=()=>""
// The upgrade bay lives above the lobby code that this harness loads.
let draft=[],selectedMod=0
const showDraft=local=>panel(local?"localPick":"draft")
let Radio=new Proxy({},{get:()=>()=>{}})
const localStorage={getItem:()=>null,setItem:()=>{}}
function showMusic(){}
if(process.argv[2]==="art/scene.js")Math.random=()=>.00000718
console.log(eval(code+'\n;'+fs.readFileSync('build/web/ui.js','utf8').slice(fs.readFileSync('build/web/ui.js','utf8').indexOf('const lobbyState='))+'\n;'+fs.readFileSync(process.argv[2],'utf8')))
