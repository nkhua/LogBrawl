import type {Song} from './music.ts'
// Every map. Add an entry here and it appears on the map select screen with its own thumbnail.
// Units are the same as the fighters': Sam is 2.85 tall.
export type Floor={x:number,y:number,r:number // centre, height and half-width of a log
 sway?:number,period?:number}                  // drifts side to side by this much, over this many seconds
export type Stage={
 id:string,name:string,blurb:string
 floors:Floor[]        // floors[0] is the main log: keep it at x 0, y 0. Its ends are the ledges.
 // Leaving this box is a KO. The bottom is deep on purpose: a double jump and a recovery together climb about 7.5,
 // so anyone who keeps both can come back from nearly anywhere below the ledge.
 blast:{x:number,top:number,bottom:number}
 water:number,respawn:number
 art:string            // background in public/, without the extension
 // Maps painted by art/maps.py bring their own platforms: set-<id> is one cut-out holding every floor, lift-<id> the
 // ride back in. Without it, floors are drawn as logs.
 set?:boolean
 dust?:[string,string] // solid ground below instead of water: what gets kicked up when someone hits it
 sky:[number,number,number],light:[number,number,number] // multiply the background and the actors
 moon?:boolean,sun?:boolean
 music:Song
 shallow?:string,deep?:string,drift:string[] // water colours, then the colours of the leaves blowing past, if any
}
const day:[number,number,number]=[1,1,1]
export const stages:Stage[]=[
 // Burlington. Nothing moves; every place has its own shape.
 {id:'hq',name:"HQ - Jovin's Basement",blurb:'The table, the ping-pong perch, the TV.',set:true,
  floors:[{x:0,y:0,r:6.6},{x:-4.3,y:2.9,r:1.98},{x:4.45,y:3.7,r:1.74}],
  blast:{x:12.8,top:12,bottom:-8.6},water:-8,respawn:5.9,art:'map-hq',sky:day,light:day,
  music:{bpm:144,key:0,lead:'square',feel:'drive'},dust:['#e2a261','#8d4f24'],drift:[]},
 {id:'school',name:'Aldershot High School',blurb:'Climb the bleachers, own the goalpost.',set:true,
  floors:[{x:0,y:0,r:7.1},{x:-5.45,y:1.55,r:1.4},{x:-3.2,y:2.95,r:1.4},{x:3.7,y:3.6,r:1.8}],
  blast:{x:13.1,top:12,bottom:-8.6},water:-8,respawn:5.8,art:'map-school',sky:day,light:day,
  music:{bpm:156,key:5,lead:'square',feel:'drive'},dust:['#7ccf5a','#8a5a36'],drift:['#e0912f','#c2552e']},
 {id:'wingers',name:'Right Wingers Lot',blurb:'Two car roofs under one street lamp.',set:true,
  floors:[{x:0,y:0,r:6.3},{x:-4.14,y:1.85,r:.98},{x:4.35,y:2.75,r:1.78},{x:.35,y:4.2,r:1.5}],
  blast:{x:12.5,top:12.4,bottom:-8.6},water:-8,respawn:6.3,art:'map-wingers',sky:day,light:[.93,.92,1],
  music:{bpm:138,key:-2,lead:'sawtooth',feel:'night'},dust:['#8f8aa8','#4b4866'],drift:[]},
 {id:'beach',name:'Burlington Beach',blurb:'The smallest map. No room to run.',set:true,
  floors:[{x:0,y:0,r:5.7},{x:-3.35,y:3.05,r:1.26},{x:3.15,y:2.35,r:1.25}],
  blast:{x:12,top:12,bottom:-8.6},water:-8,respawn:5.5,art:'map-beach',sky:day,light:day,
  music:{bpm:148,key:7,lead:'triangle',feel:'drive'},dust:['#fff0c4','#d9a862'],drift:[]},
 {id:'plains',name:"Wendy's Lot on Plains",blurb:'The widest map, one big sign to hold.',set:true,
  floors:[{x:0,y:0,r:7.4},{x:0,y:3.45,r:2.85}],
  blast:{x:13.4,top:12,bottom:-8.6},water:-8,respawn:5.9,art:'map-plains',sky:day,light:[1,.96,.94],
  music:{bpm:152,key:2,lead:'square',feel:'drive'},dust:['#a58ba8','#5c4869'],drift:['#ff8a2b','#ffa93d']},
 {id:'gas',name:'Esso by Aldershot',blurb:'Pumps below, a whole second floor above.',set:true,
  floors:[{x:0,y:0,r:6.7},{x:-2.55,y:1.85,r:.86},{x:2.55,y:1.85,r:.86},{x:0,y:4.5,r:4.25}],
  blast:{x:12.8,top:13,bottom:-8.6},water:-8,respawn:6.6,art:'map-gas',sky:day,light:[.95,.94,1],
  music:{bpm:134,key:-5,lead:'sawtooth',feel:'night'},dust:['#a8a4c2','#5b5880'],drift:[]},
 // Back at the lake.
 {id:'falls',name:'Timber Falls',blurb:'Two side logs. The fair fight.',
  floors:[{x:0,y:0,r:7},{x:-5,y:3.15,r:1.5},{x:5,y:3.15,r:1.5}],
  blast:{x:13,top:12,bottom:-8.6},water:-4.4,respawn:5.4,art:'lake',sky:[1,1,1],light:[1,1,1],
  music:{bpm:150,key:4,lead:'square',feel:'drive'},
  shallow:'#1abde6',deep:'#055ca8',drift:['#9ed13a','#e8a53a']},
 {id:'moonlight',name:'Moonlit Stack',blurb:'Short log, three perches. Fight upward.',
  floors:[{x:0,y:0,r:5.6},{x:-3.5,y:2.9,r:1.4},{x:3.5,y:2.9,r:1.4},{x:0,y:5.5,r:1.4}],
  blast:{x:12,top:13.5,bottom:-8.6},water:-4.4,respawn:7.6,art:'lake',sky:[.2,.27,.52],light:[.8,.86,1.06],moon:true,
  music:{bpm:132,key:2,lead:'triangle',feel:'night'},
  shallow:'#2c5fae',deep:'#0b1c4d',drift:['#fff3a0','#d8ff8a']},
 {id:'drift',name:'Sunset Drift',blurb:'One wandering log. Mind the gaps.',
  floors:[{x:0,y:0,r:6.3},{x:0,y:3.2,r:1.9,sway:4.3,period:9}],
  blast:{x:12.6,top:12,bottom:-8.6},water:-4.4,respawn:5.8,art:'lake',sky:[1.12,.66,.6],light:[1.04,.93,.9],sun:true,
  music:{bpm:160,key:-3,lead:'sawtooth',feel:'drive'},
  shallow:'#f08a5d',deep:'#6a2c70',drift:['#ff8a4c','#ffd166']},
]
export const stageOf=(id:string)=>stages.find(s=>s.id===id)??stages[0]
