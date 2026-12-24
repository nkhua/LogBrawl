import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('.check',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5190}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.log(e)})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForTimeout(700)
 const shot=name=>page.screenshot({path:'.check/'+name+'.png'})
 assert.equal(await page.locator('#roster .pick').count(),6)
 await shot('title')
 await page.click('.help')
 await page.click('#resume')
 // Prime each pair's meters only within this test page.
 await page.evaluate(async()=>{
  const {Match}=await import('/src/game.ts')
  const tick=Match.prototype.tick
  const primed=new WeakSet()
  Match.prototype.tick=function(inputs){
   if(!primed.has(this)){
    this.players.forEach(p=>p.meter=100)
    primed.add(this)
   }
   tick.call(this,inputs)
  }
 })
 async function start(first,second,mode='local'){
  await page.click('#pick-p1')
  await page.click('#'+first)
  await page.click('#pick-p2')
  await page.click('#'+second)
  await page.click('#'+mode)
  await page.waitForFunction(()=>document.querySelector('#count').textContent==='',null,{timeout:16000})
 }
 async function ultimate(id,key,delay=600){
  await page.keyboard.press(key)
  await page.waitForSelector('#arena[data-ultimate="'+id+'"]')
  await page.waitForTimeout(delay)
  await shot(id.toLowerCase())
  await page.waitForSelector('#arena[data-ultimate=""]',{timeout:10000})
 }
 async function menu(){
  await page.keyboard.press('Escape')
  await page.waitForSelector('#modal:not([hidden])')
  await page.click('#back')
  await page.waitForSelector('#home:not([hidden])')
 }
 await start('ip','sam')
 await shot('game')
 await ultimate('IP','h')
 assert.match(await page.locator('.plate span').first().textContent(),/20s/)
 await ultimate('Sam','l')
 assert.equal(await page.locator('.plate b').first().textContent(),'34%')
 await menu()

 await start('nathan','owen')
 await shot('nathan-owen')
 await ultimate('Nathan','h',950)
 assert.match(await page.locator('.plate span').last().textContent(),/ASLEEP 4s/)
 await shot('speech-sleep')
 await page.waitForFunction(()=>!document.querySelector('.plate:last-child span').textContent.includes('ASLEEP'),null,{timeout:12000})
 await ultimate('Owen','l',1000)
 assert.match(await page.locator('.plate span').last().textContent(),/BOUNCING 8s/)
 await page.waitForTimeout(400)
 await shot('owen-bounce')
 await menu()

 await start('ethan','jovin')
 await shot('ethan-jovin')
 await ultimate('Ethan','h',800)
 assert.match(await page.locator('.plate span').last().textContent(),/STUNNED 3s/)
 await shot('ethan-stun')
 await page.waitForFunction(()=>!document.querySelector('.plate:last-child span').textContent.includes('STUNNED'),null,{timeout:10000})
 await ultimate('Jovin','l',660)
 assert.ok(Number.parseInt(await page.locator('.plate b').first().textContent())>=30)
 await menu()

 await start('nathan','nathan','solo')
 assert.equal(await page.locator('.tag').last().textContent(),'CPU')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#modal:not([hidden])')
 await page.click('#again')
 await page.waitForSelector('#arena:not([hidden])')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#modal:not([hidden])')
 // Capture actual gameplay animation frames at exact simulation states.
 await page.evaluate(async()=>{
  const {Match}=await import('/src/game.ts')
  const {draw}=await import('/src/view.ts')
  document.querySelector('#modal').hidden=true
  document.querySelector('#count').textContent=''
  document.querySelector('#tags').hidden=true
  document.querySelector('#hud').hidden=true
  window.showFrame=(pair,pose)=>{
   const match=new Match(...pair)
   for(const [i,p] of match.players.entries()){
    p.x=i?1.52:-1.52
    p.move=i?'dash':'hit';p.attack=i?19:16
    if(pose==='run'){p.attack=0;p.run=1;p.stride=3.6}
   }
   draw(match,0)
  }
  window.showSleep=(id,phase)=>{
   const match=new Match('nathan',id,7)
   const target=match.players[1]
   if(phase==='drowsy'||phase==='slump'){
    match.ultimate=phase==='drowsy'?110:77
   }else{
    target.lockKind='speech'
    target.locked=phase==='wake'?12:240
   }
   draw(match,1.25)
  }
 })
 for(const pair of [['nathan','owen'],['jovin','ethan']]){
  for(const pose of ['run','strike']){
   await page.evaluate(({pair,pose})=>window.showFrame(pair,pose),{pair,pose})
   await shot(pair.join('-')+'-'+pose)
  }
 }
 for(const id of ['sam','ip','nathan','owen','jovin','ethan']){
  await page.evaluate(id=>window.showSleep(id,'sleep'),id)
  await shot('sleep-'+id)
 }
 for(const phase of ['drowsy','slump','wake']){
  await page.evaluate(phase=>window.showSleep('ethan',phase),phase)
  await shot('ethan-'+phase)
 }
 assert.deepEqual(errors,[])
 console.log('Browser checks passed for all six fighters and ultimates')
}finally{await browser?.close();await server.close()}
