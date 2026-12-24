import * as T from 'three'
import {platforms,roster,type Match,type Fighter} from './game'
import {frameFor,ease,mix,sleepStage} from './motion'
import {effects} from './effects'
import {newFrames,atlasSizes,type Frame} from './atlas-data'

const scene=new T.Scene()
const camera=new T.OrthographicCamera(-10,10,5.625,-5.625,.1,100)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
renderer.setSize(1600,900,false)
document.querySelector('#arena')!.prepend(renderer.domElement)
const loader=new T.TextureLoader()
function image(file:string){
 const map=loader.load('/'+file+'.png')
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=false
 map.minFilter=T.LinearFilter
 return map
}
const bark=image('log')
for(const [x,r,y] of platforms){
 const h=y?1.8:4.7
 const platform=new T.Mesh(new T.PlaneGeometry(r*2.04,h),new T.MeshBasicMaterial({map:bark,transparent:true}))
 platform.position.set(x,y-h*.077,0)
 scene.add(platform)
}

type Atlas={map:T.Texture,frames:Frame[],width:number,height:number}
const atlases:Record<string,Atlas>={}
function register(key:string,file:string,frames:Frame[],width=1254,height=1254){
 atlases[key]={map:image(file),frames,width,height}
}
// Keep established crops for the original fighters and Sam's crowd.
function legacy(rows:number[],bases:number[],anchors:number[],n:number):Frame[]{
 return bases.map((base,f)=>[
  Math.round((f%n)*1254/n),Math.round((f%n+1)*1254/n),rows[Math.floor(f/n)],base,anchors[f]
 ])
}
register('sam','sam-frames',legacy([0,320,622,938],
 [312,312,310,308,608,615,609,615,932,932,932,932,1240,1243,1216,1244],
 [167,469,788,1091,165,468,788,1109,147,450,738,1080,150,470,786,1107],4))
register('ip','ip-frames',legacy([0,320,630,938],
 [309,309,296,301,605,613,610,614,928,928,928,928,1160,1168,1227,1244],
 [157,463,773,1099,159,464,781,1100,150,438,739,1078,151,465,781,1100],4))
register('original-ultimate','ultimate-frames',legacy([0,398,778],
 [393,396,397,777,776,775,1254,1254,1254],[210,627,1030,212,613,1026,214,610,1036],3))
for(const key of ['nathan','owen','jovin','ethan'])register(key,key+'-frames',newFrames[key])
register('tech','ult-tech-gym',newFrames['ult-tech-gym'])
register('friends','ult-friends',newFrames['ult-friends'])
register('props','ult-props',newFrames['ult-props'])
register('speech','ult-speech',newFrames['ult-speech'])
for(const key of ['sleep-originals','sleep-newcomers']){
 const [width,height]=atlasSizes[key]
 register(key,key,newFrames[key],width,height)
}

