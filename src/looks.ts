import {character} from './characters.ts'
// Art for each fighter. Sheets are 1254px squares cut four by four:
//  0 idle   1 crouch    2 rise     3 fall
//  4-7 run
//  8 windup 9 strike a  10 strike b 11 follow-through
//  12-13 dash           14 hurt    15 arms up
export type Look={
 sheet:string,rows:number[],bases:number[],anchors:number[] // crop tops, foot lines and standing-leg x, in pixels
 unit:number,tall:number        // stage units per pixel, and standing height
 swim?:{unit:number,lift:number}// frames 12 and 13 drawn lying down
 head:[number,number,number],hurt:[number,number,number] // square portrait crops: x, y, size
 win:{f:number,bounce:number}   // victory pose on the shared ultimate sheet
 intro:string,poster:string     // cut-in art and results background
 introY:number,introFlip:number // where the face sits in the cut-in, and which way it slides
 theme:{main:string,light:string,deep:string},panel:string
 cookie:{hair:string,shine:string,shoe:string,curls:number[][]} // how he looks once IP has eaten him
}
export const looks:Record<string,Look>={
 sam:{sheet:'sam-frames',rows:[0,320,622,938],
  bases:[312,312,310,308,608,615,609,615,932,932,932,932,1240,1243,1216,1244],
  anchors:[167,469,788,1091,165,468,788,1109,147,450,738,1080,150,470,786,1107],
  unit:.00965,tall:2.85,head:[96,2,130],hurt:[646,958,130],win:{f:6,bounce:0},intro:'sam-intro',poster:'sam',introY:.285,introFlip:-1,
  theme:{main:'#ffc21f',light:'#fff6c4',deep:'#ff7a1a'},panel:'#ffb300',
  cookie:{hair:'#d99a3c',shine:'#f3c56a',shoe:'#ffffff',curls:[[-.62,-.42,.2],[-.46,-.66,.22],[-.2,-.82,.24],[.1,-.85,.24],[.38,-.72,.23],[.6,-.48,.2],[-.05,-.62,.2],[.28,-.56,.17],[-.34,-.5,.17]]}},
 ip:{sheet:'ip-frames',rows:[0,320,630,938],
  bases:[309,309,296,301,605,613,610,614,928,928,928,928,1160,1168,1227,1244],
  anchors:[157,463,773,1099,159,464,781,1100,150,438,739,1078,151,465,781,1100],
  unit:.00885,tall:2.46,swim:{unit:.012,lift:.6},head:[94,10,140],hurt:[650,978,135],win:{f:8,bounce:.12},intro:'ip-intro',poster:'ip',introY:.3,introFlip:1,
  theme:{main:'#19c3ff',light:'#c9f7ff',deep:'#0a63d8'},panel:'#19a8f0',
  cookie:{hair:'#2a2530',shine:'#4b4354',shoe:'#ffc99a',curls:[[-.5,-.52,.24],[-.2,-.72,.28],[.14,-.74,.28],[.46,-.56,.24]]}},
}
// The shared three-by-three ultimate sheet: crowd running, crowd offering, then victory and power-up poses.
export const ultSheet={sheet:'ultimate-frames',rows:[0,398,778],bases:[393,396,397,777,776,775,1254,1254,1254],anchors:[210,627,1030,212,613,1026,214,610,1036],tall:462}
export const lookOf=(p:{id:string})=>looks[character(p.id).id]
const cache=new Map<string,HTMLImageElement>()
export function picture(file:string){
 let im=cache.get(file)
 if(!im){im=new Image();im.src='./'+file+'.webp';cache.set(file,im)}
 return im
}
export function headStyle(id:string,hurt=false){
 const look=lookOf({id}),[x,y,s]=hurt?look.hurt:look.head,k=1254-s
 return `background-image:url(./${look.sheet}.webp);background-size:${1254/s*100}%;background-position:${x/k*100}% ${y/k*100}%`
}
// Full-body cut-out for the select screen.
export function paintFighter(canvas:HTMLCanvasElement,id:string,win:boolean){
 const look=lookOf({id}),s=win?ultSheet:look,f=win?look.win.f:0,n=win?3:4,im=picture(s.sheet)
 const c=canvas.getContext('2d')!,cell=1254/n,col=f%n,top=s.rows[Math.floor(f/n)],h=s.bases[f]-top
 const go=()=>{
  c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingQuality='high'
  const k=canvas.height*.97/h*(look.tall/2.85)
  c.drawImage(im,Math.round(col*cell),top,cell,h,canvas.width/2-(s.anchors[f]-col*cell)*k,canvas.height-h*k,cell*k,h*k)
 }
 if(im.complete&&im.naturalWidth)go();else im.addEventListener('load',go,{once:true})
}
