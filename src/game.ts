export type Input={x:number,down?:boolean,jump?:boolean,hit?:boolean,special?:boolean,ult?:boolean}
export const ultimateTicks=108
export const platforms=[[0,7,0],[-5,1.5,3.15],[5,1.5,3.15]]
export function fighter(ip:boolean,side:number){
 return {ip,side,x:side*2.55,y:0,vx:0,vy:0,dir:-side,ground:true,jumps:2,hang:0,regrab:0,
 stride:0,run:0,landing:0,air:0,stocks:3,damage:0,meter:0,buff:0,stun:0,guard:0,attack:0,move:'',connected:false,recovered:false}
}
export type Fighter=ReturnType<typeof fighter>
const sign=Math.sign,abs=Math.abs
export class Match{
 players:Fighter[]
 time=18000
 winner=-1
 ultimate=0
 actor=0
 freeze=0
 effects:{x:number,y:number,t:number,kind:string}[]=[]
 constructor(ip=false){this.players=[fighter(ip,-1),fighter(!ip,1)]}
 launch(p:Fighter,a:Fighter,d:number,force:number){
  p.damage+=d
  const k=(force+p.damage*.078)*(p.ip?.9:1)*(p.buff?.75:1)*(a.buff?1.25:1)
  p.vx=(sign(p.x-a.x)||a.dir)*k
  p.vy=k*.65+2
  p.stun=Math.round(9+k*1.2)
  p.ground=false;p.hang=p.attack=0;p.regrab=15
  p.meter=Math.min(100,p.meter+d*1.4)
  this.effects.push({x:p.x-Math.sign(p.vx)*.35,y:p.y+1.24,t:20,kind:'hit'})
  this.freeze=force>=8?6:4
 }
 tick(inputs:Input[]){
  if(this.winner>=0)return
  if(this.ultimate){
   if(--this.ultimate===0){
    const a=this.players[this.actor]
    if(a.ip)a.buff=1200
    else this.launch(this.players[1-this.actor],a,34,14)
   }
   return
  }
  if(this.freeze){this.freeze--;return}
  this.effects=this.effects.filter(e=>--e.t>0)
  for(const [i,p] of this.players.entries()){
   if(inputs[i].ult&&p.meter>=100&&!p.stun&&!p.hang&&!p.buff&&!p.attack&&(p.ip||!this.players[1-i].guard)){
    const other=this.players[1-i]
    p.dir=sign(other.x-p.x)||p.dir
    this.actor=i;this.ultimate=ultimateTicks;p.meter=0;return
   }
  }
  for(const [i,p] of this.players.entries())this.move(p,inputs[i],this.players[1-i])
  for(const [i,p] of this.players.entries()){
   const q=this.players[1-i],dx=(q.x-p.x)*p.dir
   const dash=p.move==='dash',up=p.move==='up'
   if(p.attack>7&&p.attack<=(dash?24:16)&&!p.connected&&!q.guard&&dx>-(up?1.3:.48)&&dx<(up?1.35:dash?1.85:p.ip?1.52:2.05)&&abs(p.y-q.y)<(up?2.1:1.32)){
    p.connected=true
    this.launch(q,p,Math.round((dash?16:p.ip?13:10)*(p.buff?1.35:1)),dash?8:5)
    if(!p.buff)p.meter=Math.min(100,p.meter+22)
   }
  }
  for(const [i,p] of this.players.entries()){
   if(abs(p.x)>11||p.y< -4.2||p.y>10){
    const stocks=p.stocks-1
    this.effects.push({x:Math.max(-9,Math.min(9,p.x)),y:Math.max(-2,Math.min(7,p.y)),t:20,kind:'KO'})
    Object.assign(p,fighter(p.ip,p.side),{stocks,y:5,ground:false,guard:120,meter:p.meter})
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
 move(p:Fighter,k:Input,q:Fighter){
  const grounded=p.ground
  if(p.landing)p.landing--
  for(const key of ['guard','regrab','attack','buff','stun'] as const)if(p[key])p[key]--
  if(p.hang){
   if(!k.down&&!k.jump&&!k.x&&!k.hit&&++p.hang<100)return
   p.hang=0;p.regrab=36
   if(k.down){p.vy=-2;return}
   p.x=sign(p.x)*6.75;p.y=0;p.ground=true;p.jumps=2;p.recovered=false
  }
  if(!p.stun){
   if(!p.attack){
    p.dir=sign(k.x)||sign(q.x-p.x)||p.dir
    if(k.jump&&p.jumps){p.jumps--;p.vy=13.4;p.ground=false}
    if(k.down&&p.ground&&p.y>0){p.y-=.12;p.ground=false}
    const up=k.special&&!p.ground&&!p.recovered
    if(k.hit||k.special){
     p.move=up?'up':k.special?'dash':'hit';p.attack=up?20:k.special?32:21
     p.connected=false;p.guard=0
     if(up){p.vy=14;p.recovered=true}
    }
   }
   const dash=p.attack>8&&p.move==='dash'
   p.vx=dash?p.dir*(p.ip?11:9):k.x*(p.ip?4.4:6.2)*(p.buff?1.75:1)*(p.attack?.45:1)
  }else p.vx*=.991
  const old=p.y
  p.x+=p.vx/60;p.vy-=(k.down?44:26)/60;p.y+=p.vy/60;p.ground=false
  for(const [x,r,y] of platforms){
   if(abs(p.x-x)<=r&&old>=y&&p.y<=y&&!(y&&k.down)){
    p.y=y;p.vy=0;p.ground=true;p.jumps=2;p.recovered=false;break
   }
  }
  if(!p.ground)p.jumps=Math.min(1,p.jumps)
  if(!grounded&&p.ground){
   p.landing=10
   this.effects.push({x:p.x,y:p.y,t:20,kind:'dust'})
  }
  p.air=p.ground?0:p.air+1
  const running=p.ground&&!p.attack&&!p.stun&&abs(p.vx)>1
  p.run=Math.max(0,Math.min(1,p.run+(running?.24:-.23)))
  if(running)p.stride+=abs(p.vx)/60*(p.ip?3.45:2.8)
  if(!p.stun&&!p.regrab&&!k.down&&p.vy<0&&p.y<0&&p.y> -2.1&&abs(abs(p.x)-7)<.68){
   p.hang=1;p.vx=p.vy=p.attack=0;p.y=-1.6;p.dir=-sign(p.x);p.x=-p.dir*7.34;p.guard=30
  }
 }
 cpu():Input{
  const [q,p]=this.players,d=q.x-p.x,edge=abs(p.x)>6.8||p.y<-.1
  if(edge)return {x:-sign(p.x),jump:!!p.hang||p.vy<0&&p.y<.2&&!!p.jumps,special:p.vy<0&&!p.jumps&&p.y<0}
  const close=abs(d)<1.35
  return {x:close?0:sign(d),down:p.ground&&p.y>q.y+1,jump:q.y>p.y+1&&this.time%32===0,
    hit:close&&this.time%37===0,special:!close&&abs(d)<4&&this.time%83===0,ult:p.meter>=100}
 }
}
