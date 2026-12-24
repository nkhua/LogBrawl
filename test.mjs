import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {Match as Bout,rage,rageFrom,rageFull,rageDamage,ultSteps,ultPace,outroTicks,matchTicks,speechTicks,slapTicks,bounceTicks,firewallTicks,chugTicks,chugHeal,liftTicks,reach} from './src/game.ts'
import {roster,hops} from './src/characters.ts'
import {stages} from './src/stages.ts'
import {looks,atlases} from './src/looks.ts'
import {Controllers,buttonsOf,layout,setLayout,roleGlyph} from './src/controllers.ts'
import {createMusic,menuSong} from './src/music.ts'
import {sam,ip as ipMoves,links} from './src/moves.ts'
import {frameFor,poseFor} from './src/motion.ts'

// Sam against IP at HQ, with IP as Player 1 when asked. Fighters keep their short ids here; the names on screen are in characters.ts.
class Match extends Bout{constructor(ip=false,seed=1){super({fighters:ip?['ip','sam']:['sam','ip'],seed})}}
const pair=(a,b,stage)=>new Bout({fighters:[a,b],stage,seed:3})
const cast=(a,b)=>{const m=pair(a,b);m.players[0].meter=100;step(m,1,{ult:true});return m}
const ticks=steps=>Math.ceil(steps/ultPace-1e-6)
function step(m,n=1,a={},b={}){for(let i=0;i<n;i++)m.tick([{x:0,...a},{x:0,...b}])}
// Two fighters toe to toe, or placed anywhere.
function duel(ip=false,gap=1.3){const m=new Match(ip),[p,q]=m.players;p.x=-gap/2;q.x=gap/2;return [m,p,q]}
function airborne(p,x,y,vy=0){Object.assign(p,{x,y,vy,ground:false,jumps:1,coyote:0})}

