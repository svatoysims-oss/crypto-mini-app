import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {installBot} from './telegram-bot.mjs'
import {installSupport} from './support.mjs'
const db=new DatabaseSync(':memory:'),now=()=>Date.now(),run=(q,...p)=>db.prepare(q).run(...p),one=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p)
const check=(x,m)=>{if(!x)throw Error(m||'check')},txt=(v,n,min)=>{check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=n);return v.trim()}
db.exec("CREATE TABLE people(id TEXT PRIMARY KEY,name TEXT,handle TEXT,ads INTEGER,changed INTEGER); INSERT INTO people VALUES('1','admin','',0,0),('2','author','',0,0),('3','client','',0,0),('4','another','',0,0); CREATE TABLE config(id INTEGER PRIMARY KEY,percent INTEGER);INSERT INTO config VALUES(1,10);CREATE TABLE sales(uid TEXT,paid INTEGER);")
const clubs=[{id:'club',owner:'2',visible:true,members:{},name:'Club'}],calls=[]
const help=installSupport(db,{all,one,run,check,txt,now})
const bot=installBot(db,{all,one,run,check,txt,now,allClubs:()=>clubs,saveClub:()=>{},help,api:async(m,p)=>{calls.push({m,p});return true},autostart:false})
const action=(u,op,a={})=>bot.operation({id:u},{op,...a},{op,admin:u==='1'})
assert.throws(()=>action('3','botAdmin'))
assert.throws(()=>action('3','botPrice',{club:'club',stars:100}))
action('2','botPrice',{club:'club',stars:100});bot.status.state='running';action('1','botEnable',{enabled:true})
const message=(u,text,id=1)=>({update_id:id,message:{chat:{type:'private',id:+u},from:{id:+u},text}})
const c=action('1','botCampaignLink',{label:'launch'}).url.split('start=')[1]
await bot.handle(message('5','/start '+c));assert.equal(one('SELECT code FROM ct_bot_refs WHERE uid=?','5').code,c)
assert.equal(one('SELECT id FROM people WHERE id=?','5'),undefined)
await bot.handle(message('3','/start'));await bot.handle(message('3','/subscribe'))
assert.equal(one('SELECT ads FROM people WHERE id=3').ads,1)
await bot.handle(message('4','/start'))
action('1','botBroadcast',{body:'Новости клуба',confirm:'SEND',id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'})
assert.equal(one('SELECT count(*) n FROM ct_bot_deliveries').n,1)
await bot.handle(message('3','/unsubscribe'));await bot.deliver()
assert.equal(one('SELECT status FROM ct_bot_deliveries').status,'skipped')
const o=bot.order('3','club');assert.equal(o.amount,100)
const checkout={id:'query',from:{id:3},currency:'XTR',total_amount:100,invoice_payload:o.id}
assert.equal(bot.pre({...checkout,total_amount:101}),false);assert.equal(bot.pre({...checkout,from:{id:4}}),false)
assert.equal(bot.pre(checkout),true);assert.equal(bot.pre({...checkout,id:'second'}),false)
assert.equal(clubs[0].members['3'],undefined)
const receipt={...checkout,telegram_payment_charge_id:'charge'}
const p=bot.paid(receipt,'3');assert.equal(p.status,'paid');assert.ok(p.expires>now())
assert.equal(bot.paid(receipt,'3').expires,p.expires)
assert.equal(action('2','botOverview').earned.net,90)
assert.throws(()=>bot.paid(receipt,'4'))
bot.refunded(receipt,'3');assert.equal(clubs[0].members['3'],0)
assert.equal(action('2','botOverview').earned.net,0)
await bot.handle(message('3','/support',2));await bot.handle(message('3','Вопрос об оплате',3))
const t=help.list('1',true)[0];assert.equal(t.uid,'3')
help.operation({id:'1'},{thread:t.id,body:'Ответ'},{support:true,op:'supportReply',clubs})
await bot.deliver();assert.ok(calls.some(x=>x.m==='sendMessage'&&x.p.text.includes('Ответ поддержки')))
assert.equal(action('1','botAdmin').links.find(x=>x.code===c).clicks,1)
console.log('OK: authentication boundaries, referral, opt-in/out, broadcast consent, Stars amount/user/replay/refund, support roundtrip')