function sprite(z:number){
 const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  map:atlases.sam.map,transparent:true,depthWrite:false,side:T.DoubleSide
 }))
 mesh.renderOrder=z
 mesh.visible=false
 scene.add(mesh)
 return (sheet:string,f:number,x:number,y:number,dir:number,size:number,opacity=1,angle=0)=>{
  mesh.visible=opacity>0
  if(!mesh.visible)return
  const {map,frames,width,height}=atlases[sheet]
  const [l,r,top,base,anchor]=frames[f]
  const uv=mesh.geometry.attributes.uv
  uv.setXY(0,l/width,1-top/height);uv.setXY(1,r/width,1-top/height)
  uv.setXY(2,l/width,1-base/height);uv.setXY(3,r/width,1-base/height)
  uv.needsUpdate=true
  mesh.material.map=map;mesh.material.opacity=opacity
  mesh.scale.set((r-l)*size*dir,(base-top)*size,1)
  mesh.rotation.z=angle
  mesh.position.set(x+((r+l)/2-anchor)*size*dir,y+(base-top)*size/2,z*.12)
 }
}
function heightScale(sheet:string,frame:number,height:number){
 const [, ,top,base]=atlases[sheet].frames[frame]
 return height/(base-top)
}
function unitScale(p:Fighter){
 if(p.id==='sam')return .00965
 if(p.id==='ip')return .00885
 return heightScale(p.id,0,roster[p.id].height)
}
type ScenePose={sheet:string,frame:number,scale:number,y?:number,opacity?:number,angle?:number}
const sleepSprites:Record<Fighter['id'],[string,number]> = {
 sam:['sleep-originals',0],ip:['sleep-originals',4],nathan:['sleep-originals',8],
 owen:['sleep-newcomers',0],jovin:['sleep-newcomers',4],ethan:['sleep-newcomers',8]
}
function sleepPose(p:Fighter,clock:number,speechProgress:number):ScenePose|undefined{
 const phase=sleepStage(p,speechProgress)
 if(phase===undefined)return undefined
 const [sheet,first]=sleepSprites[p.id]
 const breath=phase===2?1+.018*Math.sin((clock+Math.max(speechProgress,0)*2.8)*4):1
 const height=roster[p.id].height*.96*(p.buff?1.2:1)
 return {sheet,frame:first+phase,scale:heightScale(sheet,first,height)*breath}
}
function fighter(){
 const show=sprite(5)
 const accessory=sprite(5.5)
 const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x281025,transparent:true,opacity:.52,depthWrite:false}))
 shadow.renderOrder=1;scene.add(shadow)
 return (p:Fighter,t:number,pose?:ScenePose,forcedFrame?:number)=>{
  const size=roster[p.id].height*(p.buff?1.2:1)
  let floor=-10
  for(const [x,r,h] of platforms)if(Math.abs(p.x-x)<r&&p.y>=h)floor=Math.max(floor,h)
  shadow.visible=floor>=0
  shadow.position.set(p.x,floor-.035,.1)
  const sleeping=pose?.sheet.startsWith('sleep-')&&pose.frame%4===2
  const wide=sleeping?1.25:(p.id==='ethan'||p.bounce>0)?.94:.74
  shadow.scale.set(wide,.085,1).multiplyScalar(Math.max(.45,1-(p.y-floor)*.11))
  shadow.material.opacity=p.guard?.23:.5
  accessory('props',2,0,0,1,1,0)
  if(pose){
   show(pose.sheet,pose.frame,p.x,p.y+(pose.y??0),p.dir,pose.scale,pose.opacity??1,pose.angle??0)
   return
  }
  if(p.bounce){
   show('tech',6,p.x,p.y,p.dir,heightScale('tech',6,3.05),1,Math.sin(t*12)*.48)
   return
  }
  if(p.taunt){
   const taunts:Record<string,[string,number,number]> = {
    sam:['original-ultimate',6,size/462],ip:['original-ultimate',7,size/414],
    nathan:['tech',2,heightScale('tech',2,size)],owen:['tech',8,heightScale('tech',8,size)],
    jovin:['friends',0,heightScale('friends',0,size)],ethan:['friends',7,heightScale('friends',7,size*.77)]
   }
   const [sheet,frame,scale]=taunts[p.id]
   show(sheet,frame,p.x,p.y,p.dir,scale,1,.025*Math.sin(t*10))
   return
  }
  const f=forcedFrame??frameFor(p)
  let y=p.y
  if(f===0&&!p.locked)y+=.018*(1+Math.sin(t*4+(p.id==='ip'?1:0)))
  if(f===4||f===6)y+=.078
  if(p.id==='ip'&&(f===12||f===13))y+=.64+.06*Math.sin(t*26)
  if(p.hang)y=-size+.12
  const angle=p.stun?-.28*Math.sign(p.vx)*ease(0,6,p.stun):0
  const scale=p.id==='ip'&&(f===12||f===13)?.012:unitScale(p)
  show(p.id,f,p.x,y,p.dir,scale*(p.buff?1.2:1),p.guard?.76+.2*Math.sin(t*24):1,angle)
  if(p.id==='nathan'&&p.attack&&p.move==='heavy'){
   const x=p.x+p.dir*(f===10?1.45:.62)
   accessory('props',2,x,p.y+(f===10?.8:1.48),p.dir,.00225,1,f===10?-.35*p.dir:.1)
  }else if(p.id==='nathan'&&p.attack&&p.move==='up'){
   accessory('props',3,p.x,p.y+size-.04,p.dir,.0026)
  }
 }
}
const fighters=[fighter(),fighter()]
const crowd=[sprite(2),sprite(3),sprite(6)]
const prop=sprite(2)
const companion=sprite(6)
let cx=0,cy=2,zoom=1
export const project=(x:number,y:number)=>[50+(x-cx)*5*zoom,50+(cy-y)*zoom*100/11.25]

