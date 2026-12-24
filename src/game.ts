import type {Hit,Move,MoveId} from './moves.ts'
import {kit,eats,type Ult} from './characters.ts'
import {stageOf,type Stage} from './stages.ts'
import {think,newBrain,type Level} from './ai.ts'

// Taps are single-tick presses. up, down and hold are levels.
export type Input={x:number,up?:boolean,down?:boolean,hold?:boolean,jump?:boolean,hit?:boolean,special?:boolean,ult?:boolean,dodge?:boolean,taunt?:boolean}
const tapKeys=['jump','hit','special','ult','dodge'] as const
type Tap=typeof tapKeys[number]

export const matchTicks=18000
// Ultimate timings are in animation steps. ultPace is steps per tick, so lower plays slower.
export const cutIn=44,ultPace=.6
export const ultSteps:Record<Ult,number>={crowd:160,cookie:128,speech:166,bounce:146,friend:168,bed:184}
export const speechTicks=240,slapTicks=190,bounceTicks=480,firewallTicks=48
const moveOf=(p:Fighter)=>kit(p).moves[p.move as MoveId] as Move
export const outroTicks=130
// IP's second course: inhale time, chewing time and how long his rival stays a cookie.
export const inhaleTicks=84,chewTicks=120,cookieTicks=420
const buffer=8

// Percent cuts both ways. Hurt fighters fly further, steeply so past 100, but they also hit harder: rage climbs from
// nothing at rageFrom to its full bonus at rageFull, and goes away with the stock.
export const rageFrom=35,rageFull=150,rageDamage=.4,rageLaunch=.16
export const rage=(p:{damage:number})=>Math.max(0,Math.min(1,(p.damage-rageFrom)/(rageFull-rageFrom)))
export const frailty=(damage:number)=>damage/100+.3*(Math.max(0,damage-60)/100)**1.5

export function fighter(id:string,side:number){
 return {id,side,x:side*2.55,y:0,vx:0,vy:0,dir:-side,ground:true,jumps:2,coyote:0,hang:0,climb:0,regrab:0,
 stride:0,run:0,landing:0,air:0,teeter:0,stocks:3,damage:0,meter:0,buff:0,stun:0,tumble:false,guard:0,
 move:'' as MoveId|'',t:0,charge:0,connected:0,recovered:false,
 dodge:0,dodgeX:0,dodgeWait:0,airDodged:false,respawn:0,fresh:false,
 inhale:0,inhaleWait:0,ate:false,belly:0,sucked:0,eaten:0,cookie:0,bites:0,
 locked:0,lockKind:'' as ''|'speech'|'slap',storedX:0,storedY:0,bounce:0,bounceWait:0,defense:0,defenseWait:0,taunt:0,
 combo:0,comboTime:0,dealt:0,kos:0,falls:0,wet:false,
 buf:{jump:0,hit:0,special:0,ult:0,dodge:0} as Record<Tap,number>}
}
export type Fighter=ReturnType<typeof fighter>
export type Ball={owner:number,x:number,y:number,vx:number,life:number,spin:number}
export type Event={kind:string,x:number,y:number,who:number,power?:number,angle?:number,dir?:number,dmg?:number,lethal?:boolean,move?:string}
const sign=Math.sign,abs=Math.abs
const toward=(v:number,to:number,by:number)=>v<to?Math.min(to,v+by):Math.max(to,v-by)
export type Setup={fighters?:[string,string],stage?:string,seed?:number}
export const safe=(p:Fighter)=>!!p.eaten||!!p.guard||!!p.respawn||!!p.climb||p.dodge>5&&p.dodge<=21

