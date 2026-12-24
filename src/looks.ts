import {character} from './characters.ts'
import {atlasSizes,newFrames,type Frame} from './atlas-data.ts'
// Fighter sheets are cut four by four, always in this order:
//  0 idle   1 crouch    2 rise     3 fall
//  4-7 run
//  8 windup 9 strike a  10 strike b 11 follow-through
//  12-13 dash           14 hurt    15 arms up
export type Atlas={file:string,width:number,height:number,frames:Frame[]} // frame: left, right, top, foot line, standing-leg x
const grid=(rows:number[],bases:number[],anchors:number[],n:number):Frame[]=>bases.map((base,f)=>
 [Math.round(f%n*1254/n),Math.round((f%n+1)*1254/n),rows[Math.floor(f/n)],base,anchors[f]])
export const atlases:Record<string,Atlas>={
 sam:{file:'sam-frames',width:1254,height:1254,frames:grid([0,320,622,938],
  [312,312,310,308,608,615,609,615,932,932,932,932,1240,1243,1216,1244],
  [167,469,788,1091,165,468,788,1109,147,450,738,1080,150,470,786,1107],4)},
 ip:{file:'ip-frames',width:1254,height:1254,frames:grid([0,320,630,938],
  [309,309,296,301,605,613,610,614,928,928,928,928,1160,1168,1227,1244],
  [157,463,773,1099,159,464,781,1100,150,438,739,1078,151,465,781,1100],4)},
 // Sam's crowd running (0-2) and offering flowers (3-5), Sam's shrug, IP eating, IP flexing.
 crowd:{file:'ultimate-frames',width:1254,height:1254,frames:grid([0,398,778],
  [393,396,397,777,776,775,1254,1254,1254],[210,627,1030,212,613,1026,214,610,1036],3)},
}
for(const id of ['nathan','owen','jovin','ethan'])atlases[id]={file:id+'-frames',width:1254,height:1254,frames:newFrames[id]}
for(const [key,file] of [['tech','ult-tech-gym'],['friends','ult-friends'],['props','ult-props'],['speech','ult-speech'],['sleep-originals','sleep-originals'],['sleep-newcomers','sleep-newcomers']]){
 const [width,height]=atlasSizes[file]??[1254,1254]
 atlases[key]={file,width,height,frames:newFrames[file]}
}
// Ricky has bigger hair, so a bigger sheet. The furious copy of it lines up pose for pose.
atlases.ricky={file:'ricky-frames',width:1400,height:1400,frames:newFrames.ricky};atlases.rage={...atlases.ricky,file:'ricky-rage'}
atlases.gains={file:'ricky-extras',width:1260,height:880,frames:newFrames['ricky-extras']}
// Stage units per pixel that make a frame stand this tall.
export const fit=(sheet:string,f:number,tall:number)=>{const [,,top,base]=atlases[sheet].frames[f];return tall/(base-top)}

