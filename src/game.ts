import {links,linkAfter,type Hit,type Move,type MoveId} from './moves.ts'
import {kit,eats,hops,roster,type ShotKind,type Ult} from './characters.ts'
import {stageOf,type Stage} from './stages.ts'
import {think,newBrain,type Level} from './ai.ts'

// Taps are single-tick presses. up, down and hold are levels.
export type Input={x:number,up?:boolean,down?:boolean,hold?:boolean,jump?:boolean,hit?:boolean,special?:boolean,holdSpecial?:boolean,ult?:boolean,dodge?:boolean,taunt?:boolean}
const tapKeys=['jump','hit','special','ult','dodge'] as const
type Tap=typeof tapKeys[number]

export const matchTicks=18000
// Ultimate timings are in animation steps. ultPace is steps per tick, so lower plays slower.
export const cutIn=44,ultPace=.6
export const ultSteps:Record<Ult,number>={crowd:160,cookie:128,speech:166,bounce:146,friend:168,bed:184,rage:176}
// How far each ultimate reaches, sideways and up or down. ahead means it only goes one way: in front of whoever uses it.
// The two that aren't here power up their owner instead, so they can be used anywhere.
export const reach:Partial<Record<Ult,{x:number,y:number,ahead:boolean}>>={
 crowd:{x:9,y:2.3,ahead:true},speech:{x:7,y:4.6,ahead:false},friend:{x:7,y:2.6,ahead:true},bed:{x:7,y:2.6,ahead:true},rage:{x:5.6,y:3,ahead:false}}
// Ricky's ultimate, in steps: when he snaps, when each punch lands, and when he comes down on everyone.
export const snapAt=84,blowsAt=[96,103,110,117,124,131,138,145]
// Tank's other use for the milk: how long a jug takes, what it is worth and how long until the next.
export const chugTicks=62,chugHeal=14,chugWait=780,pumpTicks=600,pumpUp=1.3
// His side special: how long someone is up there, and the tick he finishes the rep.
export const liftTicks=44,repAt=16
export const speechTicks=240,slapTicks=190,bounceTicks=480,firewallTicks=48
// One bit per move, to remember what a string has already used.
const order:MoveId[]=['jab1','jab2','jab3','heavy','low','nair','uair','dair','dash','up','throw'],bit=(id:MoveId)=>1<<order.indexOf(id)
const moveOf=(p:Fighter)=>kit(p).moves[p.move as MoveId] as Move
export const outroTicks=130
// IP's second course: inhale time, chewing time and how long his rival stays a cookie.
export const inhaleTicks=84,chewTicks=120,cookieTicks=420
const buffer=8

// Percent cuts both ways. Hurt fighters fly further, steeply so past 100, but they also hit harder: rage climbs from
// nothing at rageFrom to its full bonus at rageFull, and goes away with the stock.
export const rageFrom=35,rageFull=150,rageDamage=.4,rageLaunch=.16
export const rage=(p:{damage:number})=>Math.max(0,Math.min(1,(p.damage-rageFrom)/(rageFull-rageFrom)))
// growth is how fast launch climbs with percent. The maps are wide, so it takes a good one to cross them.
const growth=1.12
export const frailty=(damage:number)=>growth*(damage/100+.3*(Math.max(0,damage-60)/100)**1.5)

// Where two, three or four fighters start, left to right.
const spots:Record<number,number[]>={2:[-3.4,3.4],3:[-5.2,0,5.2],4:[-6.4,-2.2,2.2,6.4]}
export const maxFighters=4
// An ultimate is a big moment, so the meter takes a while. It stops the match for everyone, so in a crowd it fills slower still.
const fill:Record<number,number>={2:.55,3:.36,4:.27}
// The winner of a match nobody won.
export const drawn=9

// n is the place in the match, slot the seat it was picked from, which decides its colour.
export function fighter(id:string,spot:number,n=0,slot=n){
 return {id,n,slot,spot,x:spot,y:0,vx:0,vy:0,dir:-Math.sign(spot)||1,ground:true,
 foe:n?0:1,by:-1,byTime:0,prey:-1,chef:-1,stop:0,place:0,jumps:hops({id}),coyote:0,hang:0,climb:0,regrab:0,
 stride:0,run:0,landing:0,air:0,teeter:0,stocks:3,damage:0,meter:0,buff:0,stun:0,tumble:false,guard:0,
 move:'' as MoveId|'',t:0,beat:0,charge:0,connected:0,landed:0,string:0,lunge:0,linked:false,recovered:false,
 dodge:0,dodgeX:0,dodgeWait:0,airDodged:false,respawn:0,fresh:false,
 inhale:0,inhaleWait:0,ate:false,belly:0,sucked:0,eaten:0,cookie:0,bites:0,
 locked:0,lockKind:'' as ''|'speech'|'slap',storedX:0,storedY:0,bounce:0,bounceWait:0,defense:0,defenseWait:0,shotWait:0,slow:0,swam:false,chug:0,chugWait:0,pumped:0,lift:0,load:-1,carried:0,taunt:0,
 combo:0,comboTime:0,dealt:0,kos:0,falls:0,down:false,
 buf:{jump:0,hit:0,special:0,ult:0,dodge:0} as Record<Tap,number>}
}
export type Fighter=ReturnType<typeof fighter>
// hit has a bit for everyone it has already caught.
export type Ball={owner:number,kind:ShotKind|'puddle',x:number,y:number,vx:number,vy:number,life:number,age:number,spin:number,hit:number,bounced:boolean,power?:number}
// who is the fighter it happened to, other whoever caused it.
export type Event={kind:string,x:number,y:number,who:number,power?:number,angle?:number,dir?:number,dmg?:number,lethal?:boolean,move?:string,other?:number}
const sign=Math.sign,abs=Math.abs
const toward=(v:number,to:number,by:number)=>v<to?Math.min(to,v+by):Math.max(to,v-by)
export type Setup={fighters?:string[],slots?:number[],stage?:string,seed?:number}
export const safe=(p:Fighter)=>!p.stocks||!!p.eaten||!!p.guard||!!p.respawn||!!p.climb||!!p.carried||p.dodge>5&&p.dodge<=21

