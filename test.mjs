import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,ultimateTicks} from './src/game.ts'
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
import {frameFor} from './src/motion.ts'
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
