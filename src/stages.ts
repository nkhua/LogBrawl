import type {Song} from './music.ts'
// Every map. Add an entry here and it appears on the map select screen with its own thumbnail.
// Units are the same as the fighters': the tallest is 2.85.
export type Floor={x:number,y:number,r:number} // centre, height and half-width
export type Stage={
 id:string,name:string,blurb:string
 floors:Floor[]        // floors[0] is the main one: keep it at x 0, y 0. Its ends are the ledges.
 // Leaving this box is a KO. The bottom is deep on purpose, so anyone who keeps a jump and a recovery can come back
 // from nearly anywhere below the ledge.
 blast:{x:number,top:number,bottom:number}
 ground:number,respawn:number // where falling fighters hit the dirt, and where they come back in
 dust:[string,string]  // what gets kicked up down there
 water?:[string,string] // a lake down there instead: its colour near the surface, then further down
 open?:boolean         // the floor runs off both sides of the screen. Nobody can fall, only be knocked out of the picture
 light:[number,number,number] // multiplies the platforms and the fighters
 music:Song
 drift:string[]        // colours of the leaves blowing past, if any
}
// art/maps.py paints three files per map: the backdrop map-<id>, one cut-out holding every platform, set-<id>, and the
// ride back in, lift-<id>.
const day:[number,number,number]=[1,1,1]
export const stages:Stage[]=[
 {id:'hq',name:"HQ - Jovin's Basement",blurb:'Ping-pong perch, mini fridge, the TV and one hanging shelf.',
  floors:[{x:0,y:0,r:10},{x:-7,y:2.9,r:1.98},{x:-3.1,y:1.7,r:0.95},{x:0.6,y:5.3,r:2.5},{x:7,y:3.7,r:1.74}],
  blast:{x:16,top:14,bottom:-8.6},ground:-8,respawn:7.4,light:day,
  music:{bpm:144,key:0,lead:'square',feel:'drive'},dust:['#e2a261','#8d4f24'],drift:[]},
 {id:'school',name:'Aldershot High School',blurb:'Climb the bleachers to the scoreboard. Own the goalpost.',
  floors:[{x:0,y:0,r:10.6},{x:-8.4,y:1.5,r:1.4},{x:-6.1,y:2.9,r:1.4},{x:-3.8,y:4.3,r:1.4},{x:1.4,y:5.8,r:2},{x:6.1,y:3.6,r:2.1}],
  blast:{x:16.6,top:14.5,bottom:-8.6},ground:-8,respawn:7.8,light:day,
  music:{bpm:156,key:5,lead:'square',feel:'drive'},dust:['#7ccf5a','#8a5a36'],drift:['#e0912f','#c2552e']},
 {id:'wingers',name:'Right Wingers Lot',blurb:'No edges. You can only be knocked out the sides or the top.',open:true,
  floors:[{x:0,y:0,r:20},{x:-6.94,y:1.85,r:0.98},{x:-3.75,y:3.5,r:1.35},{x:0,y:4.7,r:2.1},{x:2.75,y:1.5,r:1.1},{x:6.7,y:2.75,r:1.78}],
  blast:{x:14.6,top:14,bottom:-8.6},ground:-8,respawn:7,light:[.93,.92,1],
  music:{bpm:138,key:-2,lead:'sawtooth',feel:'night'},dust:['#8f8aa8','#4b4866'],drift:[]},
 {id:'beach',name:'Burlington Beach',blurb:'The smallest map: a pier over the lake. The snack bar roof is prime real estate.',
  floors:[{x:0,y:0,r:8.6},{x:-5.6,y:3.05,r:1.26},{x:0,y:4.2,r:2.3},{x:5,y:2.35,r:1.25}],
  blast:{x:14.8,top:13.5,bottom:-8.6},ground:-4.6,respawn:6.6,light:day,
  music:{bpm:148,key:7,lead:'triangle',feel:'drive'},dust:['#fff0c4','#d9a862'],water:['#2fc4e2','#0c5f9e'],drift:[]},
 {id:'plains',name:"Wendy's Lot on Plains",blurb:'The widest map. One big sign, and a drive-thru on each side.',
  floors:[{x:0,y:0,r:11.2},{x:0,y:3.6,r:3.6},{x:-7.6,y:2.3,r:1.5},{x:7.5,y:3,r:1.9}],
  blast:{x:17.2,top:13.5,bottom:-8.6},ground:-8,respawn:6.4,light:[1,.96,.94],
  music:{bpm:152,key:2,lead:'square',feel:'drive'},dust:['#a58ba8','#5c4869'],drift:['#ff8a2b','#ffa93d']},
 {id:'gas',name:'Esso by Aldershot',blurb:'Three pumps below, a whole second floor above.',
  floors:[{x:0,y:0,r:10.2},{x:-4.2,y:1.85,r:0.86},{x:0,y:1.85,r:0.86},{x:4.2,y:1.85,r:0.86},{x:0,y:4.6,r:6},{x:-8.4,y:1.7,r:1.15},{x:8.6,y:3.3,r:1.2}],
  blast:{x:16.2,top:14,bottom:-8.6},ground:-8,respawn:6.8,light:[.95,.94,1],
  music:{bpm:134,key:-5,lead:'sawtooth',feel:'night'},dust:['#a8a4c2','#5b5880'],drift:[]},
 {id:'mcneill',name:'McNeill House',blurb:'Where Log got bitched.',
  floors:[{x:0,y:0,r:9.6},{x:-6.3,y:3.4,r:2.3},{x:-2.3,y:1.8,r:.88},{x:0,y:5.6,r:2.2},{x:2.2,y:1.35,r:1.06},{x:6.3,y:3.4,r:2.3}],
  blast:{x:15.6,top:14,bottom:-8.6},ground:-8,respawn:7.6,light:[1,.98,.96],
  music:{bpm:140,key:3,lead:'triangle',feel:'drive'},dust:['#efe6d6','#9a8f86'],drift:[]},
]
export const stageOf=(id:string)=>stages.find(s=>s.id===id)??stages[0]
