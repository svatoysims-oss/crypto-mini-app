const day=86400000
function club(name,owner,until=Date.now()+3650*day){
 return {id:crypto.randomUUID(),name,owner,members:{[owner]:until},posts:[],chat:[],about:'О клубе, правилах и возможностях',support:'',bing:'',logo:''}
}
function demoData(){
 let now=Date.now()
 return ['ARCANIX VIP','NORTH TRADE','ATLAS CLUB','MERIDIAN','VECTOR CLUB','PRIME INVEST','ORBIT CAPITAL','PULSE'].map((name,i)=>{
 let c=club(name,'1',now+[45,27,62,49,71,20,39,32][i]*day)
 c.support='arcanix_team_admin'
 function post(type,title,body='',time=0){c.posts.unshift({id:crypto.randomUUID(),type,title,body,time,date:now-3600000*(10-c.posts.length),chart:type==='market'||type==='analysis'})}
 post('learning','Дневник решений','Запиши идею, условия её отмены и эмоции до входа. После разбора сравни результат с первоначальным планом.')
 post('learning','Психология трейдинга','Вспомни последнюю импульсивную сделку. Что ты заметил за минуту до неё? Запиши три признака, по которым сможешь узнать эту ситуацию снова.')
 post('analysis','Разбор ложного пробоя','Цена вышла за границу диапазона, но следующая свеча закрылась внутри. Найди на графике момент возврата.')
 post('trade','BTC / USDT · Наблюдение','Учебный сигнал. Условие входа не выполнено. Ждём закрытия свечи за границей диапазона.')
 post('events','Вопросы ментору','Встреча с автором',now+2*day)
 post('events','Разбор сделок','Обсуждаем примеры участников',now+day)
 post('events','Обзор рынка','Прямой эфир',now+1800000)
 post('info','Обновили расписание эфиров','Выбери встречу и добавь напоминание в календарь.')
 post('market','Обзор рынка','Покупатели снова тестируют верхнюю границу диапазона. Следим за закрытием свечи и объёмом. График условный.')
 return c})
}
function check(ok,msg='Нет доступа'){if(!ok)throw Error(msg)}
function apply(clubs,user,a){
 const {id,name}=user,now=Date.now(),s=user.state
 if(a.op==='create'){
  check(a.name.trim()&&(!s.trial||user.admin),'Пробный период уже использован')
  clubs.unshift(club(a.name.trim(),id,user.admin?now+3650*day:now+7*day))
  s.trial=now
  return
 }
 if(a.op==='toggle'&&/^academy[0-4]$/.test(a.key)){s[a.key]=!s[a.key];return}
 const c=clubs.find(x=>x.id===a.club)
 check(c&&(user.admin||c.members[id]>now))
 const p=c.posts.find(x=>x.id===a.id)
 if(a.op==='toggle'){
  check(/^step[0-4]$/.test(a.key)||c.posts.some(x=>!x.draft&&x.id===a.key))
  const k=c.id+a.key;s[k]=!s[k];return
 }
 if(a.op==='read'){s[c.id]=now;return}
 if(a.op==='chat'){
  check(a.body.trim(),'Введите сообщение')
  c.chat.push({name,body:a.body.slice(0,2000),date:now})
  c.chat=c.chat.slice(-300);return
 }
 check(user.admin||id===c.owner)
 const url=v=>{if(!v)return '';check(/^https:\/\/[^\s]+$/i.test(v),'Нужна ссылка HTTPS');return new URL(v).href}
 switch(a.op){
 case 'settings':
  check(!a.support||/^\w{4,32}$/.test(a.support),'Укажи имя Telegram без @')
  Object.assign(c,{support:a.support,about:a.about,bing:url(a.bing),logo:url(a.logo)});break
 case 'grant':
  check(/^\d{1,16}$/.test(a.uid)&&+a.days>=1&&+a.days<=3650,'Проверь ID и срок')
  check(user.admin||a.uid!==c.owner)
  c.members[a.uid]=Math.max(now,c.members[a.uid]||0)+day*Number(a.days);break
 case 'publish':check(p);p.draft=false;p.date=now;break
 case 'delete':check(p);c.posts.splice(c.posts.indexOf(p),1);break
 case 'post':{
  check(['info','market','trade','analysis','learning','events','record','live'].includes(a.type)&&a.title.trim(),'Заполни заголовок')
  let time=a.time?+new Date(a.time):0
  check(a.type!=='events'||time>now,'Выбери будущее время')
  check(a.type!=='live'||a.url,'Добавь ссылку на эфир')
  const item={type:a.type,title:a.title,body:a.body,time,url:url(a.url),draft:!!a.draft,date:now,id:p?.id||crypto.randomUUID(),file:a.file||p?.file}
  if(p)c.posts.splice(c.posts.indexOf(p),1)
  c.posts.unshift(item);break
 }
 default:throw Error('Неизвестное действие')
 }
}
if(typeof module!=='undefined')module.exports={apply,check}
