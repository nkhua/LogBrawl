import {sam,ip,type Move,type MoveId} from './moves.ts'
// Every fighter. Add an entry here plus its art in looks.ts and it appears on the select screen.
export type Character={
 id:string,name:string,title:string
 speed:number          // running speed. Average is about 6
 dash:number           // speed of the ground special
 weight:number         // how much knockback is felt. Above 1 flies further
 spike:number          // tick when the falling attack starts to drop
 stride:number         // run cycle speed
 slam?:boolean         // falling attack makes a splash on landing
 style:'water'|'spark' // look of trails and hits
 ult:'crowd'|'cookie',ultName:string
 bars:{power:number,speed:number,reach:number,weight:number} // out of 5, for the select screen
 moves:Record<MoveId,Move>
}
export const roster:Character[]=[
 {id:'sam',name:'Sam',title:'Too cool to use his hands',speed:6.2,dash:9.6,weight:1,spike:9,stride:2.8,
  style:'spark',ult:'crowd',ultName:'Heartbreaker',bars:{power:3,speed:5,reach:5,weight:2},moves:sam},
 {id:'ip',name:'IP',title:'Swims hard, eats harder',speed:5.4,dash:11,weight:.92,spike:10,stride:3.45,slam:true,
  style:'water',ult:'cookie',ultName:'Cookie Monster',bars:{power:5,speed:3,reach:3,weight:4},moves:ip},
]
export const character=(id:string)=>roster.find(c=>c.id===id)??roster[0]
export const kit=(p:{id:string})=>character(p.id)
export const wet=(p:{id:string})=>kit(p).style==='water'
export const eats=(p:{id:string})=>kit(p).ult==='cookie'
