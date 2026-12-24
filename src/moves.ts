// Move data for both fighters. All times are 60 Hz ticks since the button press.
// Distances are stage units, measured from the attacker's feet and facing direction.
export type MoveId='jab1'|'jab2'|'jab3'|'heavy'|'low'|'nair'|'uair'|'dair'|'dash'|'up'
export type Hit={
 from:number,to:number      // active window, inclusive
 x:number,y:number,w:number,h:number // box centre and half extents
 dmg:number,base:number,grow:number  // knockback = base + grow * victim% / 100
 angle:number               // degrees above horizontal, negative spikes
 radial?:boolean            // launch away from the attacker rather than forwards
}
export type Move={name:string,len:number,hits:Hit[],next?:MoveId,cancel?:number,charge?:number,air?:boolean}
type Set=Record<MoveId,Move>

export const sam:Set={
 jab1:{name:'Knee',len:16,cancel:8,next:'jab2',hits:[{from:4,to:6,x:.85,y:1.3,w:.55,h:.5,dmg:4,base:4,grow:1.2,angle:30}]},
 jab2:{name:'Snap kick',len:19,cancel:10,next:'jab3',hits:[{from:4,to:7,x:1.15,y:1.6,w:.8,h:.45,dmg:4,base:4.5,grow:1.2,angle:32}]},
 jab3:{name:'Roundhouse',len:30,hits:[{from:6,to:9,x:1.25,y:1.6,w:.9,h:.55,dmg:7,base:9,grow:8,angle:40}]},
 heavy:{name:'Golden boot',len:40,charge:10,hits:[{from:13,to:16,x:1.35,y:1.6,w:1.05,h:.6,dmg:14,base:9.5,grow:14,angle:38}]},
 low:{name:'Sweep',len:27,hits:[{from:6,to:10,x:1.1,y:.45,w:1,h:.5,dmg:8,base:11,grow:3.6,angle:80}]},
 nair:{name:'Flying kick',len:27,air:true,hits:[{from:5,to:13,x:.9,y:1.4,w:1,h:.6,dmg:9,base:7,grow:8,angle:40}]},
 uair:{name:'Flip kick',len:25,air:true,hits:[{from:5,to:13,x:.1,y:2.4,w:1.15,h:.9,dmg:9,base:9,grow:7.5,angle:82,radial:true}]},
 dair:{name:'Stomp',len:32,air:true,hits:[{from:9,to:20,x:0,y:.15,w:.65,h:.6,dmg:11,base:8,grow:9,angle:-78,radial:true}]},
 dash:{name:'Slide tackle',len:36,hits:[{from:7,to:22,x:.55,y:1,w:.95,h:.8,dmg:11,base:9.5,grow:8,angle:45}]},
 up:{name:'Spring',len:28,air:true,hits:[{from:3,to:13,x:0,y:2.1,w:.95,h:1,dmg:8,base:9,grow:6,angle:80,radial:true}]},
}
export const ip:Set={
 jab1:{name:'Jab',len:18,cancel:9,next:'jab2',hits:[{from:4,to:6,x:1,y:1.45,w:.65,h:.45,dmg:5,base:4,grow:1.2,angle:30}]},
 jab2:{name:'Slap',len:21,cancel:11,next:'jab3',hits:[{from:5,to:8,x:1.05,y:1.55,w:.7,h:.45,dmg:5,base:4.5,grow:1.2,angle:32}]},
 jab3:{name:'Backhand',len:33,hits:[{from:7,to:10,x:1.1,y:1.2,w:.85,h:.75,dmg:8,base:9,grow:9,angle:40}]},
 heavy:{name:'Tidal slap',len:44,charge:12,hits:[{from:15,to:18,x:1.2,y:1.5,w:1,h:.7,dmg:17,base:10,grow:15,angle:38}]},
 low:{name:'Scoop',len:29,hits:[{from:7,to:11,x:1,y:.6,w:.95,h:.6,dmg:9,base:11.5,grow:4,angle:80}]},
 nair:{name:'Belly flop',len:29,air:true,hits:[{from:5,to:17,x:.1,y:.8,w:1.25,h:.6,dmg:10,base:7.5,grow:8.5,angle:42,radial:true}]},
 uair:{name:'Breach',len:25,air:true,hits:[{from:5,to:12,x:0,y:2.4,w:1,h:.8,dmg:10,base:9.5,grow:8,angle:84,radial:true}]},
 dair:{name:'Cannonball',len:36,air:true,hits:[{from:10,to:26,x:0,y:.6,w:.8,h:.85,dmg:13,base:8.5,grow:9.5,angle:-76,radial:true}]},
 dash:{name:'Freestyle',len:36,hits:[{from:7,to:22,x:.5,y:.95,w:1.15,h:.7,dmg:11,base:9.5,grow:8.5,angle:45}]},
 up:{name:'Dolphin leap',len:28,air:true,hits:[{from:3,to:13,x:0,y:2,w:.95,h:1,dmg:9,base:9,grow:6.5,angle:80,radial:true}]},
}
export const movesOf=(isIp:boolean)=>isIp?ip:sam
