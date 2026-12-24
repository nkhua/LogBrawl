import {sam,ip,nathan,owen,jovin,ethan,type Set} from './moves.ts'
// Every fighter. Add an entry here plus its art in looks.ts and it appears on the select screen.
export type Ult='crowd'|'cookie'|'speech'|'bounce'|'friend'|'bed'
export type Character={
 id:string,name:string,title:string
 speed:number          // running speed. Average is about 6
 dash:number           // speed of the ground special
 jump:number,rise:number // launch speed of jumps and of the air recovery
 weight:number         // how much knockback is felt. Above 1 flies further
 spike:number          // tick when the falling attack starts to drop
 stride:number         // run cycle speed
 slam?:boolean         // falling attack shakes the log on landing
 firewall?:boolean     // down + special raises a shield
 style:'water'|'spark' // look of trails and hits
 ult:Ult,ultName:string
 bars:{power:number,speed:number,reach:number,weight:number} // out of 5, for the select screen
 moves:Set
}
export const roster:Character[]=[
 {id:'sam',name:'Sam',title:'Too cool to use his hands',speed:6.2,dash:9.6,jump:13.4,rise:14.4,weight:1,spike:9,stride:2.8,
  style:'spark',ult:'crowd',ultName:'Heartbreaker',bars:{power:3,speed:4,reach:5,weight:2},moves:sam},
 {id:'ip',name:'IP',title:'Swims hard, eats harder',speed:5.4,dash:11,jump:13.4,rise:14.4,weight:.92,spike:10,stride:3.45,slam:true,
  style:'water',ult:'cookie',ultName:'Cookie Monster',bars:{power:4,speed:3,reach:3,weight:4},moves:ip},
 {id:'nathan',name:'Nathan',title:'Has a slide for this',speed:6.3,dash:10.5,jump:13.4,rise:15.6,weight:.96,spike:9,stride:3.1,firewall:true,
  style:'spark',ult:'speech',ultName:'Valedictorian',bars:{power:2,speed:4,reach:3,weight:3},moves:nathan},
 {id:'owen',name:'Owen',title:'Never skips leg day',speed:5.3,dash:9.8,jump:13.2,rise:14.2,weight:.86,spike:10,stride:2.9,slam:true,
  style:'spark',ult:'bounce',ultName:'Glute Overload',bars:{power:5,speed:2,reach:4,weight:5},moves:owen},
 {id:'jovin',name:'Jovin',title:'Just a really good friend',speed:7.1,dash:12,jump:14.2,rise:15,weight:1.04,spike:9,stride:3.35,
  style:'spark',ult:'friend',ultName:'Friend Zone',bars:{power:2,speed:5,reach:3,weight:1},moves:jovin},
 {id:'ethan',name:'Ethan',title:'Off duty since forever',speed:5.9,dash:10.5,jump:13.6,rise:15,weight:.96,spike:10,stride:3.15,slam:true,
  style:'spark',ult:'bed',ultName:'Seven Hours in Bed',bars:{power:3,speed:3,reach:5,weight:3},moves:ethan},
]
export const character=(id:string)=>roster.find(c=>c.id===id)??roster[0]
export const kit=(p:{id:string})=>character(p.id)
export const wet=(p:{id:string})=>kit(p).style==='water'
export const eats=(p:{id:string})=>kit(p).ult==='cookie'
