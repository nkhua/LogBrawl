import type {Song} from './music.ts'
// Every map. Add an entry here and it appears on the map select screen with its own thumbnail.
// Units are the same as the fighters': Sam is 2.85 tall.
export type Floor={x:number,y:number,r:number // centre, height and half-width of a log
 sway?:number,period?:number}                  // drifts side to side by this much, over this many seconds
export type Stage={
 id:string,name:string,blurb:string
 floors:Floor[]        // floors[0] is the main log: keep it at x 0, y 0. Its ends are the ledges.
 blast:{x:number,top:number,bottom:number} // leaving this box is a KO
 water:number,respawn:number
 art:string            // background in public/, without the extension
 sky:[number,number,number],light:[number,number,number] // multiply the background and the actors
 moon?:boolean,sun?:boolean
 music:Song
 shallow:string,deep:string,drift:string[] // water colours, then the colours of whatever floats past
}
export const stages:Stage[]=[
 {id:'falls',name:'Timber Falls',blurb:'Two side logs. The fair fight.',
  floors:[{x:0,y:0,r:7},{x:-5,y:3.15,r:1.5},{x:5,y:3.15,r:1.5}],
  blast:{x:13,top:12,bottom:-4.6},water:-1.25,respawn:5.4,art:'lake',sky:[1,1,1],light:[1,1,1],
  music:{bpm:150,key:4,lead:'square',feel:'drive'},
  shallow:'#1abde6',deep:'#055ca8',drift:['#9ed13a','#e8a53a']},
 {id:'moonlight',name:'Moonlit Stack',blurb:'Short log, three perches. Fight upward.',
  floors:[{x:0,y:0,r:5.6},{x:-3.5,y:2.9,r:1.4},{x:3.5,y:2.9,r:1.4},{x:0,y:5.5,r:1.4}],
  blast:{x:12,top:13.5,bottom:-4.6},water:-1.25,respawn:7.6,art:'lake',sky:[.2,.27,.52],light:[.8,.86,1.06],moon:true,
  music:{bpm:132,key:2,lead:'triangle',feel:'night'},
  shallow:'#2c5fae',deep:'#0b1c4d',drift:['#fff3a0','#d8ff8a']},
 {id:'drift',name:'Sunset Drift',blurb:'One wandering log. Mind the gaps.',
  floors:[{x:0,y:0,r:6.3},{x:0,y:3.2,r:1.9,sway:4.3,period:9}],
  blast:{x:12.6,top:12,bottom:-4.6},water:-1.25,respawn:5.8,art:'lake',sky:[1.12,.66,.6],light:[1.04,.93,.9],sun:true,
  music:{bpm:160,key:-3,lead:'sawtooth',feel:'drive'},
  shallow:'#f08a5d',deep:'#6a2c70',drift:['#ff8a4c','#ffd166']},
]
export const stageOf=(id:string)=>stages.find(s=>s.id===id)??stages[0]
