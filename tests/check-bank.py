from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,json,sys
# python check-bank.py /path/to/pages /path/to/cloudflare-d1
site=Path(sys.argv[1]).resolve()
backend=Path(sys.argv[2]).resolve()

pw=os.urandom(18).hex()
bridge=subprocess.Popen(['node','--input-type=module','-e',"import {DatabaseSync} from 'node:sqlite';\nimport assert from 'node:assert/strict';\nimport worker from './worker.mjs';\nconst sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');\nconst DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};\nfunction make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}\nconst env={DB,KDM_PASSWORD:process.env.TEST_PASSWORD};\nconst api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();\nimport readline from 'node:readline'\nfor await(const line of readline.createInterface({input:process.stdin})){\n const d=JSON.parse(line)\n console.log(JSON.stringify(await api(d.action,d)))\n}\n"],cwd=backend,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env={**os.environ,'TEST_PASSWORD':pw})
def api(d):
 bridge.stdin.write(json.dumps(d)+'\n');bridge.stdin.flush()
 return json.loads(bridge.stdout.readline())
user=api(dict(action='login',password=pw))
items=user['rows']
items.append(dict(id='worksheet-test',t='ใบงานทดสอบ',term=1,g='3',p='paper',k=1,url='https://example.test/worksheet',task=dict(minutes=5,mix=False,shuffle=False,reveal=True,items=[dict(text='1+1',key='2',options=[],why='บวก',points=2)])))
assert api(dict(action='save',token=user['token'],rows=items,rev=user['rev']))['ok']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':1280,'height':850});p.set_default_timeout(3500)
 offline=False
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',e)))
 def route(r):
  u=r.request.url.split('?')[0]
  if u.endswith('/api'):
   if offline:return r.abort()
   v=api(json.loads(r.request.post_data))
   return r.fulfill(json=v,headers={'Access-Control-Allow-Origin':'*'})
  path=u.split('example.test/')[-1]
  f=(site/path).resolve()
  if f.is_relative_to(site) and f.is_file():return r.fulfill(path=str(f))
  r.fulfill(body='')
 p.route('**/*',route)
 p.goto('https://example.test/index.html')
 click=p.click
 def act(a):click('[data-a="'+a+'"]')
 click('#teacher');p.fill('#pw',pw);click('#login button');act('tab:3')

 act('make')
 p.fill('#builder [name=title]','สมการชุดหนึ่ง')
 p.fill('#chapter5','สมการ')
 p.select_option('#level','3')
 p.fill('[name=text]','$x^2=4$ เมื่อ x เป็นบวก')
 for i,opt in enumerate(['2','1/2','0.5','4']):p.locator('[name=opt]').nth(i).fill(opt)
 p.fill('[name=why]','รากที่สองที่เป็นบวก')
 click('#questions details summary')
 p.fill('[name=image]','https://hedwigzzz.github.io/kru-do-math/assets/kru-do-math-og.jpg')
 p.fill('[name=alt]','ภาพทดสอบ')
 click('#builder .primary')
 assert p.locator('#builder').count()
 p.locator('[name=opt]').nth(2).fill('3')
 act('addnum')
 p.locator('[name=text]').last.fill('1+2')
 p.fill('input[name=key]','3')
 p.locator('.up').last.click()
 click('#builder .primary')
 p.wait_for_selector('dialog .katex')
 assert p.locator('dialog img').get_attribute('alt')=='ภาพทดสอบ'
 act('keep')
 act('tab:3');act('make')
 p.fill('#builder [name=title]','ชุดใหม่')
 click('#questionPool summary')
 p.select_option('#bankGrade','3')
 p.select_option('#bankChapter','สมการ')
 p.fill('#bankQuery','เมื่อ')
 assert p.locator('#bankRows input').count()==1
 p.check('#bankRows input');click('#bankImport')
 assert p.locator('#questions .block').count()==1
 assert p.input_value('[name=text]').startswith('$x')
 click('#questionPool summary');p.check('#bankRows input');click('#bankImport')
 assert p.locator('#questions .block').count()==1
 p.fill('[name=text]','$x^2=4$ จงหาค่า x ที่เป็นบวก')
 click('#builder .primary');act('release')
 p.wait_for_selector('[data-a=make]')
 saved=api(dict(action='read',token=user['token']))
 original=next(r for r in saved['rows'] if r['t']=='สมการชุดหนึ่ง')
 new=next(r for r in saved['rows'] if r['t']=='ชุดใหม่')
 assert original['task']['items'][0]['text']=='1+2' and 'เมื่อ' in original['task']['items'][1]['text']
 assert len(new['task']['items'])==1 and new['id']!=original['id']
 public=next(r for r in api(dict(action='catalog'))['rows'] if r['id']==new['id'])
 assert 'items' not in public['task']
 assert api(dict(action='begin',id=new['id'],studentName='ทดลอง',room='3/1',code='1'))['error']=='CLOSED'
 act('give:'+new['id']);p.fill('#room6','3/1');click('#roundForm .primary')
 click('[data-share]');p.wait_for_selector('.details6 svg')
 link=p.input_value('.details6 input').split('round=')[1]
 assert len(link)==72
 started=api(dict(action='begin',link=link,id=new['id'],studentName='ทดลอง',code='1',room='3/1'))
 q=started['items'][0]
 assert 'key' not in q and 'why' not in q and q['alt']=='ภาพทดสอบ'
 score=api(dict(action='submit',ticket=started['token'],answers=[str(q['options'].index('2'))]))
 assert score['score']==1 and score['review']==[]
 click('[data-watch]');p.wait_for_selector('[data-retry]')
 assert 'ส่งแล้ว' in p.inner_text('.details6')
 act('close');p.wait_for_selector('dialog',state='hidden')
 p.goto('https://example.test/index.html?work='+new['id'])
 p.fill('#code6 input',link[:8]);click('#code6 button')
 p.fill('#identity [name=studentName]','ตัวอย่าง');p.fill('#identity [name=room]','3/1');p.fill('#identity [name=code]','2')
 click('#identity button')
 p.wait_for_selector('#paper .katex')
 assert p.locator('#paper img').get_attribute('alt')=='ภาพทดสอบ'
 assert 'รากที่สองที่เป็นบวก' not in p.inner_text('#paper')
 p.locator('#paper label').filter(has_text='ข. ' ).first.click()
 p.wait_for_function("document.querySelector('#saved7').textContent==='บันทึกแล้ว'")
 offline=True
 click('.markExam')
 p.locator('#paper label').filter(has_text='ค. ').first.click()
 p.wait_for_function("document.querySelector('#saved7').textContent.includes('ยังไม่ซิงก์')")
 offline=False
 p.evaluate("window.dispatchEvent(new Event('online'))")
 p.wait_for_function("document.querySelector('#saved7').textContent==='บันทึกแล้ว'")
 assert api(dict(action='closeRound',token=user['token'],link=link))['ok']
 p.reload();click('#continue7')
 p.wait_for_selector('#paper .katex')
 assert p.locator('#paper :checked').input_value()=='2'
 assert p.locator('.qnav .flagged').count()==1
 assert len(api(dict(action='watchRound',token=user['token'],link=link))['people'])==2
 print('PASS offline resync, reload, restored choice, flag, same attempt after admission closed')
 click('#send')
 if p.locator('#msg').count() and 'กดส่งอีกครั้ง' in p.inner_text('#msg'):click('#send')
 p.wait_for_selector('.result')
 guardlink=api(dict(action='openExam',token=user['token'],id=new['id']))['link']
 p.goto('https://example.test/index.html?work='+new['id']+'&round='+guardlink)
 p.fill('#identity [name=studentName]','ตัวอย่าง');p.fill('#identity [name=room]','3/1');p.fill('#identity [name=code]','3')
 click('#identity button');p.wait_for_selector('#paper')
 for i in range(3):
  if i:p.wait_for_timeout(1100)
  p.evaluate("window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))")
  if i<2:
   p.wait_for_selector('dialog h3:text("กลับเข้าหน้าสอบแล้ว")')
   click('dialog button:text("ทำต่อ")')
 p.wait_for_selector('.result')
 record=next(x for x in api(dict(action='scorePage',token=user['token']))['scores'] if x.get('run') and x['code']=='3')
 assert record['reason']=='hidden' and record['leaveCount']==3,record['reason']
 print('PASS three departures, paired blur deduplicated and auto submission')
 bank=api(dict(action='practiceBank'))['bank']
 for i,q in enumerate(bank):q.update(text='Example '+str(i),options=['A','B','C','D'],key=i%4,params=[])
 assert api(dict(action='importBank',token=user['token'],bank=bank))['ok']
 p.goto('https://example.test/circle-m3.html')
 click('#teacher');p.fill('#pass',pw);click('#access')
 p.fill('#room6','ม.3/1');click('#generate')
 p.wait_for_selector('#url:visible')
 link=p.input_value('#url').split('link=')[1].split('&')[0]
 assert len(link)==72
 who=dict(action='begin',circle=2,id='circle-m3-20',link=link,studentName='ทดสอบ',room='3/1',code='1')
 assert api({**who,'room':'ม.3/2'})['error']=='ROOM'
 assert api(who)['ok']
 assert api({**who,'room':'ม.3/1'})['error']=='ATTEMPTS'
 click('#tabs button:first-child')
 click('#rounds button:has-text("ดูผู้เข้าสอบ")')
 p.wait_for_selector('#rounds [data-more]')
 click('#rounds [data-more]');click('#rounds [data-more]')
 p.wait_for_selector('#rounds section p:has-text("บันทึกแล้ว")')
 click('#rounds button:has-text("ปิดรับเพิ่ม")');click('#rounds button:has-text("ยืนยันปิดรอบ")')
 p.wait_for_selector('#rounds :text("ปิดแล้ว")')
 assert api({**who,'code':'2'})['error']=='CLOSED'
 fresh=api(dict(action='circleLink',token=user['token'],config=dict(topic='all',count=20,time=30,leaves=3,sec=15,review=0)))['link']
 p.goto('https://example.test/circle-m3.html?student=1&link='+fresh)
 p.fill('#login [name=studentName]','ทดลอง');p.fill('#login [name=room]','3/1');p.fill('#login [name=code]','4')
 click('#begin');click('#choices button:first-child');click('#pin');click('#next')
 p.wait_for_function("document.querySelector('#saved7').textContent==='บันทึกแล้ว'")
 p.reload();click('#begin')
 p.wait_for_selector('#choices button')
 assert p.inner_text('#topic').startswith('ข้อ 2 ')
 click('#prev')
 assert p.locator('#choices button:first-child').get_attribute('aria-pressed')=='true'
 assert '★' in p.inner_text('#pin')
 click('#send');click('#yes')
 p.wait_for_selector('#restart')
 print('PASS circle restore and submit')
 print('PASS circle teacher open, room, repeat limit, monitor, extension, close')
 assert not errors,errors
 def save():return api(dict(action='save',token=user['token'],rev=saved['rev'],rows=saved['rows']))
 qs=new['task']['items']
 qs.append(qs[0].copy());assert save()['error']=='REPEAT';qs.pop()
 qs[0]['options'][2]='0.5';assert save()['error']=='CHOICES'
 qs[0]['options'][2]='3';qs[0]['image']='https://example.test/image.jpg';assert save()['error']=='IMAGE'
 print('PASS bank, chapter search, ordering, copy isolation, validation, KaTeX, image fields, student submission, private grading')
bridge.terminate()
