export type FighterId = 'sam' | 'ip' | 'nathan' | 'owen' | 'jovin' | 'ethan'
export type Input = {
 x: number
 down?: boolean
 jump?: boolean
 hit?: boolean
 special?: boolean
 ult?: boolean
 taunt?: boolean
}
export type Move = '' | 'hit' | 'heavy' | 'dash' | 'up'
type LockKind = '' | 'speech' | 'slap'
export const ultimateTicks = 108
export const cookieTicks = 1200
export const bounceTicks = 480
export const speechTicks = 240
export const slapTicks = 180
export const platforms = [[0, 7, 0], [-5, 1.5, 3.15], [5, 1.5, 3.15]]

type FighterInfo = {
 name: string
 title: string
 ultimate: string
 color: string
 height: number
 walk: number
 dash: number
 damage: number
 range: number
 weight: number
 jump: number
 recovery: number
 stride: number
 cinematic: number
}
export const roster: Record<FighterId, FighterInfo> = {
 sam: {name:'Sam', title:'The Heartbreaker', ultimate:'Sorry, I’m Busy', color:'#fbc05c',
  height:2.85, walk:6.2, dash:9, damage:10, range:2.05, weight:1, jump:13.4, recovery:14, stride:2.8, cinematic:ultimateTicks},
 ip: {name:'IP', title:'The Human Torpedo', ultimate:'Cookie Monster', color:'#24c9ec',
  height:2.46, walk:4.4, dash:11, damage:13, range:1.52, weight:.9, jump:13.4, recovery:14, stride:3.45, cinematic:ultimateTicks},
 nathan: {name:'Nathan', title:'The Frat Engineer', ultimate:'Valedictorian Speech', color:'#91adff',
  height:2.62, walk:6.1, dash:10, damage:10, range:1.62, weight:1, jump:13.4, recovery:16, stride:3.1, cinematic:168},
 owen: {name:'Owen', title:'The Gym Nurse', ultimate:'Glute Overload', color:'#2ee0ba',
  height:2.73, walk:5.3, dash:9.8, damage:14, range:1.88, weight:.86, jump:13.4, recovery:14, stride:2.9, cinematic:150},
 jovin: {name:'Jovin', title:'The Cheesehead', ultimate:'Male Best Friend', color:'#e9d339',
  height:2.62, walk:7.3, dash:12.3, damage:10, range:1.6, weight:1.09, jump:14.25, recovery:15, stride:3.35, cinematic:168},
 ethan: {name:'Ethan', title:'The Lifeguard', ultimate:'7 Hours in Bed', color:'#e69afb',
  height:2.57, walk:5.9, dash:10.5, damage:11, range:1.95, weight:.96, jump:13.6, recovery:15, stride:3.15, cinematic:192}
}
export const fighterIds = Object.keys(roster) as FighterId[]

export function fighter(id: FighterId, side: number) {
 return {id, side, x:side*2.55, y:0, vx:0, vy:0, dir:-side, ground:true, jumps:2,
  hang:0, regrab:0, stride:0, run:0, landing:0, air:0, stocks:3, damage:0,
  meter:0, buff:0, stun:0, guard:0, attack:0, move:'' as Move, connected:false,
  recovered:false, locked:0, lockKind:'' as LockKind, deferredX:0, deferredY:0,
  bounce:0, bounceCooldown:0, defense:0, defenseCooldown:0, taunt:0}
}
export type Fighter = ReturnType<typeof fighter>
type Effect = {x:number, y:number, t:number, kind:string}
export type Football = {owner:number, x:number, y:number, vx:number, life:number}
const sign = Math.sign, abs = Math.abs
const clamp = (v:number, min:number, max:number) => Math.max(min, Math.min(max,v))

export function attackDuration(move: Move) {
 return move==='dash'?32:move==='up'?20:move==='heavy'?28:21
}
export function attackActive(p: Fighter) {
 const end = p.move==='dash'?24:p.move==='heavy'?17:16
 return p.attack>7 && p.attack<=end
}

export class Match {
 players: Fighter[]
 time = 18000
 winner = -1
 ultimate = 0
 actor = 0
 freeze = 0
 effects: Effect[] = []
 footballs: Football[] = []
 private randomState: number

