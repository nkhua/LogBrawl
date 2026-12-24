import type {Fighter} from './game'

export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export function ease(a:number,b:number,t:number){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}

// Frame indices follow the illustrated four-column sheets.
// The first contact frame matches the hit window in Match.tick.
export function frameFor(p:Fighter){
 if(p.hang)return 15
 if(p.stun)return 14
 if(p.attack){
  if(p.move==='up')return 15
  if(p.move==='dash'){
   if(p.attack>28)return 8
   if(p.attack<5)return 1
   return p.ip?12+Math.floor(p.attack/5)%2:p.attack>24?12:13
  }
  if(p.attack>18)return 8
  if(p.attack>16)return 9
  if(p.attack>=8)return 10
  return p.attack>=4?11:1
 }
 if(!p.ground)return p.vy>0?2:3
 if(p.landing>6)return 1
 if(p.run>0)return 4+Math.floor(p.stride*2/Math.PI)%4
 return 0
}