export class Match{
 players:Fighter[]
 time=matchTicks
 winner=-1
 outro=0
 ultimate=0
 ultLength=ultSteps.crowd
 balls:Ball[]=[]
 private ultClock=0
 actor=0
 freeze=0
 critical=0
 // Everything that happened during the latest tick. The view and audio consume it.
 events:Event[]=[]
 brains=[newBrain(),newBrain()]
 private seed:number
 stage:Stage
 // Current centre, half-width and height of every log. Drifting logs move with the match clock.
 floors:[number,number,number][]
 constructor({fighters=['sam','ip'],stage='falls',seed=1}:Setup={}){
  this.players=[fighter(fighters[0],-1),fighter(fighters[1],1)]
  this.stage=stageOf(stage);this.seed=seed;this.floors=this.layout()
 }
 layout(){
  const t=(matchTicks-this.time)/60
  return this.stage.floors.map(f=>[f.x+(f.sway?f.sway*Math.sin(t*2*Math.PI/f.period!):0),f.r,f.y] as [number,number,number])
 }
 // Half-length of the main log. Ledges, edge balance and the CPU all measure from it.
 get edge(){return this.stage.floors[0].r}
 isOut(x:number,y:number,launched:boolean){
  const b=this.stage.blast
  return abs(x)>b.x||y<b.bottom||y>b.top&&launched
 }
 // Carry anyone standing on a drifting log.
 private carry(){
  const next=this.layout()
  this.floors.forEach(([x,r,y],i)=>{
   if(next[i][0]!==x)for(const p of this.players)if(p.ground&&p.y===y&&abs(p.x-x)<=r)p.x+=next[i][0]-x
  })
  this.floors=next
 }
 // Seeded so that a match replays identically from the same inputs.
 random(){
  this.seed=(this.seed*1664525+1013904223)>>>0
  return this.seed/4294967296
 }
 emit(kind:string,p:Fighter,more:Partial<Event>={}){
  this.events.push({kind,x:p.x,y:p.y,who:this.players.indexOf(p),dir:p.dir,...more})
 }
 launch(p:Fighter,a:Fighter,h:Pick<Hit,'dmg'|'base'|'grow'|'angle'|'radial'>,lean=0,scale=1,face=a.dir){
  if(p.bounce||p.defense){this.emit('shield',p);return false}
  // Sleepers take less per hit, since they can't do anything about it.
  const angry=rage(a),before=p.damage,d=Math.round(h.dmg*scale*(a.buff?1.25:1)*(p.locked?.7:1)*(1+rageDamage*angry))
  p.damage=Math.min(999,p.damage+d);a.dealt+=d
  if(before<100&&p.damage>=100)this.emit('rage',p)
  const k=(h.base+h.grow*frailty(p.damage))*(1+rageLaunch*angry)*(1+(scale-1)*.55)*kit(p).weight*(p.buff?.78:1)*(a.buff?1.15:1)*(p.cookie?1.1:1)
  const side=h.radial?sign(p.x-a.x)||face:face
  const rad=h.angle*Math.PI/180
  if(p.locked){
   // Asleep or stunned: nothing moves until the end, then the biggest hit lands all at once.
   if(k>Math.hypot(p.storedX,p.storedY)){p.storedX=side*Math.cos(rad)*k;p.storedY=Math.abs(Math.sin(rad)*k)}
   this.gain(p,d*.45);this.gain(a,d*.95)
   a.combo=a.comboTime?a.combo+1:1;a.comboTime=60;this.freeze=Math.min(9,Math.round(3+k*.2))
   this.emit('hit',p,{y:p.y+(p.lockKind==='speech'?.6:1.3),power:k*.7,angle:rad,dmg:d,lethal:false,dir:side,move:a.move||'ult'})
   return true
  }
  p.vx=side*Math.cos(rad)*k+lean*k*.09
  p.vy=Math.sin(rad)*k
  if(p.vy<0&&p.ground)p.vy*=-.8
  p.stun=Math.round(7+k*1.28);p.tumble=k>15
  p.dir=-side
  p.ground=false;p.move='';p.t=p.charge=p.hang=p.climb=p.dodge=p.landing=p.teeter=p.inhale=p.taunt=0;p.regrab=12
  if(p.cookie&&eats(a)){
   // Every hit on a cookie is a bite, and bites are good for you.
   p.bites=Math.min(5,p.bites+1);p.cookie=Math.max(1,p.cookie-45);a.damage=Math.max(0,a.damage-6)
   this.emit('bite',p,{y:p.y+.8})
  }
  p.recovered=false;p.airDodged=false;p.jumps=Math.max(1,p.jumps)
  this.gain(p,d*.45);this.gain(a,d*.95)
  a.combo=a.comboTime?a.combo+1:1;a.comboTime=p.stun+14
  const lethal=this.leaves(p)
  this.freeze=Math.min(13,Math.round(3+k*.28))
  if(lethal){this.freeze+=5;if(p.stocks===1)this.freeze=this.critical=38}
  this.emit('hit',p,{y:p.y+1.3,power:k,angle:Math.atan2(p.vy,p.vx),dmg:d,lethal,dir:side,move:a.move||'ult'})
  return true
 }
 // No refilling while your own ultimate is still paying out.
 private gain(p:Fighter,by:number){
  if(!p.buff&&!p.bounce&&!(kit(p).ult==='speech'&&this.players.some(q=>q!==p&&q.lockKind==='speech')))p.meter=Math.min(100,p.meter+by)
 }
 // Would this launch cross the blast line before the victim can act?
 private leaves(p:Fighter){
  let {x,y,vx,vy}=p
  for(let i=0;i<p.stun+5;i++){
   vx*=.988;vy-=26/60;x+=vx/60;y+=vy/60
   if(this.isOut(x,y,true))return true
   if(vy<0&&this.floors.some(([c,r,h])=>abs(x-c)<=r&&y<=h&&y-vy/60>=h))return false
  }
  return false
 }
 tick(inputs:Input[]){
  this.events=[]
  if(this.winner>=0){
   if(this.outro<outroTicks)this.outro++
   const w=this.players[this.winner]
   if(w){w.move='';w.guard=2;w.dodge=0;this.move(w,{x:0},w)}
   return
  }
  // Remember presses through hitstop, landing and attack recovery instead of dropping them.
  if(!this.ultimate||this.ultimate<buffer)for(const [i,p] of this.players.entries())
   for(const key of tapKeys)if(inputs[i][key])p.buf[key]=buffer
  if(this.ultimate){this.runUltimate();return}
  if(this.freeze){this.freeze--;return}
  this.critical=0
  this.carry()
  const order=this.time&1?[0,1]:[1,0]
  for(const i of order)if(this.tryUltimate(i,inputs[i]))return
  for(const i of order)this.move(this.players[i],inputs[i],this.players[1-i])
  for(const i of order)this.suck(this.players[i],this.players[1-i])
  // Collect every connecting hit first, then apply, so same-tick trades hurt both sides.
  const landed:[Fighter,Fighter,Hit,number][]=[]
  for(const p of this.players){
   if(!p.move||p.move==='throw')continue
   const q=p===this.players[0]?this.players[1]:this.players[0]
   if(safe(q))continue
   const size=p.buff?1.2:1
   moveOf(p).hits.forEach((h,n)=>{
    if(p.t<h.from||p.t>h.to||p.connected&1<<n)return
    const dx=abs(p.x+h.x*p.dir*size-q.x),dy=abs(p.y+h.y*size-q.y-(q.hang?-.4:1.2))
    if(dx<h.w*size+.42&&dy<h.h*size+.95){
     p.connected|=1<<n
     // A firewall or a bouncing Owen shrugs it off and shoves you back.
     if(q.defense||q.bounce){p.vx=-p.dir*7;this.gain(q,5);this.emit('shield',q);this.freeze=4;return}
     landed.push([q,p,h,1+p.charge/90])}
   })
  }
  const lean=this.players.map((_,i)=>inputs[i].x),was=landed.map(([,a])=>a.move)
  landed.forEach(([q,p,h,scale],n)=>{p.move=was[n];this.launch(q,p,h,lean[this.players.indexOf(q)],scale)})
  if(landed.length===2)for(const p of this.players)p.move=''
  this.fly()
  this.knockouts()
  if(this.winner<0&&--this.time===0){
   const [a,b]=this.players,diff=a.stocks-b.stocks||b.damage-a.damage
   this.winner=diff>0?0:diff<0?1:2
  }
 }
 private knockouts(){
  const {blast,water}=this.stage
  for(const [i,p] of this.players.entries()){
   if(!p.wet&&p.y<water){p.wet=true;this.emit(this.stage.dust?'crash':'splash',p)}
   if(p.y>water+.5)p.wet=false
   if(p.eaten||!this.isOut(p.x,p.y,p.stun>0))continue
   const q=this.players[1-i],stocks=p.stocks-1
   this.emit('ko',p,{x:Math.max(-blast.x,Math.min(blast.x,p.x)),y:Math.max(blast.bottom,Math.min(blast.top,p.y))})
   q.kos++;this.freeze=12
   Object.assign(p,fighter(p.id,p.side),{stocks,x:p.side*1.9,y:this.stage.respawn,ground:false,respawn:170,meter:p.meter,
    falls:p.falls+1,kos:p.kos,dealt:p.dealt})
   if(!stocks)this.winner=1-i
  }
  const [a,b]=this.players
  if(!a.stocks&&!b.stocks)this.winner=2
 }
 private tryUltimate(i:number,k:Input){
  const p=this.players[i],q=this.players[1-i]
  // While the cookie power lasts, the same button inhales instead.
  if(k.ult&&(p.buff?p.ate||p.inhaleWait:p.meter<100))this.emit('deny',p)
  if(!p.buf.ult||p.meter<100||p.stun||p.hang||p.climb||p.buff||p.move||p.dodge||p.respawn||p.cookie||p.eaten||p.locked||p.bounce||p.defense)return false
  const ult=kit(p).ult,aimed=ult==='crowd'||ult==='friend'||ult==='bed'
  if(aimed&&(q.respawn||q.guard||q.defense||q.bounce||q.locked)||ult==='speech'&&q.respawn){if(k.ult)this.emit('deny',p);return false}
  p.buf.ult=0;p.dir=sign(q.x-p.x)||p.dir;p.meter=0;p.vx=0
  this.actor=i;this.ultimate=this.ultLength=ultSteps[ult];this.ultClock=0;p.taunt=q.taunt=0;p.x=Math.max(-this.stage.blast.x+3,Math.min(this.stage.blast.x-3,p.x))
  this.emit('ult',p)
  return true
 }
 private runUltimate(){
  const a=this.players[this.actor],q=this.players[1-this.actor]
  const step=(ticks:number)=>Math.floor(ticks*ultPace+1e-6),t=step(++this.ultClock)
  this.ultimate=Math.max(0,this.ultLength-this.ultClock*ultPace)
  if(this.ultimate<1e-6)this.ultimate=0
  if(t===step(this.ultClock-1))return
  if(t===cutIn)this.emit('ultgo',a)
  if(eats(a)){
   if(t===96){
    this.emit('burst',a)
    a.buff=1200;a.ate=false;a.inhaleWait=0
   }
   if(!this.ultimate&&!safe(q)&&abs(q.x-a.x)<4.6&&abs(q.y-a.y)<3.4)
    this.launch(q,{...a,buff:0,meter:0},{dmg:8,base:13,grow:3,angle:48,radial:true})
   return
  }
  const ult=kit(a).ult,u=(t-cutIn)/(this.ultLength-cutIn)
  if(ult==='speech'){
   if(!this.ultimate)this.lock(q,speechTicks,'speech')
   return
  }
  if(ult==='bounce'){
   if(t===cutIn+Math.round(.76*(this.ultLength-cutIn)))this.emit('overload',a)
   if(!this.ultimate){
    a.bounce=bounceTicks;a.bounceWait=0;a.y=Math.max(.5,Math.min(4,a.y));a.x=Math.max(1-this.edge,Math.min(this.edge-1,a.x))
    a.vx=(this.random()<.5?-1:1)*(9+this.random()*5);a.vy=11+this.random()*3;a.ground=false
   }
   return
  }
  if(ult==='friend'){
   // She walks off with him, further and further from help.
   if(u>.66&&u<.93&&abs(q.x)<this.edge+1.5)q.x+=a.dir*.045
   if(t===cutIn+Math.round(.46*(this.ultLength-cutIn)))this.emit('ditched',a)
   if(!this.ultimate){this.launch(q,{...a,x:q.x-a.dir},{dmg:30,base:13,grow:10.5,angle:42});a.meter=0;a.dealt+=30}
   return
  }
  if(ult==='bed'){
   if(t===cutIn+Math.round(.42*(this.ultLength-cutIn)))this.emit('slap',a)
   if(!this.ultimate){this.launch(q,{...a,x:q.x-a.dir},{dmg:14,base:0,grow:0,angle:60});a.dealt+=14;a.meter=0;q.stun=0;q.tumble=false;this.lock(q,slapTicks,'slap');this.emit('slap',q)}
   return
  }
  // The crowd tramples the target six times, then launches.
  if(t>=106&&t<=136&&(t-106)%6===0){
   q.damage+=3;a.dealt+=3;a.combo=a.comboTime?a.combo+1:1;a.comboTime=60
   this.emit('trample',q,{y:q.y+1+this.random(),dmg:3,dir:a.dir})
  }
  if(!this.ultimate){this.launch(q,a,{dmg:16,base:13,grow:11,angle:40});a.meter=0}
 }
 private lock(p:Fighter,ticks:number,kind:'speech'|'slap'){
  p.locked=ticks;p.lockKind=kind;p.move='';p.storedX=p.storedY=0
  p.t=p.charge=p.stun=p.hang=p.climb=p.dodge=p.taunt=p.inhale=p.teeter=p.vx=p.vy=0;p.tumble=false
  this.emit(kind==='speech'?'sleep':'stunned',p)
 }
 // Settle onto whatever is underneath, and wake sooner by mashing.
 private slumber(p:Fighter,k:Input){
  p.locked--
  if(k.hit||k.special||k.jump||k.dodge){p.locked=Math.max(0,p.locked-5);this.emit('stir',p)}
  const under=this.floors.filter(([x,r,y])=>abs(p.x-x)<=r&&p.y>=y-.01).map(f=>f[2])
  if(under.length){
   const y=Math.max(...under)
   p.vy-=26/60;p.y=Math.max(y,p.y+p.vy/60);p.ground=p.y===y
   if(p.ground){p.vy=0;p.jumps=2}
  }
  if(p.locked)return
  p.lockKind=''
  const k2=Math.hypot(p.storedX,p.storedY)
  if(!k2){p.guard=14;return}
  p.vx=p.storedX;p.vy=p.storedY;p.storedX=p.storedY=0;p.dir=-sign(p.vx)||p.dir
  p.stun=Math.round(7+k2*1.28);p.tumble=k2>15;p.ground=false;p.jumps=1;p.recovered=false;p.airDodged=false;p.regrab=12
  this.freeze=6;this.emit('hit',p,{y:p.y+1.2,power:k2,angle:Math.atan2(p.vy,p.vx),dmg:0,lethal:this.leaves(p),dir:sign(p.vx),move:'wake'})
 }
 // Owen ricochets around the log until the pump wears off.
 private ricochet(p:Fighter,k:Input,q:Fighter){
  p.bounce--;if(p.bounceWait)p.bounceWait--
  const wall=this.edge-.7
  p.vx+=k.x*.22;p.x+=p.vx/60;p.y+=p.vy/60;p.vy-=21/60;p.ground=false
  if(abs(p.x)>wall){p.x=sign(p.x)*wall;p.vx=-sign(p.x)*(9+this.random()*6);this.emit('boing',p)}
  if(p.y<.35||p.y>6.4){
   const floor=p.y<.35
   p.y=floor?.35:6.4;p.vy=floor?11+this.random()*5:-5;p.vx=sign(p.vx||1)*(8+this.random()*6);this.emit('boing',p)
  }
  if(!p.bounceWait&&!safe(q)&&abs(p.x-q.x)<1.75&&abs(p.y-q.y)<1.9&&this.launch(q,p,{dmg:9,base:9,grow:7.5,angle:48,radial:true})){
   p.bounceWait=46;p.vx*=-1;p.vy=Math.max(9,abs(p.vy))
  }
  p.dir=sign(p.vx)||p.dir
  if(!p.bounce){p.vx*=.3;p.vy=Math.min(p.vy,4);p.jumps=1;p.recovered=false;p.guard=20}
 }
 private fly(){
  this.balls=this.balls.filter(b=>{
   b.x+=b.vx/60;b.life--;b.spin+=.5
   const q=this.players[1-b.owner],a=this.players[b.owner]
   if(!safe(q)&&abs(q.x-b.x)<.7&&abs(q.y+1.25-b.y)<1.15){
    // A firewall sends it straight back.
    if(q.defense){b.owner=1-b.owner;b.vx*=-1.15;b.life=30;this.emit('shield',q);return true}
    this.launch(q,a,kit(a).moves.throw?.hits[0]??{dmg:6,base:6,grow:4.5,angle:28},0,1,sign(b.vx))
    return false
   }
   return b.life>0
  })
 }
 private suck(p:Fighter,q:Fighter){
  q.sucked=0
  if(!p.inhale||p.inhale>inhaleTicks-10||safe(q)||q.hang||q.climb||q.respawn||q.defense||q.bounce)return
  const gap=(q.x-p.x)*p.dir,dy=q.y-p.y
  if(gap<-.5||gap>6||abs(dy)>2.7)return
  // Weak at the end of its reach, so running, dodging or grabbing the ledge gets you out.
  const pull=1-Math.max(0,gap)/6
  q.sucked=pull;q.x-=p.dir*(2.2+7*pull)/60
  if(pull>.45){q.ground=false;q.vy=Math.max(q.vy*.8,-1);q.y+=(p.y+.25-q.y)*.1}
  if(gap>1.05||abs(dy)>1.5)return
  p.inhale=0;p.ate=true;p.belly=q.eaten=chewTicks;p.vx=0
  q.locked=0;q.lockKind='';q.storedX=q.storedY=0;q.move='';q.t=q.charge=q.stun=q.dodge=q.sucked=q.vx=q.vy=0;q.tumble=false
  this.freeze=9;this.emit('gulp',p)
 }
 private digest(p:Fighter,k:Input,q:Fighter){
  // Floats while his mouth is full, so eating someone over the water isn't a double KO.
  p.belly--;p.vx=toward(p.vx,k.x*2.4,.5);p.x+=p.vx/60
  p.vy=Math.max(-1.2,p.vy-26/60);const old=p.y;p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of this.floors)if(abs(p.x-x)<=r&&old>=y&&p.y<=y){p.y=y;p.vy=0;p.ground=true;p.jumps=2;p.recovered=false}
  q.x=p.x;q.y=p.y+.4;q.eaten=p.belly
  if(p.belly===90||p.belly===58||p.belly===26){
   q.damage=Math.min(999,q.damage+3);p.dealt+=3;this.emit('chew',p,{dmg:3})
  }
  if(p.belly)return
  Object.assign(q,{x:p.x+p.dir,y:p.y+.7,vx:p.dir*8,vy:9,ground:false,jumps:1,cookie:cookieTicks,bites:0,guard:26,dir:-p.dir,regrab:20,recovered:true})
  this.emit('cookie',q)
 }
 private wobble(p:Fighter,k:Input,q:Fighter){
  // A cookie can only roll, hop and struggle. Mashing breaks out sooner.
  p.cookie--
  if(k.hit||k.special||k.dodge||k.ult){p.cookie=Math.max(0,p.cookie-11);this.emit('wiggle',p)}
  for(const key of ['hit','special','dodge','ult'] as const)p.buf[key]=0
  if(p.cookie&&q.buff)return
  p.cookie=p.bites=0;p.guard=24;p.stun=0;p.tumble=false;p.vy=Math.max(p.vy,7);p.ground=false;p.jumps=1;p.recovered=false
  this.emit('crumble',p)
  if(!safe(q)&&abs(q.x-p.x)<2.6&&abs(q.y-p.y)<2.4)this.launch(q,p,{dmg:7,base:12,grow:4,angle:50,radial:true})
 }
 private start(p:Fighter,id:MoveId){
  p.move=id;p.t=p.charge=p.connected=0;p.guard=0;p.teeter=0
  this.emit('swing',p,{move:id})
 }
 private choose(p:Fighter,k:Input,q:Fighter){
  if(p.buf.special){
   p.buf.special=0
   if(k.down&&p.ground&&kit(p).firewall){
    if(!p.defenseWait){p.defense=firewallTicks;p.guard=0;this.emit('firewall',p)}else this.emit('deny',p)
    return
   }
   if(!p.ground&&!p.recovered){p.recovered=true;if(k.x)p.dir=sign(k.x);this.start(p,'up')}
   else this.start(p,'dash')
   return
  }
  if(!p.buf.hit)return
  p.buf.hit=0
  if(!p.ground){this.start(p,k.down?'dair':k.up?'uair':'nair');return}
  if(k.down)this.start(p,'low')
  else if(abs(k.x)>.6)this.start(p,'heavy')
  else{p.dir=sign(q.x-p.x)||p.dir;this.start(p,kit(p).moves.throw&&abs(q.x-p.x)>2.1?'throw':'jab1')}
 }
 private advance(p:Fighter,k:Input){
  if(!p.move)return
  const m=moveOf(p)
  // Holding attack on a heavy winds it up for more damage.
  if(m.charge===p.t&&k.hold&&p.charge<54){
   p.charge++
   if(p.charge===54)this.emit('charged',p)
   return
  }
  p.t++
  if(p.move==='up'&&p.t===3){p.vy=kit(p).rise;p.ground=false;this.emit('rise',p)}
  if(p.move==='dair'&&p.t===kit(p).spike)p.vy=Math.min(p.vy,-13)
  if(p.move==='heavy'&&p.t===m.hits[0].from-1)this.emit('release',p,{power:p.charge})
  if(p.move==='throw'&&p.t===m.hits[0].from){this.balls.push({owner:this.players.indexOf(p),x:p.x+p.dir*1.05,y:p.y+1.8,vx:p.dir*17,life:28,spin:0});this.emit('throw',p)}
  if(m.next&&p.buf.hit&&p.t>=m.cancel!){
   // Any direction still continues the string while the button is mashed.
   p.buf.hit=0;this.start(p,m.next);return
  }
  if(p.t>=m.len){p.move='';p.t=p.charge=0}
 }
 private waitToRespawn(p:Fighter,k:Input){
  p.respawn--;p.vx=p.vy=0;p.ground=false
  // A key still held from before the fall doesn't count as wanting to drop.
  if(!k.x&&!k.down)p.fresh=true
  const act=p.fresh&&(k.x||k.down)||tapKeys.some(key=>key!=='ult'&&k[key])
  if(p.respawn<125&&act)p.respawn=0
  if(!p.respawn){p.guard=100;p.jumps=2;this.emit('drop',p)}
 }
 move(p:Fighter,k:Input,q:Fighter){
  if(p.landing)p.landing--
  for(const key of ['guard','regrab','buff','comboTime','dodgeWait','defenseWait','taunt'] as const)if(p[key])p[key]--
  for(const key of tapKeys)if(p.buf[key])p.buf[key]--
  if(!p.comboTime)p.combo=0
  if(p.inhaleWait)p.inhaleWait--
  if(p.eaten)return
  if(p.locked){this.slumber(p,k);return}
  if(p.bounce){this.ricochet(p,k,q);return}
  if(p.respawn){this.waitToRespawn(p,k);return}
  if(p.belly){this.digest(p,k,q);return}
  if(p.cookie)this.wobble(p,k,q)
  if(p.climb){
   const f=1-(--p.climb)/12,side=sign(p.x)
   p.y=-1.6+1.6*Math.min(1,f*1.5);p.x=side*(this.edge+.34-.7*Math.max(0,f*2-1))
   if(!p.climb){p.y=0;p.ground=true;p.jumps=2;p.guard=6}
   return
  }
  if(p.hang){
   p.hang++
   const inward=k.x&&sign(k.x)!==sign(p.x)&&p.hang>9
   if(k.down||k.x&&!inward&&p.hang>9){p.hang=0;p.regrab=30;p.vy=-2;return}
   if(p.buf.jump){
    p.hang=0;p.buf.jump=0;p.regrab=30;p.jumps=1;p.vy=13.8;p.vx=-sign(p.x)*4;p.guard=8;p.recovered=false
    this.emit('jump',p);return
   }
   if(inward||p.buf.hit||p.buf.special||p.hang>110){p.hang=0;p.climb=12;p.regrab=20;p.recovered=false}
   return
  }
  const wasGround=p.ground
  if(p.stun){
   p.stun--;p.vx*=.988
   if(!p.stun)p.tumble=false
  }else if(p.dodge){
   p.dodge--
   p.vx=p.dodgeX*(p.dodge>6?9.5:3)
   if(p.ground&&abs(p.x+p.vx/60)>this.edge-.3&&p.y===0)p.vx=0
   if(!p.dodge)p.dodgeWait=16
  }else if(p.defense){
   p.defense--;p.vx*=.6;if(!p.defense)p.defenseWait=130
  }else if(p.inhale){
   p.inhale--;p.vx=toward(p.vx,k.x*1.6,.8);if(!p.ground)p.vy=Math.max(p.vy,-2)
   if(!p.inhale)p.inhaleWait=100
  }else{
   this.advance(p,k)
   if(!p.move)this.act(p,k,q)
   this.steer(p,k)
  }
  const old=p.y,fast=k.down&&p.vy<=0&&!p.stun&&p.move!=='up'
  p.x+=p.vx/60;p.vy-=(fast?46:26)/60
  if(p.dodge&&!wasGround)p.vy*=.9
  p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of this.floors){
   if(abs(p.x-x)<=r&&old>=y&&p.y<=y&&!(y&&k.down&&!p.move&&!p.stun)){this.land(p,y,wasGround);break}
  }
  if(p.ground)p.coyote=6
  else{
   if(p.coyote)p.coyote--
   if(!p.coyote)p.jumps=Math.min(1,p.jumps)
  }
  p.air=p.ground?0:p.air+1
  const running=p.ground&&!p.move&&!p.stun&&!p.dodge&&!p.teeter&&abs(p.vx)>1
  p.run=Math.max(0,Math.min(1,p.run+(running?.24:-.23)))
  if(running){
   const before=Math.floor(p.stride/Math.PI)
   p.stride+=abs(p.vx)/60*kit(p).stride
   if(Math.floor(p.stride/Math.PI)!==before)this.emit('step',p)
  }
  if(!p.stun&&!p.dodge&&!p.regrab&&!k.down&&p.vy<0&&p.y<-.1&&p.y>-2.6&&abs(abs(p.x)-this.edge-.1)<.85&&(!p.move||p.move==='up')){
   p.hang=1;p.vx=p.vy=0;p.move='';p.t=0;p.y=-1.6;p.dir=-sign(p.x);p.x=-p.dir*(this.edge+.34);p.guard=36
   p.jumps=2;p.airDodged=false;this.emit('grab',p)
  }
 }
 private act(p:Fighter,k:Input,q:Fighter){
  if(k.x||k.down||p.buf.hit||p.buf.jump||p.buf.special||p.buf.dodge)p.taunt=0
  else if(k.taunt&&p.ground&&!p.taunt){p.taunt=58;this.emit('taunt',p)}
  p.dir=sign(k.x)||(p.ground?sign(q.x-p.x):0)||p.dir
  if(p.buf.ult&&eats(p)&&p.buff&&!p.ate&&!p.inhaleWait){
   p.buf.ult=0;p.inhale=inhaleTicks;p.guard=0;p.dir=sign(q.x-p.x)||p.dir;this.emit('inhale',p);return
  }
  if(p.buf.dodge&&!p.dodgeWait&&(p.ground||!p.airDodged)){
   p.buf.dodge=0;p.dodge=24;p.dodgeX=sign(k.x);p.guard=0
   if(!p.ground){p.airDodged=true;p.vy=k.up?8:k.down?-7:2}
   this.emit('dodge',p);return
  }
  if(p.buf.jump&&p.jumps){
   const ground=p.ground||!!p.coyote
   p.buf.jump=0;p.jumps--;p.vy=p.cookie?11.5:kit(p).jump;p.ground=false;p.coyote=0;p.teeter=0
   if(k.x)p.vx=k.x*kit(p).speed
   this.emit(ground?'jump':'double',p)
  }
  if(!p.cookie)this.choose(p,k,q)
  if(!p.move&&k.down&&p.ground&&p.y>0){p.y-=.12;p.ground=false;p.coyote=0;p.jumps=1}
 }
 private steer(p:Fighter,k:Input){
  const top=(p.cookie?4.2:kit(p).speed)*(p.buff?1.4:1)
  if(p.move==='dash'){
   if(p.t<6)p.vx*=.8
   else if(p.t<=22)p.vx=p.dir*kit(p).dash
   else p.vx*=.86
   return
  }
  if(p.ground){
   if(p.move){
    // Attacks step into the target rather than sliding there.
    p.vx*=.8
    const h=moveOf(p).hits[0]
    if(p.move!=='throw'&&p.t===h.from-1)p.vx=p.dir*(p.move==='heavy'?6.5:p.move==='low'?2:3.4)
   }else{
    p.vx=toward(p.vx,k.x*top,k.x?1.05:1.3)
    // Catch your balance for a moment before running off the main log.
    if(k.x&&p.y===0&&abs(p.x)>this.edge-.25&&sign(p.x)===sign(k.x)&&p.teeter<16){p.teeter++;p.vx=0;p.x=sign(p.x)*(this.edge-.2)}
    else if(!k.x||sign(p.x)!==sign(k.x))p.teeter=0
   }
   return
  }
  p.teeter=0
  const goal=k.x*top
  if(k.x&&(abs(p.vx)<top||sign(p.vx)!==sign(k.x)))p.vx=toward(p.vx,goal,.46)
  else p.vx*=k.x?.99:.965
 }
 private land(p:Fighter,y:number,wasGround:boolean){
  if(p.stun&&p.tumble&&p.vy<-7){
   // Bounce once, losing speed, so a hard launch reads as a hard launch.
   p.y=y;p.vy*=-.45;p.vx*=.7;p.tumble=false;this.emit('bounce',p);return
  }
  const speed=p.vy
  p.y=y;p.vy=0;p.ground=true;p.jumps=2;p.recovered=false;p.airDodged=false
  if(p.stun){p.stun=Math.min(p.stun,6);p.vx*=.6}
  if(wasGround)return
  p.landing=speed<-14?12:9
  this.emit('land',p,{power:-speed})
  if(p.move==='dair'){
   if(p.t>=10&&kit(p).slam)this.emit('slam',p)
   p.t=Math.max(p.t,27)
  }else if(p.move&&moveOf(p).air){p.move='';p.t=0}
 }
 cpu(level:Level=1,i=1):Input{return think(this,i,level)}
}