 constructor(first: FighterId | boolean = 'sam', second?: FighterId, seed = Math.random()*0x100000000) {
  const firstId = typeof first==='boolean' ? first?'ip':'sam' : first
  this.players = [fighter(firstId,-1), fighter(second ?? (firstId==='sam'?'ip':'sam'),1)]
  this.randomState = seed >>> 0
 }
 get ultimateProgress() {
  return this.ultimate ? 1-this.ultimate/roster[this.players[this.actor].id].cinematic : -1
 }
 private random() {
  this.randomState = (Math.imul(1664525,this.randomState)+1013904223)>>>0
  return this.randomState/0x100000000
 }
 private effect(x: number,y: number,kind: string) {
  this.effects.push({x,y,t:20,kind})
 }
 private speechActive(p:Fighter) {
  return p.id==='nathan'&&this.players.some(rival=>rival!==p&&rival.locked>0&&rival.lockKind==='speech')
 }
 private charge(p:Fighter, amount:number) {
  if(!p.buff && !p.bounce && !this.speechActive(p)) p.meter=Math.min(100,p.meter+amount)
 }
 private impulse(p:Fighter, vx:number, vy:number) {
  p.vx=vx
  p.vy=vy
  p.stun=Math.round(9+Math.hypot(vx,vy)*1.02)
  p.ground=false
  p.hang=p.attack=p.taunt=0
  p.regrab=15
 }
 launch(p:Fighter,a:Fighter,damage:number,force:number,direction=sign(p.x-a.x)||a.dir) {
  if(p.bounce || p.guard || p.defense) return false
  p.damage+=damage
  const k=(force+p.damage*.078)*roster[p.id].weight*(p.buff?.75:1)*(a.buff?1.25:1)
  if(p.locked){
   p.deferredX=clamp(p.deferredX+direction*k,-25,25)
   p.deferredY=clamp(p.deferredY+(k*.65+2)*.6,0,17)
  }else{
   this.impulse(p,direction*k,k*.65+2)
  }
  this.charge(p,damage*1.4)
  const impactHeight=p.lockKind==='speech'&&p.locked>0 ? .58 : 1.24
  this.effect(p.x-direction*.35,p.y+impactHeight,'hit')
  this.freeze=force>=8?6:4
  return true
 }
 private lock(target:Fighter, ticks:number, kind:LockKind) {
  const alreadyLocked=target.locked>0
  target.locked=ticks
  target.lockKind=kind
  target.attack=target.stun=target.hang=target.taunt=target.defense=0
  target.bounce=target.bounceCooldown=0
  target.vx=target.vy=0
  if(!alreadyLocked)target.deferredX=target.deferredY=0
 }
 private release(target:Fighter) {
  target.locked=0
  target.lockKind=''
  if(target.deferredX || target.deferredY)
   this.impulse(target,target.deferredX,target.deferredY)
  target.deferredX=target.deferredY=0
 }
 private completeUltimate() {
  const a=this.players[this.actor], target=this.players[1-this.actor]
  switch(a.id) {
   case 'sam':
    this.launch(target,a,34,14)
    break
   case 'ip':
    a.buff=cookieTicks
    break
   case 'nathan':
    for(const rival of this.players){
     if(rival===a||rival.stocks<=0)continue
     this.lock(rival,speechTicks,'speech')
     this.effect(rival.x,rival.y+.55,'speech')
    }
    break
   case 'owen':
    a.bounce=bounceTicks
    a.bounceCooldown=0
    a.stun=a.attack=a.hang=0
    a.x=clamp(a.x,-6.2,6.2)
    a.y=clamp(a.y,.45,4)
    a.vx=(this.random()<.5?-1:1)*(10+this.random()*6)
    a.vy=10+this.random()*4
    a.ground=false
    break
   case 'jovin':
    this.launch(target,a,30,12)
    break
   case 'ethan':
    target.damage+=8
    this.charge(target,11.2)
    this.lock(target,slapTicks,'slap')
    this.effect(target.x,target.y+1.4,'hit')
    break
  }
 }
 private tryUltimate(p:Fighter, other:Fighter, index:number, input:Input) {
  const targetless=p.id==='ip'||p.id==='owen'||p.id==='nathan'
  if(!input.ult || p.meter<100 || p.stun || p.locked || p.hang ||
    p.buff || p.bounce || p.attack || p.defense || this.speechActive(p) ||
    (!targetless&&(other.guard||other.defense||other.bounce||other.locked)))return false
  p.dir=sign(other.x-p.x)||p.dir
  p.taunt=0
  this.actor=index
  this.ultimate=roster[p.id].cinematic
  p.meter=0
  return true
 }
 private stepBounce(p:Fighter,q:Fighter) {
  p.bounce--
  if(p.bounceCooldown)p.bounceCooldown--
  p.x+=p.vx/60
  p.y+=p.vy/60
  p.vy-=19/60
  if(p.x<-6.25 || p.x>6.25){
   p.x=clamp(p.x,-6.25,6.25)
   p.vx=-sign(p.vx)*(10+this.random()*7)
   p.vy+=this.random()*3
  }
  if(p.y<.4 || p.y>5.8) {
   const floor=p.y<.4
   p.y=floor?.4:5.8
   p.vy=floor?10+this.random()*6:-5-this.random()*5
   p.vx=(this.random()<.5?-1:1)*(10+this.random()*7)
   this.effect(p.x,p.y,'dust')
  }
  if(!p.bounceCooldown && abs(p.x-q.x)<1.85 && abs(p.y-q.y)<1.72){
   if(this.launch(q,p,13,9)){
    p.bounceCooldown=48
    p.vx=-p.vx
    p.vy=Math.max(9,abs(p.vy))
   }
  }
  p.dir=sign(p.vx)||p.dir
  if(!p.bounce){p.vx=0;p.vy=Math.min(p.vy,4);p.recovered=false;p.jumps=1}
 }
 private stepFootballs() {
  this.footballs=this.footballs.filter(ball=>{
   ball.x+=ball.vx/60
   ball.life--
   const other=this.players[1-ball.owner]
   const owner=this.players[ball.owner]
   if(abs(other.x-ball.x)<.82 && abs(other.y+1.22-ball.y)<1.05){
    if(this.launch(other,owner,roster.jovin.damage,5.7,sign(ball.vx)))this.charge(owner,22)
    return false
   }
   return ball.life>0 && abs(ball.x)<12
  })
 }
 tick(inputs:Input[]) {
  if(this.winner>=0)return
  if(this.ultimate){
   const actor=this.players[this.actor],target=this.players[1-this.actor]
   // The companion walks off with Jovin's rival before the final launch.
   if(actor.id==='jovin'&&this.ultimateProgress>.68&&this.ultimateProgress<.94){
    const direction=sign(target.x-actor.x)||actor.dir
    target.x=clamp(target.x+direction*.035,-8.8,8.8)
    target.dir=direction
   }
   if(--this.ultimate===0)this.completeUltimate()
   return
  }
  if(this.freeze){this.freeze--;return}
  this.effects=this.effects.filter(e=>--e.t>0)
  for(const [i,p] of this.players.entries()){
   if(this.tryUltimate(p,this.players[1-i],i,inputs[i]))return
  }
  for(const [i,p] of this.players.entries()){
   const q=this.players[1-i]
   if(p.bounce)this.stepBounce(p,q)
   else if(p.locked){
    if(p.buff)p.buff--
    if(p.guard)p.guard--
    if(p.defenseCooldown)p.defenseCooldown--
    if(!--p.locked)this.release(p)
   }else this.move(p,inputs[i],q)
  }
  for(const [i,p] of this.players.entries()){
   if(!p.attack || p.connected || !attackActive(p) || p.locked || p.bounce)continue
   const q=this.players[1-i], dx=(q.x-p.x)*p.dir
   const dash=p.move==='dash', up=p.move==='up', heavy=p.move==='heavy'
   if(p.id==='jovin'&&p.move==='hit'){
    p.connected=true
    this.footballs.push({owner:i,x:p.x+p.dir*.95,y:p.y+1.84,vx:p.dir*18,life:24})
    continue
   }
   const info=roster[p.id]
   const range=up?1.35:dash?1.85:heavy?info.range+.25:info.range
   if(dx>-(up?1.3:.48)&&dx<range&&abs(p.y-q.y)<(up?2.1:1.32)){
    p.connected=true
    const damage=dash?16:heavy?info.damage+5:info.damage
    if(this.launch(q,p,Math.round(damage*(p.buff?1.35:1)),dash?8:heavy?8.5:5))
     this.charge(p,22)
    else if(q.defense)this.effect(q.x,q.y+1.4,'shield')
   }
  }
  this.stepFootballs()
  for(const [i,p] of this.players.entries()){
   if(abs(p.x)>11 || p.y<-4.2 || p.y>10){
    const stocks=p.stocks-1
    this.effect(clamp(p.x,-9,9),clamp(p.y,-2,7),'KO')
    Object.assign(p,fighter(p.id,p.side),{stocks,y:5,ground:false,guard:120,meter:p.meter})
    this.footballs=this.footballs.filter(ball=>ball.owner!==i)
    if(!stocks)this.winner=1-i
   }
  }
  const [a,b]=this.players
  if(!a.stocks&&!b.stocks)this.winner=2
  if(--this.time===0){
   const diff=a.stocks-b.stocks||b.damage-a.damage
   this.winner=diff>0?0:diff<0?1:2
  }
 }
 move(p:Fighter,k:Input,q:Fighter) {
  const grounded=p.ground, info=roster[p.id]
  for(const key of ['guard','regrab','attack','buff','stun','landing','defense','defenseCooldown','taunt'] as const)
   if(p[key])p[key]--
  if(p.hang){
   if(!k.down&&!k.jump&&!k.x&&!k.hit&&++p.hang<100)return
   p.hang=0;p.regrab=36
   if(k.down){p.vy=-2;return}
   p.x=sign(p.x)*6.75;p.y=0;p.ground=true;p.jumps=2;p.recovered=false
  }
  if(!p.stun){
   if(!p.attack&&!p.defense){
    p.dir=sign(k.x)||sign(q.x-p.x)||p.dir
    if(k.jump&&p.jumps){p.jumps--;p.vy=info.jump;p.ground=false}
    if(k.down&&!k.hit&&!k.special&&p.ground&&p.y>0){p.y-=.12;p.ground=false}
    if(k.taunt&&p.ground)p.taunt=52
    if(k.x||k.hit||k.special||k.jump)p.taunt=0
    const up=k.special&&!p.ground&&!p.recovered
    if(k.special&&k.down&&p.id==='nathan'&&p.ground&&!p.defenseCooldown){
     p.defense=48;p.defenseCooldown=180
    }else if(k.hit||k.special){
     p.move=up?'up':k.special?'dash':k.down?'heavy':'hit'
     p.attack=attackDuration(p.move)
     p.connected=false;p.guard=0
     if(up){p.vy=info.recovery;p.recovered=true}
    }
   }
   const dash=p.attack>8&&p.move==='dash'
   p.vx=p.defense||p.taunt?0:dash?p.dir*info.dash:k.x*info.walk*(p.buff?1.75:1)*(p.attack?.45:1)
  }else p.vx*=.991
  const old=p.y
  p.x+=p.vx/60;p.vy-=(k.down&&!p.attack?44:26)/60;p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of platforms){
   if(abs(p.x-x)<=r&&old>=y&&p.y<=y&&!(y&&k.down&&!p.attack&&!p.defense)){
    p.y=y;p.vy=0;p.ground=true;p.jumps=2;p.recovered=false;break
   }
  }
  if(!p.ground)p.jumps=Math.min(1,p.jumps)
  if(!grounded&&p.ground){
   p.landing=10
   this.effect(p.x,p.y,'dust')
  }
  p.air=p.ground?0:p.air+1
  const running=p.ground&&!p.attack&&!p.stun&&abs(p.vx)>1
  p.run=clamp(p.run+(running?.24:-.23),0,1)
  if(running)p.stride+=abs(p.vx)/60*info.stride
  if(!p.stun&&!p.regrab&&!k.down&&p.vy<0&&p.y<0&&p.y>-2.1&&abs(abs(p.x)-7)<.68){
   p.hang=1;p.vx=p.vy=p.attack=0;p.y=-1.6;p.dir=-sign(p.x);p.x=-p.dir*7.34;p.guard=30
  }
 }
 cpu():Input {
  const [q,p]=this.players,d=q.x-p.x,edge=abs(p.x)>6.8||p.y<-.1
  if(p.locked||p.bounce)return {x:0}
  if(edge)return {x:-sign(p.x),jump:!!p.hang||p.vy<0&&p.y<.2&&!!p.jumps,special:p.vy<0&&!p.jumps&&p.y<0}
  const close=abs(d)<(p.id==='jovin'?2.9:1.35)
  return {x:close?0:sign(d),down:p.ground&&p.y>q.y+1,jump:q.y>p.y+1&&this.time%32===0,
   hit:close&&this.time%37===0,special:!close&&abs(d)<4&&this.time%83===0,ult:p.meter>=100}
 }
}
