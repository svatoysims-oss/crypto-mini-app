import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash,createHmac} from 'node:crypto'
import {installPayments,tronHex,verifyTransfer} from './payments.mjs'
import {webIdentity} from './web-auth.mjs'
const wallet='TJRabPrwbZy45sbavfcjinPJC18kjpRTv8' // public synthetic fixture; never transfer funds
const token='TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',transfer='ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE people(id TEXT PRIMARY KEY,name TEXT,handle TEXT);INSERT INTO people VALUES('1','Admin',''),('2','Owner',''),('3','Buyer',''),('4','Other','');CREATE TABLE config(id INTEGER PRIMARY KEY,fee INTEGER,percent INTEGER);INSERT INTO config VALUES(1,900,15);CREATE TABLE audit(uid,action,target,created);CREATE TABLE sales(ref TEXT PRIMARY KEY,author,uid,gross,net,paid,created);")
const all=(q,...p)=>db.prepare(q).all(...p),one=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p),check=(v,msg)=>{if(!v)throw Error(msg||'Denied')}
let t=Date.now(),club={id:'c',owner:'2',visible:true,price:2000,members:{}}
const pay=installPayments(db,{all,one,run,check,txt:(v,n,m)=>{check(typeof v==='string'&&v.length>=m&&v.length<=n);return v},money:(v,m,M)=>{check(Number.isInteger(v)&&v>=m&&v<=M);return v},now:()=>t,saveClub:()=>{},roleFor:()=>''})
const op=(uid,action,web=true,admin=false,verified=null)=>pay.operation({id:uid},action,{web,admin,op:action.op,clubs:[club],verified})
assert.throws(()=>op('3',{op:'paySettings',wallet,enabled:true,trial:false}))
assert.throws(()=>op('3',{op:'payCreate',kind:'client',club:'c'}))
op('1',{op:'paySettings',wallet,enabled:true,trial:false},false,true)
assert(!pay.trial())
assert.throws(()=>op('3',{op:'payCreate',kind:'client',club:'c'},false))
const order=op('3',{op:'payCreate',kind:'client',club:'c'}).order
assert.equal(op('3',{op:'payCreate',kind:'client',club:'c'}).order.id,order.id)
assert(order.units>20000000&&order.units<20010000)
const txid='a'.repeat(64)
const rec=(o,id)=>({id,blockTimeStamp:t+1000,receipt:{result:'SUCCESS'},log:[{address:tronHex(token),topics:[transfer,'0'.repeat(64),'0'.repeat(24)+tronHex(wallet)],data:BigInt(o.units).toString(16).padStart(64,'0')}]})
const receipt=rec(order,txid)
for(const bad of [
 {},{...receipt,result:'FAILED'},{...receipt,blockTimeStamp:t-1},{...receipt,log:[]},
 {...receipt,log:[{...receipt.log[0],address:'a'.repeat(40)}]},
 {...receipt,log:[{...receipt.log[0],data:'0'.repeat(64)}]},
 {...receipt,log:[{...receipt.log[0],topics:[transfer,'0'.repeat(64),'0'.repeat(64)]}]}
])assert.throws(()=>verifyTransfer(bad,order,txid,t+2000))
assert(verifyTransfer(receipt,order,txid,t+2000))
assert.throws(()=>op('4',{op:'trcVerify',order:order.id,txid},true,false,{id:order.id,txid,receipt}))
assert.throws(()=>op('3',{op:'trcVerify',order:order.id,txid}))
assert.throws(()=>op('3',{op:'trcVerify',order:order.id,txid},false,false,{id:order.id,txid,receipt}))
t+=2000
let paid=op('3',{op:'trcVerify',order:order.id,txid},true,false,{id:order.id,txid,receipt}).order
assert.equal(paid.status,'paid');assert.equal(club.members['3'],t+30*86400000)
assert.deepEqual({...one('SELECT gross,net,paid FROM sales')},{gross:2000,net:1700,paid:1})
assert.equal(op('3',{op:'trcVerify',order:order.id,txid}).order.access_until,paid.access_until)
assert.equal(one('SELECT count(*) AS n FROM sales').n,1)
const other=op('4',{op:'payCreate',kind:'client',club:'c'}).order
assert.notEqual(other.units,order.units)
assert.throws(()=>pay.prepared('4',{order:other.id,txid},true))
const au=op('2',{op:'payCreate',kind:'author',club:'c'}).order,tx2='b'.repeat(64)
t+=2000
const r2=rec(au,tx2)
r2.blockTimeStamp=t
assert.equal(op('2',{op:'trcVerify',order:au.id,txid:tx2},true,false,{id:au.id,txid:tx2,receipt:r2}).order.status,'paid')
assert.equal(pay.authorUntil('2'),t+30*86400000)
assert.equal(one('SELECT count(*) AS n FROM sales').n,1)
const auth={id:5,first_name:'Fixture',auth_date:Math.floor(Date.now()/1000)}
const secret=createHash('sha256').update('test-token').digest()
auth.hash=createHmac('sha256',secret).update(Object.entries(auth).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n')).digest('hex')
assert.equal(webIdentity(auth,'test-token').id,'5')
assert.throws(()=>webIdentity({...auth,id:6},'test-token'))
assert.throws(()=>webIdentity(auth,'test-token',Date.now()+3600000))
console.log('TRC20: verified token, wallet, exact amount, solid receipt, idempotency, owner fee, commission, unique TXID and web-only restriction passed')
db.close()
