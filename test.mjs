import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,ultimateTicks,roster,fighterIds,fighter,speechTicks,bounceTicks,slapTicks} from './src/game.ts'
function step(m,n=1,a={},b={}){for(let i=0;i<n;i++)m.tick([{x:0,...a},{x:0,...b}])}
test('auto grab, climb and intentional drop',()=>{
 for(const dir of [1,-1]){
  const m=new Match(),p=m.players[0]
  Object.assign(p,{x:dir*7.2,y:-.4,ground:false})
  step(m);assert.ok(p.hang)
  step(m,1,{x:-dir});assert.ok(p.ground);assert.equal(p.hang,0)
  Object.assign(p,{x:dir*7.2,y:-.4,ground:false,regrab:0})
  step(m);step(m,1,{down:true});step(m,3)
  assert.equal(p.hang,0);assert.ok(p.y< -1.6)
 }
})
test('jump onto platform then drop through',()=>{
 const m=new Match(),p=m.players[0];p.x=-5
 step(m,1,{jump:true});step(m,45);assert.equal(p.y,3.15)
 step(m,36,{down:true});assert.equal(p.y,0)
})
test('double jump and one upward recovery per airtime',()=>{
 const m=new Match(),p=m.players[0]
 step(m,1,{jump:true});step(m,8);step(m,1,{jump:true})
 assert.equal(p.jumps,0);step(m,1,{jump:true});assert.ok(p.vy<13)
 step(m,1,{special:true});assert.equal(p.move,'up');step(m,21)
 step(m,1,{special:true});assert.equal(p.move,'dash')
})
test('one hit per attack charges both meters',()=>{
 const m=new Match(),[p,q]=m.players;q.x=p.x+1.8
 step(m,1,{hit:true});step(m,23)
 assert.equal(q.damage,10);assert.equal(p.meter,22);assert.equal(q.meter,14)
})
test('IP on-stage ultimate pauses match then grants 1200 playable ticks',()=>{
 const m=new Match(true),p=m.players[0];p.meter=100
 step(m,1,{ult:true});step(m,ultimateTicks,{x:1})
 assert.equal(m.time,18000);assert.equal(p.buff,1200);assert.equal(p.meter,0)
 step(m,1199);assert.equal(p.buff,1);step(m);assert.equal(p.buff,0)
})
test('Sam launches only after the crowd attack',()=>{
 const m=new Match(),[p,q]=m.players;p.meter=100
 step(m,1,{ult:true});step(m,ultimateTicks-1);assert.equal(q.damage,0)
 step(m);assert.equal(q.damage,34);assert.ok(q.vx>10);assert.equal(m.time,18000)
})
test('three KOs end a match',()=>{
 const m=new Match();for(let i=0;i<3;i++){m.players[0].y=-5;step(m)}
 assert.equal(m.winner,1)
})
test('timeout uses stocks then damage',()=>{
 const m=new Match();m.time=1;m.players[0].damage=12;step(m);assert.equal(m.winner,1)
})
test('CPU engages and defeats an idle opponent on either fighter',()=>{
 for(const ip of [true,false]){
  const m=new Match(ip)
  for(let i=0;i<18000&&m.winner<0;i++)step(m,1,{},m.cpu())
  assert.equal(m.players[0].stocks,0);assert.equal(m.winner,1)
 }
})
import {frameFor,sleepStage} from './src/motion.ts'
test('full extension on the first damage tick, frozen through impact',()=>{
 for(const ip of [false,true]){
  const m=new Match(ip),[p,q]=m.players
  q.x=p.x+1.3
  step(m,1,{hit:true})
  assert.equal(frameFor(p),8)
  step(m,3);assert.equal(frameFor(p),9)
  step(m,2);assert.ok(q.damage>0)
  assert.equal(frameFor(q),14);assert.equal(frameFor(p),10)
  step(m,m.freeze);assert.equal(frameFor(p),10)
 }
})
test('pose selection covers sprint, takeoff, descent, landing and hanging',()=>{
 const m=new Match(),p=m.players[0]
 const frames=new Set()
 for(let i=0;i<24;i++){step(m,1,{x:1});frames.add(frameFor(p))}
 assert.equal(frames.size,4)
 step(m,1,{jump:true});assert.equal(frameFor(p),2)
 step(m,34);assert.equal(frameFor(p),3)
 while(!p.ground)step(m)
 assert.equal(frameFor(p),1)
 Object.assign(p,{x:7.3,y:-.2,ground:false});step(m);assert.equal(frameFor(p),15)
})

