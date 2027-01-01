// CONTINENTAL ORBIT 1
function orbitButton(k,label,key='',cls=''){
 return `<button type="button" class="ob ${cls}" data-ob="${k}" data-key="${e(key)}">${label}</button>`
}
function orbitHome(){
 const n=clubs.filter(x=>!owner(x)&&active(x)).length,s=data.orbit.school
 const plural=new Intl.PluralRules('ru').select(n)
 const title=plural==='one'?'активная подписка':plural==='few'?'активные подписки':'активных подписок'
 const done=Object.keys(s.answers).filter(x=>x.startsWith(s.week+'-')).length
 return `<div class="oh"><h1>Мои клубы</h1><div class="os">${n} ${title}</div>
 ${nav('academy',icon('learning')+'<span><b>'+(s.week?'Продолжить обучение':'Создайте свой клуб')+'</b><small>'+(s.week?'Academy · неделя '+s.week+' · '+done+' из 7':'7 дней бесплатно')+'</small></span>'+icon('right'),'oa')}
 <label class="osearch">${icon('analysis')}<input type="search" aria-label="Поиск по клубам" placeholder="Поиск по клубам" value="${e(query)}"></label>
 <div id="list">${list()}</div>
 <div class="otools">${nav('author','Кабинет автора')}${nav('streams','Эфиры')}${nav('discover','Лента и клубы')}${ctCanAuthorChat()?nav('chat','Чат авторов'):''}${orbitButton('history','Мои подписки')}</div></div>`
}
function orbitSchoolView(){
 const s=data.orbit.school
 const done=Object.keys(s.answers).filter(x=>x.startsWith(s.week+'-')).length
 const intro='<div class="card"><h2>Создайте свой клуб</h2><p>По одному уроку и заданию каждый день. Первая неделя бесплатно, далее — $99 за каждую доступную неделю. Без автосписания.</p><small>Создание клуба оплачивается отдельно. Обучение необязательно.</small>'+nav('author','Перейти в кабинет автора')+'</div>'
 if(!s.week)return intro+orbitButton('start','Начать бесплатную неделю','','blue')
 const pending=data.orbit.requests.some(q=>q.target==='academy'&&q.status==='pending')
 return intro+'<h2>Неделя '+s.week+'</h2>'+progress(done,7)+(s.active?'<small>Доступ до '+stamp(s.until)+'</small>':pending?'<p>Оплата на проверке</p>':s.next&&data.webMode?orbitButton('renew','Следующая неделя · 99 USDT','academy','blue'):'<p>Период обучения завершён</p>')+
 Array.from({length:7},(_,i)=>{
 const l=s.lessons[i],v=s.answers[s.week+'-'+i]
 return l?`<details class="card" ${i===s.lessons.length-1?'open':''}><summary>${v?'✓ ':''}День ${i+1} · ${e(l[0])}</summary><p>${e(l[1])}</p><b>${e(l[2])}</b><textarea maxlength="4000" aria-label="Задание дня">${e(v)}</textarea>${orbitButton('answer','Сохранить результат',i,'blue')}</details>`:`<div class="card">День ${i+1}<small>${v?e(v):s.active?'Откроется '+stamp(s.until-(7-i)*86400000):'Доступ завершён'}</small></div>`
 }).join('')
}
function orbitOwner(){
 const {owned,requests}=data.orbit
 const labels={open:'Активен',paused:'На паузе',blocked:'Ограничен',expired:'Срок истёк'}
 const create=data.webMode?orbitButton('new','＋ Создать клуб','','blue'):'<small>В этом режиме доступно управление действующими клубами. Приём USDT в Telegram отключён.</small>'
 return `<section class="om"><div class="card"><h2>Мои клубы · ${owned.length}</h2>${create}${data.webMode?'<small>99 USDT за каждый клуб на 30 дней. Отдельная проверка каждой заявки.</small>':''}</div>`+
 owned.map(x=>`<article class="card ${mine()?.id===x.id?'osel':''}"><h3>${e(x.name)}</h3><small>${labels[x.state]}${x.expiry?' · до '+stamp(x.expiry):''}</small><div class="otools">
 ${x.state==='open'?orbitButton('select',mine()?.id===x.id?'К настройкам':'Управлять',x.id,'blue')+orbitButton('paused','Пауза',x.id):x.state==='paused'?orbitButton('open','Возобновить',x.id,'blue'):''}
 ${x.expiry&&data.webMode&&x.state!=='blocked'&&!requests.some(r=>r.target===x.id&&r.status==='pending')?orbitButton('renew','Продлить',x.id):''}
 ${x.state!=='blocked'?orbitButton('deleted','Удалить',x.id,'danger'):''}</div></article>`).join('')+
 ['pending','archive'].map((k,i)=>{
 const rows=requests.filter(r=>(r.status==='pending')===!i)
 return rows.length?`<details class="card" ${i?'':'open'}><summary>${i?'Архив':'На проверке'} · ${rows.length}</summary>`+rows.map(q=>`<p><b>${e(q.name)}</b> · ${stamp(q.created)}<br>${q.status==='approved'?'Одобрено':q.status==='pending'?'На проверке':'Отклонено · '+e(q.reason)}</p>`).join('')+'</details>':''
 }).join('')+'</section><div id="orbitSelected"></div>'+(data.application?orbitButton('old','Прежние заявки'):'')+(mine()?originalAuthorSetup():nav('help','Поддержка'))
}
async function orbitChange(x,mode){
 const confirmName=mode==='deleted'?prompt('Клуб исчезнет из приложения. История платежей сохранится. Для удаления введи название клуба «'+x.name+'»'):null
 if(mode==='deleted'&&confirmName!==x.name)return false
 if(mode==='paused'&&!confirm('Скрыть «'+x.name+'» и остановить эфир? Сроки доступа продолжат идти.'))return false
 await request({op:'orbitChange',club:x.id,mode,confirm:confirmName})
 await api();render();return true
}
async function orbitDesk(){
 const {d,body,err}=ctMultiDialog('Клубы и Academy')
 d.dataset.desk5='1'
 let catalog=[]
 async function load(){
 const r=await request({op:'orbitQueue'});catalog=r.catalog
 body.innerHTML=orbitButton('week','Academy · добавить неделю '+(r.weeks+1),r.weeks+1)+['pending','archive'].map((k,i)=>{
 const rows=r.items.filter(x=>(x.status==='pending')===!i)
 return '<details '+(i?'':'open')+'><summary>'+(i?'Архив':'На проверке')+' · '+rows.length+'</summary>'+rows.map(x=>orbitButton('detail',e(x.name)+' · '+e(x.owner)+' · '+(x.status==='approved'?'Одобрено':x.status==='pending'?'Проверить':'Отклонено'),x.id)).join('')+'</details>'
 }).join('')+'<input placeholder="Название клуба или ID автора">'+catalog.map(x=>'<article><b>'+e(x.name)+' · '+e(x.owner)+'</b>'+orbitButton('remove','Удалить',x.id,'danger')+'</article>').join('')
 body.querySelector('input').oninput=ev=>{ev.stopPropagation();for(const x of body.querySelectorAll('article'))x.hidden=!x.textContent.toLowerCase().includes(ev.target.value.toLowerCase())}
 }
 let q
 body.onclick=async ev=>{
 const b=ev.target.closest('[data-ob]');if(!b)return
 ev.stopPropagation();b.disabled=true;err.textContent=''
 try{
 const {ob,key}=b.dataset
 if(ob==='week'){
  body.innerHTML=orbitButton('back','← Назад')+'<h3>Неделя '+key+' · 99 USDT</h3>'+Array.from({length:7},(_,i)=>'<fieldset><legend>День '+(i+1)+'</legend><input placeholder="Заголовок" maxlength="120"><textarea placeholder="Урок от 30 символов" maxlength="8000"></textarea><textarea placeholder="Задание от 10 символов" maxlength="1500"></textarea></fieldset>').join('')+orbitButton('publishWeek','Опубликовать неделю',key,'blue')
  return
 }
 if(ob==='publishWeek'){
  const days=Array.from(body.querySelectorAll('fieldset'),f=>Array.from(f.querySelectorAll('input,textarea'),x=>x.value))
  if(!confirm('Открыть продажи этой недели? Проверь все семь уроков.'))return
  await request({op:'orbitPublishWeek',week:+key,days});await load();return
 }
 if(ob==='remove'){if(await orbitChange(catalog.find(x=>x.id===key),'deleted'))await load();return}
 if(ob==='detail'){
 q=await request({op:'orbitDetail',id:key})
 const p=q.payload
 body.innerHTML=orbitButton('back','← К списку')+`<h3>${e(q.name)}</h3><p>Автор · ${e(q.owner)} · ${stamp(q.created)}</p>`+
 (p.cover?`<img src="${e(p.cover)}"><img width="70" src="${e(p.logo)}"><p>${e(p.category)} · ${fee(p.price)} · ${e(p.support)}</p><p>${e(p.about)}</p><p>${e(p.sample)}</p><p>${e(p.plan)}</p>`:q.target==='academy'?'Обучение · 7 дней':'Продление клуба · 30 дней')+
 `<p>99 USDT · TRC20</p><p>${e(q.wallet)}</p><p>TXID · ${e(q.txid)}</p><img src="${e(q.proof)}">`+
 (q.status==='pending'?'<label><input type="checkbox"> Проверил зачисление 99 USDT на кошелёк, TXID и материалы</label>'+orbitButton('approve',q.target?'Подтвердить оплату':'Оплачено · опубликовать','','blue')+orbitButton('reject','Отклонить','','danger'):e(q.reason))
 }else{
 if(['approve','reject'].includes(ob)){
 const approve=ob==='approve',reason=approve?'':prompt('Причина отказа')
 if(!approve&&!reason)return
 await request({op:'orbitReview',id:q.id,txid:q.txid,checked:body.querySelector('input').checked,approve,reason})
 }
 await load()
 }
 }catch(x){err.textContent=x.message}finally{b.disabled=false}
 }
 try{await load()}catch(x){err.textContent=x.message}
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('#app [data-ob]');if(!b)return
 const {ob,key}=b.dataset;b.disabled=true
 try{
 if(ob==='new'||ob==='renew')return await continentalAuthorSetup(key)
 if(ob==='old')return ctAuthorArchiveWindow()
 if(ob==='history')return await ctClientHistory()
 if(ob==='start'||ob==='answer'){
 await request(ob==='start'?{op:'orbitStart'}:{op:'orbitAnswer',day:+key,week:data.orbit.school.week,answer:b.parentNode.querySelector('textarea').value})
 await api();render();if(ob==='answer')notify('Сохранено');return
 }
 if(ob==='select'){ctSelectedClub=key;render();$('#orbitSelected').scrollIntoView({block:'start'});return}
 await orbitChange(data.orbit.owned.find(x=>x.id===key),ob)
 }catch(x){notify(x.message)}finally{b.disabled=false}
})
