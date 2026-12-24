// Move data for both fighters. All times are 60 Hz ticks since the button press.
// Distances are stage units, measured from the attacker's feet and facing direction.
export type MoveId='throw'|'jab1'|'jab2'|'jab3'|'heavy'|'low'|'nair'|'uair'|'dair'|'dash'|'up'
export type Hit={
 from:number,to:number      // active window, inclusive
 x:number,y:number,w:number,h:number // box centre and half extents
 dmg:number,base:number,grow:number  // knockback = base + grow * victim% / 100
 angle:number               // degrees above horizontal, negative spikes
 radial?:boolean            // launch away from the attacker rather than forwards
}
export type Move={name:string,len:number,hits:Hit[],next?:MoveId,cancel?:number,charge?:number,air?:boolean}
export type Set=Record<Exclude<MoveId,'throw'>,Move>&{throw?:Move}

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
 nair:{name:'Belly flop',len:29,air:true,hits:[{from:5,to:17,x:.1,y:.8,w:1.25,h:.6,dmg:9,base:7,grow:8,angle:42,radial:true}]},
 uair:{name:'Breach',len:25,air:true,hits:[{from:5,to:12,x:0,y:2.4,w:1,h:.8,dmg:9,base:9.5,grow:7.5,angle:84,radial:true}]},
 dair:{name:'Cannonball',len:36,air:true,hits:[{from:10,to:26,x:0,y:.6,w:.8,h:.85,dmg:13,base:8.5,grow:9.5,angle:-76,radial:true}]},
 dash:{name:'Freestyle',len:36,hits:[{from:7,to:22,x:.5,y:.95,w:1.15,h:.7,dmg:11,base:9.5,grow:8.5,angle:45}]},
 up:{name:'Dolphin leap',len:28,air:true,hits:[{from:3,to:13,x:0,y:2,w:.95,h:1,dmg:9,base:9,grow:6.5,angle:80,radial:true}]},
}

// Build a set from another one, changing only what differs. Hit fields go straight on the first hit.
type Change=Partial<Omit<Move,'hits'>&Hit>
function vary(from:Set,changes:Partial<Record<MoveId,Change>>):Set{
 const out={} as Set
 for(const id of Object.keys(from) as (keyof Set)[]){
  const m=from[id]!,{name,len,charge,cancel,air,next,...hit}=changes[id]??{}
  const top=Object.fromEntries(Object.entries({name,len,charge,cancel,air,next}).filter(([,v])=>v!==undefined))
  out[id]={...m,...top,hits:[{...m.hits[0],...hit}]}
 }
 return out
}
// Quick hands, light hits. The laptop is the exception.
export const nathan=vary(ip,{
 jab1:{name:'Quick jab',len:15,cancel:7,from:3,to:5,y:1.75,x:1.1,dmg:4},jab2:{name:'Cross',len:18,cancel:9,from:4,to:6,y:1.75,x:1.2,dmg:5},
 jab3:{name:'Mic drop',len:28,from:6,to:9,y:1.6,dmg:8,base:9.5,grow:10},
 heavy:{name:'Laptop slam',len:39,charge:12,from:15,to:18,x:1.5,y:1.5,w:1.05,dmg:16,base:10.5,grow:16},
 low:{name:'Leg sweep',len:26,from:6,to:10,x:.9,y:.6,w:1,dmg:7},nair:{name:'Flying cross',from:5,to:12,x:.95,y:1.6,w:.95,h:.65,radial:false,dmg:9,base:7.2,grow:8.4},
 uair:{name:'Hands up',dmg:10,grow:8},dair:{name:'Hard launch',len:33,from:9,to:20,y:.3,dmg:11,grow:9},
 dash:{name:'Shoulder rush',dmg:12,grow:9.5,x:.6,y:1.1,w:.95,h:.8},up:{name:'Drone lift',dmg:6,from:3,to:15,y:2.6}})
// Slow, heavy palms with real reach.
export const owen=vary(ip,{
 jab1:{name:'Palm',len:19,y:1.6,x:1.15,dmg:5},jab2:{name:'Double palm',len:23,y:1.7,x:1.25,w:.8,dmg:6},jab3:{name:'Discharge',len:35,from:8,to:11,y:1.6,x:1.25,dmg:9,grow:9.5},
 heavy:{name:'Crash cart',len:46,charge:12,from:15,to:18,x:1.35,y:1.6,w:1.05,dmg:18,grow:15.5},
 low:{name:'Leg day',len:30,x:.9,y:.6,w:1.05,dmg:10},nair:{name:'Body slam',from:6,to:18,x:0,y:1.1,w:1.2,h:.85,dmg:10},
 uair:{name:'Overhead press',dmg:11,from:6,to:12},dair:{name:'Glute drop',len:38,dmg:14,grow:10,w:.9},
 dash:{name:'Linebacker',dmg:12,x:.6,y:1.1,w:1,h:.85},up:{name:'Box jump',dmg:10}})
// Fastest feet. Throws from range, tackles up close.
export const jovin:Set={...vary(sam,{
 jab1:{name:'Knee',dmg:3,x:.8,y:1.2},jab2:{name:'Stiff arm',dmg:4,x:1.15,y:1.05,w:.85,h:.6},jab3:{name:'Shoulder pop',dmg:7,x:1.1,y:1.1,h:.7},
 heavy:{name:'Truck stick',len:39,dmg:14,x:1.3,y:1.05,w:1.05,h:.7,grow:13.5},low:{name:'Slide',dmg:7},
 nair:{name:'Hurdle',x:.8,y:1.1,w:1,h:.8,dmg:9,grow:8.5},uair:{name:'Touchdown',y:2.4,x:0,w:1,dmg:8,from:5,to:12},dair:{name:'Spike',dmg:10},
 dash:{name:'Blitz',dmg:10,x:.7,w:1.05},up:{name:'Jump ball',dmg:7}}),
 throw:{name:'Spiral',len:26,hits:[{from:9,to:9,x:0,y:0,w:0,h:0,dmg:7,base:6.5,grow:5,angle:28}]}}
// The rescue float gives him the longest arms in the game.
export const ethan=vary(sam,{
 jab1:{name:'Float poke',len:17,dmg:4,x:1.1,y:1.5,w:.8},jab2:{name:'Float swat',len:21,from:5,to:8,dmg:5,x:1.4,y:1.65,w:.95},jab3:{name:'Rescue swing',len:32,from:7,to:10,dmg:7,x:1.45,y:1.6,w:1,h:.65},
 heavy:{name:'Lifeline',len:42,charge:12,from:15,to:18,dmg:15,grow:14.5,x:1.55,y:1.6,w:1.2,h:.65},low:{name:'Wet floor',len:28,dmg:8},
 nair:{name:'Buoy',to:14,x:1.1,y:1.5,w:1.05,h:.7,from:5,dmg:9,base:7,grow:8.3},uair:{name:'Whistle blow',y:2.4,x:0,w:1.1,dmg:10,grow:8.5},dair:{name:'Sweatpants drop',len:36,from:10,to:26,dmg:12,y:.6,w:.85,h:.85},
 dash:{name:'Beach sprint',dmg:11},up:{name:'High tide',dmg:8}})
