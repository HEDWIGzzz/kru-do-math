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
