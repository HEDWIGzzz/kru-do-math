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
from openpyxl import load_workbook
from io import BytesIO
import time
token=user['token']
task=dict(id='test8',t='สถิติ',g='3',term=1,p='quiz',k=2,url='https://example.test/sample',task=dict(minutes=30,mix=True,shuffle=True,reveal=False,items=[dict(text='โจทย์ '+str(i),key=0,options=['A','B','C','D'],why='เฉลย',points=2) for i in range(4)]))
assert api(dict(action='save',token=token,rev=user['rev'],rows=items+[task]))['ok']
assert api(dict(action='openExam',token=token,id='test8',passX=1,**{'pass':105}))['error']=='INPUT'
runs=[]
for j in range(2):
 link=api(dict(action='openExam',token=token,id='test8',**{'pass':75}))['link']
 for i in range(10):
  a=api(dict(action='begin',link=link,id='test8',room='ม.3/1',studentName='นักเรียน ทดลอง',code=str(i+1)))
  assert a['ok'],a
  answers=[str(q['options'].index('A' if int(q['text'][-1])<min(4,i//2+j) else 'B')) for q in a['items']]
  assert api(dict(action='submit',ticket=a['token'],answers=answers))['score']==2*min(4,i//2+j)
 runs.append(api(dict(action='scorePage',token=token))['scores'][0]['run'])
 time.sleep(.02)
bank=api(dict(action='practiceBank'))['bank']
for i,q in enumerate(bank):q.update(text='Example '+str(i),options=['A','B','C','D'],key=i%4,params=[])
assert api(dict(action='importBank',token=token,bank=bank))['ok']
cl=api(dict(action='circleLink',token=token,config=dict(topic='all',count=20,time=30,leaves=3,sec=15,review=0)))['link']
a=api(dict(action='begin',link=cl,id='circle-m3-20',circle=2,room='ม.3/2',studentName='นักเรียน ทดลอง',code='1'))
assert api(dict(action='submit',ticket=a['token'],answers=['']*20))['ok']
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
 def act(a):p.click('[data-a="'+a+'"]')
 def download(button):
  with p.expect_download() as d:click(button)
  assert d.value.suggested_filename.endswith('.xlsx')
  return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=False)
 click('#teacher');p.fill('#pw',pw);click('#login button');act('tab:10')
 p.select_option('#room','ม.3/1')
 click('[data-view="11"]')
 p.select_option('#pre8',runs[0]);p.select_option('#post8',runs[1])
 assert 'จับคู่ได้ 10 คน' in p.inner_text('#pairs8'),p.inner_text('#pairs8')
 wb=download('#export5')
 print(wb.sheetnames)
 assert len(wb.sheetnames)==6 and wb.worksheets[0].max_row==21
 assert wb.worksheets[2].max_row==81 and wb.worksheets[5].max_row==11
 assert sum(r[-1] for r in list(wb.worksheets[5].values)[1:])==200
 r=next(r for r in wb.worksheets[3].values if r[2]==runs[0])
 print(r)
 assert r[3:14]==(10,8,4,0,8,2.83,50,75,4,6,40)
 assert r[14]==0.8,r
 q=next(r for r in wb.worksheets[4].values if r[2]==runs[0])
 assert q[9]==0.8 and q[10]==80 and isinstance(q[11],float),q
 p.select_option('#round',runs[0]);p.fill('#pass5','50')
 assert 'KR-20' in p.inner_text('#analysis4')
 wb=download('#export5')
 assert len(wb.sheetnames)==5 and wb.worksheets[3]['L2'].value==6
 click('[data-view="10"]');p.check('[data-index="0"]');click('[data-view="11"]')
 assert 'เฉพาะที่เลือก 1 ผล' in p.inner_text('#analysis4')
 wb=download('#export5')
 assert wb.worksheets[0].max_row==2 and wb.worksheets[3]['O2'].value=='—'
 p.fill('#pass5','101');assert p.is_disabled('#export5')
 p.goto('https://example.test/circle-m3.html')
 click('#teacher');p.fill('#pass',pw);click('#access');click('#tabs button:nth-child(3)')
 wb=download('#excel8')
 assert wb.worksheets[0].max_row==2 and wb.worksheets[0]['B2'].value=='นักเรียน ทดลอง'
 assert not errors,errors
 print('PASS scores, KR-20, p and r, threshold, paired gains, selection and circle XLSX')
bridge.terminate()
