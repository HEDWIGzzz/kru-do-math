const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
let browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
try{
let p=await browser.newPage({viewport:{width:390,height:820}});p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log('ERROR',e.message))
let task=(await import('./cloudflare-d1/exam.mjs')).make(),scores=[];
await p.route('**/*',async r=>{
let u=r.request().url()
if(u.includes('workers.dev')){
let d=r.request().postDataJSON?.bind(r.request());d=JSON.parse(r.request().postData())
let val={ok:true,rev:2,rows:[{...task,task:{guard:true,count:20,minutes:30,total:20}}]}
if(d.action==='begin'&&d.studentName!=='ตัวอย่าง ทดสอบ')throw Error('Missing name');if(d.action==='begin')val={ok:true,guard:true,items:task.task.items,seconds:1800,token:'mock'}
if(d.action==='submit'){scores.push({studentName:'ตัวอย่าง ทดสอบ',title:task.t,room:'3/1',code:'01',id:task.id,score:1,total:20,reason:d.reason,done:Date.now()});val={ok:true,score:1,total:20,review:[]}}
if(d.action==='login')val={...val,token:'mock',rows:[task]}
if(d.action==='scores')val={ok:true,scores}
return r.fulfill({json:val,headers:{'Access-Control-Allow-Origin':'*'}})}
if(u.includes('index.html'))return r.fulfill({path:'next.html',contentType:'text/html; charset=utf-8'})
if(u.includes('manager.js'))return r.fulfill({path:'newmanager.js',contentType:'text/javascript'})
if(u.includes('kdm-config'))return r.fulfill({body:"window.KDM_ENDPOINT='https://kru-do-math-api.test.workers.dev/api'",contentType:'text/javascript'})
return r.fulfill({body:'',contentType:'text/javascript'})
})
await p.goto('https://hedwigzzz.github.io/kru-do-math/index.html?work=circle-m3-20')
await p.fill('[name=studentName]','ตัวอย่าง ทดสอบ');await p.fill('[name=room]','3/1');await p.fill('[name=code]','01');await p.click('#identity button');await p.locator('#paper .answer').first().click();if(await p.locator('.schema svg').count()!==20)throw Error('diagrams')
if(await p.locator('dialog').evaluate(d=>d.scrollWidth>d.clientWidth+1))throw Error('mobile overflow')
await p.click('.markExam');await p.click('#nextQ');console.log(await p.innerText('#answered'),await p.innerText('#qpos'));await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForSelector('.result');console.log('reason',scores[0].reason);await p.click('dialog [data-a=close]');await p.click('#teacher');await p.fill('#pw','dummy');await p.click('#login button');await p.click('aside [data-a="tab:3"]');await p.click('[data-a="edit:circle-m3-20"]');console.log('guard',await p.isChecked('#guard'),await p.locator('#questions .block').count());await p.click('[data-a=back]');await p.click('aside [data-a="tab:10"]');let [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=xlsx]')]);await dl.saveAs('test.xlsx');await p.getByText('ตัวอย่าง ทดสอบ',{exact:true}).first().waitFor()
if(scores[0].reason!=='hidden')throw Error('incorrect reason')
await p.setViewportSize({width:1024,height:768})
await p.reload()
await p.fill('[name=studentName]','ตัวอย่าง ทดสอบ');await p.fill('[name=room]','3/1');await p.fill('[name=code]','02');await p.click('#identity button')
await p.waitForSelector('#paper .answer')
await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
await p.waitForSelector('dialog.masked')
await p.waitForSelector('.result')
if(scores.at(-1).reason!=='blur')throw Error('blur missing')
await p.click('dialog [data-a=close]');await p.click('#teacher');await p.fill('#pw','dummy');await p.click('#login button');await p.click('aside [data-a="tab:10"]')
await p.click('#seeAll')
if(await p.locator('#scores table').last().locator('tr').count()!==3)throw Error('repeats missing')
console.log('guard, diagrams, tablet and repeated submissions passed')
const url='https://kru-do-math-api.kiattisak-iskdo.workers.dev/api'
const resp=await fetch(url,{method:'POST',headers:{Origin:'https://hedwigzzz.github.io','Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'catalog'})})
const found=(await resp.json()).rows.find(x=>x.id==='circle-m3-20')
console.log('Public exam:',found?.task?.count,found?.task?.guard,found?.task?.minutes)
if(!found?.task?.guard||found.task.count!==20||found.task.items)throw Error('public config')
}finally{await browser.close()}
})()
;(async()=>{
const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('assert/strict')
const source=fs.readFileSync('cloudflare-d1/test.mjs','utf8').split("const config={topic:")[0]
fs.writeFileSync('cloudflare-d1/temporary.mjs',source+'\nexport {api,env}')
const {api,env}=await import('./cloudflare-d1/temporary.mjs')
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:390,height:835}}),errors=[]
p.setDefaultTimeout(6500)
p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
const url='https://hedwigzzz.github.io/kru-do-math/circle-m3.html'
await p.route('**/*',async r=>{
const u=r.request().url()
if(u.includes('workers.dev')){
const {action,...d}=JSON.parse(r.request().postData())
return r.fulfill({json:await api(action,d),headers:{'Access-Control-Allow-Origin':'*'}})}
if(u.startsWith(url))return r.fulfill({path:'circle-m3.html',contentType:'text/html; charset=utf-8'})
if(u.includes('qrcode-generator'))return r.continue()
return r.abort()})
await p.goto(url)
const click=async id=>p.click('#'+id),fill=async(k,v)=>p.fill('[name='+k+']',v)
const login=async()=>{await click('teacher');await p.fill('#pinCode','1234');await p.fill('#pass',env.KDM_PASSWORD);await click('access');await p.waitForSelector('#tabs')}
const tab=i=>p.locator('#tabs button').nth(i).click()
const dl=async id=>{const [d]=await Promise.all([p.waitForEvent('download'),click(id)]);return fs.readFileSync(await d.path())}
await click('theme');await click('theme');await login()
await tab(1);await p.check('#showReview');await p.click('#settings button')
await click('generate');await p.waitForSelector('#url')
const link=await p.inputValue('#url')
assert.ok(link.includes('student=1')&&link.includes('link='))
assert.ok((await dl('png')).length>500)
await tab(3);assert.equal(JSON.parse((await dl('json')).toString()).length,20);await click('out')
await p.goto(link.replace('time=30','time=10'))
await p.waitForSelector('#begin:enabled');assert.match(await p.innerText('#stats'),/30 นาที/);assert.equal(await p.isVisible('#teacher'),false)
async function start(){await fill('studentName','นักเรียน จำลอง');await fill('room','ม.3/1');await fill('code','09');await click('begin');await p.waitForSelector('#nav button')}
await start()
await click('pin');await click('next');await click('prev');await click('clear')
for(let i=0;i<20;i++){
 assert.equal(await p.locator('#canvas').evaluate(c=>c.width>=800),true)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
 assert.ok(!(await p.innerText('#prompt')).includes('\\'))
 await p.locator('#choices button').first().click()
 if(i<19)await click('next')
}
await click('send');await click('more');await click('next');await click('yes');await p.waitForSelector('#restart')
assert.equal(await p.locator('details').count(),20)
await p.goto(url);await login();await tab(2);await p.waitForSelector('#csv:enabled')
const csv=await dl('csv');assert.equal(csv[0],239);assert.ok(csv.toString().includes('นักเรียน จำลอง'));await click('out')
await p.setViewportSize({width:1024,height:768});await p.goto(link);await start()
for(let i=0;i<3;i++){
 await p.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))})
 if(i<2){await click('ack');await new Promise(resolve=>setTimeout(resolve,1050))}
}
await p.waitForSelector('#restart');assert.match(await p.innerText('#result'),/3 ครั้ง/)
await p.goto(link);await start()
await p.evaluate(()=>{window.dispatchEvent(new Event('blur'));const real=Date.now;Date.now=()=>real()+15100;window.dispatchEvent(new Event('focus'))})
await p.waitForSelector('#restart');assert.match(await p.innerText('#result'),/1 ครั้ง/)
const live=await b.newPage()
await live.goto('https://hedwigzzz.github.io/kru-do-math/index.html?work=circle-m3-20',{waitUntil:'domcontentloaded'})
await live.waitForSelector('#begin:enabled',{timeout:18000})
assert.equal(await live.isVisible('#teacher'),false)
assert.equal(await live.locator('#login input').count(),3)
assert.match(await live.innerText('#rulesText'),/15 วินาที/)
const publicCatalog=await (await fetch('https://kru-do-math-api.kiattisak-iskdo.workers.dev/api')).json()
assert.equal(publicCatalog.circleVersion,2)
console.log('Live student link, three fields, D1 v2, simulated cumulative time passed')
assert.deepEqual(errors,[]);console.log('v2 passed HTML, D1, PNG, CSV, JSON, full exam, 3 leaves, teacher lock')
} finally{await b.close()}
})()
