import * as T from 'three'
import {cutIn,chewTicks,type Match,type Fighter,type Event} from './game'
import {poseFor,ease,mix,type Pose} from './motion'
import {drawEffects} from './effects'
import {eats,wet,roster} from './characters'
import {looks,lookOf,ultSheet} from './looks'
import {stages,type Stage} from './stages'

T.ColorManagement.enabled=false
const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,5.625,-5.625,.1,100)
const renderer=new T.WebGLRenderer({alpha:false,antialias:true})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.setSize(1600,900,false)
document.querySelector('#arena')!.prepend(renderer.domElement)

const manager=new T.LoadingManager()
export const artReady=new Promise<void>(done=>{manager.onLoad=()=>done()})
const loader=new T.TextureLoader(manager)
function image(file:string){
 const map=loader.load('./'+file+'.webp')
 map.generateMipmaps=false
 map.minFilter=T.LinearFilter
 map.premultiplyAlpha=true
 return map
}
// Everything is drawn with premultiplied colour so cut-out edges stay clean.
function material(vertexShader:string,fragmentShader:string,uniforms:Record<string,unknown>){
 const u:Record<string,T.IUniform>={}
 for(const key in uniforms)u[key]={value:uniforms[key]}
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,side:T.DoubleSide})
}
const flat='varying vec2 v;varying vec2 w;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xy;gl_Position=projectionMatrix*viewMatrix*p;}'
const picture=(map:T.Texture)=>material(flat,'varying vec2 v;uniform sampler2D map;uniform float dim;uniform float alpha;uniform vec3 light;void main(){vec4 c=texture2D(map,v);gl_FragColor=vec4(c.rgb*dim*light,c.a)*alpha;}',{map,dim:1,alpha:1,light:new T.Vector3(1,1,1)})
function quad(m:T.ShaderMaterial,order:number,w=1,h=1){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m)
 mesh.renderOrder=order;mesh.frustumCulled=false;scene.add(mesh)
 return mesh
}
// The painted lake, regraded per map, with an optional moon and stars or a low sun.
const lake=quad(material(flat,`varying vec2 v;uniform sampler2D map;uniform vec3 sky;uniform float moon;uniform float sun;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec3 c=texture2D(map,v).rgb*sky;vec2 q=vec2(v.x*1.778,v.y);
 if(moon>0.){vec2 g=floor(q*70.);float s=step(.988,hash(g))*smoothstep(.62,.8,v.y)*smoothstep(.5,.1,length(fract(q*70.)-.5));
  c+=s*(.55+.45*sin(time*2.+hash(g)*40.));
  float d=length(q-vec2(1.17,.83));c=mix(c,vec3(1.,.97,.84)*(1.-.12*step(length(q-vec2(1.15,.845)),.018)-.1*step(length(q-vec2(1.19,.81)),.013)),smoothstep(.066,.062,d));c+=vec3(.5,.6,.9)*.35*exp(-d*7.);
  c+=vec3(.6,.72,1.)*.28*smoothstep(.09,.0,abs(q.x-1.17+.012*sin(v.y*90.+time)))*smoothstep(.4,.28,v.y)*step(.5,fract(v.y*26.+time*.1));}
 if(sun>0.){float d=length(q-vec2(.62,.47));c+=vec3(1.,.55,.2)*.75*exp(-d*3.2)*smoothstep(.36,.44,v.y);c+=vec3(1.,.62,.3)*.45*smoothstep(.22,.0,abs(q.x-.62))*smoothstep(.42,.3,v.y)*step(.42,fract(v.y*24.+sin(q.x*14.+time)*.1));
  c=mix(c,c*vec3(1.08,.9,1.02),smoothstep(.55,1.,v.y));}
 gl_FragColor=vec4(c,1.);}`,{map:null,sky:new T.Vector3(1,1,1),moon:0,sun:0,time:0}),0)