export class Match{
 players:Fighter[]
 time=matchTicks
 winner=-1
 outro=0
 ultimate=0
 ultLength=ultSteps.crowd
 balls:Ball[]=[]
 private ultClock=0
 // Who is casting, who it is mainly aimed at, and everyone it catches.
 actor=0
 target=1
 targets:number[]=[]
 freeze=0
 critical=0
 victim=0
 // Everything that happened during the latest tick. The view and audio consume it.
 events:Event[]=[]
 brains:ReturnType<typeof newBrain>[]
 private seed:number
 stage:Stage
 // Centre, half-width and height of every platform.
 floors:[number,number,number][]
 constructor({fighters=['sam','ip'],slots,stage='hq',seed=1}:Setup={}){
  const cast=fighters.slice(0,maxFighters)
  this.players=cast.map((id,i)=>fighter(id,spots[cast.length][i],i,slots?.[i]))
  this.brains=cast.map(newBrain)
  this.stage=stageOf(stage);this.seed=seed;this.floors=this.stage.floors.map(f=>[f.x,f.r,f.y])
 }
 get alive(){return this.players.filter(p=>p.stocks>0)}
 foes(p:Fighter){return this.players.filter(q=>q.n!==p.n&&q.stocks>0)}
 // Everyone squares up to whoever is nearest, and sticks with them unless someone else gets clearly closer.
 private aim(p:Fighter){
  let best=p.foe,low=Infinity
  for(const q of this.foes(p)){
   const far=abs(q.x-p.x)+abs(q.y-p.y)*1.2+(q.respawn?20:0)+(q.eaten?30:0)+(q.guard>8?3:0)+(abs(q.x)>this.edge+.2?3:0)-(q.n===p.foe?1.2:0)
   if(far<low){low=far;best=q.n}
  }
  p.foe=best
 }
 // In a crowd, don't spin away from someone right in front of you.
 private face(p:Fighter,q:Fighter){
  if(this.players.length>2&&this.foes(p).some(f=>!f.respawn&&(f.x-p.x)*p.dir>0&&abs(f.x-p.x)<3&&abs(f.y-p.y)<2))return p.dir
  return sign(q.x-p.x)
 }
 // Hitstop. With two fighters the whole match holds. With more, only those involved do, so one scrap never stalls another.
 private halt(ticks:number,...who:Pick<Fighter,'n'>[]){
  if(this.players.length===2)this.freeze=ticks
  else for(const {n} of who)this.players[n].stop=Math.max(this.players[n].stop,ticks)
 }
 // Half-length of the main floor, or as far as anyone can walk where it never ends. Ledges, balance and the CPU use it.
 get edge(){return this.stage.open?this.stage.blast.x-1:this.stage.floors[0].r}
 isOut(x:number,y:number,launched:boolean){
  const b=this.stage.blast
  return abs(x)>b.x&&(launched||!this.stage.open)||y<b.bottom||y>b.top&&launched
 }
 // Seeded so that a match replays identically from the same inputs.
 random(){
  this.seed=(this.seed*1664525+1013904223)>>>0
  return this.seed/4294967296
 }
 emit(kind:string,p:Fighter,more:Partial<Event>={}){
  this.events.push({kind,x:p.x,y:p.y,who:p.n,dir:p.dir,...more})
 }
 launch(p:Fighter,a:Fighter,h:Pick<Hit,'dmg'|'base'|'grow'|'angle'|'radial'>,lean=0,scale=1,face=a.dir){
  if(p.bounce||p.defense){this.emit('shield',p);return false}
  // Hit someone with his mouth full and the meal gets away.
  if(p.belly)this.spit(p)
  if(p.lift)this.putDown(p)
  p.carried=0
  // Full of milk: this one counts for more.
  if(a.pumped&&!a.bounce){scale*=pumpUp;a.pumped=0;this.emit('pumped',a,{x:p.x,y:p.y+1.3})}
  p.by=a.n;p.byTime=420
  // Sleepers take less per hit, since they can't do anything about it.
  // Long strings fade, in damage and in how long they hold.
  const fade=a.move&&a.comboTime?Math.max(.5,1-.1*Math.max(0,a.combo-2)):1
  const angry=rage(a),before=p.damage,d=Math.round(h.dmg*scale*fade*(a.buff?1.25:1)*(p.locked?.7:1)*(1+rageDamage*angry))
  p.damage=Math.min(999,p.damage+d);a.dealt+=d
  if(before<100&&p.damage>=100)this.emit('rage',p)
  const k=(h.base+h.grow*frailty(p.damage))*(1+rageLaunch*angry)*(1+(scale-1)*.55)*kit(p).weight*(p.buff?.78:1)*(a.buff?1.15:1)*(p.cookie?1.1:1)
  const steel=kit(p).armour
  if(steel&&p.move==='heavy'&&p.t<moveOf(p).hits[0].from&&k<steel){
   // Takes the damage and keeps winding up.
   this.gain(p,d*.45);this.gain(a,d*.95);this.halt(5,p,a);this.emit('hit',p,{other:a.n,y:p.y+1.3,power:4,angle:0,dmg:d,lethal:false,dir:a.dir,move:'armour'});return false
  }
  const side=h.radial?sign(p.x-a.x)||face:face
  const rad=h.angle*Math.PI/180
  if(p.locked){
   // Asleep or stunned: nothing moves until the end, then the biggest hit lands all at once.
   if(k>Math.hypot(p.storedX,p.storedY)){p.storedX=side*Math.cos(rad)*k;p.storedY=Math.abs(Math.sin(rad)*k)}
   this.gain(p,d*.45);this.gain(a,d*.95)
   a.combo=a.comboTime?a.combo+1:1;a.comboTime=60;this.halt(Math.min(9,Math.round(3+k*.2)),p,a)
   this.emit('hit',p,{other:a.n,y:p.y+(p.lockKind==='speech'?.6:1.3),power:k*.7,angle:rad,dmg:d,lethal:false,dir:side,move:a.move||'ult'})
   return true
  }
  p.vx=side*Math.cos(rad)*k+lean*k*.11
  p.vy=Math.sin(rad)*k
  if(p.vy<0&&p.ground)p.vy*=-.8
  p.stun=Math.round((7+k*1.28)*(.6+.4*fade));p.tumble=k>15
  p.dir=-side
  p.ground=false;p.move='';p.t=p.charge=p.hang=p.climb=p.dodge=p.landing=p.teeter=p.inhale=p.taunt=p.chug=0;p.regrab=12
  if(p.cookie&&eats(a)){
   // Every hit on a cookie is a bite, and bites are good for you.
   p.bites=Math.min(5,p.bites+1);p.cookie=Math.max(1,p.cookie-45);a.damage=Math.max(0,a.damage-6)
   this.emit('bite',p,{y:p.y+.8,other:a.n})
  }
  p.recovered=false;p.airDodged=false;p.jumps=Math.max(1,p.jumps)
  this.gain(p,d*.45);this.gain(a,d*.95)
  a.combo=a.comboTime?a.combo+1:1;a.comboTime=p.stun+14
  const lethal=this.leaves(p)
  this.halt(Math.min(13,Math.round(3+k*.28))+(lethal?5:0),p,a)
  // The hit that ends the match stops everything.
  if(lethal&&p.stocks===1&&this.alive.length===2){this.freeze=this.critical=38;this.victim=p.n}
  this.emit('hit',p,{other:a.n,y:p.y+1.3,power:k,angle:Math.atan2(p.vy,p.vx),dmg:d,lethal,dir:side,move:a.move||'ult'})
  return true
 }
 // No refilling while your own ultimate is still paying out.
 private gain(p:Fighter,by:number){
  if(!p.buff&&!p.bounce&&!(kit(p).ult==='speech'&&this.players.some(q=>q!==p&&q.lockKind==='speech')))p.meter=Math.min(100,p.meter+by*fill[this.players.length])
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
 tick(given:Input[]){
  const inputs=this.players.map((_,i)=>given[i]??{x:0})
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
  const order=this.time&1?this.alive:this.alive.reverse()
  for(const p of order)this.aim(p)
  for(const p of order)if(!p.stop&&this.tryUltimate(p,inputs[p.n]))return
  for(const p of order)if(p.stop)p.stop--;else this.move(p,inputs[p.n])
  for(const p of order)p.sucked=0
  for(const p of order)if(!p.stop)this.suck(p)
  // Collect every connecting hit first, then apply, so same-tick trades hurt both sides.
  const landed:[Fighter,Fighter,Hit,number][]=[],grabs:[Fighter,Fighter][]=[]
  for(const p of this.alive){
   if(!p.move||p.move==='throw'||p.stop)continue
   const size=p.buff?1.2:1
   for(const q of this.foes(p))moveOf(p).hits.forEach((h,n)=>{
    // Each part of a move can catch each rival once.
    const mark=1<<n+6*q.n
    if(safe(q)||p.t<h.from||p.t>h.to||p.connected&mark)return
    const dx=abs(p.x+h.x*p.dir*size-q.x),dy=abs(p.y+h.y*size-q.y-(q.hang?-.4:1.2))
    if(dx<h.w*size+.42&&dy<h.h*size+.95){
     p.connected|=mark
     // A firewall or a bouncing Owen shrugs it off and shoves you back.
     if(q.defense||q.bounce){p.vx=-p.dir*7;this.gain(q,5);this.emit('shield',q);this.halt(4,p,q);return}
     p.landed=p.t;p.string|=bit(p.move as MoveId)
     if(kit(p).grab&&p.move==='dash'&&!q.locked&&!q.cookie&&!q.respawn){grabs.push([p,q]);return}
     landed.push([q,p,h,1+p.charge/90])}
   })
  }
  const lean=this.players.map((_,i)=>inputs[i].x),was=landed.map(([,a])=>a.move)
  landed.forEach(([q,p,h,scale],n)=>{p.move=was[n];this.launch(q,p,h,lean[q.n],scale)})
  for(const [p,q] of grabs)if(!p.stun&&!p.carried&&!p.lift&&!q.carried&&!q.stun)this.pickUp(p,q);else if(!p.stun&&!p.carried&&!p.lift)this.launch(q,p,moveOf(p).hits[0],0)
  // Whoever got hit loses their own swing, even in a trade.
  for(const [q] of landed)if(q.stun||q.locked)q.move=''
  this.fly()
  this.knockouts()
  if(this.winner<0&&--this.time===0){
   const rank=this.alive.sort((a,b)=>b.stocks-a.stocks||a.damage-b.damage),level=(a:Fighter,b:Fighter)=>a.stocks===b.stocks&&a.damage===b.damage
   rank.forEach((p,i)=>{p.place=1+rank.findIndex(q=>level(p,q));if(i===1)this.winner=level(rank[0],p)?drawn:rank[0].n})
  }
 }
 private knockouts(){
  const {blast,ground}=this.stage
  for(const p of this.alive){
   if(!p.down&&p.y<ground){p.down=true;this.emit(this.stage.water?'splash':'crash',p)}
   if(p.y>ground+.5)p.down=false
   if(p.eaten||p.carried||!this.isOut(p.x,p.y,p.stun>0))continue
   if(p.lift)this.putDown(p)
   // The KO goes to whoever touched him last. In a duel there is only one suspect.
   const q=this.players.length===2?this.players[1-p.n]:p.byTime?this.players[p.by]:undefined,stocks=p.stocks-1
   this.emit('ko',p,{x:Math.max(-blast.x,Math.min(blast.x,p.x)),y:Math.max(blast.bottom,Math.min(blast.top,p.y)),other:q?.n})
   if(q)q.kos++
   this.freeze=this.players.length===2?12:6
   Object.assign(p,fighter(p.id,p.spot,p.n,p.slot),{stocks,x:p.spot*.75,y:this.stage.respawn,ground:false,respawn:stocks?170:0,meter:p.meter,
    falls:p.falls+1,kos:p.kos,dealt:p.dealt,foe:p.foe})
   if(!stocks){p.place=this.alive.length+1;if(this.alive.length>1)this.emit('out',p)}
  }
  const left=this.alive
  if(left.length>1)return
  this.winner=left.length?left[0].n:drawn
  if(left.length)left[0].place=1
 }
 // Who an ultimate would catch right now, nearest first, and which way it would go. It goes the way you hold, or the way
 // you face, or behind you when that is the only side with anyone on it.
 inReach(p:Fighter,x=0):[number,Fighter[]]{
  const ult=kit(p).ult,area=reach[ult]
  if(!area)return [p.dir,[]]
  const open=this.foes(p).filter(q=>!q.respawn&&!q.eaten&&(ult==='speech'&&!q.carried||!q.guard&&!q.carried&&!q.defense&&!q.bounce&&!q.locked)&&abs(q.x-p.x)<=area.x&&abs(q.y-p.y)<=area.y)
   .sort((a,b)=>abs(a.x-p.x)-abs(b.x-p.x))
  if(!area.ahead)return [sign((open[0]?.x??p.x)-p.x)||p.dir,open]
  for(const dir of x?[sign(x)]:[p.dir,-p.dir]){const ahead=open.filter(q=>(q.x-p.x)*dir>-.5);if(ahead.length)return [dir,ahead]}
  return [p.dir,[]]
 }
 private tryUltimate(p:Fighter,k:Input){
  // While the cookie power lasts, the same button inhales instead.
  if(k.ult&&(p.buff?p.ate||p.inhaleWait:p.meter<100))this.emit('deny',p)
  if(!p.buf.ult||p.meter<100||p.carried||p.lift||p.stun||p.hang||p.climb||p.buff||p.move||p.dodge||p.respawn||p.cookie||p.eaten||p.locked||p.bounce||p.defense)return false
  const ult=kit(p).ult,[dir,caught]=this.inReach(p,k.x),area=reach[ult]
  // Out of range: nothing is spent, and the reach flashes up so the next try lands.
  if(area&&!caught.length){if(k.ult)this.emit('deny',p,{move:'reach'});return false}
  const q=caught[0]??this.players[p.foe]
  p.buf.ult=0;p.dir=area?dir:sign(q.x-p.x)||p.dir;p.meter=0;p.vx=0
  // A speech bores everyone who can hear it, a stampede flattens everyone in its lane, and Ricky isn't picky. The rest pick one.
  this.targets=(ult==='speech'||ult==='crowd'||ult==='rage'?caught:[q]).map(o=>o.n)
  this.actor=p.n;this.target=q.n;this.ultimate=this.ultLength=ultSteps[ult];this.ultClock=0;for(const o of this.players)o.taunt=0;p.x=Math.max(-this.stage.blast.x+3,Math.min(this.stage.blast.x-3,p.x))
  this.emit('ult',p)
  return true
 }
 private runUltimate(){
  const a=this.players[this.actor],q=this.players[this.target],caught=this.targets.map(n=>this.players[n])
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
   if(!this.ultimate)for(const o of this.foes(a))if(!safe(o)&&abs(o.x-a.x)<4.6&&abs(o.y-a.y)<3.4)
    this.launch(o,{...a,buff:0,meter:0},{dmg:8,base:13,grow:3,angle:48,radial:true})
   return
  }
  const ult=kit(a).ult,u=(t-cutIn)/(this.ultLength-cutIn)
  if(ult==='speech'){
   if(!this.ultimate)for(const o of caught)this.lock(o,speechTicks,'speech')
   return
  }
  if(ult==='bounce'){
   if(t===cutIn+Math.round(.76*(this.ultLength-cutIn)))this.emit('overload',a)
   if(!this.ultimate){
    // Shrugging everything off is worth far more with three people swinging at you.
    a.bounce=this.players.length>2?Math.round(bounceTicks*.5):bounceTicks;a.bounceWait=0;a.y=Math.max(.5,Math.min(4,a.y));a.x=Math.max(1-this.edge,Math.min(this.edge-1,a.x))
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
  if(ult==='rage'){
   if(t===snapAt)this.emit('snap',a)
   const n=blowsAt.indexOf(t)
   // Everyone takes every punch. He is only in front of one of them at a time.
   if(n>=0)for(const o of caught){o.damage=Math.min(999,o.damage+3);a.dealt+=3;a.combo=a.comboTime?a.combo+1:1;a.comboTime=60;this.emit('pummel',o,{y:o.y+1+this.random()*.8,dmg:3,power:n,dir:n%2?-1:1,other:a.n})}
   if(!this.ultimate){this.emit('quake',a);for(const o of caught)this.launch(o,{...a,buff:0},{dmg:12,base:12.5,grow:10,angle:46,radial:true});a.dealt+=12*caught.length;a.meter=0}
   return
  }
  if(ult==='bed'){
   if(t===cutIn+Math.round(.42*(this.ultLength-cutIn)))this.emit('slap',a)
   if(!this.ultimate){this.launch(q,{...a,x:q.x-a.dir},{dmg:14,base:0,grow:0,angle:60});a.dealt+=14;a.meter=0;q.stun=0;q.tumble=false;this.lock(q,slapTicks,'slap');this.emit('slap',q)}
   return
  }
  // The crowd tramples the target six times, then launches.
  if(t>=106&&t<=136&&(t-106)%6===0){
   for(const o of caught){
    o.damage+=3;a.dealt+=3;a.combo=a.comboTime?a.combo+1:1;a.comboTime=60
    this.emit('trample',o,{y:o.y+1+this.random(),dmg:3,dir:a.dir,other:a.n})
   }
  }
  if(!this.ultimate){for(const o of caught)this.launch(o,a,{dmg:16,base:13,grow:11,angle:40});a.meter=0}
 }
 private lock(p:Fighter,ticks:number,kind:'speech'|'slap'){
  if(p.belly)this.spit(p)
  if(p.lift)this.putDown(p)
  p.carried=0
  p.locked=ticks;p.lockKind=kind;p.move='';p.storedX=p.storedY=0
  p.t=p.charge=p.stun=p.hang=p.climb=p.dodge=p.taunt=p.inhale=p.chug=p.teeter=p.vx=p.vy=0;p.tumble=false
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
   if(p.ground){p.vy=0;p.jumps=hops(p)}
  }
  if(p.locked)return
  p.lockKind=''
  const k2=Math.hypot(p.storedX,p.storedY)
  if(!k2){p.guard=14;return}
  p.vx=p.storedX;p.vy=p.storedY;p.storedX=p.storedY=0;p.dir=-sign(p.vx)||p.dir
  p.stun=Math.round(7+k2*1.28);p.tumble=k2>15;p.ground=false;p.jumps=1;p.recovered=false;p.airDodged=false;p.regrab=12
  this.halt(6,p);this.emit('hit',p,{other:p.by<0?undefined:p.by,y:p.y+1.2,power:k2,angle:Math.atan2(p.vy,p.vx),dmg:0,lethal:this.leaves(p),dir:sign(p.vx),move:'wake'})
 }
 // Owen ricochets around the log until the pump wears off.
 private ricochet(p:Fighter,k:Input){
  p.bounce--;if(p.bounceWait)p.bounceWait--
  const wall=this.edge-.7
  p.vx+=k.x*.22;p.x+=p.vx/60;p.y+=p.vy/60;p.vy-=21/60;p.ground=false
  if(abs(p.x)>wall){p.x=sign(p.x)*wall;p.vx=-sign(p.x)*(9+this.random()*6);this.emit('boing',p)}
  if(p.y<.35||p.y>6.4){
   const floor=p.y<.35
   p.y=floor?.35:6.4;p.vy=floor?11+this.random()*5:-5;p.vx=sign(p.vx||1)*(8+this.random()*6);this.emit('boing',p)
  }
  if(!p.bounceWait&&this.foes(p).filter(q=>!safe(q)&&abs(p.x-q.x)<1.75&&abs(p.y-q.y)<1.9&&this.launch(q,p,{dmg:9,base:9,grow:7.5,angle:48,radial:true})).length){
   p.bounceWait=46;p.vx*=-1;p.vy=Math.max(9,abs(p.vy))
  }
  p.dir=sign(p.vx)||p.dir
  if(!p.bounce){p.vx*=.3;p.vy=Math.min(p.vy,4);p.jumps=1;p.recovered=false;p.guard=20}
 }
 // Everything in flight: neutral specials, and the puddles they leave.
 private fly(){
  const spill:Ball[]=[]
  this.balls=this.balls.filter(b=>{
   const a=this.players[b.owner];b.life--;b.age++;b.spin+=.5
   if(b.kind==='puddle'){for(const q of this.foes(a))if(q.ground&&!safe(q)&&abs(q.x-b.x)<1.15&&abs(q.y-b.y)<.3)q.slow=Math.max(q.slow,14);return b.life>0}
   const shot=this.shotOf(b.kind),r=shot.r
   if(b.kind==='ring'&&b.age>20){
    // Turns round, picks everyone up again on the way home, and is ready to go the moment he catches it.
    if(b.age===21)b.hit=0
    b.vx=toward(b.vx,(sign(a.x-b.x)||1)*17,1.5);b.y+=(a.y+1.5-b.y)*.09
    if(b.age>30&&a.stocks&&abs(a.x-b.x)<.7&&abs(a.y+1.4-b.y)<1.3){a.shotWait=Math.min(a.shotWait,4);this.emit('catch',a);return false}
   }
   if(b.kind==='bass'&&!a.stun){b.x=a.x;b.y=a.y+shot.y}
   const old=b.y;b.vy-=shot.fall/60;b.x+=b.vx/60;b.y+=b.vy/60
   const foot=b.kind==='wave'?.75:.3
   if(shot.fall&&b.vy<=0)for(const [x,w,y] of this.floors)if(abs(b.x-x)<=w&&old-foot>=y-.01&&b.y-foot<=y){
    if(b.kind==='wave'){b.y=y+foot;b.vy=0;break}
    if(b.kind==='dumbbell'&&!b.bounced){b.bounced=true;b.hit=0;b.y=y+foot;b.vy=5.4;b.vx*=.62;this.emit('clank',a,{x:b.x,y,power:1});break}
    if(b.kind==='milk'){spill.push({...b,kind:'puddle',y,vx:0,vy:0,life:210});this.emit('splat',a,{x:b.x,y})}
    else if(b.kind==='dumbbell')this.emit('clank',a,{x:b.x,y,power:0})
    return false
   }
   for(const q of this.foes(a)){
    if(b.hit&1<<q.n||safe(q)||abs(q.x-b.x)>=.42+r[0]||abs(q.y+1.25-b.y)>=.95+r[1])continue
    b.hit|=1<<q.n
    // A firewall sends it straight back.
    if(q.defense&&b.kind!=='bass'){b.owner=q.n;b.hit=0;b.vx*=-1.15;b.vy=Math.max(b.vy,shot.fall?4:0);b.life=Math.max(b.life,30);b.age=0;this.emit('shield',q);return true}
    const face=b.kind==='bass'?sign(q.x-a.x)||1:sign(b.vx)||a.dir
    if(this.launch(q,a,kit(this.throwerOf(b.kind)).moves.throw.hits[0],0,b.power??1,face)&&shot.slow)q.slow=shot.slow
    if(b.kind==='milk')this.emit('splat',q,{x:b.x,y:b.y,power:1})
    if(!shot.through)return false
   }
   return b.life>0
  }).concat(spill)
 }
 // A reflected shot still behaves like the fighter's who threw it.
 private throwerOf(kind:ShotKind){return roster.find(c=>c.shot.kind===kind)!}
 private shotOf(kind:ShotKind){return this.throwerOf(kind).shot}
 private suck(p:Fighter){
  if(!p.inhale||p.eaten||p.inhale>inhaleTicks-10)return
  // Everyone in front feels the pull. The first to reach his mouth is dinner.
  for(const q of this.foes(p)){
  if(safe(q)||q.hang||q.climb||q.respawn||q.defense||q.bounce)continue
  const gap=(q.x-p.x)*p.dir,dy=q.y-p.y
  if(gap<-.5||gap>6||abs(dy)>2.7)continue
  // Weak at the end of its reach, so running, dodging or grabbing the ledge gets you out.
  const pull=1-Math.max(0,gap)/6
  q.sucked=pull;q.x-=p.dir*(2.2+7*pull)/60
  if(pull>.45){q.ground=false;q.vy=Math.max(q.vy*.8,-1);q.y+=(p.y+.25-q.y)*.1}
  if(gap>1.05||abs(dy)>1.5)continue
  // Two hungry IPs: whoever is swallowed first drops his own meal and stops inhaling.
  if(q.belly)this.spit(q)
  p.inhale=q.inhale=0;p.ate=true;p.belly=q.eaten=chewTicks;p.prey=q.n;q.chef=p.n;p.vx=0
  q.locked=0;q.lockKind='';q.storedX=q.storedY=0;q.move='';q.t=q.charge=q.stun=q.dodge=q.sucked=q.vx=q.vy=0;q.tumble=false
  this.halt(9,p,q);this.emit('gulp',p,{other:q.n})
  return
  }
 }
 // Tank's side special. He has hold of someone: up they go, one rep, and away.
 private pickUp(p:Fighter,q:Fighter){
  if(q.belly)this.spit(q)
  if(q.lift)this.putDown(q)
  p.lift=liftTicks;p.load=q.n;p.t=23;p.vx=0;q.carried=liftTicks+4;q.damage=Math.min(999,q.damage+3);p.dealt+=3
  q.move='';q.t=q.charge=q.stun=q.dodge=q.hang=q.climb=q.taunt=q.chug=q.inhale=q.teeter=q.vx=q.vy=0;q.tumble=false;q.ground=false;q.by=p.n;q.byTime=420
  this.halt(6,p,q);this.emit('grabbed',p,{other:q.n,dmg:3})
 }
 private putDown(p:Fighter){
  const q=this.players[p.load];p.lift=0;p.load=-1;p.move=''
  if(!q?.carried)return
  q.carried=0;q.ground=false;q.vy=4;q.vx=-p.dir*2;q.jumps=Math.max(1,q.jumps);q.recovered=false;q.guard=12
 }
 private press(p:Fighter,k:Input){
  const q=this.players[p.load],t=liftTicks- --p.lift,up=Math.min(1,t/11),dip=t>repAt&&t<repAt+16?Math.sin((t-repAt)/16*Math.PI)*.55:0
  p.vx*=.7;p.vy=Math.max(p.vy,-2.4)
  if(k.x)p.dir=sign(k.x)
  Object.assign(q,{x:p.x,y:p.y+.3+1.75*up-dip,dir:p.dir,vx:0,vy:0})
  if(t===repAt+15)this.emit('rep',p)
  if(p.lift)return
  const h=moveOf(p).hits[0];p.load=-1;q.carried=0;q.x=p.x+p.dir*.5
  // Thrown straight ahead, whichever side of him they were on.
  this.launch(q,p,{...h,radial:false},0);p.landed=p.t
 }
 // Let the meal go early, whole and a little shaken.
 private spit(p:Fighter){
  const q=this.players[p.prey];p.belly=0;p.prey=-1
  if(!q?.eaten)return
  Object.assign(q,{x:p.x+p.dir,y:p.y+.7,vx:p.dir*6,vy:10,eaten:0,ground:false,jumps:1,guard:30,dir:-p.dir,regrab:20,recovered:false})
  this.emit('spat',q,{other:p.n})
 }
 private digest(p:Fighter,k:Input){
  const q=this.players[p.prey]
  // Floats while his mouth is full, so eating someone over the edge isn't a double KO.
  p.belly--;p.vx=toward(p.vx,k.x*2.4,.5);p.x+=p.vx/60
  p.vy=Math.max(-1.2,p.vy-26/60);const old=p.y;p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of this.floors)if(abs(p.x-x)<=r&&old>=y&&p.y<=y){p.y=y;p.vy=0;p.ground=true;p.jumps=hops(p);p.recovered=false}
  q.x=p.x;q.y=p.y+.4;q.eaten=p.belly
  if(p.belly===90||p.belly===58||p.belly===26){
   q.damage=Math.min(999,q.damage+3);p.dealt+=3;this.emit('chew',p,{dmg:3,other:q.n})
  }
  if(p.belly)return
  p.prey=-1
  Object.assign(q,{x:p.x+p.dir,y:p.y+.7,vx:p.dir*8,vy:9,ground:false,jumps:1,cookie:cookieTicks,bites:0,guard:26,dir:-p.dir,regrab:20,recovered:true})
  this.emit('cookie',q,{other:p.n})
 }
 private wobble(p:Fighter,k:Input){
  const q=this.players[p.chef]??this.players[p.foe]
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
  p.move=id;p.t=p.charge=p.connected=p.landed=p.lunge=0;p.beat=Math.max(0,1-kit(p).haste);p.guard=0;p.teeter=0
  // Straight out of another hit, a side attack skips the wind-up. No charging it, but no gap either.
  if(p.linked&&id==='heavy')p.t=moveOf(p).hits[0].from-6
  p.linked=false
  this.emit('swing',p,{move:id})
 }
 // The special button, by direction: nothing held is the fighter's own shot, sideways is the dash, up is the recovery and
 // down is whatever he has there. Mid-air it only throws when he is safely over the stage, so a panicked press still saves him.
 private special(p:Fighter,k:Input):MoveId|'down'{
  const own=kit(p)
  if(p.ground)return p.linked?'dash':k.down&&(own.firewall||own.chug)?'down':k.x?'dash':'throw'
  const lost=p.linked||k.up||!!k.x||abs(p.x)>this.edge||p.y<-.1
  if(!lost&&k.down&&own.chug)return 'down'
  return !lost?'throw':p.recovered?'dash':'up'
 }
 private choose(p:Fighter,k:Input,q:Fighter){
  if(p.buf.special){
   p.buf.special=0
   const id=this.special(p,k)
   if(id==='down'){
    if(kit(p).firewall){if(!p.defenseWait){p.defense=firewallTicks;p.guard=0;this.emit('firewall',p);return}}
    else if(!p.chugWait){p.chug=chugTicks;p.guard=0;this.emit('chug',p);return}
    this.emit('deny',p);return
   }
   if(id==='throw'){
    // One at a time, and a ring has to come home first.
    if(p.shotWait||this.balls.some(b=>b.owner===p.n&&b.kind==='ring')){this.emit('deny',p);return}
    p.dir=this.face(p,q)||p.dir
   }
   if(id==='up'){p.recovered=true;if(k.x)p.dir=sign(k.x)}
   this.start(p,id);return
  }
  if(!p.buf.hit)return
  p.buf.hit=0
  if(!p.ground){this.start(p,k.down?'dair':k.up?'uair':'nair');return}
  if(k.down)this.start(p,'low')
  else if(abs(k.x)>.6)this.start(p,'heavy')
  else{p.dir=this.face(p,q)||p.dir;this.start(p,'jab1')}
 }
 // What this fighter may cut the current move short into, now that it has landed.
 private can(p:Fighter,next:MoveId|'jump'){
  return !!links[p.move as MoveId]?.includes(next)&&(next==='jump'?p.jumps>0:!(p.string&bit(next)))
 }
 private link(p:Fighter,k:Input){
  if(!p.landed||p.t<p.landed+linkAfter||p.stop)return false
  const want:MoveId|'jump'|''=p.buf.jump?'jump':p.buf.special?p.ground?k.down&&(kit(p).firewall||kit(p).chug)?'':'dash':p.recovered?'':'up'
   :p.buf.hit?p.ground?k.down?'low':abs(k.x)>.6?'heavy':'':k.down?'dair':k.up?'uair':'nair':''
  if(!want||!this.can(p,want))return false
  // act picks the press up from here, exactly as if he had been standing idle.
  p.move='';p.t=p.charge=0;p.linked=true;this.emit('link',p);return true
 }
 // Moves play at each fighter's own pace, but never skip the tick a hit begins on.
 private play(p:Fighter,k:Input){
  p.beat+=kit(p).haste
  while(p.move&&p.beat>=1){
   p.beat--
   if(this.link(p,k))return
   const at=p.t;this.advance(p,k)
   if(p.move&&p.t!==at&&moveOf(p).hits.some(h=>h.from===p.t))return
  }
 }
 private advance(p:Fighter,k:Input){
  if(!p.move)return
  const m=moveOf(p)
  // Holding attack on a heavy winds it up for more damage.
  if(m.charge===p.t&&(p.move==='throw'?k.holdSpecial:k.hold)&&p.charge<54){
   p.charge++
   if(p.charge===54)this.emit('charged',p)
   return
  }
  p.t++
  // Attacks step into the target rather than sliding there.
  if(p.ground&&p.move!=='throw'&&p.move!=='dash'&&p.t===m.hits[0].from-1)p.lunge=p.dir*(p.move==='heavy'?6.5:p.move==='low'?3:3.4)
  if(p.move==='up'&&p.t===3){p.vy=kit(p).rise;p.ground=false;this.emit('rise',p);if(kit(p).geyser)this.spill(p)}
  if(p.move==='up'&&kit(p).geyser&&p.t>3&&p.t<=17)p.vy=kit(p).geyser!
  if(p.move==='dair'&&p.t===kit(p).spike)p.vy=Math.min(p.vy,-13)
  if(p.move==='heavy'&&p.t===m.hits[0].from-1)this.emit('release',p,{power:p.charge})
  const shot=kit(p).shot,since=p.t-m.hits[0].from
  if(p.move==='throw'&&since>=0&&since%(shot.every??1)===0&&since/(shot.every??1)<(shot.many??1)){
   const wound=p.charge/54
   this.balls.push({owner:p.n,kind:shot.kind,power:1+wound*.6,x:p.x+p.dir*shot.x,y:p.y+shot.y,vx:p.dir*shot.vx*(1+wound*.75),vy:shot.vy*(1+wound*.12),life:shot.life,age:0,spin:0,hit:0,bounced:false})
   p.shotWait=shot.wait;this.emit('throw',p,{move:shot.kind})
  }
  if(m.next&&p.buf.hit&&p.t>=m.cancel!){
   // Mashing carries the string on, whatever is held, unless it has a better place to go.
   p.buf.hit=0;this.start(p,m.next);return
  }
  if(p.t>=m.len){p.move='';p.t=p.charge=0}
 }
 // Whatever floor is close below gets a puddle.
 private spill(p:Fighter){
  const y=Math.max(...this.floors.filter(([x,r,y])=>abs(p.x-x)<=r&&p.y>=y-.01&&p.y-y<3.5).map(f=>f[2]))
  if(y>-99)this.balls.push({owner:p.n,kind:'puddle',x:p.x,y,vx:0,vy:0,life:170,age:0,spin:0,hit:0,bounced:false})
 }
 private waitToRespawn(p:Fighter,k:Input){
  p.respawn--;p.vx=p.vy=0;p.ground=false
  // A key still held from before the fall doesn't count as wanting to drop.
  if(!k.x&&!k.down)p.fresh=true
  const act=p.fresh&&(k.x||k.down)||tapKeys.some(key=>key!=='ult'&&k[key])
  if(p.respawn<125&&act)p.respawn=0
  if(!p.respawn){p.guard=100;p.jumps=hops(p);this.emit('drop',p)}
 }
 move(p:Fighter,k:Input,q=this.players[p.foe]){
  if(p.landing)p.landing--
  for(const key of ['guard','regrab','byTime','buff','comboTime','dodgeWait','defenseWait','shotWait','slow','chugWait','pumped','taunt'] as const)if(p[key])p[key]--
  for(const key of tapKeys)if(p.buf[key])p.buf[key]--
  if(!p.comboTime)p.combo=p.string=0
  if(p.inhaleWait)p.inhaleWait--
  if(p.eaten)return
  // In somebody's hands. He moves you, and the count is only there in case he can't.
  if(p.carried){if(!this.players.some(o=>o.lift&&o.load===p.n)&&--p.carried<=0)p.carried=0;return}
  if(p.locked){this.slumber(p,k);return}
  if(p.bounce){this.ricochet(p,k);return}
  if(p.respawn){this.waitToRespawn(p,k);return}
  if(p.belly){this.digest(p,k);return}
  if(p.cookie)this.wobble(p,k)
  if(p.climb){
   const f=1-(--p.climb)/12,side=sign(p.x)
   p.y=-1.6+1.6*Math.min(1,f*1.5);p.x=side*(this.edge+.34-.7*Math.max(0,f*2-1))
   if(!p.climb){p.y=0;p.ground=true;p.jumps=hops(p);p.guard=6}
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
  }else if(p.chug){
   // Wide open until the last drop.
   p.vx*=.6
   if(!--p.chug){p.chugWait=chugWait;p.pumped=pumpTicks;p.damage=Math.max(0,p.damage-chugHeal);this.emit('gulped',p,{dmg:chugHeal})}
  }else if(p.lift){
   this.press(p,k)
  }else if(p.inhale){
   p.inhale--;p.vx=toward(p.vx,k.x*1.6,.8);if(!p.ground)p.vy=Math.max(p.vy,-2)
   if(!p.inhale)p.inhaleWait=100
  }else{
   this.play(p,k)
   if(!p.move)this.act(p,k,q)
   this.steer(p,k)
  }
  // Where the floor never ends, walking stops at the side of the screen. Only a launch goes further.
  if(this.stage.open&&!p.stun&&abs(p.x)>this.edge){p.x=toward(p.x,sign(p.x)*this.edge,.25);p.vx=0}
  const old=p.y,fast=k.down&&p.vy<=0&&!p.stun&&p.move!=='up'
  p.x+=p.vx/60;p.vy-=((p.stun?26:kit(p).gravity)+(fast?20:0))/60
  if(p.dodge&&!wasGround)p.vy*=.9
  // A lake holds you up for a while: you sink slowly, and get one more stroke to swim for it.
  if(this.stage.water&&p.y<this.stage.ground){
   p.vy=Math.max(p.vy*(p.stun?.94:.97)+(p.stun?14:kit(p).gravity*.62)/60,-2.9);p.vx*=.985
   if(!p.swam&&!p.stun){p.swam=true;p.jumps=Math.max(1,p.jumps);p.recovered=false}
  }
  p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of this.floors){
   if(abs(p.x-x)<=r&&old>=y&&p.y<=y&&!(y&&k.down&&!p.move&&!p.stun)){this.land(p,y,wasGround);break}
  }
  if(p.ground)p.coyote=6
  else{
   if(p.coyote)p.coyote--
   if(!p.coyote)p.jumps=Math.min(hops(p)-1,p.jumps)
  }
  p.air=p.ground?0:p.air+1
  const running=p.ground&&!p.move&&!p.stun&&!p.dodge&&!p.teeter&&abs(p.vx)>1
  p.run=Math.max(0,Math.min(1,p.run+(running?.24:-.23)))
  if(running){
   const before=Math.floor(p.stride/Math.PI)
   p.stride+=abs(p.vx)/60*kit(p).stride
   if(Math.floor(p.stride/Math.PI)!==before)this.emit('step',p)
  }
  // The ledge reaches a little way under the stage too, for anyone who held toward it a moment too long.
  if(!this.stage.open&&!p.stun&&!p.dodge&&!p.regrab&&!k.down&&p.vy<0&&p.y<-.1&&p.y>-2.6&&abs(p.x)<this.edge+.95&&abs(p.x)>this.edge-1.6&&(!p.move||p.move==='up')){
   p.hang=1;p.vx=p.vy=0;p.move='';p.t=0;p.y=-1.6;p.dir=-sign(p.x);p.x=-p.dir*(this.edge+.34);p.guard=36
   p.jumps=hops(p);p.airDodged=false;p.swam=false;this.emit('grab',p)
  }
 }
 private act(p:Fighter,k:Input,q:Fighter){
  if(k.x||k.down||p.buf.hit||p.buf.jump||p.buf.special||p.buf.dodge)p.taunt=0
  else if(k.taunt&&p.ground&&!p.taunt){p.taunt=58;this.emit('taunt',p)}
  p.dir=sign(k.x)||(p.ground?this.face(p,q):0)||p.dir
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
   if(k.x)p.vx=k.x*Math.max(kit(p).air,Math.min(kit(p).speed,abs(p.vx)))
   this.emit(ground?'jump':'double',p)
  }
  if(!p.cookie)this.choose(p,k,q)
  if(!p.move&&k.down&&p.ground&&p.y>0){p.y-=.12;p.ground=false;p.coyote=0;p.jumps=1}
 }
 private steer(p:Fighter,k:Input){
  const {speed,air,grip}=kit(p),top=(p.cookie?4.2:p.ground?speed:air)*(p.buff?1.4:1)*(p.slow?.45:1)
  if(p.move==='dash'){
   if(p.t<6)p.vx*=.8
   else if(p.t<=22)p.vx=p.dir*kit(p).dash*(p.slow?.6:1)
   else p.vx*=.86
   return
  }
  if(p.ground){
   if(p.move){
    p.vx*=.8
    if(p.lunge){p.vx=p.lunge;p.lunge=0}
   }else{
    p.vx=toward(p.vx,k.x*top,k.x?grip:grip*.6+.65)
    // Catch your balance for a moment before running off the main log.
    if(k.x&&!this.stage.open&&p.y===0&&abs(p.x)>this.edge-.25&&sign(p.x)===sign(k.x)&&p.teeter<16){p.teeter++;p.vx=0;p.x=sign(p.x)*(this.edge-.2)}
    else if(!k.x||sign(p.x)!==sign(k.x))p.teeter=0
   }
   return
  }
  p.teeter=0
  const goal=k.x*top
  if(k.x&&(abs(p.vx)<top||sign(p.vx)!==sign(k.x)))p.vx=toward(p.vx,goal,.28+.18*grip)
  else p.vx*=k.x?.99:.965
 }
 private land(p:Fighter,y:number,wasGround:boolean){
  if(p.stun&&p.tumble&&p.vy<-7){
   // Bounce once, losing speed, so a hard launch reads as a hard launch.
   p.y=y;p.vy*=-.45;p.vx*=.7;p.tumble=false;this.emit('bounce',p);return
  }
  const speed=p.vy
  p.y=y;p.vy=0;p.ground=true;p.jumps=hops(p);p.recovered=false;p.airDodged=false;p.swam=false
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
