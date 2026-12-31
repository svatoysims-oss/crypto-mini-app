import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {installMultiClubs} from './multi-clubs.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE clubs(id TEXT PRIMARY KEY,data TEXT); CREATE TABLE audit(uid TEXT,action TEXT,target TEXT,created INTEGER)')
const allClubs=()=>db.prepare('SELECT data FROM clubs').all().map(x=>JSON.parse(x.data))
const saveClub=c=>db.prepare('INSERT OR REPLACE INTO clubs VALUES(?,?)').run(c.id,JSON.stringify(c))
const forms=new Map([['a',{name:'First',status:'approved'}],['b',{name:'Other',status:'approved'}]])
const blocks=new Set();let paid=true
const club=(name,owner)=>({id:randomUUID(),name,owner,members:{[owner]:123456},posts:[],chat:[]})
const first={...club('First','a'),v:3,visible:true,price:500,posts:[{id:'p'}],members:{a:12345,b:99999}}
saveClub(first)
const multi=installMultiClubs(db,{allClubs,formFor:u=>forms.get(u),saveClub,club,authorUntil:u=>paid?Date.now()+10000:0,blocked:(k,v)=>blocks.has(k+v)})
const op=(u,a,admin=false)=>{db.exec('BEGIN IMMEDIATE');try{let r=multi.operation(u,a,admin);db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
const application=(name)=>({op:'multiSubmit',nonce:randomUUID(),name,about:'This is a legitimate club description',sample:'This is the author content sample for review',plan:'This is the plan for the first broadcast',price:1200,support:'support1'})
const approve=(q)=>({op:'multiReview',id:q.id,version:q.version,status:'approved',checks:[true,true,true],note:''})
assert.throws(()=>op('new',application('New')), /основную/)
assert.throws(()=>op('a',application(' FIRST ')), /названием/)
const a=application('Second'),r=op('a',a)
assert.equal(op('a',a).id,r.id)
const r2=op('a',application('Third'));assert.notEqual(r.id,r2.id)
assert.throws(()=>op('a',application('SECOND')), /названием/)
assert.equal(op('a',{op:'multiList'}).applications.length,2)
assert.equal(op('b',{op:'multiList'}).applications.length,0)
assert.throws(()=>op('a',{op:'multiQueue'}),/администратора/)
let q=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r.id)
assert.throws(()=>op('b',{...application('Stolen'),op:'multiEdit',id:q.id,version:q.version}),/недоступна/)
assert.throws(()=>op('a',approve(q)),/администратора/)
assert.throws(()=>op('admin',{...approve(q),checks:[true,false,true]},true),/задания/)
paid=false;assert.throws(()=>op('admin',approve(q),true),/Тариф/);paid=true
blocks.add('accounta');assert.throws(()=>op('admin',approve(q),true),/закрыт/);blocks.clear()
const c2=op('admin',approve(q),true).club
assert.throws(()=>op('admin',approve(q),true),/изменилась/)
q=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r2.id)
op('admin',{...approve(q),status:'returned',note:'Please fix'},true)
q=op('a',{op:'multiList'}).applications.find(x=>x.id===r2.id)
assert.equal(q.status,'returned')
op('a',{...application('Third revised'),op:'multiEdit',id:q.id,version:q.version})
q=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r2.id)
const c3=op('admin',approve(q),true).club
assert.notEqual(c2,c3)
assert.deepEqual(allClubs().find(c=>c.id===first.id),first)
assert.equal(allClubs().length,3)
assert.equal(op('a',{op:'multiList'}).owned.length,3)
assert.equal(op('b',{op:'multiList'}).owned.length,0)
assert.equal(allClubs().find(c=>c.id===c2).members.b,undefined)
console.log('OK: multiple clubs, preserved original content and membership, separate moderation, retry, edit, ownership, staff permissions, active tariff and block checks')