// Loaded up front so no map ever opens on a black screen.
const backdrops=new Map<string,T.Texture>()
for(const s of stages)if(!backdrops.has(s.art))backdrops.set(s.art,image(s.art))
// Radial speed lines behind the action for ultimates and match-point hits.
const rays=quad(material(flat,`varying vec2 v;uniform vec3 a;uniform vec3 b;uniform float amount;uniform float time;uniform vec2 centre;
float hash(float n){return fract(sin(n*91.7)*4375.5);}
void main(){vec2 p=(v-centre)*vec2(1.778,1.);float r=length(p),t=atan(p.y,p.x)/6.2832+.5;
 float n=t*46.,k=floor(n),f=abs(fract(n)-.5)*2.;
 float line=step(f,.25+.6*hash(k+floor(time*11.)*7.))*smoothstep(.16+.24*hash(k+3.),.62,r);
 vec3 c=mix(mix(a,b,smoothstep(0.,1.1,r)),vec3(1.),line*.42);
 gl_FragColor=vec4(c,1.)*amount;}`,{a:new T.Color(),b:new T.Color(),amount:0,time:0,centre:new T.Vector2(.5,.5)}),1)
const bark=image('log')
type Log={mesh:T.Mesh,home:number,dip:number,speed:number,y:number}
let logs:Log[]=[]
const lifts=[0,1].map(()=>({mesh:quad(picture(bark),2,2.7,1.45),x:0,y:0,alpha:0}))
const surface=quad(material(flat,`varying vec2 v;varying vec2 w;uniform float time;uniform float level;uniform float dim;uniform vec3 shallow;uniform vec3 deep;
void main(){float x=w.x;float top=level+.07*sin(x*1.25+time*1.9)+.045*sin(x*2.9-time*2.3);
 float d=top-w.y;if(d<0.)discard;
 float foam=smoothstep(.085,.05,d);
 float glint=step(.93,sin(x*1.6+w.y*3.+sin(w.y*5.+time)*1.4+time*.7)*sin(w.y*7.-time*.9+x*.35));
 float a=mix(.5,.86,smoothstep(0.,3.,d));
 vec3 c=mix(shallow,deep,smoothstep(0.,3.2,d));
 c=mix(c,vec3(.75,.98,1.),glint*.55);c=mix(c,vec3(1.),foam);a=max(a,foam*.95);
 gl_FragColor=vec4(c*dim,1.)*a;}`,{time:0,level:-1.25,dim:1,shallow:new T.Color(),deep:new T.Color()}),7)
let stage:Stage|undefined
const ambient=new T.Vector3(1,1,1)
export function setStage(next:Stage){
 if(stage===next)return
 stage=next
 const u=(lake.material as T.ShaderMaterial).uniforms,s=(surface.material as T.ShaderMaterial).uniforms
 u.map.value=backdrops.get(next.art)!;u.sky.value.set(...next.sky);u.moon.value=Number(!!next.moon);u.sun.value=Number(!!next.sun)
 s.level.value=next.water;s.shallow.value.set(next.shallow);s.deep.value.set(next.deep);ambient.set(...next.light)
 for(const l of logs){scene.remove(l.mesh);l.mesh.geometry.dispose();(l.mesh.material as T.Material).dispose()}
 logs=next.floors.map(({x,r,y},i)=>{
  const h=i?1.8*Math.max(1,r/1.7):4.7*r/7,mesh=quad(picture(bark),2,r*2.04,h);mesh.position.set(x,y-h*.077,0)
  ;(mesh.material as T.ShaderMaterial).uniforms.light.value=ambient
  return {mesh,home:y-h*.077,dip:0,speed:0,y}
 })
 for(const l of lifts)(l.mesh.material as T.ShaderMaterial).uniforms.light.value=ambient
}

