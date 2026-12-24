import type {Input,Match,Fighter} from './game.ts'
import {kit,eats} from './characters.ts'
import {reach} from './game.ts'

export type Level=0|1|2
export const newBrain=()=>({chain:'',go:false,wait:0,seen:0,x:0,down:false,up:false,hold:0,reacted:false})
// [ticks between decisions, chance to swing in range, chance to dodge, chance to follow up]
const skill=[[30,.34,.05,.25],[17,.5,.22,.55],[9,.72,.5,.85]]
const sign=Math.sign,abs=Math.abs

// How far away each special is worth using.
const range={bass:[0,2.2],wave:[2,7],sauce:[1.4,3.8],milk:[1.8,9],football:[2.4,7.5],ring:[2.2,5.6],dumbbell:[1.6,5]}
// In the air under, over or beside someone who can't act yet.
function chase(p:Fighter,face:number,gap:number,dy:number):Input{
 const x=gap>.4?face:0,near=gap<1.5
 if(near&&dy>.5&&dy<2.7)return {x,up:true,hit:true,special:!!(p.string&64)&&p.jumps===0}
 if(near&&Math.abs(dy)<1.3)return {x,hit:true}
 if(near&&dy<-1&&dy>-3&&p.y>1)return {x,down:true,hit:true}
 return {x,up:true,jump:dy>1.6&&p.jumps>0}
}
function recover(p:Fighter,edge:number,level:Level):Input{
 const home=-sign(p.x),out=abs(p.x)-edge
 if(p.hang)return {x:p.hang>16?home:0}
 // Spend the double jump first and the special last, only when already sinking.
 // The further out, the longer each one is saved, since height is easier to win back than distance.
 const wait=level?Math.min(3.4,Math.max(0,out-1)*.9):0,low=p.y<.6-wait&&p.vy<0
 return {x:home,jump:low&&p.jumps>0,special:p.vy<-2&&!p.jumps&&!p.recovered&&p.y<-.8-wait,
  up:true,dodge:p.recovered&&!p.jumps&&p.vy<-4&&p.y<-1.2&&out<2.2}
}
export function think(m:Match,i:number,level:Level):Input{
 const p=m.players[i],b=m.brains[i]
 let q=m.players[p.foe]
 const [pace,swing,evade,follow]=skill[level]
 const none:Input={x:0}
 if(!p.stocks||m.freeze||m.ultimate||p.stun||p.stop)return none
 // A bouncing Owen anywhere close matters more than whoever you were fighting.
 q=m.foes(p).find(o=>o.bounce&&abs(o.x-p.x)<4)??q
 if(p.locked)return {x:0,hit:m.random()<.02+level*.035}
 if(p.bounce)return {x:sign(q.x-p.x)}
 if(p.defense||p.chug||p.carried)return none
 // Got one: throw them at the nearest way off the map.
 if(p.lift)return {x:sign(p.x)||p.dir}
 if(p.respawn)return {x:0,jump:p.respawn<100}
 if(p.hang||!p.ground&&(abs(p.x)>m.edge||p.y<-.1))return recover(p,m.edge,level)
 const dx=q.x-p.x,gap=abs(dx),dy=q.y-p.y,face=sign(dx)||1
 if(p.eaten||p.belly)return none
 if(p.inhale)return {x:face}
 if(p.cookie){
  // Roll away and struggle, harder at higher levels.
  const run=abs(p.x-face*1.5)>m.edge-1?face:-face
  return {x:run,hit:m.random()<.04+level*.05,jump:gap<2&&m.random()<.05}
 }
 if(p.move){
  if(b.hold)b.hold--
  if(!p.landed||!q.stun)return {x:0,hold:b.hold>0,holdSpecial:b.hold>0}
  // Decide once per hit whether to keep the string going, then pick the link that suits where they are flying.
  if(b.chain!==p.move){b.chain=p.move;b.go=m.random()<follow}
  if(!b.go)return none
  if(p.move==='jab1')return {x:0,hit:true}
  if(p.move==='jab2')return q.damage>85?{x:face,hit:true}:{x:0,down:true,hit:true}
  if(p.ground)return gap<2.6&&p.jumps?{x:gap>.5?face:0,up:true,jump:true}:{x:face,special:true}
  return chase(p,face,gap,dy)
 }
 b.chain=''
 // Someone is still flying from the last hit: go up after them.
 if(!p.ground&&p.comboTime&&q.stun&&b.go&&gap<3)return chase(p,face,gap,dy)
 // Stay out of a bouncing Owen's way.
 if(q.bounce){
  const run=abs(p.x-face*1.5)>m.edge-1?face:-face
  return {x:gap<4?run:0,dodge:gap<2.3&&m.random()<evade*.25,jump:gap<2.6&&dy<-.5&&m.random()<.04}
 }
 // Dodge, jump or block whatever has been thrown.
 const ball=m.balls.find(o=>o.owner!==i&&o.kind!=='puddle'&&(p.x-o.x)*o.vx>0&&abs(p.x-o.x)<3&&abs(p.y+1.2-o.y)<1.2)
 if(ball&&!b.seen){b.seen=20;if(m.random()<evade+.15)return kit(p).firewall&&!p.defenseWait?{x:0,down:true,special:true}:m.random()<.5?{x:0,jump:true}:{x:0,dodge:true}}
 if(b.seen)b.seen--
 // React once to each swing instead of rerolling every tick.
 if(!q.move&&!q.inhale)b.reacted=false
 else if(!b.reacted&&gap<2.6&&abs(dy)<2&&q.t>=(level===2?2:5)){
  b.reacted=true
  if(m.random()<evade)return kit(p).firewall&&p.ground&&!p.defenseWait&&m.random()<.4?{x:0,down:true,special:true}:{x:m.random()<.5?-face:face,dodge:true}
 }
 if(q.inhale&&q.inhale<74&&(q.x-p.x)*q.dir<0&&gap<6){
  if(!b.reacted){b.reacted=true;if(m.random()<evade*1.4)return {x:-face,dodge:true}}
  return {x:m.random()<.3+level*.3?-face:0,jump:level>0&&m.random()<.03}
 }
 if(eats(p)&&p.buff&&!p.ate&&!p.inhaleWait&&!q.respawn&&!q.guard&&!q.hang&&gap>1.2&&gap<4.4&&abs(dy)<1.2&&abs(q.x)<m.edge&&m.random()<.012+level*.012)return {x:0,ult:true}
 if(p.meter>=100&&!p.buff&&(!reach[kit(p).ult]||m.inReach(p)[1].some(o=>o.damage>35||p.damage>90))&&m.random()<.03+level*.03)return {x:0,ult:true}
 if(b.wait-->0)return keep(p,b.x,b.down,m.edge)
 b.wait=Math.round(pace*(.6+m.random()*.8));b.down=false
 if(q.respawn>110&&p.ground&&m.random()<.25)return {x:0,taunt:true}
 const away=q.respawn||q.guard||q.hang||abs(q.x)>m.edge+.2
 if(away){
  // Wait on the log near them rather than chasing off it.
  const spot=Math.max(2-m.edge,Math.min(m.edge-2,q.x-sign(q.x)*1.6))
  b.x=abs(spot-p.x)<.7?0:sign(spot-p.x)
  return keep(p,b.x,false,m.edge)
 }
 const near=gap<kit(p).moves.jab2.hits[0].x+.6
 if(near&&abs(dy)<1.2&&m.random()<swing){
  b.x=0
  if(!p.ground)return {x:face,hit:true}
  const roll=m.random(),kill=q.damage>75
  if(q.locked){b.hold=q.locked>70?30:0;return {x:face,hit:true,hold:b.hold>0}}
  if(kill&&roll<.55||roll<.16){b.hold=level&&q.stun?Math.floor(m.random()*24):0;return {x:face,hit:true,hold:b.hold>0}}
  if(roll<.42)return {x:0,down:true,hit:true}
  return {x:0,hit:true}
 }
 if(gap<1.5&&dy>1&&dy<4&&m.random()<swing){
  return p.ground?{x:gap>.5?face:0,jump:true,up:true}:{x:face,up:true,hit:true}
 }
 if(!p.ground&&gap<.9&&dy<-1&&dy>-4&&abs(p.x+p.vx*.5)<m.edge-1&&m.random()<swing*.6)return {x:0,down:true,hit:true}
 // His own special, from wherever it reaches. Tank drinks his when there is room.
 const {shot,chug}=kit(p),[from,to]=range[shot.kind]
 if(!p.shotWait&&(p.ground||abs(p.x)<m.edge-2)&&abs(dy)<(shot.kind==='milk'||shot.kind==='dumbbell'?1.8:.9)&&gap>from&&gap<to&&m.random()<swing*.45){b.x=0;b.hold=shot.kind==='milk'?Math.max(0,Math.round((gap-4.6)*13)):0;return {x:0,special:true}}
 if(chug&&!p.chugWait&&p.ground&&p.damage>35&&m.foes(p).every(o=>abs(o.x-p.x)>5.5||o.stun>30||o.locked>70)&&m.random()<.35)return {x:0,down:true,special:true}
 if(p.ground&&abs(dy)<.8&&gap>2.2&&gap<4.6&&abs(p.x+face*3.2)<m.edge-.6&&m.random()<swing*.42)return {x:face,special:true}
 // Easier opponents hesitate and sometimes back off.
 b.x=near?m.random()<.4?-face:0:m.random()<.14-level*.05?0:face
 if(dy>1.6&&p.jumps&&m.random()<.6)return {x:b.x,jump:true}
 if(dy<-1.6&&p.ground&&p.y>0)b.down=true
 if(p.ground&&gap<3.4&&gap>1.7&&m.random()<.1+level*.05)return {x:face,jump:true}
 return keep(p,b.x,b.down,m.edge)
}
// Never stroll off the end of the log.
function keep(p:Fighter,x:number,down:boolean,edge:number):Input{
 if(p.ground&&p.y===0&&abs(p.x)>edge-.8&&sign(x)===sign(p.x))x=0
 return {x,down}
}
