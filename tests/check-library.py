from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,json,sys
# python check-library.py /path/to/pages /path/to/cloudflare-d1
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
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',e)))
 def route(r):
  u=r.request.url.split('?')[0]
  if u.endswith('/api'):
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
 click('#teacher');p.fill('#pw',pw);click('#login button');act('tab:1')
 def filt():
  p.select_option('#libGrade','4');p.select_option('#libTerm','2')
  p.fill('#filter','ฟังก์ชัน')
 filt()
 cards=p.locator('#manage [data-id]')
 n=cards.count();assert n>=2,n
 click('#libAll');assert p.locator('#manage :checked').count()==n
 p.select_option('#libTerm','1');assert not p.locator('#manage :checked').count()
 filt();click('#libAll');click('[data-batch=hide]');act('back')
 assert not p.locator('#manage :checked').count()
 filt();click('#libAll');click('[data-batch=hide]');click('#libConfirm')
 p.select_option('#libStatus','hidden');assert cards.count()==n
 click('#libAll');act('tab:2');assert not p.locator('#manage :checked').count()
 act('tab:1');p.select_option('#libStatus','hidden');click('#libAll');click('[data-batch=show]');click('#libConfirm')
 p.wait_for_selector('#libGrade')
 click('#manage [data-copy]');assert p.input_value('#edit [name=url]')==''
 p.fill('#edit [name=url]','https://example.test/new');click('#edit .primary');act('draft')
 p.wait_for_selector('#libKind');p.select_option('#libKind','0');assert cards.count()==1
 click('#libAll');click('[data-batch=publish]');click('#libConfirm')
 act('tab:1');p.fill('#filter','สำเนา');assert cards.count()==1
 click('#libAll');click('[data-batch=trash]');click('#libConfirm');act('tab:6')
 assert cards.count()==1
 click('#libAll');click('[data-batch=restore]');click('#libConfirm')
 act('tab:2');click('[data-copy=worksheet-test]');p.fill('#builder [name=text]','3−1')
 click('#builder .primary');act('keep');act('tab:8');p.select_option('#libKind','1');assert cards.count()==1
 data=api(dict(action='read',token=user['token']))['rows']
 assert next(x for x in data if x['id']=='worksheet-test')['task']['items'][0]['text']=='1+1'
 assert any(x.get('draft') and x.get('task',{}).get('items',[{}])[0].get('text')=='3−1' for x in data)
 assert len(data)==len(items)+2
 assert not any(x.get('hidden') or x.get('trash') for x in data)
 act('tab:1')
 for width in [360,768,1280]:
  p.set_viewport_size({'width':width,'height':800})
  assert p.evaluate("()=>[document.querySelector('dialog').clientWidth,document.querySelector('dialog').scrollWidth]").count(p.evaluate("document.querySelector('dialog').clientWidth"))==2
 p.fill('#filter','');p.wait_for_selector('#manage [data-id]')
 original=cards.first.get_attribute('data-id')
 second=cards.nth(1).get_attribute('data-id')
 before=api(dict(action='read',token=user['token']))['rev']
 cards.first.drag_to(cards.nth(1))
 p.wait_for_selector('#libAll')
 assert cards.first.get_attribute('data-id')==second
 act('tab:7');act('tab:9');act('rollback:'+str(before));act('recover:'+str(before))
 act('tab:1');assert cards.first.get_attribute('data-id')==original
 p.set_viewport_size({'width':360,'height':800})
 p.select_option('#libGrade','4');p.select_option('#libTerm','2')
 cards.first.locator('input').check()
 click('[data-batch=hide]');act('back')
 assert p.locator('#manage :checked').count()==0
 click('#libReset');assert cards.count()>1
 click('#manage [data-copy]');p.fill('#edit [name=url]',items[0]['url']);click('#edit .primary')
 assert p.locator('#edit').count()==1
 act('back')
 act('tab:2');act('edit:worksheet-test')
 assert p.input_value('#builder [name=text]')=='1+1'
 act('back')
 assert not errors,errors
 print('PASS copy, worksheet independence, search, filters, selection isolation, cancel, hide/show, publish/trash/restore')
 b.close()
bridge.terminate()
