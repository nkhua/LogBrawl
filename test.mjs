import test from 'node:test'
import assert from 'node:assert/strict'
import {Match as Bout,samUlt,ipUlt,ultPace,outroTicks,matchTicks} from './src/game.ts'
import {roster} from './src/characters.ts'
import {stages} from './src/stages.ts'
import {looks} from './src/looks.ts'
import {sam,ip as ipMoves} from './src/moves.ts'
import {frameFor,poseFor} from './src/motion.ts'

// Sam against IP on Timber Falls, with IP as Player 1 when asked.
class Match extends Bout{constructor(ip=false,seed=1){super({fighters:ip?['ip','sam']:['sam','ip'],seed})}}
const ticks=steps=>Math.ceil(steps/ultPace-1e-6)
function step(m,n=1,a={},b={}){for(let i=0;i<n;i++)m.tick([{x:0,...a},{x:0,...b}])}
// Two fighters toe to toe, or placed anywhere.
function duel(ip=false,gap=1.3){const m=new Match(ip),[p,q]=m.players;p.x=-gap/2;q.x=gap/2;return [m,p,q]}
function airborne(p,x,y,vy=0){Object.assign(p,{x,y,vy,ground:false,jumps:1,coyote:0})}

test('grabs the ledge, climbs up, and lets go on purpose',()=>{
 for(const dir of [1,-1]){
  const m=new Match(),p=m.players[0]
  airborne(p,dir*7.2,-.4,-1)
  step(m);assert.ok(p.hang)
  step(m,12);step(m,1,{x:-dir});assert.ok(p.climb)
  step(m,14);assert.ok(p.ground);assert.equal(p.y,0);assert.ok(Math.abs(p.x)<7)
  airborne(p,dir*7.2,-.4,-1);p.regrab=0
  step(m);assert.ok(p.hang);step(m,1,{down:true});step(m,3)
  assert.equal(p.hang,0);assert.ok(p.y< -1.6)
 }
})
test('jumps onto a platform, then drops through it',()=>{
 const m=new Match(),p=m.players[0];p.x=-5
 step(m,1,{jump:true});step(m,45);assert.equal(p.y,3.15)
 step(m,40,{down:true});assert.equal(p.y,0)
})
test('double jump and one upward recovery per airtime',()=>{
 const m=new Match(),p=m.players[0]
 step(m,1,{jump:true});step(m,8);step(m,1,{jump:true})
 assert.equal(p.jumps,0);step(m,9);step(m,1,{special:true});assert.equal(p.move,'up')
 step(m,29);step(m,1,{special:true});assert.equal(p.move,'dash')
})
test('your own jumps never carry you over the ceiling',()=>{
 for(const [x,y] of [[0,0],[5,3.15]]){
  const m=new Match(),p=m.players[0];Object.assign(p,{x,y})
  step(m,1,{jump:true});while(p.vy>.3)step(m)
  step(m,1,{jump:true});while(p.vy>.3)step(m)
  step(m,1,{special:true});step(m,60);assert.equal(p.stocks,3)
 }
})
test('one hit per swing, charging both meters',()=>{
 const [m,p,q]=duel()
 step(m,1,{hit:true});step(m,14)
 assert.equal(q.damage,4);assert.ok(p.meter>q.meter&&q.meter>0)
})
test('mashing attack links the whole three-hit string',()=>{
 for(const ip of [false,true]){
  const [m,,q]=duel(ip)
  for(let i=0;i<90;i++)step(m,1,{hit:i%4===0})
  const set=ip?ipMoves:sam
  assert.ok(q.damage>=set.jab1.hits[0].dmg+set.jab2.hits[0].dmg+set.jab3.hits[0].dmg,'damage '+q.damage)
 }
})
test('holding a heavy charges it for more damage and launch',()=>{
 const hit=hold=>{const [m,,q]=duel(false,1.8);step(m,1,{x:1,hit:true,hold});for(let i=0;i<90&&!q.damage;i++)step(m,1,{hold});return [q.damage,Math.hypot(q.vx,q.vy)]}
 const [a,ka]=hit(false),[b,kb]=hit(true)
 assert.equal(a,14);assert.ok(b>a*1.4);assert.ok(kb>ka)
})
test('every move can connect with a sensibly placed target',()=>{
 for(const ip of [false,true])for(const id of Object.keys(sam)){
  const [m,p,q]=duel(ip)
  p.move=id;p.t=0
  if(['nair','uair','dair','up'].includes(id)){
   airborne(p,0,id==='dair'?3:1,3)
   if(id==='uair'||id==='up')airborne(q,.1,3.6,3);else if(id==='nair')airborne(q,.9,1,3);else q.x=.1
  }
  step(m,40);assert.ok(q.damage>0,(ip?'IP ':'Sam ')+id)
 }
})
test('a dash connects at every range from point blank',()=>{
 for(const ip of [false,true])for(let gap=.1;gap<3.4;gap+=.1){
  const [m,,q]=duel(ip,gap);step(m,1,{special:true});step(m,30);assert.ok(q.damage>0,gap.toFixed(1))
 }
})
test('same-tick trades hurt both fighters',()=>{
 const [m,p,q]=duel()
 step(m,1,{hit:true},{hit:true});step(m,12)
 assert.ok(p.damage>0&&q.damage>0)
})
test('presses during hitstop and recovery are remembered',()=>{
 const [m,p]=duel()
 step(m,1,{hit:true});while(!m.freeze)step(m)
 step(m,1,{jump:true});assert.equal(p.buf.jump>0,true)
 const late=new Match(),a=late.players[0]
 step(late,1,{hit:true});step(late,sam.jab1.len-5);step(late,1,{jump:true});step(late,8);assert.ok(a.y>0)
})
test('knockback carries momentum past stun',()=>{
 const [m,p,q]=duel();q.damage=60
 m.launch(q,p,sam.heavy.hits[0]);while(q.stun)step(m)
 const v=q.vx;step(m);assert.ok(v>2);assert.ok(q.vx>v*.9)
})
test('damage decides whether the same hit kills',()=>{
 const dies=percent=>{const [m,p,q]=duel();q.damage=percent;m.launch(q,p,sam.heavy.hits[0]);for(let i=0;i<120;i++)m.tick([{x:0},m.cpu(2,1)]);return q.stocks<3}
 assert.equal(dies(0),false);assert.equal(dies(60),false);assert.equal(dies(170),true)
})
test('a dodge passes through an attack and cannot be spammed',()=>{
 const [m,,q]=duel()
 step(m,1,{hit:true},{dodge:true});step(m,14);assert.equal(q.damage,0)
 step(m,10);step(m,1,{},{dodge:true});assert.equal(q.dodge,0)
})
test('a held direction pauses at the edge and at respawn',()=>{
 const m=new Match(),p=m.players[0];p.x=-6.5
 step(m,10,{x:-1});assert.ok(p.teeter>0);assert.ok(p.ground)
 let n=0;while(p.stocks===3&&n++<400)step(m,1,{x:-1})
 assert.equal(p.stocks,2);step(m,110,{x:-1});assert.ok(p.respawn>0);assert.equal(p.y,5.4)
})
test('the ultimate pauses the match and IP gets 1200 playable ticks',()=>{
 const m=new Match(true),p=m.players[0];p.meter=100;m.players[1].x=6.5;p.x=-6
 step(m,1,{ult:true});step(m,ticks(ipUlt),{x:1})
 assert.equal(m.time,18000);assert.equal(p.buff,1200);assert.equal(p.meter,0)
 step(m,1199);assert.equal(p.buff,1);step(m);assert.equal(p.buff,0)
})
test('the crowd tramples before Sam launches, then he keeps no meter',()=>{
 const m=new Match(),[p,q]=m.players;p.meter=100
 step(m,1,{ult:true});step(m,ticks(100));assert.equal(q.damage,0)
 step(m,ticks(samUlt)-ticks(100)-1);assert.equal(q.damage,18)
 step(m);assert.equal(q.damage,34);assert.ok(q.vx>8);assert.equal(m.time,18000);assert.equal(p.meter,0)
})
test('an empty or wasted ultimate reports back instead of doing nothing',()=>{
 const m=new Match();step(m,1,{ult:true})
 assert.ok(m.events.some(e=>e.kind==='deny'));assert.equal(m.ultimate,0)
})
test('three KOs end the match after an outro',()=>{
 const m=new Match();for(let i=0;i<3;i++){m.players[0].y=m.stage.blast.bottom-1;m.freeze=0;step(m)}
 assert.equal(m.winner,1);step(m,outroTicks);assert.equal(m.outro,outroTicks)
})
test('timeout uses stocks then damage',()=>{
 const m=new Match();m.time=1;m.players[0].damage=12;step(m);assert.equal(m.winner,1)
})
test('the same seed and inputs replay identically',()=>{
 const run=()=>{const m=new Match(false,42);for(let i=0;i<4000;i++)m.tick([m.cpu(2,0),m.cpu(1,1)]);return JSON.stringify(m.players)}
 assert.equal(run(),run())
})
test('harder CPUs beat easier ones and nobody walks off alone',()=>{
 let wins=0,falls=0
 for(let s=1;s<=20;s++){
  const m=new Match(s%2===0,s*77);while(m.winner<0)m.tick([m.cpu(2,0),m.cpu(0,1)])
  wins+=m.winner===0
  const alone=new Match(false,s);for(let i=0;i<1200;i++)alone.tick([{x:0},alone.cpu(1,1)]);falls+=alone.players[1].falls
 }
 assert.ok(wins>=17,'wins '+wins);assert.equal(falls,0)
})
test('the drawn strike is fully extended on its first damaging tick',()=>{
 for(const ip of [false,true]){
  const [m,p,q]=duel(ip,1.6),set=ip?ipMoves:sam
  p.move='heavy';p.t=0
  while(!q.damage)step(m)
  assert.equal(p.t,set.heavy.hits[0].from);assert.equal(frameFor(p),10);assert.ok(poseFor(p).smear>1);assert.equal(frameFor(q),14)
  step(m,m.freeze);assert.equal(frameFor(p),10)
 }
})
test('pose selection covers sprint, takeoff, descent, landing and hanging',()=>{
 const m=new Match(),p=m.players[0],frames=new Set()
 for(let i=0;i<24;i++){step(m,1,{x:1});frames.add(frameFor(p))}
 assert.ok([4,5,6,7].every(f=>frames.has(f)))
 step(m,1,{jump:true});assert.equal(frameFor(p),2)
 step(m,34);assert.equal(frameFor(p),3)
 while(!p.ground)step(m)
 assert.equal(frameFor(p),1)
 airborne(p,7.3,-.2,-1);step(m);assert.equal(frameFor(p),15)
})
function feast(gap=3,victim={}){
 const m=new Match(true),[p,q]=m.players;p.x=-gap/2;q.x=gap/2;p.buff=1000
 step(m,1,{ult:true})
 let n=0;while(!q.eaten&&p.inhale&&n++<200)step(m,1,{},victim)
 return [m,p,q]
}
test('IP inhales, chews and spits out a cookie, once per ultimate',()=>{
 const [m,p,q]=feast();assert.ok(q.eaten);assert.ok(p.ate)
 while(q.eaten)step(m)
 assert.ok(q.cookie>0);assert.equal(q.damage,9)
 step(m,1,{},{hit:true});step(m,20);assert.equal(q.move,'')
 step(m,1,{ult:true});assert.equal(p.inhale,0);assert.ok(m.events.some(e=>e.kind==='deny'))
})
test('mashing breaks out of the cookie sooner and shoves IP away',()=>{
 const time=mash=>{const [m,p,q]=feast();while(q.eaten)step(m);p.x=-6;let n=0;while(q.cookie){step(m,1,{},{hit:mash&&n%6===0});n++}return n}
 assert.ok(time(true)<time(false)*.5)
 const [m,p,q]=feast();while(q.eaten)step(m);step(m,40);q.cookie=2;p.x=q.x-1;p.y=q.y;step(m,3)
 assert.ok(p.stun>0);assert.ok(p.damage>0)
})
test('running from the edge of its reach, or dodging, escapes the inhale',()=>{
 let [,p,q]=feast(5,{x:1});assert.equal(q.eaten,0);assert.equal(p.ate,false);assert.ok(p.inhaleWait>0)
 const m=new Match(true);[p,q]=m.players;p.x=-.8;q.x=.8;p.buff=1000
 step(m,1,{ult:true});step(m,6);step(m,1,{},{x:-1,dodge:true});step(m,24);assert.equal(q.eaten,0);assert.ok(q.x<p.x)
})
test('hits on a cookie take bites and heal IP, and the cookie ends with the buff',()=>{
 const [m,p,q]=feast();while(q.eaten)step(m);step(m,60);p.damage=50;p.x=q.x-1.3;p.y=q.y
 step(m,1,{hit:true});step(m,8);assert.equal(q.bites,1);assert.equal(p.damage,44)
 m.freeze=0;p.buff=1;step(m,2);assert.equal(q.cookie,0)
})
test('eating someone over the water does not drown both',()=>{
 const m=new Match(true),[p,q]=m.players;p.buff=1000;airborne(p,8,1);airborne(q,9.5,1)
 step(m,1,{ult:true});for(let i=0;i<30&&!q.eaten;i++){q.y=p.y;q.vy=0;step(m)}
 assert.ok(q.eaten);while(q.eaten)step(m);assert.equal(p.stocks,3);assert.equal(q.stocks,3)
})
test('any two fighters can meet on any map, mirrors included, and finish a match',()=>{
 for(const stage of stages)for(const a of roster)for(const b of roster){
  const m=new Bout({fighters:[a.id,b.id],stage:stage.id,seed:9})
  while(m.winner<0)m.tick([m.cpu(1,0),m.cpu(1,1)])
  assert.ok(m.time<matchTicks);assert.equal(m.players[0].id,a.id)
 }
})
test('CPUs stay on every map when left alone',()=>{
 for(const stage of stages){let falls=0
  for(let s=1;s<=15;s++){const m=new Bout({stage:stage.id,seed:s});for(let i=0;i<1200;i++)m.tick([{x:0},m.cpu(1,1)]);falls+=m.players[1].falls}
  assert.ok(falls<=1,stage.id+' '+falls)
 }
})
test('ledges and platforms work on every map',()=>{
 for(const stage of stages){
  const m=new Bout({stage:stage.id}),p=m.players[0]
  airborne(p,m.edge+.2,-.4,-1);step(m);assert.ok(p.hang,stage.id);step(m,12);step(m,1,{x:-1});step(m,14);assert.ok(p.ground)
  m.players[1].x=-m.edge+1
  stage.floors.slice(1).forEach((f,i)=>{airborne(p,m.floors[i+1][0],f.y+1,-1);step(m,30);assert.equal(p.y,f.y,stage.id+' '+i)})
 }
})
test('a drifting log carries whoever stands on it',()=>{
 const m=new Bout({stage:'drift'}),p=m.players[0],n=m.stage.floors.findIndex(f=>f.sway)
 airborne(p,m.floors[n][0],m.stage.floors[n].y+.5,-1);step(m,30)
 const gap=p.x-m.floors[n][0],x=p.x;step(m,100)
 assert.ok(p.ground);assert.ok(Math.abs(p.x-x)>1);assert.ok(Math.abs(p.x-m.floors[n][0]-gap)<.01)
})
test('every fighter has art and sensible data, every map is well formed',()=>{
 for(const c of roster){const l=looks[c.id];assert.ok(l,c.id);assert.equal(l.bases.length,16);assert.equal(l.anchors.length,16);assert.deepEqual(Object.keys(c.moves).sort(),Object.keys(sam).sort())}
 for(const s of stages){assert.equal(s.floors[0].x,0);assert.equal(s.floors[0].y,0);assert.ok(s.blast.x>s.floors[0].r+4);assert.ok(s.respawn>Math.max(...s.floors.map(f=>f.y))+1)}
 assert.equal(new Set([...roster,...stages].map(x=>x.id)).size,roster.length+stages.length)
})
