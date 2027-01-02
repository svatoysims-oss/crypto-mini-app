db.exec("CREATE TABLE sales(uid,paid,gross,created); INSERT INTO people VALUES('1','owner','kimer7',0,0),('3','staff','user',0,0),('4','student','u4',0,0)")
const admin9=a=>event('1',a,'admin')
const learner9=a=>event('4',a,'')
const editor9=a=>event('3',a,'moderator')
const config={op:'nineConfig'}
identify9({id:3,username:'kimer7'},'admin')
assert.throws(()=>event('3',config,'admin'))
assert.throws(()=>admin9(config))
identify9({id:1,username:'Kimer7'},'admin')
assert.equal(admin9(config).rev,0)
assert.throws(()=>event('1',config,''))
const role={op:'desk5role',uid:'2',role:'admin',password:crypto.randomUUID(),reason:'test'}
assert.throws(()=>event('3',role,'admin'))
assert.throws(()=>admin9({...role,uid:'1'}))
admin9(role)
assert.equal(roleFor('2'),'admin')
assert.throws(()=>event('2',config,'admin'))
assert.throws(()=>event('3',{...role,role:'support'},'admin'))
run("INSERT INTO ct_staff_sessions5 VALUES('t','2','admin',?)",clock+1000)
admin9({...role,role:''})
assert.equal(roleFor('2'),'')
assert(!one("SELECT * FROM ct_staff_sessions5 WHERE uid='2'"))
const ui={accent:'#123456',button:'#123456',bg:'#112233',height:50,font:14,radius:10,avatar:88,align:'left',columns:2,motion:'slide',order:'top',buttons:['clubs','profile'].map(to=>({zone:'nav',to,title:to,size:0}))}
process.env.CT_PAY_TEST_KEY='never-export'
const save={op:'nineSave',rev:0,ui,methods:[{name:'Test',type:'card',code:'TEST'}]}
assert.throws(()=>admin9({...save,ui:{...ui,buttons:[]}}))
assert(!JSON.stringify(admin9(save)).includes('never-export'))
assert.equal(cfg9().methods,undefined)
assert.throws(()=>admin9(save))
console.log('OK founder identity, grant, revoke, sessions, settings and secret isolation')
const t={title:'Видео',video:'https://example.org/test.mp4',seconds:10,body:'Текст',task:'Практика',testPts:10,taskPts:25,quiz:[{text:'Вопрос',options:['A','B','C'],right:1}]}
const publish={op:'ninePublish',week:1,day:1,items:[t,{...t,title:'Другой урок'}],rev:0}
assert.throws(()=>learner9(publish))
assert.throws(()=>editor9({...publish,items:[{...t,video:'javascript:alert(1)'}]}))
const batch=editor9(publish)
assert.throws(()=>editor9(publish))
assert.equal(batch.items.length,2)
const lid=batch.items[0].id
const watch={op:'nineWatch',pos:0,id:lid},quiz={op:'nineQuiz',id:lid,answers:[1]}
assert.throws(()=>learner9(watch))
run("INSERT INTO ct_orbit_school VALUES('4',?,1,'{}')",clock)
const future=admin9({...publish,day:2}).items[0]
assert.throws(()=>learner9({...watch,id:future.id}))
assert.throws(()=>learner9(quiz))
learner9(watch)
assert.throws(()=>learner9({...watch,pos:10,ended:true}))
clock+=10000
assert(learner9({...watch,pos:10,ended:true}).done)
assert(!JSON.stringify(student9('4')).includes('"right"'))
assert(!learner9({...quiz,answers:[0]}).passed)
assert(learner9(quiz).passed)
assert.throws(()=>learner9(quiz))
const task={op:'nineTask',id:lid,answer:'Решение'}
learner9(task)
const review={op:'nineReview',id:lid,uid:'4',feedback:'Нужно исправить',ok:false,changed:clock}
assert.throws(()=>event('4',review,'admin'))
editor9(review)
clock+=1000
learner9(task)
assert.throws(()=>editor9(review))
const approve={...review,ok:true,changed:clock,feedback:'Принято'}
admin9(approve)
assert.throws(()=>admin9(approve))
assert.equal(student9('4').total,35)
assert.equal(editor9({...publish,rev:1,items:batch.items}).items[0].id,lid)
clock+=604800001
assert.throws(()=>learner9(watch))
console.log('OK multi-lesson day, dates, playback, quiz, retry, task review, score once, expiry')
const invite={op:'nineAssign',uid:'2',topic:'Основы',week:1,day:1,n:3}
assert.throws(()=>learner9(invite))
editor9(invite)
const assignment=event('2',{op:'nineAssignments'},'').rows[0]
const answer={op:'nineWrite',id:assignment.id,text:'Что выбрать?',options:['A','B','C'],right:2}
assert.throws(()=>learner9(answer))
assert.throws(()=>event('2',{...answer,options:['A','B']},''))
event('2',answer,'')
assert.equal(JSON.parse(admin9({op:'nineInbox'}).rows[0].body).right,2)
editor9({op:'nineClose',id:assignment.id})
assert.equal(event('2',{op:'nineAssignments'},'').rows.length,0)
console.log('OK assigned author, answer count, response and closing')
const putKey={op:'nineKey',code:'TEST',rev:1,secret:crypto.randomUUID()}
assert.throws(()=>event('3',putKey,'admin'))
const result=admin9(putKey)
assert(!JSON.stringify(result).includes(putKey.secret))
assert.equal(providerKey9('TEST'),putKey.secret)
assert(!one("SELECT sealed FROM ct_provider9 WHERE code='TEST'").sealed.includes(putKey.secret))
assert.throws(()=>admin9(putKey))
admin9({...putKey,remove:true,rev:2})
assert.equal(providerKey9('TEST'),'never-export')
console.log('OK key save, read, no echo, authorization and deletion')