const ULT='ult'
const sheets:Record<string,T.Texture>={[ULT]:image(ultSheet.sheet)}
for(const c of roster)sheets[c.id]=image(looks[c.id].sheet)
const bendy=`varying vec2 v;uniform vec4 cell;uniform vec2 left;uniform float tall;uniform float smear;uniform float smearY;uniform float bend;uniform float sway;
uniform vec2 stretch;uniform vec4 bulge;uniform float rot;uniform float pivot;uniform float dir;uniform vec2 at;
void main(){v=mix(cell.xy,cell.zw,uv);
 vec2 l=vec2(left.x+uv.x*left.y,uv.y*tall);float h=l.y/2.7;
 l.x+=smear*smoothstep(.2,1.5,l.x)*exp(-pow((l.y-smearY)/.55,2.));
 l.x+=bend*h*h*1.5+sway*h*h*h;
 vec2 q=l-bulge.xy;l+=q*bulge.w*exp(-dot(q,q)/(bulge.z*bulge.z));
 l*=stretch;l.y-=pivot;float c=cos(rot),s=sin(rot);l=vec2(l.x*c+l.y*s,l.y*c-l.x*s);l.y+=pivot;
 gl_Position=projectionMatrix*viewMatrix*vec4(at.x+l.x*dir,at.y+l.y,0.,1.);}`
const inked=`varying vec2 v;uniform sampler2D map;uniform vec4 cell;uniform vec4 flash;uniform vec4 glow;uniform float alpha;uniform vec3 light;
float ink(vec2 o){vec2 p=v+o;return texture2D(map,clamp(p,min(cell.xy,cell.zw)+.0015,max(cell.xy,cell.zw)-.0015)).a;}
void main(){vec4 c=texture2D(map,v);c.rgb*=light;c.rgb=mix(c.rgb,flash.rgb*c.a,flash.a);
 if(glow.a>0.){float r=.0058,d=r*.707;
  float o=max(max(max(ink(vec2(r,0.)),ink(vec2(-r,0.))),max(ink(vec2(0.,r)),ink(vec2(0.,-r)))),max(max(ink(vec2(d,d)),ink(vec2(-d,d))),max(ink(vec2(d,-d)),ink(vec2(-d,-d)))));
  c+=vec4(glow.rgb,1.)*o*glow.a*(1.-c.a);}
 gl_FragColor=c*alpha;}`