test('grabs the ledge, climbs up, and lets go on purpose',()=>{
 for(const dir of [1,-1]){
  const m=new Match(),p=m.players[0]
  airborne(p,dir*10.2,-.4,-1)
  step(m);assert.ok(p.hang)
  step(m,12);step(m,1,{x:-dir});assert.ok(p.climb)
  step(m,14);assert.ok(p.ground);assert.equal(p.y,0);assert.ok(Math.abs(p.x)<10)
  airborne(p,dir*10.2,-.4,-1);p.regrab=0
  step(m);assert.ok(p.hang);step(m,1,{down:true});step(m,3)
  assert.equal(p.hang,0);assert.ok(p.y< -1.6)
 }
})
test('jumps onto a platform, then drops through it',()=>{
 const m=new Match(),p=m.players[0];p.x=-7
 step(m,1,{jump:true});step(m,50);assert.equal(p.y,2.9)
 step(m,40,{down:true});assert.equal(p.y,0)
})
test('double jump and one upward recovery per airtime',()=>{
 const m=new Match(),p=m.players[0]
 step(m,1,{jump:true});step(m,8);step(m,1,{jump:true})
 assert.equal(p.jumps,0);step(m,9);step(m,1,{special:true,up:true});assert.equal(p.move,'up')
 step(m,29);step(m,1,{special:true,up:true});assert.equal(p.move,'dash')
})
test('your own jumps never carry you over the ceiling',()=>{
 for(const [x,y] of [[0,0],[.6,5.3]]){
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
test('every fighter\'s every move can connect with a sensibly placed target',()=>{
 for(const {id:who} of roster)for(const id of Object.keys(sam)){
  const m=pair(who,who==='sam'?'ip':'sam'),[p,q]=m.players;p.x=-.65;q.x=.65
  p.move=id;p.t=0
  if(['nair','uair','dair','up'].includes(id)){
   airborne(p,0,id==='dair'?3:1,3)
   if(id==='throw')q.x=p.x+({milk:4.4,dumbbell:3.6}[roster.find(c=>c.id===who).shot.kind]??1.9)
  if(id==='uair'||id==='up')airborne(q,.1,3.6,3);else if(id==='nair')airborne(q,.9,1,3);else q.x=.1
  }
  step(m,id==='throw'?80:40);assert.ok(q.damage>0,who+' '+id)
 }
})
test('a dash connects at every range from point blank',()=>{
 for(const {id} of roster)for(let gap=.1;gap<3.4;gap+=.1){
  const m=pair(id,'sam'),[p,q]=m.players;p.x=-gap/2;q.x=gap/2;step(m,1,{x:1,special:true});step(m,30);assert.ok(q.damage>0,id+gap.toFixed(1))
 }
})
test('same-tick trades hurt both fighters',()=>{
 const m=pair('sam','sam'),[p,q]=m.players;p.x=-.65;q.x=.65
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
 const m=new Match(),p=m.players[0];p.x=-9.5
 step(m,10,{x:-1});assert.ok(p.teeter>0);assert.ok(p.ground)
 let n=0;while(p.stocks===3&&n++<400)step(m,1,{x:-1})
 assert.equal(p.stocks,2);step(m,110,{x:-1});assert.ok(p.respawn>0);assert.equal(p.y,m.stage.respawn)
})
test('the ultimate pauses the match and IP gets 1200 playable ticks',()=>{
 const m=new Match(true),p=m.players[0];p.meter=100;m.players[1].x=8;p.x=-8
 step(m,1,{ult:true});step(m,ticks(ultSteps.cookie),{x:1})
 assert.equal(m.time,18000);assert.equal(p.buff,1200);assert.equal(p.meter,0)
 step(m,1199);assert.equal(p.buff,1);step(m);assert.equal(p.buff,0)
})
test('the crowd tramples before Sam launches, then he keeps no meter',()=>{
 const m=new Match(),[p,q]=m.players;p.meter=100
 step(m,1,{ult:true});step(m,ticks(100));assert.equal(q.damage,0)
 step(m,ticks(ultSteps.crowd)-ticks(100)-1);assert.equal(q.damage,18)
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
 for(const c of roster){
  const m=pair(c.id,'sam'),[p,q]=m.players,set=c.moves;p.x=-.8;q.x=.8
  p.move='heavy';p.t=0
  while(!q.damage)step(m)
  assert.equal(p.t,set.heavy.hits[0].from);assert.equal(frameFor(p),c.id==='jovin'?13:10,c.id);assert.ok(poseFor(p).smear>1,c.id);assert.equal(frameFor(q),14)
  step(m,m.freeze);assert.equal(frameFor(p),c.id==='jovin'?13:10)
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
 airborne(p,10.3,-.2,-1);step(m);assert.equal(frameFor(p),15)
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
 const m=new Match(true),[p,q]=m.players;p.buff=1000;airborne(p,11,1);airborne(q,12.5,1)
 step(m,1,{ult:true});for(let i=0;i<30&&!q.eaten;i++){q.y=p.y;q.vy=0;step(m)}
 assert.ok(q.eaten);while(q.eaten)step(m);assert.equal(p.stocks,3);assert.equal(q.stocks,3)
})
test('percent cuts both ways: hurt fighters fly further and hit harder',()=>{
 const smash=(own,theirs)=>{const m=pair('sam','ip','hq'),[a,q]=m.players;a.x=0;q.x=1.3;a.dir=1;a.damage=own;q.damage=theirs
  for(let i=0;i<40;i++){m.tick([{x:i<3?1:0,hit:i===0},{x:0}]);const e=m.events.find(e=>e.kind==='hit');if(e)return e}}
 assert.equal(rage({damage:rageFrom}),0);assert.equal(rage({damage:rageFull}),1);assert.equal(rage({damage:900}),1)
 const calm=smash(0,50),mad=smash(rageFull,50)
 assert.equal(mad.dmg,Math.round(calm.dmg*(1+rageDamage)));assert.ok(mad.power>calm.power*1.15)
 // Each extra 50% on the victim adds more launch than the last.
 const far=[0,50,100,150,200].map(d=>smash(0,d).power),gain=far.slice(1).map((v,i)=>v-far[i])
 for(let i=1;i<gain.length;i++)assert.ok(gain[i]>=gain[i-1]-1e-9,gain.join())
 assert.ok(!smash(0,60).lethal);assert.ok(smash(0,135).lethal);assert.ok(!smash(0,105).lethal);assert.ok(smash(rageFull,105).lethal)
})
test('crossing 100% announces rage once, and a lost stock clears it',()=>{
 const m=pair('sam','ip','hq'),[a,q]=m.players;q.damage=95;let seen=0
 for(let i=0;i<4;i++){a.x=0;q.x=1.3;q.y=0;q.vx=q.vy=0;q.stun=0;q.ground=true;m.freeze=0;for(let t=0;t<12;t++){m.tick([{x:0,hit:t===0},{x:0}]);seen+=m.events.filter(e=>e.kind==='rage').length}}
 assert.equal(seen,1);q.x=30;m.freeze=0;step(m,2);assert.equal(rage(q),0)
})
// ---- Three and four fighters
const brawl=(cast,stage='hq',seed=5)=>new Bout({fighters:cast,stage,seed})
const line=(m,...xs)=>m.players.forEach((p,i)=>Object.assign(p,{x:xs[i],y:0,vx:0,vy:0,ground:true}))
const all=(m,n,i=-1,k={})=>{for(let t=0;t<n;t++)m.tick(m.players.map((_,j)=>j===i&&!t?{x:0,...k}:{x:0}))}
test('three and four fighters finish a match on every map with a full set of places',()=>{
 for(const [n,stage] of stages.entries())for(const size of [3,4]){
  const cast=Array.from({length:size},(_,i)=>roster[(n+i*2+size)%roster.length].id),m=brawl(cast,stage.id,n+size)
  assert.ok(m.players.every(p=>Math.abs(p.x)<m.edge-.5),stage.id);assert.equal(new Set(m.players.map(p=>p.x)).size,size)
  while(m.winner<0)m.tick(cast.map((_,i)=>m.cpu(1,i)))
  assert.ok(m.time>0);assert.equal(m.players[m.winner].place,1);assert.deepEqual(m.players.map(p=>p.place).sort(),[1,2,3,4].slice(0,size))
  assert.equal(m.alive.length,1);assert.equal(m.players.reduce((s,p)=>s+p.falls,0)>=3*(size-1),true)
 }
})
test('one swing can catch two people, once each, and only they feel the hitstop',()=>{
 const m=brawl(['sam','ip','owen','jovin']);line(m,0,1.2,1.5,-6);m.players[0].dir=1
 m.tick([{x:1,hit:true},{x:0},{x:0},{x:0}]);for(let i=0;i<20&&!m.players[1].damage;i++)m.tick([{x:0},{x:0},{x:0},{x:0}])
 const [a,b,c,d]=m.players;assert.equal(b.damage,14);assert.equal(c.damage,14);assert.equal(d.damage,0)
 assert.ok(a.stop&&b.stop&&c.stop);assert.equal(d.stop,0);assert.equal(m.freeze,0)
 all(m,30);assert.equal(b.damage,14)
})
test('the KO goes to whoever touched you last, and falling off alone goes to nobody',()=>{
 const m=brawl(['sam','ip','owen']);line(m,-5,0,5);const [a,b,c]=m.players
 m.launch(b,c,{dmg:5,base:5,grow:1,angle:40});b.x=30;all(m,20);assert.equal(b.stocks,2);assert.equal(c.kos,1);assert.equal(a.kos,0)
 a.x=-30;all(m,20);assert.equal(a.stocks,2);assert.equal(b.kos+c.kos,1)
})
test('a fighter who is out stays out, and the match goes on until one is left',()=>{
 const m=brawl(['sam','ip','owen']);const [a,b,c]=m.players;a.stocks=1;a.x=30;m.tick([]);assert.equal(a.stocks,0);assert.equal(a.place,3);assert.equal(m.winner,-1);assert.ok(m.events.some(e=>e.kind==='out'))
 const x=a.x;all(m,60,0,{jump:true,hit:true});assert.equal(a.x,x);assert.equal(a.move,'');assert.notEqual(b.foe,0);assert.notEqual(c.foe,0)
 b.stocks=1;b.x=30;b.stun=0;all(m,3);assert.equal(m.winner,2);assert.equal(b.place,2);assert.equal(c.place,1)
})
test('ultimates only reach people in range, and out of range they cost nothing',()=>{
 const four=(id,...xs)=>{const m=brawl([id,...['sam','ip','owen','jovin'].filter(x=>x!==id).slice(0,3)]);line(m,...xs);m.players[0].meter=100;m.players[0].dir=1;all(m,1,0,{ult:true});return m}
 // The speech carries both ways, but only so far.
 let m=four('nathan',0,-4,6,9);assert.deepEqual([...m.targets].sort(),[1,2]);all(m,ticks(ultSteps.speech));assert.deepEqual(m.players.map(p=>p.lockKind),['','speech','speech',''])
 // The stampede takes everyone in front, near enough, and nobody behind.
 m=four('sam',0,-4,2,8.5);assert.deepEqual([...m.targets].sort(),[2,3]);all(m,ticks(ultSteps.crowd));assert.deepEqual(m.players.slice(1).map(p=>p.damage),[0,34,34])
 m=four('sam',0,-4,2,9.5);assert.deepEqual(m.targets,[2])
 // The other two pick the closest one in front.
 for(const id of ['jovin','ethan']){m=four(id,0,-1,5,3);assert.deepEqual(m.targets,[3],id)}
 // Someone on a roof far above is out of reach.
 m=brawl(['ethan','sam']);line(m,0,2);Object.assign(m.players[1],{y:5.3});assert.equal(m.inReach(m.players[0])[1].length,0)
 for(const id of ['sam','nathan','jovin','ethan','ricky']){
  m=pair(id,'ip');m.players[0].x=-9;m.players[1].x=9;m.players[0].meter=100;step(m,1,{ult:true});assert.equal(m.ultimate,0,id);assert.equal(m.players[0].meter,100);assert.ok(m.events.some(e=>e.kind==='deny'&&e.move==='reach'))
  m.players[1].x=-9+reach[roster.find(c=>c.id===id).ult].x-.5;for(let i=0;i<8;i++)step(m);step(m,1,{ult:true});assert.ok(m.ultimate>0,id)
 }
 // The two that power up their owner work anywhere.
 for(const id of ['ip','owen']){m=pair(id,'sam');m.players[0].x=-9;m.players[1].x=9;m.players[0].meter=100;step(m,1,{ult:true});assert.ok(m.ultimate>0,id)}
})
test('the meter takes a real fight to fill, longer still in a crowd',()=>{
 const hits=n=>{const m=brawl(['sam','ip','owen','jovin'].slice(0,n)),[p,q]=m.players;let c=0;while(p.meter<100&&c<99){m.launch(q,p,sam.heavy.hits[0]);q.damage=0;p.comboTime=p.combo=0;c++}return c}
 assert.ok(hits(2)>=13,'duel '+hits(2));assert.ok(hits(4)>=hits(2)*1.8)
})
// ---- Combos
// Presses each move of a string the moment the one before it lands. Returns what connected before the target could act again.
function string(id,foe,percent,list){
 const m=pair(id,foe),[p,q]=m.players,seq=[...list],got=[];p.x=-.6;q.x=.6;q.damage=percent
 const press=(next,f,gap)=>({jab1:{x:0,hit:true},jab2:{x:0,hit:true},low:{x:0,down:true,hit:true},heavy:{x:f,hit:true},dash:{x:f,special:true},nair:{x:gap>.3?f:0,hit:true},uair:{x:gap>.3?f:0,up:true,hit:true},up:{x:gap>.3?f:0,up:true,special:true}})[next]
 for(let t=0;t<240;t++){
  const dx=q.x-p.x,f=Math.sign(dx)||1,gap=Math.abs(dx),dy=q.y-p.y,next=seq[0];let k={x:p.ground?0:gap>.3?f:0}
  if(next&&(!p.move||p.landed)&&!m.freeze){
   const near={nair:gap<1.7&&Math.abs(dy)<1.4,uair:gap<1.2&&dy<2.7&&dy>-.4,up:gap<1.2&&dy<2.7&&dy>-.6}[next]??true
   if(next==='jump'){if(!p.ground&&p.vy>5)seq.shift();else k={x:gap>.4?f:0,up:true,jump:true}}else k=near?press(next,f,gap):{x:f,up:true}
  }
  const held=q.stun>0||m.freeze>0;m.tick([k,{x:0}]);if(p.move&&p.move===seq[0]&&p.t<=8)seq.shift()
  const e=m.events.find(e=>e.kind==='hit'&&e.who===1)
  if(e){if(got.length&&!held)break;got.push(e.move);if(e.lethal)break}else if(got.length&&!q.stun&&!m.freeze)break
 }
 return got.join('>')
}
test('every combo in the guide is a real one, for everyone, on light and heavy targets',()=>{
 for(const {id} of roster)for(const foe of ['jovin','owen'].filter(x=>x!==id))for(const percent of [0,20,40]){
  const at=id+' on '+foe+' at '+percent
  // Tank's legs are too short to keep the long one going once a light target is hurt.
  if(id!=='owen'||percent<40)assert.equal(string(id,foe,percent,['jab1','jab2','low','jump','nair']),'jab1>jab2>low>nair',at)
  // Tank's is a throw, so it ends the string.
  if(id!=='owen')assert.equal(string(id,foe,percent,['dash','jump','nair']),'dash>nair',at)
  assert.equal(string(id,foe,percent,['low','jump','uair','up']),'low>uair>up',at)
  assert.equal(string(id,foe,percent,['jab1','jab2','heavy']),'jab1>jab2>heavy',at)
 }
})
test('only a hit that lands can be cut short, and long strings fade',()=>{
 // Whiffed: the jump waits for the whole move. Landed: it comes out early.
 const wait=gap=>{const [m,p]=duel(false,gap);step(m,1,{down:true,hit:true});let n=0;while(p.ground&&n<60){step(m,1,{jump:n>8&&n%4===0});n++}return n}
 assert.ok(wait(1.3)<wait(6)-4,wait(1.3)+' vs '+wait(6))
 const m=new Match(),[p,q]=m.players,h={dmg:20,base:0,grow:0,angle:40},dealt=[];p.move='heavy'
 for(let i=0;i<9;i++){const was=q.damage;p.move='heavy';m.launch(q,p,h);dealt.push(q.damage-was);p.damage=0}
 assert.deepEqual(dealt.slice(0,3),[20,20,20]);assert.ok(dealt[8]<=10,dealt.join())
 for(const [from,to] of Object.entries(links))assert.ok(!to.includes(from),from+' cannot follow itself')
})
test('the seven fighters really are different',()=>{
 const spread=k=>{const v=roster.map(c=>c[k]);return Math.max(...v)/Math.min(...v)}
 assert.ok(spread('speed')>1.9&&spread('air')>1.7&&spread('grip')>2.5&&spread('weight')>1.25&&spread('haste')>1.35&&spread('gravity')>1.4)
 const arm=c=>{const h=c.moves.heavy.hits[0];return h.x+h.w},by=id=>roster.find(c=>c.id===id)
 assert.ok(arm(by('ethan'))>arm(by('jovin'))*1.4);assert.ok(by('owen').moves.heavy.hits[0].dmg>by('jovin').moves.heavy.hits[0].dmg*1.5);assert.equal(hops({id:'jovin'}),3)
 // Tank shrugs off a jab while winding up. Nobody else does.
 for(const [id,stands] of [['owen',true],['sam',false]]){const m=pair(id,'jovin'),[p,q]=m.players;p.x=-.6;q.x=.6;p.move='heavy';p.t=4;m.launch(p,q,{dmg:4,base:4,grow:1,angle:30});assert.equal(p.move==='heavy',stands,id);assert.equal(p.damage,4)}
})
test('two IPs inhaling at once cannot swallow each other',()=>{
 const m=pair('ip','ip'),[p,q]=m.players;p.x=-1;q.x=1;p.buff=q.buff=1000;step(m,1,{ult:true},{ult:true});for(let i=0;i<60;i++)step(m)
 assert.ok(!(p.eaten&&q.eaten));for(let i=0;i<700;i++)step(m);assert.ok(!p.eaten&&!q.eaten&&!p.belly&&!q.belly)
})
test('hitting IP with his mouth full sets the meal free',()=>{
 const m=brawl(['ip','sam','owen']);line(m,0,1,-5);const [p,q,c]=m.players;p.dir=1;p.buff=1000;all(m,1,0,{ult:true});for(let i=0;i<60&&!q.eaten;i++)all(m,1)
 assert.ok(q.eaten);assert.equal(c.eaten,0);all(m,20);m.launch(p,c,{dmg:5,base:8,grow:1,angle:45});assert.equal(p.belly,0);assert.equal(q.eaten,0);assert.equal(q.cookie,0);assert.ok(q.guard>0);assert.ok(m.events.some(e=>e.kind==='spat'))
})
test('time running out ranks everyone, and a dead heat is a draw',()=>{
 let m=brawl(['sam','ip','owen','jovin']);m.players.forEach((p,i)=>{p.stocks=[2,3,3,1][i];p.damage=[0,80,20,0][i]});m.time=1;all(m,1);assert.equal(m.winner,2);assert.deepEqual(m.players.map(p=>p.place),[3,2,1,4])
 m=brawl(['sam','ip','owen']);m.time=1;all(m,1);assert.equal(m.players[m.winner],undefined)
})
test('everyone has something to say to everyone',()=>{
 const text=readFileSync(new URL('src/victory.ts',import.meta.url),'utf8');for(const a of roster){const row=text.match(new RegExp('\\n '+a.id+':\\{(.*)\\},'))?.[1]??'';for(const b of roster)assert.ok(row.includes(b.id+":'"),a.id+' to '+b.id)}
})
test('every map is painted, roomy and laid out differently',()=>{
 assert.deepEqual(stages.map(s=>s.id),['hq','school','wingers','beach','plains','gas','mcneill','mall','shawarma','train','sim'])
 for(const s of stages){
  assert.ok(s.floors[0].r>=8.6&&s.floors.length>=4,s.id)
  for(const file of ['map-'+s.id,'set-'+s.id,'lift-'+s.id])assert.ok(existsSync(new URL('public/'+file+'.webp',import.meta.url)),file)
 }
 assert.equal(new Set(stages.map(s=>JSON.stringify(s.floors))).size,stages.length)
})
test('any two fighters can meet on any map, mirrors included, and finish a match',()=>{
 for(const stage of stages)for(const a of roster)for(const b of roster){
  const m=new Bout({fighters:[a.id,b.id],stage:stage.id,seed:9})
  while(m.winner<0)m.tick([m.cpu(1,0),m.cpu(1,1)])
  assert.ok(m.time<matchTicks);assert.equal(m.players[0].id,a.id)
 }
})
test('nobody can fall off the lot, only be launched off it',()=>{
 const m=new Bout({stage:'wingers'}),[p,q]=m.players;p.x=-9;q.x=9
 for(let i=0;i<600;i++)m.tick([{x:-1,jump:i%50===0},{x:1,special:i%70===0}])
 assert.equal(p.stocks,3);assert.equal(q.stocks,3);assert.ok(p.y>=0&&Math.abs(p.x)<=m.edge+.5)
 q.x=m.edge-1;q.damage=150;m.launch(q,p,{...sam.heavy.hits[0]},0,1,1);for(let i=0;i<90;i++)step(m);assert.equal(q.stocks,2)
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
  if(!stage.open){airborne(p,m.edge+.2,-.4,-1);step(m);assert.ok(p.hang,stage.id);step(m,12);step(m,1,{x:-1});step(m,14);assert.ok(p.ground)}
  m.players[1].x=-m.edge+1
  stage.floors.slice(1).forEach((f,i)=>{airborne(p,m.floors[i+1][0],f.y+1,-1);step(m,30);assert.equal(p.y,f.y,stage.id+' '+i)})
 }
})
test('every fighter has art and sensible data, every map is well formed',()=>{
 for(const c of roster){const l=looks[c.id];assert.ok(l,c.id);assert.equal(atlases[c.id].frames.length,16);for(const k of Object.keys(sam))assert.ok(c.moves[k],c.id+' '+k);for(const still of [l.win,l.taunt,l.cutin])assert.ok(atlases[still.sheet].frames[still.f],c.id);assert.ok(atlases[l.sleep[0]].frames[l.sleep[1]+3])}
 for(const s of stages){assert.equal(s.floors[0].x,0);assert.equal(s.floors[0].y,0);assert.ok(s.open||s.blast.x>s.floors[0].r+4);assert.ok(s.respawn>Math.max(...s.floors.map(f=>f.y))+1)}
 assert.equal(new Set([...roster,...stages].map(x=>x.id)).size,roster.length+stages.length)
})
test('Nathan\'s speech sleeps the rival, stores the hardest hit and releases it on waking',()=>{
 const m=cast('nathan','sam'),[p,q]=m.players;step(m,ticks(ultSteps.speech))
 assert.equal(q.locked,speechTicks);p.x=q.x-1.4
 step(m,1,{x:1,hit:true},{x:1});step(m,30,{},{x:1})
 assert.ok(q.damage>0);assert.equal(q.x,3.4);assert.equal(q.stun,0);assert.equal(p.meter,0)
 while(q.locked)step(m)
 assert.ok(q.stun>0);assert.ok(q.vx>5)
})
test('mashing wakes a sleeper sooner',()=>{
 const time=mash=>{const m=cast('nathan','sam');step(m,ticks(ultSteps.speech));let n=0;while(m.players[1].locked){step(m,1,{},{hit:mash&&n%6===0});n++}return n}
 assert.equal(time(false),speechTicks);assert.ok(time(true)<speechTicks*.6)
})
test('Ethan\'s ultimate damages, then stuns without launching',()=>{
 const m=cast('ethan','sam'),q=m.players[1];step(m,ticks(ultSteps.bed))
 assert.equal(q.damage,14);assert.equal(q.locked,slapTicks);assert.equal(q.lockKind,'slap');assert.equal(q.vx,0)
})
test('Jovin\'s friend walks the rival away and launches them',()=>{
 const m=cast('jovin','sam'),q=m.players[1],x=q.x;step(m,ticks(ultSteps.friend))
 assert.ok(q.x>x+.8);assert.equal(q.damage,30);assert.ok(q.vx>6)
})
test('Owen bounces inside the log, shrugs off hits and then lands',()=>{
 const m=cast('owen','sam'),[p,q]=m.players;step(m,ticks(ultSteps.bounce));assert.equal(p.bounce,bounceTicks)
 let hits=0;for(let i=0;i<900&&p.bounce;i++){step(m,1,{},{hit:i%20===0});assert.ok(Math.abs(p.x)<=m.edge&&p.y>=.3&&p.y<=6.5);hits+=m.events.some(e=>e.kind==='hit'&&e.who===1)}
 assert.equal(p.damage,0);assert.ok(hits>0);step(m,80);assert.equal(p.stocks,3);assert.ok(p.ground)
})
test('special with nothing held is each fighter\'s own shot, and a direction makes it something else',()=>{
 const seen=new Set()
 for(const c of roster){
  const go=(k,air)=>{const m=pair(c.id,'sam'),p=m.players[0];if(air)airborne(p,0,2,2);step(m,1,{special:true,...k});return [m,p]}
  assert.equal(go({})[1].move,'throw',c.id);assert.equal(go({x:1})[1].move,'dash');assert.equal(go({},true)[1].move,'throw');assert.equal(go({up:true},true)[1].move,'up')
  // Off the edge of the map any special press is a recovery, so nobody dies throwing a football.
  const m=pair(c.id,'sam'),p=m.players[0];airborne(p,m.edge+1.5,1,-1);step(m,1,{special:true});assert.equal(p.move,'up')
  // One at a time.
  const [n,q]=go({});let shots=0;for(let i=0;i<30;i++){step(n);shots+=n.events.filter(e=>e.kind==='throw').length}
  assert.equal(shots,c.shot.many??1,c.id);assert.ok(q.shotWait>0);q.move='';n.freeze=0;step(n,1,{special:true});assert.equal(q.move,'');seen.add(c.shot.kind)
 }
 assert.equal(seen.size,roster.length)
})
test('footballs fly flat, and a firewall sends one back',()=>{
 let m=pair('jovin','sam'),[p,q]=m.players;step(m,1,{special:true});step(m,40);assert.equal(q.damage,roster.find(c=>c.id==='jovin').moves.throw.hits[0].dmg)
 m=pair('jovin','nathan');[p,q]=m.players;step(m,1,{special:true});step(m,8);step(m,1,{},{down:true,special:true});assert.equal(q.defense,firewallTicks);step(m,60)
 assert.equal(q.damage,0);assert.ok(p.damage>0)
})
test('chocolate milk slows whoever it soaks, puddles where it lands, and heals Tank if he drinks it',()=>{
 let m=pair('owen','sam'),[p,q]=m.players;p.x=-2.4;q.x=2.4;step(m,1,{special:true});for(let i=0;i<90&&!q.damage;i++)step(m);assert.ok(q.damage>0&&q.slow>0)
 const run=slow=>{const n=pair('sam','ip'),a=n.players[0];a.x=-6;if(slow)a.slow=60;step(n,30,{x:1});return a.x+6};assert.ok(run(true)<run(false)*.6)
 m=pair('owen','sam');[p,q]=m.players;p.x=-8;q.x=8;p.dir=1;step(m,1,{special:true});step(m,90);const puddle=m.balls.find(b=>b.kind==='puddle');assert.ok(puddle);q.x=puddle.x;q.y=puddle.y;q.ground=true;q.damage=0;step(m,2);assert.ok(q.slow>0);assert.equal(q.damage,0);step(m,260);assert.equal(m.balls.length,0)
 m=pair('owen','sam');[p,q]=m.players;p.damage=40;step(m,1,{down:true,special:true});assert.equal(p.chug,chugTicks);step(m,chugTicks);assert.equal(p.damage,40-chugHeal);step(m,1,{down:true,special:true});assert.equal(p.chug,0)
 // Hit him mid-carton and he gets nothing.
 m=pair('owen','sam');[p,q]=m.players;p.damage=40;p.x=-.6;q.x=.6;step(m,1,{down:true,special:true},{hit:true});step(m,20);assert.equal(p.chug,0);assert.ok(p.damage>40)
})
test('Tank holds the jug to throw it further and harder',()=>{
 const go=hold=>{const m=pair('owen','sam'),[p,q]=m.players;p.x=-9;q.x=9;p.dir=1;step(m,1,{special:true,holdSpecial:true});let far=-99;for(let i=0;i<170;i++){step(m,1,{holdSpecial:i<hold});for(const b of m.balls)if(b.kind==='milk')far=Math.max(far,b.x)}return far+9}
 assert.ok(go(100)>go(0)*1.5,go(100)+' vs '+go(0))
})
test('Tank picks someone up, does a rep and throws them the way he holds',()=>{
 for(const way of [1,-1]){
  const m=pair('owen','sam'),[p,q]=m.players;p.x=-.7;q.x=.7;step(m,1,{x:1,special:true});let n=0;while(!p.lift&&n<40){step(m);n++}
  assert.ok(p.lift);assert.equal(q.damage,3);step(m,30,{x:way},{hit:true,x:1});assert.ok(q.carried&&q.y>p.y+1);assert.equal(q.move,'');step(m,40,{x:way});assert.ok(!q.carried&&!p.lift);assert.ok(q.damage>10);assert.ok(Math.sign(q.x-p.x)===way)
 }
 // Hit him and he drops whoever he has. Nobody is ever left hanging.
 const m=brawl(['owen','sam','ip']);line(m,0,1,-1.2);all(m,1,0,{x:1,special:true});let n=0;while(!m.players[0].lift&&n<40){all(m,1);n++}
 const [p,q,r]=m.players;assert.equal(p.load,1);m.launch(p,r,sam.heavy.hits[0]);assert.equal(p.lift,0);assert.equal(q.carried,0);const was=q.damage;all(m,60);assert.equal(q.damage,was)
 // Not even if he falls off the map holding them.
 const f=pair('owen','sam'),[a,b]=f.players;a.x=-.7;b.x=.7;step(f,1,{x:1,special:true});n=0;while(!a.lift&&n<40){step(f);n++}f.freeze=a.stop=0;a.y=f.stage.blast.bottom-.05;step(f,1);assert.equal(a.stocks,2);assert.equal(b.carried,0);assert.equal(b.stocks,3)
})
test('the geyser climbs, hits whoever is under it and leaves a puddle',()=>{
 const m=pair('owen','sam'),[p,q]=m.players;airborne(p,0,2,1);q.x=.3;step(m,1,{up:true,special:true});let top=0;for(let i=0;i<50;i++){step(m,1,{up:true});top=Math.max(top,p.y)}
 assert.ok(top>5.5&&top<8.5,'top '+top);assert.equal(q.damage,roster.find(c=>c.id==='owen').moves.up.hits[1].dmg);assert.ok(m.balls.some(b=>b.kind==='puddle'))
})
test('a finished jug makes the next hit land harder, once',()=>{
 const deal=chug=>{const m=pair('owen','sam'),[p,q]=m.players;p.x=-8;q.x=8;p.damage=0;if(chug){step(m,1,{down:true,special:true});step(m,chugTicks+2);assert.ok(p.pumped>0)}
  const out=[];for(let i=0;i<2;i++){q.damage=0;p.comboTime=p.combo=0;p.move='heavy';p.damage=0;m.launch(q,p,sam.heavy.hits[0]);out.push(q.damage)}return out}
 const [a,b]=deal(true),[c]=deal(false);assert.ok(a>c*1.2);assert.equal(b,c)
})
test('the rescue ring comes back, and can hit both ways',()=>{
 const m=pair('ethan','sam'),[p,q]=m.players;p.x=-6;q.x=8;p.dir=1;step(m,1,{special:true});let far=-99,caught=false;for(let i=0;i<120;i++){step(m);for(const b of m.balls)far=Math.max(far,b.x);caught||=m.events.some(e=>e.kind==='catch')}
 assert.ok(far>-1&&far<2,'reached '+far);assert.ok(caught);assert.equal(m.balls.length,0)
})
test('Ricky sees red: everyone near him takes every punch, and nobody else does',()=>{
 const m=brawl(['ricky','sam','ip','owen']);line(m,0,-3,4,9);m.players[0].meter=100;all(m,1,0,{ult:true});assert.deepEqual([...m.targets].sort(),[1,2]);const blows=[0,0,0,0];let snaps=0
 for(let i=0;i<ticks(ultSteps.rage);i++){all(m,1);for(const e of m.events){if(e.kind==='pummel')blows[e.who]++;snaps+=e.kind==='snap'}}
 assert.deepEqual(blows,[0,8,8,0]);assert.equal(snaps,1);const [p,a,b,c]=m.players;assert.equal(c.damage,0);assert.ok(a.damage>=36&&b.damage>=36);assert.ok(a.vx<0&&b.vx>0);assert.equal(p.meter,0);assert.equal(p.x,0)
})
test('the lake holds you up, and gives one more stroke',()=>{
 const sink=stage=>{const m=pair('sam','ip',stage),p=m.players[0];airborne(p,m.edge+4,-4.7,-6);p.jumps=0;p.recovered=true;let n=0;while(p.stocks===3&&n<400){step(m);n++}return n}
 assert.ok(sink('beach')>sink('hq')*2,sink('beach')+' vs '+sink('hq'))
 const m=pair('sam','ip','beach'),p=m.players[0];airborne(p,m.edge+3,-4.7,-6);p.jumps=0;p.recovered=true;step(m,20);assert.equal(p.jumps,1);step(m,1,{jump:true});assert.ok(p.vy>5)
})
test('a firewall blocks a hit, shoves the attacker and then needs a rest',()=>{
 const m=pair('sam','nathan'),[p,q]=m.players;p.x=-.7;q.x=.7
 step(m,1,{},{down:true,special:true});step(m,1,{hit:true});step(m,14);assert.equal(q.damage,0);assert.ok(p.x<-.7)
 step(m,60);step(m,1,{},{down:true,special:true});assert.equal(q.defense,0)
})
test('taunts play and any action cancels them',()=>{
 for(const {id} of roster){const m=pair(id,'sam'),p=m.players[0];step(m,1,{taunt:true});assert.ok(p.taunt>0);step(m,1,{x:1});assert.equal(p.taunt,0)}
})
test('IP can eat anyone, including someone asleep',()=>{
 for(const {id} of roster){const m=pair('ip',id),[p,q]=m.players;p.x=-1;q.x=1;p.buff=1000;q.locked=200;q.lockKind='speech';step(m,1,{ult:true});step(m,60);assert.ok(q.eaten,id);assert.equal(q.locked,0)}
})
// ---- Controllers
const ds5='DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'
function pad(index,down=[],axes=[0,0,0,0],more={}){return {index,id:ds5,mapping:'standard',connected:true,axes,buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)})),...more}}
test('a pad joins on a press, not by lying there, and the join press does nothing else',()=>{
 const c=new Controllers();assert.deepEqual(c.poll([pad(0)]),[]);assert.deepEqual(c.poll([null,pad(1,[7])]),[]);c.poll([pad(0),pad(1,[7])])
 assert.equal(c.kind(0),undefined)
 const e=c.poll([pad(0,[0]),pad(1,[7])]);assert.equal(e[0].kind,'join');assert.equal(e[0].name,'PS5 controller');assert.equal(c.input(0).special,false)
 c.poll([pad(0)]);c.poll([pad(0,[0])]);assert.equal(c.input(0).special,true);c.poll([pad(0,[0])]);assert.equal(c.input(0).special,false)
})
const join=(...n)=>{const c=new Controllers();c.poll(n.map(i=>pad(i)));for(const i of n){c.poll(n.map(j=>pad(j,i===j?[0]:[])));c.poll(n.map(j=>pad(j)))}return c}
test('when player one drops out, player two keeps their own fighter',()=>{
 const c=join(0,1);let e=c.poll([null,pad(1,[1])]);assert.deepEqual(e.map(x=>[x.kind,x.seat]),[['lost',0]])
 assert.equal(c.input(1).hit,true);assert.equal(c.input(0).hit,false)
 e=c.poll([pad(0),pad(1)]);assert.deepEqual(e.map(x=>[x.kind,x.seat]),[['back',0]])
 c.poll([null,pad(1)]);c.poll([null,pad(1),pad(2)]);e=c.poll([null,pad(1),pad(2,[0])]);assert.deepEqual(e.map(x=>[x.kind,x.seat]),[['back',0]])
})
test('four pads each get their own seat and a fifth is turned away',()=>{
 const c=join(0,1,2,3);assert.deepEqual([0,1,2,3].map(i=>c.kind(i)),['ps','ps','ps','ps'])
 c.poll([pad(0),pad(1),pad(2,[1]),pad(3)]);assert.deepEqual([0,1,2,3].map(i=>c.input(i).hit),[false,false,true,false])
 const five=[0,1,2,3,4].map(i=>pad(i));c.poll(five);five[4]=pad(4,[0]);assert.equal(c.poll(five)[0].kind,'full')
})
test('PS5 buttons, sticks and flicks map to the right actions',()=>{
 const press=b=>{const c=join(0);c.poll([pad(0,[b])]);return c.input(0)},tilt=axes=>{const c=join(0);c.poll([pad(0,[],axes)]);return c.input(0)}
 // Smash style unless told otherwise: right button hits, bottom one is special, the other two jump.
 assert.equal(layout(),'smash');assert.ok(press(1).hit&&press(1).hold&&press(0).special&&press(2).jump&&press(3).jump&&press(5).ult&&press(6).dodge&&press(7).dodge&&press(4).taunt);assert.equal(roleGlyph('ps','attack'),'○')
 setLayout('classic');assert.ok(press(0).jump&&press(1).special&&press(2).hit&&press(3).ult&&press(5).dodge&&press(7).dodge&&press(4).taunt);assert.equal(roleGlyph('ps','attack'),'□');setLayout('smash')
 assert.equal(tilt([.2,0,0,0]).x,0);assert.ok(tilt([.45,0,0,0]).x<.6);assert.equal(tilt([-1,.4,0,0]).x,-1);assert.equal(tilt([1,.6,0,0]).down,false);assert.equal(tilt([0,1,0,0]).down,true)
 const side=tilt([0,0,1,0]);assert.ok(side.hit&&side.hold&&side.x===1);const up=tilt([0,0,0,-1]);assert.ok(up.hit&&up.up)
})
test('Sony pads work even where the browser does not remap them',()=>{
 const raw=(down,axes=[0,0,0,0,0,0,0,0,0,1.28])=>[...buttonsOf({...pad(0,down,axes),mapping:'',buttons:Array.from({length:14},(_,i)=>({pressed:down.includes(i),value:0}))})]
 assert.deepEqual(raw([1]),['south']);assert.deepEqual(raw([0]),['west']);assert.deepEqual(raw([],[0,0,0,0,0,0,0,0,0,-1]),['up']);assert.deepEqual(raw([],[0,0,0,0,0,0,0,0,0,-.43]),['right'])
})
test('the music never plays a wrong-key lead note and always moves forward',()=>{
 const node=new Proxy(function(){},{get:(t,k)=>k==='sampleRate'?48000:k==='currentTime'?0:k===Symbol.toPrimitive?()=>0:k==='getChannelData'?()=>new Float32Array(48000):node,apply:()=>node,set:()=>true})
 const m=createMusic(node,node,node)
 for(const song of [menuSong,...stages.map(s=>s.music)]){
  const scale=song.feel==='menu'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10,11]
  for(const part of m.parts(song)){assert.equal(part.lead.length,part.chords.length);for(const bar of part.lead){let end=0;for(const [s,len,n] of bar){assert.ok(s>=end&&s+len<=16);end=s+len;assert.ok(scale.includes(n%12),song.feel+' '+n)}}}
  for(let n=0;n<600;n++)assert.ok(m.step(song,m.parts(song),n,n,1)>0)
 }
})