test('all six fighters can be selected independently with mirror matches and respawns',()=>{
 for(const a of fighterIds)for(const b of fighterIds){
  const m=new Match(a,b,7)
  assert.deepEqual(m.players.map(p=>p.id),[a,b])
  m.players[0].y=-5
  step(m)
  assert.equal(m.players[0].id,a)
  assert.equal(m.players[0].stocks,2)
  assert.equal(m.players[1].id,b)
 }
})

function activate(id,opponent='sam'){
 const m=new Match(id,opponent,42)
 m.players[0].meter=100
 step(m,1,{ult:true})
 assert.equal(m.ultimate,roster[id].cinematic)
 step(m,roster[id].cinematic)
 assert.equal(m.ultimate,0)
 assert.equal(m.time,18000)
 return m
}

test('Nathan stuns the rival for 240 gameplay ticks and releases accumulated knockback',()=>{
 const m=activate('nathan','ethan'),[p,q]=m.players
 assert.equal(q.locked,speechTicks)
 assert.equal(q.lockKind,'speech')
 const x=q.x,y=q.y
 step(m,10,{}, {x:1,jump:true,hit:true,special:true,ult:true})
 assert.equal(q.x,x);assert.equal(q.y,y);assert.equal(q.attack,0)
 p.x=q.x-1.4
 step(m,1,{hit:true});step(m,20)
 assert.ok(q.damage>0)
 assert.equal(q.x,x);assert.equal(q.y,y)
 assert.ok(q.deferredX>0)
 assert.equal(p.meter,0)
 step(m,15)
 p.meter=100
 step(m,1,{ult:true})
 assert.equal(m.ultimate,0)
 for(let i=0;i<500&&q.locked;i++)step(m)
 assert.equal(q.locked,0)
 assert.ok(q.vx>0)
 assert.equal(q.deferredX,0)
})

test('Nathan speech affects all active rivals regardless of location or active powers',()=>{
 const m=new Match('nathan','owen',1)
 // Exercise the area-wide completion rule with additional roster members.
 // The current playable match still uses two fighter slots.
 m.players.push(fighter('ip',1),fighter('jovin',-1),fighter('ethan',1))
 const [nathan,owen,ip,jovin,ethan]=m.players
 owen.x=8;owen.y=5;owen.bounce=bounceTicks
 ip.x=-8;ip.y=4;ip.buff=600
 jovin.defense=30;jovin.guard=40
 ethan.stocks=0
 nathan.meter=100
 const inputs=m.players.map((_,i)=>({x:0,ult:i===0}))
 m.tick(inputs)
 assert.equal(m.ultimate,roster.nathan.cinematic)
 for(let i=0;i<roster.nathan.cinematic;i++)m.tick(m.players.map(()=>({x:0})))
 assert.equal(nathan.locked,0)
 assert.equal(ethan.locked,0)
 for(const p of [owen,ip,jovin]){
  assert.equal(p.locked,speechTicks)
  assert.equal(p.lockKind,'speech')
  assert.equal(p.damage,0)
 }
 assert.equal(owen.bounce,0)
 assert.equal(ip.buff,600)
 assert.equal(jovin.defense,0)
 assert.equal(m.time,18000)
})
test('all six fighters doze, slump, sleep, then wake without shortening the speech stun',()=>{
 for(const id of fighterIds){
  const m=new Match('nathan',id,17),[p,q]=m.players
  p.meter=100
  step(m,1,{ult:true})
  assert.equal(sleepStage(q,m.ultimateProgress),undefined)
  step(m,50)
  assert.equal(sleepStage(q,m.ultimateProgress),0,id)
  step(m,35)
  assert.equal(sleepStage(q,m.ultimateProgress),1,id)
  step(m,40)
  assert.equal(sleepStage(q,m.ultimateProgress),2,id)
  step(m,m.ultimate)
  assert.equal(sleepStage(q),2,id)
  assert.equal(q.locked,speechTicks)
  step(m,speechTicks-18)
  assert.equal(q.locked,18)
  assert.equal(sleepStage(q),3,id)
  step(m,18)
  assert.equal(q.locked,0)
  assert.equal(sleepStage(q),undefined)
  assert.equal(sleepStage(p),undefined)
 }
 const slap=activate('ethan','sam')
 assert.equal(sleepStage(slap.players[1]),undefined)
})