function ultimateScene(match:Match,u:number){
 const actor=match.players[match.actor],target=match.players[1-match.actor]
 const dir=Math.sign(target.x-actor.x)||actor.dir
 const size=roster[actor.id].height
 // Every prop comes from a transparent sprite atlas and shares the arena camera.
 prop('tech',7,0,0,1,1,0)
 companion('friends',2,0,0,1,1,0)
 for(const show of crowd)show('original-ultimate',0,0,0,1,1,0)
 if(u<0)return undefined
 switch(actor.id){
  case 'sam':
   crowd.forEach((show,i)=>{
    const rush=ease(.54+i*.04,.88+i*.04,u)
    const offer=ease(-.04,.27,u)
    const offset=[-1.68,1.33,-.84][i]
    const x=mix(actor.x+offset*(3-2*offer),target.x-dir*(.15+i*.29),rush)
    const y=mix(actor.y,target.y,rush)+Math.abs(Math.sin(u*39+i))*.16+Math.sin(rush*Math.PI)*.75
    const waiting=u>.26&&u<.55+i*.04
    show('original-ultimate',i+(waiting?3:0),x,y,u<.55?-Math.sign(offset):dir,.00585,ease(0,.12,u)*ease(1,.95,u))
   })
   return {sheet:'original-ultimate',frame:6,scale:size/462}
  case 'ip':
   return {sheet:'original-ultimate',frame:u<.72?7:8,scale:size/(u<.72?414:462),y:u<.72?.065*Math.sin(38*u):0}
  case 'nathan':{
   const frame=u<.18?0:u>.78?3:1+Math.floor(u*12)%2
   return {sheet:'speech',frame,scale:heightScale('speech',0,size*1.11)}
  }
  case 'owen':{
   const squat=u<.76?(Math.floor(u*12)%2===0?3:u<.42?4:5):6
   if(u<.76)prop('tech',7,actor.x,actor.y,1,heightScale('tech',7,3.5),ease(0,.12,u))
   return {sheet:'tech',frame:squat,scale:heightScale('tech',3,size)*(squat===6?1.08:1),y:squat===6?Math.sin((u-.76)/.24*Math.PI)*.7:0}
  }
  case 'jovin':{
   const walking=u>.47
   const rush=ease(.46,.79,u)
   const x=mix(actor.x+dir*1.45,target.x-dir*(u>.85?.7:1.0),rush)
   companion('friends',walking?u>.83?4:Math.floor(u*18)%2===0?3:5:2,x,mix(actor.y,target.y,rush),walking?dir:-dir,.0055)
   return {sheet:'friends',frame:walking?1:0,scale:heightScale('friends',0,size)}
  }
  case 'ethan':{
   if(u<.57){
    const frame=u<.4?0:1
    return {sheet:'props',frame,scale:heightScale('props',0,2.8)}
   }
   prop('friends',6,actor.x-dir*.77,actor.y,actor.dir,heightScale('friends',6,1.38),ease(1,.87,u))
   const rush=ease(.57,.84,u)
   const x=mix(actor.x-dir*1.4,target.x-dir*.65,rush)
   companion('friends',u>.84?4:Math.floor(u*22)%2===0?3:5,x,mix(actor.y,target.y,rush),dir,.0055,ease(1,.93,u))
   return {sheet:'friends',frame:8,scale:heightScale('friends',8,size*.77)}
  }
 }
}
export function draw(match:Match,clock:number){
 const [a,b]=match.players
 const u=match.ultimateProgress
 const focus=u<0?0:ease(0,.26,u)*ease(1,.8,u)
 const middle=(a.x+b.x)/2
 const high=Math.max(a.y,b.y),low=Math.min(a.y,b.y)
 const maxZoom=Math.min(17/(Math.abs(a.x-b.x)+3.2),9.3/(high-low+4.4))
 const goal=Math.min(maxZoom,mix(1.23,1.76,focus))
 const pan=mix(middle*.65,middle,focus)
 const center=mix(Math.max(1.72,Math.min(high-1.22,(high+low)/2+1.6)),1.6+(high+low)/2,focus)
 if(match.time===18000&&!match.ultimate){cx=pan;cy=center;zoom=goal}
 cx=mix(cx,pan,.18);cy=mix(cy,center,.18);zoom=mix(zoom,goal,goal<zoom?.32:.13)
 const shake=match.freeze*.015
 camera.position.set(cx+shake*Math.cos(match.freeze*3),cy+shake*Math.sin(match.freeze*2),20)
 camera.zoom=zoom;camera.updateProjectionMatrix()
 const scenePose=ultimateScene(match,u)
 const actor=match.players[match.actor]
 fighters.forEach((show,i)=>{
  const p=match.players[i]
  const speechProgress=actor.id==='nathan'&&i!==match.actor?u:-1
  const pose=(i===match.actor?scenePose:undefined)??sleepPose(p,clock,speechProgress)
  show(p,clock,pose,
   i!==match.actor&&actor.id==='jovin'&&u>.68&&u<.92?4+Math.floor(u*24)%4:undefined)
 })
 renderer.render(scene,camera)
 effects(match,clock,project,zoom,u)
}