type Shot={sheet:string,f:number,x:number,y:number,dir:number,size:number,pose?:Pose,sway?:number,alpha?:number,flash?:[number,number,number,number],glow?:[number,number,number,number]}
const grid=new T.PlaneGeometry(1,1,18,18)
function sprite(order:number){
 const m=material(bendy,inked,{map:null,cell:new T.Vector4(),left:new T.Vector2(),tall:1,smear:0,smearY:1.6,bend:0,sway:0,
  stretch:new T.Vector2(1,1),bulge:new T.Vector4(0,0,1,0),rot:0,pivot:0,dir:1,at:new T.Vector2(),flash:new T.Vector4(),glow:new T.Vector4(),alpha:1,light:ambient})
 const mesh=new T.Mesh(grid,m);mesh.renderOrder=order;mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 return {
  hide(){mesh.visible=false},
  show(o:Shot){
   const {alpha=1,pose,sheet,f,size}=o
   mesh.visible=alpha>.01
   if(!mesh.visible)return
   const art=sheet===ULT?ultSheet:looks[sheet],n=sheet===ULT?3:4,col=f%n,row=Math.floor(f/n),u=m.uniforms
   const l=Math.round(col*1254/n),r=Math.round((col+1)*1254/n),top=art.rows[row],bottom=art.bases[f]
   u.map.value=sheets[sheet];u.cell.value.set(l/1254,1-bottom/1254,r/1254,1-top/1254)
   u.left.value.set((l-art.anchors[f])*size,(r-l)*size);u.tall.value=(bottom-top)*size
   u.smear.value=pose?.smear??0;u.smearY.value=pose?.smearY??1.6;u.bend.value=pose?.bend??0;u.sway.value=o.sway??0
   u.stretch.value.set(pose?.sx??1,pose?.sy??1);u.rot.value=pose?.rot??0;u.bulge.value.set(...(pose?.bulge??[0,0,1,0]));u.pivot.value=pose?.pivot??0
   u.dir.value=o.dir;u.at.value.set(o.x+(pose?.dx??0)*Math.sign(o.dir),o.y+(pose?.dy??0));u.alpha.value=alpha
   u.flash.value.set(...(o.flash??[0,0,0,0]));u.glow.value.set(...(o.glow??[0,0,0,0]))
  }
 }
}
// Fading silhouettes left behind by fast moves.
const ghosts=Array.from({length:16},()=>({s:sprite(4),look:null as Shot|null,life:0,tint:[1,1,1] as number[]}))
let nextGhost=0
function ghost(look:Shot,tint:number[]){
 const g=ghosts[nextGhost++%ghosts.length]
 g.look={...look,pose:look.pose&&{...look.pose}};g.life=1;g.tint=tint
}
const gold=[1,.82,.25],blue=[.2,.85,1]
function actor(index:number){
 const body=sprite(5)
 const shadow=quad(material(flat,'varying vec2 v;uniform float alpha;void main(){float d=length(v-.5)*2.;gl_FragColor=vec4(.12,.05,.13,1.)*alpha*smoothstep(1.,.72,d);}',{alpha:.5}),3)
 let turn=0,squash=0,squashV=0,lag=0,lagV=0,lastV=0,flash=0,ticks=0
 return {
  hit(power:number){flash=1;squashV-=.02*power/10},
  land(power:number){squashV-=Math.min(.09,power*.0055)},
  draw(match:Match,t:number,step:boolean){
   const p=match.players[index],isActor=!!match.ultimate&&match.actor===index,target=!!match.ultimate&&!isActor
   const e=match.ultLength-match.ultimate,won=match.winner===index&&match.outro>24&&p.ground
   if(!p.stocks){body.hide();shadow.visible=false;return}
   if(!turn)turn=p.dir
   if(step){
    ticks++
    turn=mix(turn,p.dir,.42);flash*=.78
    // Springs give weight to landings and drag hair and shoulders behind the motion.
    squashV+=-squash*.2;squashV*=.76;squash+=squashV
    const push=Math.max(-3,Math.min(3,p.vx-lastV));lastV=p.vx
    lagV+=-lag*.16-push*p.dir*.012;lagV*=.8;lag+=lagV
   }
   const art=lookOf(p),big=p.buff?1.2:1,pose=poseFor(p,t),f=pose.f,swim=f===12||f===13?art.swim:undefined
   let x=p.x,y=p.y
   if(swim)y+=swim.lift*big
   const tall=art.tall
   if(p.hang)y=.12-tall*big
   else if(p.climb)y=mix(.12-tall*big,p.y,ease(0,.75,1-p.climb/12))
   if(p.respawn>130)y+=(p.respawn-130)**2*.0036
   const facing=Math.abs(turn)<.3?.3*(Math.sign(turn)||1):turn
   pose.sx*=1-squash;pose.sy*=1+squash
   const look:Shot={sheet:p.id,f,x,y,dir:facing,size:(swim?.unit??art.unit)*big,pose,sway:lag}
   if(p.belly){
    // Rival on board: the belly jumps around while he chews.
    const t2=chewTicks-p.belly,chew=Math.sin(t2*.42),kick=Math.max(0,Math.sin(t2*.22+1))**6,gulp=1-ease(0,10,t2)
    Object.assign(look,{sheet:ULT,f:7,dir:p.dir,size:2.46/414*1.2,pose:{...pose,f:7,rot:.03*Math.sin(t2*.31),bend:0,smear:0,dx:.05*kick*Math.sin(t2*2),dy:0,pivot:0,sx:1+.05*chew+.1*gulp,sy:1-.05*chew-.08*gulp,
     bulge:[.04+.26*kick*Math.sin(t2*.9),1.18,.72,.62+.24*kick-.06*chew]}})
   }
   if(p.sucked>0){
    // Stretched toward the mouth, shrinking as he goes.
    const k=p.sucked**2;look.f=14;look.pose={...pose,f:14,pivot:1.1,smear:0,rot:-.35-.9*k+.12*Math.sin(t*40),sx:1+.45*k,sy:1-.42*k,dy:.55*k};look.size*=1-.45*k
   }
   if(isActor){
    Object.assign(look,ultimatePose(p,e,t,big));look.dir=p.dir
   }else if(won){
    const beat=Math.abs(Math.sin(t*5))
    Object.assign(look,{sheet:ULT,f:art.win.f,size:tall*big/462,pose:{...pose,f:0,rot:0,bend:0,smear:0,dx:0,dy:art.win.bounce*beat,sx:1.03-.05*beat,sy:.97+.05*beat,pivot:0}})
   }
   if(target&&!eats(match.players[match.actor])&&e>=106){
    look.f=14;look.pose={...pose,f:14,pivot:1,rot:-.3+.22*Math.sin(t*50),dy:.18*Math.abs(Math.sin(t*31))}
   }
   // Hitstop: the victim rattles in place while everything else holds.
   if(match.freeze&&p.stun)look.x+=(match.freeze&2?1:-1)*(.03+.008*match.freeze)
   if(p.guard&&match.winner<0&&!p.hang&&!p.climb&&p.guard<=100)look.alpha=.72+.28*Math.sin(t*26)
   if(p.dodge)look.flash=[.75,.95,1,p.dodge>5?.45:.1]
   if(p.charge)look.flash=[1,.95,.6,(p.charge/54)*(.35+.35*Math.sin(t*44))]
   if(flash>.06)look.flash=[1,1,1,Math.min(1,flash)]
   if(match.critical&&p.stun)look.flash=match.freeze%6<3?[1,1,1,1]:[.08,0,.05,.92]
   const pulse=.6+.25*Math.sin(t*9)
   if(match.players[0].id===match.players[1].id)look.glow=index?[.16,.62,1,.95]:[1,.27,.27,.95]
   if(p.buff)look.glow=[.2,.86,1,pulse+.15]
   else if(p.charge)look.glow=[1,.85,.2,Math.min(1,p.charge/34)]
   else if(p.meter>=100)look.glow=[1,.88,.25,pulse*.8]
   if(isActor)look.glow=eats(p)?[.2,.86,1,ease(80,98,e)]:[1,.35,.6,ease(cutIn,cutIn+15,e)]
   if(p.eaten||p.cookie)body.hide();else body.show(look)
   const quick=p.dodge>5||p.move==='dash'&&p.t>=6&&p.t<23||p.move==='up'&&p.t<14||p.move==='heavy'&&p.t>10&&p.t<18||p.move==='dair'&&p.t>8&&p.t<24||p.move==='uair'&&p.t>3&&p.t<15||p.stun>0&&p.tumble||p.buff>0&&p.run>.9
   if(step&&!match.freeze&&quick&&!p.cookie&&!p.eaten&&ticks%(p.buff?4:3)===0)ghost(look,p.stun?[1,1,1]:wet(p)?blue:gold)
   let floor=-10
   for(const [cx,r,h] of match.floors)if(Math.abs(p.x-cx)<r&&p.y>=h-.01)floor=Math.max(floor,h)
   shadow.visible=floor>=0&&!p.respawn&&!p.eaten
   shadow.position.set(p.x,floor-.04,0)
   const near=Math.max(.4,1-(p.y-floor)*.11)
   shadow.scale.set(1.75*near*big,.2*near,1);(shadow.material as T.ShaderMaterial).uniforms.alpha.value=.5*near
  }
 }
}
function ultimatePose(p:Fighter,e:number,t:number,big:number):Partial<Shot>{
 const still:Pose={f:0,rot:0,sx:1,sy:1,bend:0,smear:0,dx:0,dy:0,pivot:0,smearY:1.6}
 if(!eats(p)){
  // Casual: arrives in the pose, shrugs the crowd off with a flick.
  const nod=ease(cutIn,cutIn+8,e)*(1-ease(cutIn+8,cutIn+20,e)),flick=ease(92,97,e)*(1-ease(97,112,e))
  return {sheet:ULT,f:6,size:2.85*big/462,pose:{...still,sx:1+.08*nod+.08*flick,sy:1-.1*nod+.05*flick,bend:.04*Math.sin(t*3)+.22*flick}}
 }
 if(e<96){
  const chew=Math.sin(e*.95),grow=ease(cutIn,95,e)
  return {sheet:ULT,f:7,size:2.46/414*(1+.1*grow),pose:{...still,sx:1+.05*chew+.08*grow,sy:1-.05*chew-.03*grow,dx:.03*Math.sin(e*2.1)*grow}}
 }
 const pop=ease(96,100,e)*(1-ease(100,114,e))
 return {sheet:ULT,f:8,size:2.46*1.2/462,pose:{...still,sx:1+.12*pop,sy:1+.22*pop,dy:.35*pop}}
}
const actors=[actor(0),actor(1)]
// Three illustrated admirers, reused at several depths for a full stampede.
const crowd=Array.from({length:12},(_,i)=>sprite(i%3===2?6:i%3===1?4.5:3.5))
function drawCrowd(match:Match,t:number){
 const a=match.players[match.actor],q=match.players[1-match.actor],e=match.ultLength-match.ultimate
 const on=match.ultimate>0&&!eats(a)&&e>=cutIn
 crowd.forEach((s,i)=>{
  if(!on){s.hide();return}
  const dir=a.dir,kind=i%3,lane=(i%4)*.11-.12
  if(i<3){
   // Front row: runs in, offers flowers, gets turned down, then charges.
   const side=[-1,1,-1][i],reach=[1.7,1.75,2.75][i],arrive=ease(cutIn+i*4,cutIn+16+i*4,e)
   const go=ease(90+i*3,108+i*5,e)**1.4,sx=a.x+side*mix(9,reach,arrive)
   const x=mix(sx,q.x+dir*9,go),waiting=arrive>.98&&go<=0
   s.show({sheet:ULT,f:waiting?3+kind:kind,x,y:mix(a.y,q.y,ease(0,.5,go))+(waiting?.09*Math.abs(Math.sin(t*9+i*2)):.2*Math.abs(Math.sin(t*17+i))),
    dir:go>0?dir:-side,size:.0062,pose:lean(waiting?0:.1,t*17+i)})
   return
  }
  const from=88+i*3.6,run=(e-from)/34
  s.show({sheet:ULT,f:kind,x:mix(a.x-dir*(8+i%2),q.x+dir*11,run),y:mix(a.y,q.y,ease(.15,.55,run))+lane+.24*Math.abs(Math.sin(t*18+i*1.7)),
   dir,size:.0056+.0003*(i%4),pose:lean(.14,t*18+i*1.7),alpha:run>0&&run<1?1:0})
 })
}
const lean=(rot:number,phase:number):Pose=>({f:0,rot:rot+.05*Math.sin(phase),sx:1,sy:1+.05*Math.sin(phase*2),bend:.08,smear:0,dx:0,dy:0,pivot:0,smearY:1.6})

