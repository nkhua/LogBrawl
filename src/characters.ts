import {sam,ip,nathan,owen,jovin,ethan,type Set} from './moves.ts'
// Every fighter. Add an entry here plus its art in looks.ts and it appears on the select screen.
export type Ult='crowd'|'cookie'|'speech'|'bounce'|'friend'|'bed'
export type Character={
 id:string,name:string,title:string
 trait:string          // the one line that sets him apart, for the select screen
 speed:number,grip:number // running speed, and how fast he gets there, stops and turns. Average is about 6 and 1
 air:number            // steering speed in the air
 dash:number           // speed of the ground special
 jump:number,rise:number // launch speed of jumps and of the air recovery
 gravity:number        // how fast he falls when nobody hit him. Average is 26
 jumps?:number         // 2 unless he gets more
 haste:number          // how fast his moves play. Above 1 starts and recovers sooner
 weight:number         // how much knockback is felt. Above 1 flies further
 armour?:number        // launches weaker than this don't stop his side attack
 spike:number          // tick when the falling attack starts to drop
 stride:number         // run cycle speed
 slam?:boolean         // falling attack shakes the floor on landing
 firewall?:boolean     // down + special raises a shield
 style:'water'|'spark' // look of trails and hits
 ult:Ult,ultName:string,ultInfo:string
 bars:{power:number,speed:number,reach:number,weight:number} // out of 5, for the select screen
 moves:Set
}
export const roster:Character[]=[
 // The all-rounder everyone else is measured against. Long legs, honest numbers.
 {id:'sam',name:'Hogarth',title:'Too cool to use his hands',trait:'All-rounder with long kicks',
  speed:6.5,grip:1.05,air:6.2,dash:9.8,jump:13.4,rise:14.4,gravity:26,haste:1,weight:1,spike:9,stride:2.8,
  style:'spark',ult:'crowd',ultName:'Heartbreaker',ultInfo:'A stampede of fans flattens everyone in front of him.',bars:{power:3,speed:3,reach:4,weight:3},moves:sam},
 // Slow on his feet, at home off the ground: he glides, drifts and hits like a wave.
 {id:'ip',name:'IP',title:'Swims hard, eats harder',trait:'Heavy hitter, swims through the air',
  speed:4.9,grip:.75,air:7.6,dash:11.6,jump:12.8,rise:14.6,gravity:22.5,haste:.95,weight:.86,spike:10,stride:3.6,slam:true,
  style:'water',ult:'cookie',ultName:'Cookie Monster',ultInfo:'20 seconds of size and power. Press it again up close to swallow someone.',bars:{power:4,speed:2,reach:3,weight:4},moves:ip},
 // Light and floaty with quick hands. Hard to keep out, hard to hit clean.
 {id:'nathan',name:'Sriracha',title:'Has a slide for this',trait:'Best recovery. Down + dash is a firewall',
  speed:6.1,grip:1.1,air:6.4,dash:10.4,jump:12.6,rise:16.6,gravity:21,haste:1.08,weight:1.05,spike:9,stride:3.1,firewall:true,
  style:'spark',ult:'speech',ultName:'Valedictorian',ultInfo:'A speech so long that everyone in earshot falls asleep.',bars:{power:3,speed:3,reach:3,weight:2},moves:nathan},
 // Slowest, heaviest, hits hardest, and jabs don't stop his wind-up.
 {id:'owen',name:'Tank',title:'Never skips leg day',trait:'Armoured side attack, barely moves',
  speed:4.3,grip:.6,air:4.4,dash:9.4,jump:14.2,rise:15.6,gravity:31,haste:.86,weight:.89,armour:10,spike:10,stride:3.3,slam:true,
  style:'spark',ult:'bounce',ultName:'Glute Overload',ultInfo:'Bounces around the whole map. Nothing can hurt him until it wears off.',bars:{power:5,speed:1,reach:2,weight:5},moves:owen},
 // Three jumps and no patience. Rarely hurts, never stops.
 {id:'jovin',name:'Jov1in',title:'Just a really good friend',trait:'Three jumps, fastest hands, throws footballs',
  speed:8.4,grip:1.7,air:7.8,dash:13,jump:14.4,rise:15,gravity:29,jumps:3,haste:1.2,weight:1.12,spike:9,stride:2.9,
  style:'spark',ult:'friend',ultName:'Friend Zone',ultInfo:'His friend walks someone in front of him right off the map.',bars:{power:1,speed:5,reach:1,weight:1},moves:jovin},
 // Everything arrives late, and from much further away than it should.
 {id:'ethan',name:'Ethan',title:'Off duty since forever',trait:'Longest reach in the game, slow to swing',
  speed:5.4,grip:.8,air:5.4,dash:10,jump:13,rise:15.2,gravity:23.5,haste:.92,weight:.97,spike:10,stride:3.3,slam:true,
  style:'spark',ult:'bed',ultName:'Seven Hours in Bed',ultInfo:'A wake-up slap that stuns someone in front of him.',bars:{power:3,speed:2,reach:5,weight:3},moves:ethan},
]
export const hops=(p:{id:string})=>character(p.id).jumps??2
export const character=(id:string)=>roster.find(c=>c.id===id)??roster[0]
export const kit=(p:{id:string})=>character(p.id)
export const wet=(p:{id:string})=>kit(p).style==='water'
export const eats=(p:{id:string})=>kit(p).ult==='cookie'
