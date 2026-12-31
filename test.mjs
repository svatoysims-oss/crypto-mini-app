import {createHmac} from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const token='local-test',base='http://127.0.0.1:18324'
const proc=spawn(process.execPath,['server.mjs'],{env:{BOT_TOKEN:token,ADMIN_ID:'1',DB:':memory:',PORT:'18324'},stdio:'inherit'})
try{
 await wait(400)
 const call=async(id,action,expected=200)=>{
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:id?params.toString():'invalid',action})})
  const data=await r.json()
  assert.equal(r.status,expected,data.error)
  return data.clubs
 }
 await call(0,null,400)
 const club=(await call(1,{op:'create',name:'Test'}))[0].id
 assert.equal((await call(2)).length,0)
 await call(1,{op:'grant',club,uid:'2',days:'30'})
 const post={op:'post',club,type:'info',title:'Draft',body:'Text',draft:true,file:{url:'data:text/plain;base64,SGk=',type:'text/plain'}}
 await call(2,post,400)
 const id=(await call(1,post))[0].posts[0].id
 assert.equal((await call(2))[0].posts.length,0)
 await call(1,{op:'publish',club,id})
 const c=(await call(2))[0]
 assert.equal(c.posts.length,1)
 assert.equal(Object.keys(c.members).length,1)
 assert.equal((await fetch(base+c.posts[0].file.url)).status,400)
 await call(2,{op:'delete',club,id},400)
 await call(1,{op:'delete',club,id})
 assert.equal((await call(2))[0].posts.length,0)
 console.log('Server checks passed')
}finally{proc.kill()}