let cx=0,cy=2,zoom=1,shake=0,sx=0,sy=0,fresh=true
export const project=(x:number,y:number)=>[50+(x-cx-sx)*5*zoom,50+(cy+sy-y)*zoom*100/11.25]
export function react(events:Event[],match:Match){
 for(const e of events){
  if(e.kind==='hit'){actors[e.who].hit(e.power!);shake=Math.max(shake,Math.min(1,.16+e.power!*.021+(e.lethal?.3:0)))}
  if(e.kind==='trample'){actors[e.who].hit(9);shake=Math.max(shake,.42)}
  if(e.kind==='land'){
   actors[e.who].land(e.power!)
   const p=match.players[e.who]
   for(const l of logs)if(Math.abs(l.y-p.y)<.1&&(l.y||!p.y)&&Math.abs(l.mesh.position.x-p.x)<7.1)l.speed-=(l.y?.05:.016)*Math.min(1.3,e.power!/12)
   if(p.buff)shake=Math.max(shake,.3)
  }
  if(e.kind==='step'&&match.players[e.who].buff)shake=Math.max(shake,.17)
  if(e.kind==='gulp'||e.kind==='cookie')shake=Math.max(shake,.6)
  if(e.kind==='chew'||e.kind==='bite'||e.kind==='crumble')shake=Math.max(shake,.4)
  if(e.kind==='slam')shake=Math.max(shake,.4)
  if(e.kind==='bounce')shake=Math.max(shake,.3)
  if(e.kind==='ko')shake=1
  if(e.kind==='burst')shake=.95
 }
}
export function resetView(){fresh=true;shake=0;for(const g of ghosts){g.life=0;g.s.hide()}for(const l of lifts)l.alpha=0}
const cook=(m:Match)=>m.players.find(p=>p.inhale||p.belly)
export function draw(match:Match,clock:number,step=true,paint=true){
 setStage(match.stage)
 const edge=match.edge,side=match.stage.blast.x-2.5
 const [a,b]=match.players,hero=match.players[match.actor],foe=match.players[1-match.actor]
 const e=match.ultLength-match.ultimate,ulting=match.ultimate>0
 // Frame both fighters, then push in for ultimates, match point and the winner.
 const xs=[a,b].filter(p=>p.stocks).map(p=>Math.max(-side,Math.min(side,p.x))),ys=[a,b].filter(p=>p.stocks).map(p=>Math.max(-2,Math.min(8.5,p.y)))
 // With nobody on the log, as on the map screen, frame the whole layout.
 if(!xs.length){xs.push(-edge+.6,edge-.6);ys.push(0,Math.max(...match.floors.map(f=>f[2]))-.6)}
 const left=Math.min(...xs),right=Math.max(...xs),low=Math.min(...ys),high=Math.max(...ys)
 let goal=Math.max(.74,Math.min(1.55,17/(right-left+7.4),9.6/(high-low+4.9),11.25/(high+6)))
 let gx=(left+right)/2*.72,gy=Math.max(1.5,Math.min(high-.9,(high+low)/2+1.45)),speed=.12
 gy=Math.min(Math.max(gy,high+3-5.625/goal),Math.max(1.5,5.625/goal-3))
 if(ulting){
  const close=eats(hero)?1:1-ease(86,100,e),wide=Math.min(1.35,17/(right-left+4))
  goal=mix(wide,1.85,close);gx=mix((left+right)/2,hero.x,close);gy=mix((low+high)/2+1.5,hero.y+1.35,close);speed=.14
  if(eats(hero)&&e>96){goal=1.4;speed=.3}
 }else if(cook(match)){
  const p=cook(match)!
  if(p.belly){goal=1.75;gx=p.x;gy=p.y+1.4;speed=.13}
  else{goal=Math.min(1.5,goal*1.12);gx=(left+right)/2}
 }else if(match.critical){
  const v=a.stun?a:b;goal=1.95;gx=v.x*.92;gy=v.y+1.1;speed=.3
 }else if(match.winner>=0&&match.winner<2&&match.outro>18){
  const w=match.players[match.winner];goal=1.9;gx=w.x;gy=w.y+1.85;speed=.075
 }
 if(fresh){cx=gx;cy=gy+1;zoom=goal*.8;fresh=false}
 if(step){
  cx=mix(cx,gx,speed);cy=mix(cy,gy,speed);zoom=mix(zoom,goal,goal<zoom?Math.max(.14,speed):speed*.75)
  shake*=.88
  const k=shake*shake*.42
  sx=k*Math.sin(clock*97);sy=k*Math.cos(clock*83)
  for(const l of logs){l.speed+=-l.dip*.09;l.speed*=.86;l.dip+=l.speed;l.mesh.position.y=l.home+l.dip}
  match.floors.forEach(([x],i)=>{logs[i].mesh.position.x=x})
 }
 camera.position.set(cx+sx,cy+sy,20);camera.zoom=zoom;camera.updateProjectionMatrix()
 const w=20/zoom,h=11.25/zoom,deep=1.12+.1*(zoom-1)
 lake.scale.set(w*deep,h*deep,1)
 lake.position.set(cx+sx-Math.max(-.05,Math.min(.05,cx*.007))*w,cy+sy-Math.max(-.05,Math.min(.05,(cy-2)*.012))*h,0)
 rays.scale.set(w,h,1);rays.position.set(cx+sx,cy+sy,0)
 surface.scale.set(w*1.1,8,1);surface.position.set(cx,match.stage.water-3.8,0)
 const us=(surface.material as T.ShaderMaterial).uniforms;us.time.value=clock;(lake.material as T.ShaderMaterial).uniforms.time.value=clock
 const ur=(rays.material as T.ShaderMaterial).uniforms
 let amount=0,at=hero
 if(ulting){
  amount=.9*ease(4,20,e)*(1-ease(match.ultLength-10,match.ultLength,e))
  if(eats(hero)){ur.a.value.set(0x35d6ff);ur.b.value.set(0x07235c)}
  else{ur.a.value.set(0xff86b8);ur.b.value.set(0x8d1259)}
  if(!eats(hero)&&e>100)at=foe
 }else if(match.critical){
  amount=1;at=a.stun?a:b
  const on=match.freeze%6<3;ur.a.value.set(on?0xff2b2b:0xffd21f);ur.b.value.set(on?0x23000c:0x8c0f00)
 }
 const [px,py]=project(at.x,at.y+1.3)
 ur.amount.value=amount;ur.time.value=clock;ur.centre.value.set(px/100,1-py/100)
 const dim=1-.45*amount
 for(const l of logs)(l.mesh.material as T.ShaderMaterial).uniforms.dim.value=dim
 us.dim.value=dim
 for(const g of ghosts){
  if(step&&g.life>0)g.life-=.085
  if(g.life<=0||!g.look){g.s.hide();continue}
  g.s.show({...g.look,flash:[g.tint[0],g.tint[1],g.tint[2],.85],glow:undefined,alpha:g.life*.42})
 }
 actors.forEach((show,i)=>{
  const p=match.players[i],l=lifts[i]
  show.draw(match,clock,step)
  // A spare log lowers each returning fighter, then drifts back up.
  if(p.respawn&&p.stocks){l.x=p.x;l.y=p.y+Math.max(0,p.respawn-130)**2*.0036;l.alpha=1}
  else if(step){l.y+=.09;l.alpha=Math.max(0,l.alpha-.045)}
  l.mesh.visible=l.alpha>0;l.mesh.position.set(l.x,l.y-.1,0)
  const m=(l.mesh.material as T.ShaderMaterial).uniforms;m.alpha.value=l.alpha;m.dim.value=dim
 })
 drawCrowd(match,clock)
 if(!paint)return
 renderer.render(scene,camera)
 drawEffects(match,clock,project,zoom,e)
}

// A clean still of a map for its card.
export function thumbnail(match:Match){
 const keep:[number,number,number,boolean]=[cx,cy,zoom,fresh]
 fresh=true;draw(match,2,true,true);cy-=1;zoom/=.8;fresh=false
 for(let i=0;i<60;i++)draw(match,2,true,false)
 draw(match,2,true,true)
 const c=document.createElement('canvas');c.width=480;c.height=270
 c.getContext('2d')!.drawImage(renderer.domElement,0,0,480,270)
 ;[cx,cy,zoom,fresh]=keep
 return c.toDataURL('image/jpeg',.86)
}
