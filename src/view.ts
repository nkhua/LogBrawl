import * as T from 'three'
import {platforms,ultimateTicks,type Match,type Fighter} from './game'
import {frameFor,ease,mix} from './motion'
import {effects} from './effects'

const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,5.625,-5.625,.1,100)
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

// Each crop specifies left, right, top and the baseline in atlas pixels.
// Pin the standing leg rather than centering the artwork on wide strikes.
const sheets=[image('sam-frames'),image('ip-frames'),image('ultimate-frames')]
const rows=[[0,320,622,938],[0,320,630,938],[0,398,778]]
const bases=[
 [312,312,310,308,608,615,609,615,932,932,932,932,1240,1243,1216,1244],
 [309,309,296,301,605,613,610,614,928,928,928,928,1160,1168,1227,1244],
 [393,396,397,777,776,775,1254,1254,1254]
]
const anchors=[
 [167,469,788,1091,165,468,788,1109,147,450,738,1080,150,470,786,1107],
 [157,463,773,1099,159,464,781,1100,150,438,739,1078,151,465,781,1100],
 [210,627,1030,212,613,1026,214,610,1036]
]
function sprite(z:number){
 const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}))
 mesh.renderOrder=z
 scene.add(mesh)
 return (sheet:number,f:number,x:number,y:number,dir:number,size:number,opacity=1,angle=0)=>{
  mesh.visible=opacity>0
  if(!mesh.visible)return
  const n=sheet===2?3:4,col=f%n,row=Math.floor(f/n)
  const l=Math.round(col*1254/n),r=Math.round((col+1)*1254/n)
  const top=rows[sheet][row],base=bases[sheet][f]
  const uv=mesh.geometry.attributes.uv
  uv.setXY(0,l/1254,1-top/1254);uv.setXY(1,r/1254,1-top/1254)
  uv.setXY(2,l/1254,1-base/1254);uv.setXY(3,r/1254,1-base/1254)
  uv.needsUpdate=true
  mesh.material.map=sheets[sheet];mesh.material.opacity=opacity
  mesh.scale.set((r-l)*size*dir,(base-top)*size,1)
  mesh.rotation.z=angle
  mesh.position.set(x+((r+l)/2-anchors[sheet][f])*size*dir,y+(base-top)*size/2,z*.12)
 }
}
function fighter(){
 const show=sprite(5)
 const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x281025,transparent:true,opacity:.52,depthWrite:false}))
 shadow.renderOrder=1;scene.add(shadow)
 return (p:Fighter,t:number,u:number)=>{
  let floor=-10
  for(const [x,r,h] of platforms)if(Math.abs(p.x-x)<r&&p.y>=h)floor=Math.max(floor,h)
  shadow.visible=floor>=0
  shadow.position.set(p.x,floor-.035,.1)
  shadow.scale.set(.74,.085,1).multiplyScalar(Math.max(.45,1-(p.y-floor)*.11))
  shadow.material.opacity=p.guard?.23:.5
  const f=frameFor(p),ip=p.ip,dir=p.dir
  const size=(ip?2.46:2.85)*(p.buff?1.2:1)
  if(u>=0){
   const action=ip?(u<.72?7:8):6
   show(2,action,p.x,p.y+(ip&&action===7?.065*Math.sin(38*u):0),dir,size/(action===7?414:462))
   return
  }
  let y=p.y
  if(f===0)y+=.018*(1+Math.sin(t*4+(ip?1:0)))
  if(f===4||f===6)y+=.078
  if(ip&&(f===12||f===13))y+=.64+.06*Math.sin(t*26)
  if(p.hang)y=-size+.12
  const angle=p.stun?-.28*Math.sign(p.vx)*ease(0,6,p.stun):0
  const scale=ip&&(f===12||f===13)?.012:ip?.00885:.00965
  show(Number(ip),f,p.x,y,dir,scale*(p.buff?1.2:1),p.guard?.76+.2*Math.sin(t*24):1,angle)
 }
}
const fighters=[fighter(),fighter()],crowd=[sprite(2),sprite(3),sprite(6)]
let cx=0,cy=2,zoom=1
export const project=(x:number,y:number)=>[50+(x-cx)*5*zoom,50+(cy-y)*zoom*100/11.25]
export function draw(match:Match,clock:number){
 const [a,b]=match.players,actor=match.players[match.actor],target=match.players[1-match.actor]
 const u=match.ultimate?1-match.ultimate/ultimateTicks:-1
 const focus=ease(0,.26,u)*ease(1,.8,u)
 const middle=(a.x+b.x)/2
 const high=Math.max(a.y,b.y),low=Math.min(a.y,b.y)
 const maxZoom=Math.min(17/(Math.abs(a.x-b.x)+3.2),9.3/(high-low+4.4))
 const goal=Math.min(maxZoom,mix(1.23,1.87,focus))
 const pan=mix(middle*.65,middle,focus)
 const center=mix(Math.max(1.72,Math.min(high-1.22,(high+low)/2+1.6)),1.6+(high+low)/2,focus)
 if(match.time===18000&&!match.ultimate){cx=pan;cy=center;zoom=goal}
 cx=mix(cx,pan,.18);cy=mix(cy,center,.18);zoom=mix(zoom,goal,goal<zoom?.32:.13)
 const shake=match.freeze*.015
 camera.position.set(cx+shake*Math.cos(match.freeze*3),cy+shake*Math.sin(match.freeze*2),20)
 camera.zoom=zoom;camera.updateProjectionMatrix()
 fighters.forEach((show,i)=>show(match.players[i],clock,i===match.actor?u:-1))
 const dir=Math.sign(target.x-actor.x)||actor.dir
 crowd.forEach((show,i)=>{
  const rush=ease(.54+i*.04,.88+i*.04,u)
  const offer=ease(-.04,.27,u)
  const offset=[-1.68,1.33,-.84][i]
  const x=mix(actor.x+offset*(3-2*offer),target.x-dir*(.15+i*.29),rush)
  const y=mix(actor.y,target.y,rush)+Math.abs(Math.sin(u*39+i))*.16+Math.sin(rush*Math.PI)*.75
  const waiting=u>.26&&u<.55+i*.04
  show(2,i+(waiting?3:0),x,y,u<.55?-Math.sign(offset):dir,.00585,
    u>=0&&!actor.ip?ease(0,.12,u)*ease(1,.95,u):0)
 })
 renderer.render(scene,camera)
 effects(match,clock,project,zoom,u)
}
