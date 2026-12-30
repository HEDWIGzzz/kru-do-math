from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,json,sys
# python check-mobile-exam.py /path/to/pages /path/to/cloudflare-d1
site=Path(sys.argv[1]).resolve()
backend=Path(sys.argv[2]).resolve()

pw=os.urandom(18).hex()
bridge=subprocess.Popen(['node','--input-type=module','-e',"import {DatabaseSync} from 'node:sqlite';\nimport assert from 'node:assert/strict';\nimport worker from './worker.mjs';\nconst sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');\nconst DB={prepare(q){return make(q,[])},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};\nfunction make(q,args){return {bind(...v){return make(q,v)},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){const st=sql.prepare(q);if(st.columns().length)return {results:st.all(...args)};const r=st.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}}\nconst env={DB,KDM_PASSWORD:process.env.TEST_PASSWORD};\nconst api=async(action,d={},origin='https://hedwigzzz.github.io')=>(await worker.fetch(new Request('https://test.workers.dev/api',{method:'POST',headers:{Origin:origin},body:JSON.stringify({action,...d})}),env)).json();\nimport readline from 'node:readline'\nfor await(const line of readline.createInterface({input:process.stdin})){\n const d=JSON.parse(line)\n console.log(JSON.stringify(await api(d.action,d)))\n}\n"],cwd=backend,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env={**os.environ,'TEST_PASSWORD':pw})
def api(d):
 bridge.stdin.write(json.dumps(d)+'\n');bridge.stdin.flush()
 return json.loads(bridge.stdout.readline())
user=api(dict(action='login',password=pw))
from openpyxl import load_workbook
bank=api(dict(action='practiceBank'))['bank']
for i,q in enumerate(bank):
 q.update(text='Example '+str(i),options=['A','B','C','D'],key=i%4,params=[])
assert api(dict(action='importBank',token=user['token'],bank=bank))['ok']
root='https://example.test/'
errors=[]
receipts=[]
def route(r):
 u=r.request.url.split('?')[0]
 if u.endswith('/api'):
  d=json.loads(r.request.post_data)
  v=api(d)
  if d['action']=='submit':
   receipts.append(v)
   if len(receipts)==1:return r.abort()
  return r.fulfill(json=v,headers={'Access-Control-Allow-Origin':'*'})
 if u.startswith(root):
  f=(site/u[len(root):]).resolve()
  if f.is_relative_to(site) and f.is_file():return r.fulfill(path=str(f))
 return r.fulfill(body='')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-gpu'])
 def page(width):
  p=b.new_page(viewport=dict(width=width,height=812),is_mobile=width<500,has_touch=width<500)
  p.set_default_timeout(8000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',route)
  return p
 t=page(1280)
 t.goto(root+'circle-m3.html')
 t.click('#teacher');t.fill('#pass',pw);t.click('#access')
 t.fill('#room6','ม.3/1');t.uncheck('#showScore');t.click('#generate')
 t.wait_for_selector('#url:visible')
 link=t.input_value('#url').split('link=')[1].split('&')[0]
 url=root+'circle-m3.html?student=1&link='+link
 p=page(375);p.goto(url)
 assert not p.is_visible('#teacher')
 for field,value in [('studentName','ตัวอย่าง ทดสอบ'),('room','3/1'),('code','17')]:
  p.fill('#login [name='+field+']',value)
 p.tap('#begin');p.tap('#choices button:first-child')
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
 t.click('#tabs button:first-child')
 t.click('#rounds button:has-text("ปิดรับเพิ่ม")');t.click('#rounds button:has-text("ยืนยันปิดรอบ")')
 t.wait_for_selector('#rounds :text("ปิดแล้ว")')
 late=page(390);late.goto(url)
 late.wait_for_selector('#error:not(:empty)')
 assert not late.is_visible('#begin')
 p.tap('#send');p.tap('#yes');p.wait_for_selector('#retry')
 p.tap('#retry');p.wait_for_selector('#restart')
 assert len(receipts)==2 and receipts[0]['receipt']==receipts[1]['receipt']
 assert all(v['hidden'] and 'score' not in v and not v['review'] for v in receipts)
 assert receipts[0]['receipt'] in p.inner_text('#result')
 assert 'ครูจะแจ้งคะแนนภายหลัง' in p.inner_text('#result')
 t.goto(root+'index.html')
 t.click('#teacher');t.fill('#pw',pw);t.click('#login button');t.click('[data-a="tab:10"]')
 with t.expect_download() as d:t.click('#export5')
 from io import BytesIO
 sheet=load_workbook(BytesIO(d.value.path().read_bytes())).worksheets[0]
 assert sheet.max_row==2 and sheet['A2'].value=='ตัวอย่าง ทดสอบ' and sheet['O2'].value==receipts[0]['receipt']
 assert not errors,errors
 print('PASS mobile admission, teacher closure, lost response, receipt, hidden grade and single Excel result')
 b.close()
bridge.terminate()