test('Nathan firewall blocks attacks and obeys its cooldown',()=>{
 const m=new Match('nathan','owen'),[p,q]=m.players
 q.x=p.x+1.3
 step(m,1,{down:true,special:true})
 assert.equal(p.defense,48)
 step(m,1,{}, {hit:true});step(m,20)
 assert.equal(p.damage,0)
 step(m,45)
 assert.equal(p.defense,0)
 assert.ok(p.defenseCooldown>0)
 step(m,1,{down:true,special:true})
 assert.equal(p.defense,0)
})

test('Owen bounces for eight gameplay seconds, damages on contact, and stays within the arena',()=>{
 const m=activate('owen','nathan'),[p,q]=m.players
 assert.equal(p.bounce,bounceTicks)
 p.x=0;p.y=.5;p.vx=4;p.vy=0
 q.x=.6;q.y=0
 step(m)
 assert.equal(q.damage,13)
 assert.ok(p.bounceCooldown>0)
 q.guard=1100
 const start=m.time
 for(let i=0;i<1000&&p.bounce;i++){
  step(m)
  assert.ok(Math.abs(p.x)<=6.25)
  assert.ok(p.y>=.4&&p.y<=5.8)
 }
 assert.equal(p.bounce,0)
 assert.equal(start-m.time,bounceTicks-1)
 assert.equal(p.stocks,3)
})

test('Jovin throws a real projectile and can hit an opponent beyond melee range',()=>{
 const m=new Match('jovin','sam'),[p,q]=m.players
 q.x=p.x+4.1
 step(m,1,{hit:true});step(m,8)
 assert.ok(m.footballs.length>0)
 step(m,30)
 assert.equal(q.damage,10)
 assert.equal(m.footballs.length,0)
 assert.equal(p.meter,22)
})

test('Jovin companion moves the rival during the scene and launches at its finish',()=>{
 const m=new Match('jovin','owen',2),[p,q]=m.players
 p.meter=100
 const startX=q.x
 step(m,1,{ult:true});step(m,roster.jovin.cinematic-1)
 assert.ok(q.x>startX)
 assert.equal(q.damage,0)
 step(m)
 assert.equal(q.damage,30)
 assert.ok(q.vx>0)
})

test('Ethan slaps and stuns the enemy for three seconds, then releases them',()=>{
 const m=activate('ethan','nathan'),[p,q]=m.players
 assert.equal(p.damage,0)
 assert.equal(q.damage,8)
 assert.equal(q.locked,slapTicks)
 assert.equal(q.lockKind,'slap')
 const x=q.x
 step(m,slapTicks-1,{}, {x:1,jump:true,ult:true})
 assert.equal(q.x,x);assert.equal(q.locked,1)
 step(m)
 assert.equal(q.locked,0)
 step(m,1,{}, {x:1})
 assert.ok(q.x>x)
})

test('all fighters have charged heavy attacks and taunts with active art poses',()=>{
 for(const id of fighterIds){
  const m=new Match(id,'sam'),[p,q]=m.players
  q.x=p.x+1.1
  step(m,1,{taunt:true});assert.ok(p.taunt)
  step(m,1,{hit:true,down:true});assert.equal(p.taunt,0)
  assert.equal(p.move,'heavy');assert.equal(frameFor(p),8)
  step(m,13)
  assert.ok(q.damage>=roster[id].damage+5,id)
  assert.equal(frameFor(p),10)
 }
})

test('CPU uses all six fighters and handles their unique mechanics',()=>{
 for(const id of fighterIds){
  const m=new Match('sam',id,2026)
  for(let i=0;i<19000&&m.winner<0;i++)step(m,1,{},m.cpu())
  assert.equal(m.winner,1,id)
 }
})

import {newFrames,atlasSizes} from './src/atlas-data.ts'
test('all generated atlases have valid, populated frame crops',()=>{
 for(const [id,frames] of Object.entries(newFrames)){
  const [width,height]=atlasSizes[id]??[1254,1254]
  assert.equal(frames.length,id.startsWith('sleep-')?12:id==='ult-props'||id==='ult-speech'?4:id.startsWith('ult-')?9:16)
  for(const [left,right,top,bottom,anchor] of frames){
   assert.ok(left>=0&&right<=width&&left<right,id)
   assert.ok(top>=0&&bottom<=height&&top<bottom,id)
   assert.ok(anchor>=left&&anchor<=right,id)
  }
 }
})
