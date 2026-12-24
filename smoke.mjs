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
 await page.waitForTimeout(600)
 const shot=name=>page.screenshot({path:'.check/'+name+'.png'})
 await shot('title')
 await page.click('.help',{timeout:3500})
 await page.click('#resume')
 await page.click('#ip')
 await page.click('#local')
 await page.waitForFunction(()=>document.querySelector('#count').textContent==='',null,{timeout:16000})
 await shot('game')
 // Prime both meters in the test page only, then use real keyboard input.
 await page.evaluate(async()=>{
  const {Match}=await import('/src/game.ts')
  const tick=Match.prototype.tick
  Match.prototype.tick=function(inputs){
   this.players.forEach(p=>p.meter=100)
   Match.prototype.tick=tick
   tick.call(this,inputs)
  }
 })
 await page.waitForSelector('.plate span:not([hidden])')
 for(const [id,key] of [['ip','h'],['sam','l']]){
  await page.keyboard.press(key)
  await page.waitForSelector('#arena[data-ultimate="'+(id==='ip'?'IP':'Sam')+'"]')
  await page.waitForTimeout(780)
  await shot(id)
  await page.waitForSelector('#arena[data-ultimate=""]')
  if(id==='ip')assert.match(await page.locator('.plate span').first().textContent(),/20s/)
  else assert.equal(await page.locator('.plate b').first().textContent(),'34%')
 }
 await page.keyboard.down('KeyD')
 await page.waitForTimeout(480)
 await page.keyboard.up('KeyD')
 await page.keyboard.press('KeyG')
 await page.waitForTimeout(600)
 await page.keyboard.press('Escape')
 await page.waitForSelector('#modal:not([hidden])')
 await page.click('#again')
 await page.keyboard.press('Escape')
 await page.click('#back')
 await page.click('#solo')
 assert.equal(await page.locator('.tag').last().textContent(),'CPU')
 // Capture poses at fixed simulation ticks without changing real match data.
 await page.keyboard.press('Escape')
 await page.evaluate(async()=>{
  const {Match}=await import('/src/game.ts')
  const {draw}=await import('/src/view.ts')
  document.querySelector('#modal').hidden=true
  document.querySelector('#count').textContent=''
  document.querySelector('#tags').hidden=true
  document.querySelector('#hud').hidden=true
  window.showFrame=(frame)=>{
   const match=new Match()
   for(const [i,p] of match.players.entries()){
    p.x=i?1.52:-1.52
    p.move=i?'dash':'hit'
    p.attack=i?19:16
    if(frame==='run'){p.attack=0;p.run=1;p.stride=3.6}
   }
   draw(match,0)
  }
 })
 for(const pose of ['run','strike']){
  await page.evaluate(pose=>window.showFrame(pose),pose)
  await shot(pose)
 }
 assert.deepEqual(errors,[])
 console.log('Browser checks passed')
}finally{await browser?.close();await server.close()}
