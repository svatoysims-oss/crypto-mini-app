const day=86400000
function club(name,owner,until=Date.now()+3650*day){
 return {id:crypto.randomUUID(),name,owner,members:{[owner]:until},posts:[],chat:[],about:'О клубе, правилах и возможностях',support:'',bing:'',logo:''}
}
function check(ok,msg='Нет доступа'){if(!ok)throw Error(msg)}
function apply(clubs,user,a){
 const {id,name}=user,now=Date.now(),s=user.state
 const c=clubs.find(x=>x.id===a.club)
 check(c&&(user.admin||c.members[id]>now))
 const p=c.posts.find(x=>x.id===a.id)
 if(a.op==='toggle'){
  check(/^step[0-4]$/.test(a.key)||c.posts.some(x=>!x.draft&&(!x.publishAt||x.publishAt<=now)&&x.type==='learning'&&x.id===a.key))
  const k=c.id+a.key;s[k]=!s[k];return
 }
 if(a.op==='read'){s[c.id]=now;return}
 check(id===c.owner||(c.editors||[]).includes(id))
 const url=v=>{if(!v)return '';check(/^https:\/\/[^\s]+$/i.test(v),'Нужна ссылка HTTPS');return new URL(v).href}
 switch(a.op){
 case 'publish':check(p);p.draft=false;p.publishAt=0;p.date=now;break
 case 'delete':check(p);c.posts.splice(c.posts.indexOf(p),1);break
 case 'post':{
  check(['info','market','trade','analysis','learning','events','record','rules','steps','support'].includes(a.type)&&a.title.trim(),'Заполни заголовок')
  let time=a.time?+new Date(a.time):0
  check(a.type!=='events'||time>now,'Выбери будущее время')
  check(a.type!=='live'||a.url,'Добавь ссылку на эфир')
  const publishAt=a.publishAt?+new Date(a.publishAt):0
  check(!a.publishAt||Number.isFinite(publishAt)&&publishAt>now,'Выбери будущее время публикации')
  const eventId=a.type==='record'?(a.eventId||''):''
  if(eventId){check(c.posts.some(x=>x.id===eventId&&x.type==='events'&&!x.draft&&(!x.publishAt||x.publishAt<=now)),'Встреча не найдена');check(!c.posts.some(x=>x.eventId===eventId&&x.id!==p?.id),'Запись уже привязана к этой встрече')}
  const item={publishAt,eventId,type:a.type,title:a.title,body:a.body,time,url:url(a.url),draft:!!a.draft,date:now,id:p?.id||crypto.randomUUID(),file:a.file||p?.file}
  if(a.type==='trade'&&
 [a.symbol,a.entry,a.stop,a.target].some(
  v=>String(v??'').trim()!==''
 )){
   const nums=[a.entry,a.stop,a.target].map(Number)
   check(/^[A-Z0-9./_-]{2,24}$/.test(a.symbol)&&['LONG','SHORT'].includes(a.side)&&nums.every(n=>Number.isFinite(n)&&n>0),'Проверь тикер, направление и цены')
   const [entry,stop,target]=nums
   check(a.side==='LONG'?stop<entry&&entry<target:target<entry&&entry<stop,'Проверь порядок стопа, входа и цели')
   item.signal={symbol:a.symbol,side:a.side,entry,stop,target}
   item.title=a.symbol+' · '+a.side
  }
  if(p)c.posts.splice(c.posts.indexOf(p),1)
  c.posts.unshift(item);break
 }
 default:throw Error('Неизвестное действие')
 }
}
if(typeof module!=='undefined')module.exports={apply,check,club,day}
