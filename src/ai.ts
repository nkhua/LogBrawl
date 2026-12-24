import type {Input,Match,Fighter} from './game.ts'
import {movesOf} from './moves.ts'

export type Level=0|1|2
export const newBrain=()=>({wait:0,x:0,down:false,up:false,hold:0,reacted:false})
// [ticks between decisions, chance to swing in range, chance to dodge, chance to follow up]
const skill=[[30,.34,.05,.25],[17,.5,.22,.55],[9,.72,.5,.85]]
const sign=Math.sign,abs=Math.abs

function recover(p:Fighter):Input{
 const home=-sign(p.x)
 if(p.hang)return {x:p.hang>16?home:0}
 // Spend the double jump first and the special last, only when already sinking.
 const low=p.y<1.2&&p.vy<0
 return {x:home,jump:low&&p.jumps>0,special:p.vy<-2&&!p.jumps&&!p.recovered&&p.y<-.4,
  up:true,dodge:p.recovered&&!p.jumps&&p.vy<-4&&p.y<-1.2}
}
export function think(m:Match,i:number,level:Level):Input{
 const p=m.players[i],q=m.players[1-i],b=m.brains[i]
 const [pace,swing,evade,follow]=skill[level]
 const none:Input={x:0}
 if(m.freeze||m.ultimate||p.stun)return none
 if(p.respawn)return {x:0,jump:p.respawn<100}
 if(p.hang||!p.ground&&(abs(p.x)>7||p.y<-.1))return recover(p)
 const dx=q.x-p.x,gap=abs(dx),dy=q.y-p.y,face=sign(dx)||1
 if(p.eaten||p.belly)return none
 if(p.inhale)return {x:face}
 if(p.cookie){
  // Roll away and struggle, harder at higher levels.
  const run=abs(p.x-face*1.5)>6?face:-face
  return {x:run,hit:m.random()<.04+level*.05,jump:gap<2&&m.random()<.05}
 }
 if(p.move){
  const chain=movesOf(p.ip)[p.move].next
  if(b.hold)b.hold--
  return {x:0,hold:b.hold>0,hit:!!chain&&p.connected>0&&p.t%5===0&&m.random()<follow}
 }
 // React once to each swing instead of rerolling every tick.
 if(!q.move&&!q.inhale)b.reacted=false
 else if(!b.reacted&&gap<2.6&&abs(dy)<2&&q.t>=(level===2?2:5)){
  b.reacted=true
  if(m.random()<evade)return {x:m.random()<.5?-face:face,dodge:true}
 }
 if(q.inhale&&q.inhale<74&&(q.x-p.x)*q.dir<0&&gap<6){
  if(!b.reacted){b.reacted=true;if(m.random()<evade*1.4)return {x:-face,dodge:true}}
  return {x:m.random()<.3+level*.3?-face:0,jump:level>0&&m.random()<.03}
 }
 if(p.ip&&p.buff&&!p.ate&&!p.inhaleWait&&!q.respawn&&!q.guard&&!q.hang&&gap>1.2&&gap<4.4&&abs(dy)<1.2&&abs(q.x)<7&&m.random()<.012+level*.012)return {x:0,ult:true}
 if(p.meter>=100&&!p.buff&&(p.ip||q.damage>35||p.damage>90)&&m.random()<.03+level*.03)return {x:0,ult:true}
 if(b.wait-->0)return keep(p,b.x,b.down)
 b.wait=Math.round(pace*(.6+m.random()*.8));b.down=false
 const away=q.respawn||q.guard||q.hang||abs(q.x)>7.2
 if(away){
  // Wait on the log near them rather than chasing off it.
  const spot=Math.max(-5,Math.min(5,q.x-sign(q.x)*1.6))
  b.x=abs(spot-p.x)<.7?0:sign(spot-p.x)
  return keep(p,b.x,false)
 }
 const near=gap<(p.ip?1.6:1.85)
 if(near&&abs(dy)<1.2&&m.random()<swing){
  b.x=0
  if(!p.ground)return {x:face,hit:true}
  const roll=m.random(),kill=q.damage>75
  if(kill&&roll<.55||roll<.16){b.hold=level&&q.stun?Math.floor(m.random()*24):0;return {x:face,hit:true,hold:b.hold>0}}
  if(roll<.42)return {x:0,down:true,hit:true}
  return {x:0,hit:true}
 }
 if(gap<1.5&&dy>1&&dy<4&&m.random()<swing){
  return p.ground?{x:gap>.5?face:0,jump:true,up:true}:{x:face,up:true,hit:true}
 }
 if(!p.ground&&gap<.9&&dy<-1&&dy>-4&&abs(p.x+p.vx*.5)<6&&m.random()<swing*.6)return {x:0,down:true,hit:true}
 if(p.ground&&abs(dy)<.8&&gap>2.2&&gap<4.6&&abs(p.x+face*3.2)<6.4&&m.random()<swing*.42)return {x:face,special:true}
 // Easier opponents hesitate and sometimes back off.
 b.x=near?m.random()<.4?-face:0:m.random()<.14-level*.05?0:face
 if(dy>1.6&&p.jumps&&m.random()<.6)return {x:b.x,jump:true}
 if(dy<-1.6&&p.ground&&p.y>0)b.down=true
 if(p.ground&&gap<3.4&&gap>1.7&&m.random()<.1+level*.05)return {x:face,jump:true}
 return keep(p,b.x,b.down)
}
// Never stroll off the end of the log.
function keep(p:Fighter,x:number,down:boolean):Input{
 if(p.ground&&p.y===0&&abs(p.x)>6.2&&sign(x)===sign(p.x))x=0
 return {x,down}
}