type Still={sheet:string,f:number,scale?:number} // scale is relative to the fighter's own height
type Cookie={hair:string,shine:string,shoe:string,curls:number[][],bowl?:boolean}
export type Look={
 tall:number                    // standing height in stage units
 swim?:{unit:number,lift:number}// frames 12 and 13 drawn lying down
 head:[number,number,number],hurt:[number,number,number] // square portrait crops: x, y, size
 win:Still&{bounce:number},taunt:Still,sleep:[string,number]
 intro?:string                  // painted cut-in. Without one the game stages the fighter itself
 introY:number,introFlip:number // where the face sits in the cut-in, and which way it slides
 cutin:Still
 theme:{main:string,light:string,deep:string},panel:string
 cookie:Cookie                  // how he looks once IP has eaten him
}
const curly=[[-.62,-.42,.2],[-.46,-.66,.22],[-.2,-.82,.24],[.1,-.85,.24],[.38,-.72,.23],[.6,-.48,.2],[-.05,-.62,.2],[.28,-.56,.17],[-.34,-.5,.17]]
const shaggy=[[-.5,-.52,.24],[-.2,-.72,.28],[.14,-.74,.28],[.46,-.56,.24]]
export const looks:Record<string,Look>={
 sam:{tall:2.85,head:[96,2,130],hurt:[646,958,130],win:{sheet:'crowd',f:6,bounce:0},taunt:{sheet:'crowd',f:6},sleep:['sleep-originals',0],
  intro:'sam-intro',introY:.285,introFlip:-1,cutin:{sheet:'crowd',f:6},
  theme:{main:'#ffc21f',light:'#fff6c4',deep:'#ff7a1a'},panel:'#ffb300',cookie:{hair:'#d99a3c',shine:'#f3c56a',shoe:'#ffffff',curls:curly}},
 ip:{tall:2.46,swim:{unit:.012,lift:.6},head:[94,10,140],hurt:[650,978,135],win:{sheet:'crowd',f:8,bounce:.12},taunt:{sheet:'crowd',f:7},sleep:['sleep-originals',4],
  intro:'ip-intro',introY:.3,introFlip:1,cutin:{sheet:'crowd',f:8},
  theme:{main:'#19c3ff',light:'#c9f7ff',deep:'#0a63d8'},panel:'#19a8f0',cookie:{hair:'#2a2530',shine:'#4b4354',shoe:'#ffc99a',curls:shaggy}},
 nathan:{tall:2.62,head:[92,2,125],hurt:[642,962,120],win:{sheet:'tech',f:2,bounce:0},taunt:{sheet:'tech',f:2},sleep:['sleep-originals',8],
  introY:.3,introFlip:-1,cutin:{sheet:'speech',f:1},
  theme:{main:'#7f9dff',light:'#e2e9ff',deep:'#3147c4'},panel:'#5b7cff',cookie:{hair:'#2b2329',shine:'#574853',shoe:'#ffffff',curls:shaggy}},
 owen:{tall:2.73,head:[97,2,125],hurt:[652,965,120],win:{sheet:'tech',f:8,bounce:.06},taunt:{sheet:'tech',f:8},sleep:['sleep-newcomers',0],
  introY:.3,introFlip:1,cutin:{sheet:'tech',f:3},
  theme:{main:'#2ee0ba',light:'#d8fff4',deep:'#0b8a78'},panel:'#13b898',cookie:{hair:'#5b3a26',shine:'#8a5c3a',shoe:'#ffffff',curls:curly}},
 jovin:{tall:2.62,head:[105,2,122],hurt:[645,964,122],win:{sheet:'friends',f:0,bounce:.1},taunt:{sheet:'friends',f:0},sleep:['sleep-newcomers',4],
  introY:.3,introFlip:-1,cutin:{sheet:'friends',f:0},
  theme:{main:'#ffd93b',light:'#fffbd0',deep:'#2f8f3c'},panel:'#4caf3f',cookie:{hair:'#231d22',shine:'#4a3f48',shoe:'#2f6b3a',curls:curly}},
 ethan:{tall:2.57,head:[95,0,128],hurt:[658,950,124],win:{sheet:'ethan',f:15,bounce:.16},taunt:{sheet:'friends',f:7,scale:.77},sleep:['sleep-newcomers',8],
  introY:.3,introFlip:1,cutin:{sheet:'ethan',f:10},
  theme:{main:'#c878ff',light:'#f6e2ff',deep:'#d92b3a'},panel:'#a04fe0',cookie:{hair:'#6b4a30',shine:'#a07a4c',shoe:'#c9c4d6',curls:[],bowl:true}},
 ricky:{tall:2.68,head:[108,20,126],hurt:[744,1090,124],win:{sheet:'gains',f:0,bounce:.08},taunt:{sheet:'gains',f:0},sleep:['gains',1],
  introY:.3,introFlip:-1,cutin:{sheet:'rage',f:10},
  theme:{main:'#ff5236',light:'#ffd9c2',deep:'#8a1020'},panel:'#e2452f',cookie:{hair:'#2b1a18',shine:'#5e3a2a',shoe:'#8a4adc',curls:curly}},
}
// Seat colours, used for outlines, plates, tags and the select screen. P1 to P4.
export const seats=[{main:'#ff3d52',deep:'#b90f34',rim:[1,.27,.27]},{main:'#22b8ff',deep:'#0768b4',rim:[.16,.62,1]},{main:'#ffc62b',deep:'#c96f00',rim:[1,.78,.12]},{main:'#4fdc5f',deep:'#13823a',rim:[.3,.95,.38]}] as {main:string,deep:string,rim:[number,number,number]}[]
export const lookOf=(p:{id:string})=>looks[character(p.id).id]
export const unitOf=(id:string)=>id==='sam'?.00965:id==='ip'?.00885:fit(id,0,looks[id].tall)
const cache=new Map<string,HTMLImageElement>()
export function picture(file:string){
 let im=cache.get(file)
 if(!im){im=new Image();im.src='./'+file+'.webp';cache.set(file,im)}
 return im
}
export function headStyle(id:string,hurt=false){
 const [x,y,s]=hurt?looks[id].hurt:looks[id].head,{file,width:w,height:h}=atlases[id]
 return `background-image:url(./${file}.webp);background-size:${w/s*100}%;background-position:${x/(w-s)*100}% ${y/(h-s)*100}%`
}
// Draw a frame with its feet at x, y. Used by the select screen, cut-ins and results.
export function stamp(c:CanvasRenderingContext2D,sheet:string,f:number,x:number,y:number,k:number){
 const a=atlases[sheet],[l,r,top,base,anchor]=a.frames[f],im=picture(a.file)
 if(im.complete&&im.naturalWidth)c.drawImage(im,l,top,r-l,base-top,x-(anchor-l)*k,y-(base-top)*k,(r-l)*k,(base-top)*k)
}
export function paintFighter(canvas:HTMLCanvasElement,id:string,win:boolean){
 const look=looks[id],s:Still=win?look.win:{sheet:id,f:0},c=canvas.getContext('2d')!,im=picture(atlases[s.sheet].file)
 const token=canvas.dataset.show=id+win+Math.random()
 const go=()=>{
  if(canvas.dataset.show!==token)return
  c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingQuality='high'
  stamp(c,s.sheet,s.f,canvas.width/2,canvas.height,canvas.height*.94*look.tall/2.85*fit(s.sheet,s.f,1)*(s.scale??1)*(s.sheet===id&&s.f===15?1.06:1))
 }
 if(im.complete&&im.naturalWidth)go();else im.addEventListener('load',go,{once:true})
}
