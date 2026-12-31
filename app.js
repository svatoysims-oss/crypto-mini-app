const $=q=>document.querySelector(q),app=$('#app'),tg=window.Telegram?.WebApp
const demo=!document.querySelector('meta[name=server]')
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
brand:'M21 8a9 9 0 1 0 0 8M1 16Q8 9 23 9M4 17Q10 12 21 11',
back:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',clubs:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
profile:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22a9 8 0 0 1 18 0z',
learning:'M1 8l11-5 11 5-11 5zM5 10v7q7 6 14 0v-7M22 9v9',
analysis:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l7 7',
info:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',market:'M4 20v-5h1v5M9 20V11h1v9M14 20V8h1v12M19 20V3h1v17',
trade:'M4 5v4m0 8v3M2 9h4v8H2zM12 2v3m0 9v5M10 5h4v9h-4zM20 6v5m0 7v4M18 11h4v7h-4z',
events:'M4 4q-7 8 0 16M8 7q-4 5 0 10M20 4q7 8 0 16M16 7q4 5 0 10M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
chat:'M5 4h14q3 0 3 3v8q0 3-3 3h-9l-5 4v-4q-3 0-3-3V7q0-3 3-3z',
steps:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
rules:'M12 2L3 6q0 12 9 16 9-4 9-16zM8 12l3 3 5-5',
schedule:'M3 5h18v16H3zM3 10h18M7 2v6M17 2v6M8 14h1m5 0h1m-7 3h1m5 0h1',
support:'M3 14v-3a9 9 0 1 1 18 0v5q0 6-9 6M2 12h4v6H2zM18 12h4v6h-4z',
yes:'M3 12l6 6L21 5',no:'M4 4h16v16H4z'}
const icon=(k,color='currentColor')=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const labels={info:'Информация',market:'Мнение по рынку',trade:'Торговля',analysis:'Разбор',learning:'Обучение',events:'Эфиры',chat:'Чат',steps:'С чего начать',rules:'Правила клуба',schedule:'Расписание эфиров',support:'Поддержка',profile:'Профиль',live:'Сейчас в эфире',edit:'Редактор',academy:'Continental Academy'}
const colors=['#28baff','#45e6b3','#ca91ff','#ffcf62','#ff8d83','#30e5e0','#ff9cd6','#28baff','#ce89ff','#62ed92','#ffd356']
const color=k=>colors[Object.keys(labels).indexOf(k)]||'#28baff'
const nav=(to,title,cls='action')=>`<button class="${cls}" data-go="${to}">${title}</button>`
const link=(url,title)=>`<a class="action" href="${e(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`
const date=t=>new Date(t).toLocaleDateString('ru',{day:'numeric',month:'long'})
const stamp=t=>date(t)+' · '+new Date(t).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})
const empty=(s='Публикаций пока нет')=>`<div class="empty">${s}</div>`
const key='continental-demo-v2'
let user,clubs,c,page='clubs',query='',week=0,selected='',edit='',timer
function notify(msg){let el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3300)}
async function api(action){
 if(demo){
  if(!user){
   const data=JSON.parse(localStorage.getItem(key)||'null')
   clubs=data?.clubs||demoData()
   user=data?.user||{id:'1',name:'Алексей',state:{}}
   if(!data)clubs.forEach((x,i)=>user.state[x.id]=Date.now()-([3,0,1,0,0,0,2,0][i]+1.5)*3600000)
  }
  if(action)apply(clubs,user,action)
  localStorage.setItem(key,JSON.stringify({clubs,user}))
 }else{
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({init:tg?.initData,action})})
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  user=data.user;clubs=data.clubs
 }
 c=clubs.find(x=>x.id===c?.id)
}
const owner=x=>user.admin||x.owner===user.id
const active=x=>x.members[user.id]>Date.now()
const posts=x=>x.posts.filter(p=>!p.draft)
function logo(x){
 const i=['ARCANIX VIP','NORTH TRADE','ATLAS CLUB','MERIDIAN','VECTOR CLUB','PRIME INVEST','ORBIT CAPITAL','PULSE'].indexOf(x.name)
 const art=[
 '<path d="M9 24Q31 1 55 24Q31 6 9 24" fill="#ffde85"/><text x="32" y="45" text-anchor="middle" fill="#ffe397" font-family="Georgia" font-size="23">ARC</text>',
 '<path fill="white" d="M3 47L20 25l5 4 10-14 26 31-23-17 2 8-8-5-16 14 6-14z"/>',
 '<g fill="none" stroke="white" stroke-width="2"><circle cx="32" cy="32" r="21"/><ellipse cx="32" cy="32" rx="10" ry="21"/><path d="M11 32h42M14 21q18 8 36 0M14 43q18-8 36 0M32 11v42"/></g>',
 '<path fill="white" d="M5 35Q32 2 59 35Q32 13 5 35M4 43Q32 16 60 43Q32 26 4 43M11 48Q32 30 53 48Q32 37 11 48"/>',
 '<path fill="#31afff" d="M7 14h12l13 23 13-23h12L36 51h-8z"/>',
 '<path fill="white" d="M19 51V14h19a12 12 0 0 1 0 24h-8v-8h7a4 4 0 0 0 0-8H27v29z"/>',
 '<g stroke="white" fill="none" stroke-width="3" transform="rotate(-35 32 32)"><circle cx="32" cy="32" r="17"/><ellipse cx="32" cy="32" rx="28" ry="8"/></g>',
 '<path stroke="white" stroke-width="3" fill="none" d="M5 33h13l7-16 10 30 7-19 4 5h13"/>']
 return `<span class="logo" style="--color:${['#30291c','#066aff','#06e0cd','#7246ee','#13498c','#ed4353','#b66d29','#20b28f'][i]||'#27659c'}">${x.logo?`<img alt="" src="${e(x.logo)}">`:i<0?e(x.name.slice(0,2).toUpperCase()):`<svg viewBox="0 0 64 64">${art[i]}</svg>`}</span>`
}
const status='<span class="status"><span>Активна</span></span>'
function list(){
 return clubs.filter(x=>active(x)&&x.name.toLowerCase().includes(query.toLowerCase().trim())).map(x=>{
 const n=posts(x).filter(p=>p.date>(user.state[x.id]||0)).length
 return nav('club/'+x.id,logo(x)+`<span class="copy"><b>${e(x.name)}</b>${status}<small>Продление: ${date(x.members[user.id])}</small></span><span class="end">${n?`<span class="count">${n}</span>`:''}${icon('right')}</span>`,'club')
 }).join('')||empty(query?'Клубы не найдены':'У вас пока нет клубов')
}
const academy=['Сформулируй тему клуба и опиши, кому он полезен.','Создай клуб и добавь контакт поддержки в настройках.','Подготовь приветствие в разделе «Информация».','Загрузи первый урок и запланируй встречу.','Выдай участнику доступ по Telegram ID и проверь чат.']
const count=(prefix,n)=>Array.from({length:n},(_,i)=>user.state[prefix+i]).filter(Boolean).length
function home(){
 let n=clubs.filter(active).length,a=count('academy',5),d=n%10
 const plural=n%100>=11&&n%100<=14?'активных подписок':d===1?'активная подписка':d>=2&&d<=4?'активные подписки':'активных подписок'
 return `<h1>Мои клубы</h1><div class="eyebrow">${n} ${plural}</div>`+nav('academy',icon('learning')+`<span class="copy"><b>${a?'Продолжить обучение':'Создайте свой клуб'}</b><small>${a?`Пройдено ${a} из 5 · ${a*20}%`:user.state.trial?'Continental Academy':'7 дней бесплатно'}</small></span>`+icon('right'),'academy')+`<label class="search">${icon('analysis')}<input type="search" placeholder="Поиск по клубам" value="${e(query)}"></label><div class="stack" id="list">${list()}</div>`
}
const steps=['Изучи правила клуба и условия доступа.','Посмотри вводный урок в «Обучении».','Открой аналитику, разборы и эфиры.','Запиши первое наблюдение в дневник сделок.','Задай вопрос ментору в чате.']
const rules=['Уважай участников. Общайся без оскорблений и провокаций.','Не публикуй рекламу и ссылки без согласования.','Сохраняй конфиденциальность закрытых материалов и личных данных.','Обсуждай рынок и обучение в соответствующих разделах.','Принимай решения самостоятельно. Прибыль не гарантирована.']
const progress=(n,total)=>`<div class="card"><div class="line"><b>Пройдено ${n} из ${total}</b>${Math.round(n*100/total)}%</div><progress value="${n}" max="${total}"></progress></div>`
function checklist(items,prefix){
 const base=prefix==='academy'?'':c.id
 return progress(count(base+prefix,5),5)+items.map((x,i)=>`<button class="link" data-toggle="${prefix+i}"><span class="copy"><strong>0${i+1}</strong>${x}</span>${user.state[base+prefix+i]?icon('yes','#50ec8e'):icon('no')}</button>`).join('')
}
const tiles=(i,j)=>`<div class="grid ${i?'two':''}">`+Object.keys(labels).slice(i,j).map(k=>nav(k,icon(k)+labels[k],'tile').replace('<button',`<button style="--t:${color(k)}"`)).join('')+'</div>'
function calendar(){
 const now=new Date(),m=new Date()
 m.setDate(now.getDate()-(now.getDay()+6)%7+week*7);m.setHours(0,0,0,0)
 const days=Array.from({length:7},(_,i)=>new Date(m.getFullYear(),m.getMonth(),m.getDate()+i))
 const all=posts(c).filter(p=>p.type==='events'&&p.time>Date.now()).sort((a,b)=>a.time-b.time)
 const same=(t,d)=>new Date(t).toDateString()===d.toDateString()
 let events=all.filter(p=>selected?same(p.time,days[+selected]):days.some(d=>same(p.time,d)))
 return `<div class="card"><div class="line">${nav('prev',icon('back'),'')}<b>${date(m)} – ${date(days[6])}</b>${nav('next',icon('right'),'')}</div><div class="week">${days.map((d,i)=>`<button data-go="day/${i}" class="${selected===String(i)?'on':''} ${same(d,now)?'today':''}"><small>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</small>${d.getDate()}<i class="${all.some(p=>same(p.time,d))?'dot':''}"></i></button>`).join('')}</div></div>`+
 (events.map(p=>`<div class="card ${same(p.time,now)?'today':''}"><b>${same(p.time,now)?'Сегодня · ':''}${stamp(p.time)}</b><h3>${e(p.title)}</h3><p>${e(p.body)}</p>${p.url?link(p.url,'Перейти к встрече'):''}${nav('ics/'+p.id,icon('schedule')+'Напомнить в календаре')}</div>`).join('')||empty('На эти даты встреч нет'))+`<small>Местное время · ${Intl.DateTimeFormat().resolvedOptions().timeZone}. Добавь событие в календарь с напоминанием за 15 минут.</small>`
}
function download(p){
 const iso=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Continental//Clubs//RU','BEGIN:VEVENT','UID:'+p.id+'@continental','DTSTAMP:'+iso(Date.now()),'DTSTART:'+iso(p.time),'DTEND:'+iso(p.time+3600000),'SUMMARY:'+p.title.replace(/[\r\n,;\\]/g,' '),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Continental','TRIGGER:-PT15M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar'}));a.download='continental.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function media(p){
 const src=e(p.file?.url||p.url||''),type=p.file?.type||''
 if(!src)return ''
 if(type.startsWith('image/')||/\.(png|jpg|webp|jpeg)$/i.test(src))return `<img src="${src}" alt="${e(p.title)}">`
 if(type.startsWith('audio/')||/\.(mp3|ogg|wav|m4a)$/i.test(src))return `<audio controls preload="none" src="${src}"></audio>`
 if(type.startsWith('video/')||/\.(mp4|webm)$/i.test(src))return `<video controls playsinline preload="metadata" src="${src}"></video>`
 return link(p.file?.url||p.url,p.file?'Скачать файл':p.type==='live'?'Присоединиться':'Открыть материал')
}
function chart(){
 return `<svg class="chart" viewBox="0 0 320 125">${[25,50,75,100].map(y=>`<path d="M0 ${y}h320" stroke="#26303b"/>`).join('')}${[93,84,89,76,63,67,59,45,59,70,61,53,39,48,57,47,42,31,38,27,18,28,40,51,60,53,46,32,26,19].map((y,i,a)=>{let b=a[i-1]||100;return `<g stroke="${y<b?'#38dcad':'#fa7585'}"><path d="M${15+i*10} ${Math.min(b,y)-5}v${10+Math.abs(b-y)}"/><path stroke-width="6" d="M${15+i*10} ${b}V${y}"/></g>`}).join('')}</svg>`
}
function card(p){
 return `<article class="card"><small>${e(c.name)} · ${stamp(p.date)}</small><h3>${e(p.title)}</h3>${p.chart?chart():''}<p>${e(p.body)}</p>${media(p)}${p.file&&p.url?link(p.url,'Открыть ресурс'):''}${p.type==='learning'?`<button class="action" data-toggle="${p.id}">${user.state[c.id+p.id]?'✓ Урок пройден':'Отметить пройденным'}</button>`:''}</article>`
}
const feed=l=>l.map(card).join('')||empty()
function editor(){
 let p=c.posts.find(x=>x.id===edit)||{}
 const opts={...Object.fromEntries(Object.entries(labels).slice(0,5)),events:'Встреча по расписанию',live:'Прямой эфир',record:'Запись эфира'}
 return `<form class="card" data-op="post"><h3>${edit?'Изменить материал':'Новая публикация'}</h3><select name="type">${Object.entries(opts).map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''}>${v}</option>`).join('')}</select>
 <input name="title" maxlength="150" required placeholder="Заголовок" value="${e(p.title)}"><textarea name="body" rows="4" maxlength="8000" placeholder="Текст или описание">${e(p.body)}</textarea>
 <input type="url" name="url" value="${e(p.url)}" placeholder="Ссылка на материал или эфир">
 <label>Фото, видео, аудио или файл<input type="file" name="upload"></label>
 <label id="time" ${p.type==='events'?'':'hidden'}>Дата и время встречи<input name="time" type="datetime-local" value="${p.time?new Date(p.time-new Date(p.time).getTimezoneOffset()*60000).toISOString().slice(0,16):''}"></label>
 <button class="action primary">Опубликовать</button><button class="action" value="draft">В черновики</button></form>
 <details class="card"><summary>Настройки клуба</summary><form data-op="settings">Приветствие<textarea name="about">${e(c.about)}</textarea>Telegram поддержки<input name="support" value="${e(c.support)}" placeholder="Имя без @">Реферальная ссылка BingX<input name="bing" type="url" value="${e(c.bing)}">Ссылка на логотип<input name="logo" type="url" value="${e(c.logo)}"><button class="action">Сохранить</button></form></details>
 <details class="card"><summary>Участники · ${Object.values(c.members).filter(t=>t>Date.now()).length} активных</summary><form data-op="grant"><input required name="uid" inputmode="numeric" placeholder="Telegram ID"><label>Дней доступа<input type="number" name="days" min="1" max="3650" value="30"></label><button class="action">Выдать или продлить</button>${Object.entries(c.members).map(([id,t])=>`<small>${e(id)} · до ${new Date(t).toLocaleDateString('ru')}</small>`).join('')}</form></details>
 <h2>Материалы · ${c.posts.length}</h2>`+c.posts.map(x=>`<div class="card"><small>${x.draft?'Черновик · ':''}${opts[x.type]}</small><b>${e(x.title)}</b><div class="row">${nav('edit/'+x.id,'Изменить','blue')}${x.draft?nav('publish/'+x.id,'Опубликовать','blue'):''}${nav('delete/'+x.id,'Удалить','muted')}</div></div>`).join('')
}
function view(){
 if(page==='clubs')return home()
 if(page==='academy')return checklist(academy,'academy')+(user.state.trial&&!user.admin?`<div class="card">Пробный период активирован до ${date(user.state.trial+7*day)}</div>`:`<form class="card" data-op="create"><h3>Создать клуб</h3><input required name="name" maxlength="45" placeholder="Название клуба"><button class="action primary">${user.admin?'Создать':'Начать 7 дней бесплатно'}</button></form>`)
 if(page==='profile'){
 let xp=Object.entries(user.state).filter(([k,v])=>v===true).length*20
 return `<div class="card"><div class="row">${icon('profile')}<div class="copy"><b>${e(user.name)}</b><small>Telegram ID · ${user.id}</small></div></div><div class="line">Уровень ${1+Math.floor(xp/400)}<span class="blue">${xp%400} / 400 XP</span></div><progress max="400" value="${xp%400}"></progress></div>${nav('academy','Continental Academy '+icon('right'),'link')}<h2>Мои подписки</h2>`+clubs.map(x=>nav('club/'+x.id,logo(x)+`<span class="copy"><b>${e(x.name)}</b><small>${active(x)?'До '+new Date(x.members[user.id]).toLocaleDateString('ru'):'Нет активной подписки'}</small></span>`+icon('right'),'link')).join('')+(demo?'<small>Демонстрационный режим. Изменения видны только в этом браузере. Не добавляй личные данные.</small>':'')
 }
 const all=posts(c),of=k=>all.filter(p=>p.type===k)
 switch(page){
 case 'club':return `<div class="club">${logo(c)}<span class="copy"><b>${e(c.name)}</b><span class="status">Доступ открыт</span></span>${owner(c)?nav('edit','Редактор','blue'):''}</div>`+tiles(0,7)+'<h2>Последние публикации</h2>'+(all.filter(x=>x.type!=='events').slice(0,5).map(x=>nav(x.type==='record'||x.type==='live'?'events':x.type,icon(x.type==='record'||x.type==='live'?'events':x.type,color(x.type))+`<span class="copy"><b>${e(x.title)}</b><small>${stamp(x.date)}</small></span>`+icon('right'),'link')).join('')||empty())
 case 'info':return `<details class="card"><summary><small class="blue">ЗАКРЕПЛЕНО</small><h3>Добро пожаловать в ${e(c.name)}</h3></summary><p>${e(c.about)}</p></details><h2>О клубе</h2>`+tiles(7,11)+'<h2>Публикации</h2>'+feed(of('info'))
 case 'steps':return checklist(steps,'step')+nav('learning','К урокам')
 case 'rules':return rules.map((x,i)=>`<div class="card"><strong>0${i+1}</strong><p>${x}</p></div>`).join('')+nav('support','Поддержка')
 case 'support':return c.support?`<div class="card"><h3>Администратор ${e(c.name)}</h3><p>@${e(c.support)}</p>${link('https://t.me/'+c.support,'Написать в Telegram')}</div>`:nav('chat','Задать вопрос в чате')
 case 'schedule':return calendar()
 case 'learning':return (of(page).length?progress(of(page).filter(x=>user.state[c.id+x.id]).length,of(page).length):'')+feed(of(page))
 case 'events':return nav('schedule',icon('schedule')+'Расписание эфиров')+(of('live').length?'<h2>🔴 Сейчас в эфире</h2>'+feed(of('live')):'<small>Сейчас нет активных эфиров</small>')+'<h2>Записи эфиров</h2>'+feed(of('record'))
 case 'trade':return (c.bing?link(c.bing,'BingX · партнёрская ссылка'):'')+feed(of(page))
 case 'edit':return owner(c)?editor():''
 case 'chat':return `<form data-op="chat"><textarea name="body" required maxlength="2000" placeholder="Сообщение клубу"></textarea><button class="action primary">Отправить</button></form>${nav('chat','Обновить сообщения','blue')}`+(c.chat.slice().reverse().map(m=>`<div class="card"><small>${e(m.name)} · ${stamp(m.date)}</small><p>${e(m.body)}</p></div>`).join('')||empty('Начни обсуждение'))
 default:return feed(of(page))
 }
}
function render(){
 const root=['clubs','profile'].includes(page),inside=!root&&page!=='academy'&&page!=='club'
 const back=page==='club'||page==='academy'?'clubs':['steps','rules','support','schedule'].includes(page)?'info':'club'
 app.innerHTML=`<header>${root?'':nav(back,icon('back'),'').replace('<button','<button aria-label="Назад"')}${icon('brand')}CONTINENTAL${demo?'<small>ДЕМО</small>':''}</header>${inside?`<div class="eyebrow">${e(c.name)}</div>`:''}${labels[page]?`<h1>${paths[page]?icon(page,color(page)):''}${labels[page]}</h1>`:''}<div class="${page==="clubs"?"home":"stack"}">${view()}</div>`
 $('nav').innerHTML=['clubs','profile'].map(k=>nav(k,icon(k)+(k==='clubs'?'Мои клубы':'Профиль'),(page==='profile')===(k==='profile')?'on':'')).join('')
}
async function go(to){
 const [k,id]=to.split('/')
 if(k==='ics')return download(c.posts.find(x=>x.id===id))
 if(['publish','delete'].includes(k)){
  if(k==='delete'&&!confirm('Удалить материал?'))return
  await api({op:k,club:c.id,id});edit='';render();return
 }
 if(['next','prev','day'].includes(k)){
  week+=k==='next'?1:k==='prev'?-1:0;selected=k==='day'&&selected!==id?id:'';render();return
 }
 if(k==='club'&&id){
  c=clubs.find(x=>x.id===id)
  check(active(c)||user.admin,'Доступ истёк')
  await api({op:'read',club:id})
 }
 if(k==='chat'&&!demo)await api()
 week=0;selected='';edit=k==='edit'?id||'':''
 page=k;query='';render();scrollTo(0,0)
}
document.onclick=async ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 try{
 if(b.dataset.go)await go(b.dataset.go)
 if(b.dataset.toggle){await api({op:'toggle',club:c?.id,key:b.dataset.toggle});render()}
 }catch(err){notify(err.message)}
}
document.oninput=ev=>{
 if(ev.target.type==='search'){query=ev.target.value;$('#list').innerHTML=list()}
 if(ev.target.name==='type')$('#time').hidden=ev.target.value!=='events'
}
document.onsubmit=async ev=>{
 ev.preventDefault()
 const f=ev.target,a={...Object.fromEntries(new FormData(f)),op:f.dataset.op,club:c?.id,id:edit,draft:ev.submitter?.value==='draft'}
 const file=a.upload;delete a.upload
 try{
 ev.submitter.disabled=true
 if(file?.size){
 check(file.size<=(demo?2:30)*1024*1024,demo?'В демо до 2 МБ. Для видео вставь ссылку.':'Размер до 30 МБ')
 a.file={name:file.name,type:file.type,url:await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
 }
 await api(a);edit=''
 if(a.op==='create')await go('club/'+clubs[0].id)
 else {render();notify(a.op==='post'&&!a.draft?'Опубликовано':'Сохранено')}
 }catch(err){notify(err.name==='QuotaExceededError'?'Хранилище демо заполнено. Используй ссылку.':err.message)}
 finally{ev.submitter.disabled=false}
}
tg?.ready();tg?.expand()
api().then(render).catch(err=>{app.textContent=err.message})
