// Node 24.10+ LTS. Run on a private computer during a break between exams.
// This script never imports into Cloudflare. It tests a local export in memory.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
process.umask(0o077)
function inspect(file) {
  const bytes = readFileSync(file)
  if (!bytes.length) throw Error()
  const db = new DatabaseSync(':memory:', {allowExtension:false})
  try {
    db.setAuthorizer((code) => [24,25].includes(code) ? 1 : 0) // SQLITE_ATTACH, SQLITE_DETACH
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA temp_store=MEMORY;')
    db.exec(bytes.toString('utf8'))
    if(db.isTransaction) throw Error()
    const one = q => Object.values(db.prepare(q).get())[0]
    if(one('PRAGMA integrity_check')!=='ok'||db.prepare('PRAGMA foreign_key_check').get()) throw Error()
    const has = n => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(n)
    if(!has('revisions')||!has('attempts')) throw Error()
    if(one('SELECT count(*) FROM attempts WHERE NOT json_valid(payload)')||one('SELECT count(*) FROM revisions WHERE NOT json_valid(rows)')) throw Error()
    const report = {
      checkedUTC:new Date().toISOString(), sha256:createHash('sha256').update(bytes).digest('hex'),
      revision:one('SELECT max(rev) FROM revisions'),
      submitted:one('SELECT count(*) FROM attempts WHERE done>0'),
      unfinished:one('SELECT count(*) FROM attempts WHERE done=0'),
      possiblyActive:db.prepare("SELECT count(*) AS n FROM attempts WHERE done=0 AND COALESCE(json_extract(payload,'$.end'),0) NOT BETWEEN 1 AND ?").get(Date.now()).n,
      answerRows:has('answer_rows')?one('SELECT count(*) FROM answer_rows'):null,
      links:has('circle_links')?one('SELECT count(*) FROM circle_links'):null
    }
    console.log('RESTORE OK | revision',report.revision,'| submitted',report.submitted,'| answer rows',report.answerRows??'N/A','| possibly active',report.possiblyActive)
    if(report.possiblyActive) console.log('STOP | พบรายการที่อาจยังสอบอยู่ ตรวจสอบก่อนเปลี่ยนรุ่น')
    return report
  } finally {db.close()}
}
async function run(){
  if(typeof DatabaseSync.prototype.setAuthorizer!=='function') return fail('ติดตั้ง Node.js 24 LTS รุ่นล่าสุดก่อนใช้งาน')
  if(process.argv[2]==='--check') return inspect(resolve(process.argv[3]))
  const ui=createInterface({input:process.stdin,output:process.stdout})
  try{
    console.log('สำรอง D1 ชื่อ kru-do-math ลงเครื่องนี้เท่านั้น ไฟล์ SQL มีข้อมูลส่วนบุคคล ห้ามส่งให้ผู้อื่น')
    if((await ui.question('ยืนยันว่าไม่มีการสอบและใช้เครื่องส่วนตัว พิมพ์ YES เพื่อเริ่ม > ')).trim()!=='YES')return
    const account=(await ui.question('Account ID ของบัญชี kru-do.workers.dev (32 ตัว ไม่ใช่ API Token) > ')).trim()
    if(!/^[a-f0-9]{32}$/i.test(account))return fail('รูปแบบ Account ID ไม่ถูกต้อง')
    ui.pause()
    const root=join(homedir(),'KDM-Private')
    mkdirSync(root,{recursive:true,mode:0o700})
    const dir=mkdtempSync(join(root,new Date().toISOString().slice(0,10)+'-'))
    const env={...process.env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'}
    for(const k of ['CLOUDFLARE_API_TOKEN','CF_API_TOKEN','CLOUDFLARE_API_KEY','CF_API_KEY','CLOUDFLARE_EMAIL','CF_EMAIL'])delete env[k]
    function wrangler(args){
      const child=spawnSync('npx',['--yes','wrangler@4',...args],{cwd:dir,env,stdio:'inherit',shell:process.platform==='win32'})
      if(child.status!==0)throw Error()
    }
    wrangler(['login'])
    wrangler(['d1','export','kru-do-math','--remote','--output=backup.sql'])
    console.log('โฟลเดอร์ส่วนตัว',dir)
    const report=inspect(join(dir,'backup.sql'))
    writeFileSync(join(dir,'check.json'),JSON.stringify(report,null,2),{flag:'wx',mode:0o600})
    console.log('เก็บ backup.sql และ check.json ไว้ในที่ปลอดภัย ไม่ต้องส่งไฟล์มา')
  } finally {ui.close()}
}
function fail(msg){console.error(msg);process.exitCode=1}
run().catch(()=>fail('STOP | ตรวจสำเนาไม่ผ่านหรือส่งออกไม่สำเร็จ ห้ามเผยแพร่จนกว่าจะตรวจสอบได้'))
