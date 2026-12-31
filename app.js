const $=q=>document.querySelector(q),app=$('#app'),tg=window.Telegram?.WebApp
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
let user,clubs,c,page='clubs',query='',week=0,selected='',edit='',timer,data,panel,ticket='',stream,recording,watching,chatTimer,watchTimer,stopTimer
function notify(msg){let el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3300)}
async function request(action){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({init:tg?.initData,action,ticket})})
 const type=r.headers.get('content-type')||''
 if(!type.includes('application/json'))throw Error('Сервер CONTINENTAL недоступен: /api вернул не JSON (HTTP '+r.status+'). Необходимо запустить Node.js на домене приложения.')
 const d=await r.json()
 if(!r.ok)throw Error(d.error||'Ошибка сервера')
 return d
}
async function api(action){
 data=await request(action)
 user=data.user;clubs=data.clubs||[]
 c=clubs.find(x=>x.id===c?.id)
}
const owner=x=>x.owner===user.id
const active=x=>x.members[user.id]>Date.now()
const posts=x=>x.posts.filter(p=>!p.draft)
function logo(x){
 return `<span class="logo" style="--color:#236e9e">${e(x.name.slice(0,2).toUpperCase())}</span>`
}
const status='<span class="status"><span>Активна</span></span>'
function list(){
 return clubs.filter(x=>active(x)&&x.name.toLowerCase().includes(query.toLowerCase().trim())).map(x=>{
 const n=posts(x).filter(p=>p.date>(user.state[x.id]||0)).length
 return nav('club/'+x.id,logo(x)+`<span class="copy"><b>${e(x.name)}</b>${status}<small>Доступ до ${date(x.members[user.id])}</small></span><span class="end">${n?`<span class="count">${n}</span>`:''}${icon('right')}</span>`,'club')
 }).join('')||empty(query?'Клубы не найдены':'У вас пока нет клубов')
}
const academy=['Сформулируй тему клуба и опиши, кому он полезен.','Укажи название клуба и контакт поддержки в заявке.','Подготовь приветствие в разделе «Информация».','Загрузи первый урок и запланируй встречу.','После одобрения проверь, как выглядит клуб, и открой общий чат.']
const count=(prefix,n)=>Array.from({length:n},(_,i)=>user.state[prefix+i]).filter(Boolean).length
function home(){
 const top=data.directory.filter(x=>x.sales>0).slice(0,10)
 return `<h1>Мои клубы</h1><div class="eyebrow">Клубов с доступом · ${clubs.length}</div>`+nav('author',icon('learning')+`<span class="copy"><b>${data.application?'Кабинет автора':'Стать автором'}</b><small>CONTINENTAL · Академия</small></span>`+icon('right'),'academy')+`<label class="search">${icon('analysis')}<input type="search" placeholder="Поиск по клубам" value="${e(query)}"></label><div class="stack" id="list">${list()}</div><h2>Топ авторов</h2><div class="stack">${top.map(x=>catalog(x,true)).join('')||empty('Пока нет подтверждённых продаж')}</div><h2>Все авторы</h2><div class="stack">${data.directory.map(x=>catalog(x,false)).join('')||empty('Здесь появятся одобренные авторы')}</div>`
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
function card(p){
 return `<article class="card"><small>${e(c.name)} · ${stamp(p.date)}</small><h3>${e(p.title)}</h3>${p.signal?`<div class="card">Вход · ${p.signal.entry}<span class="risk">Стоп · ${p.signal.stop}</span><span class="done">Цель · ${p.signal.target}</span></div>`:''}<p>${e(p.body)}</p>${media(p)}${p.file&&p.url?link(p.url,'Открыть ресурс'):''}${p.type==='learning'?`<button class="action" data-toggle="${p.id}">${user.state[c.id+p.id]?'✓ Урок пройден':'Отметить пройденным'}</button>`:''}</article>`
}
const feed=l=>l.map(card).join('')||empty()
function editor(){
 let p=c.posts.find(x=>x.id===edit)||{}
 const opts={...Object.fromEntries(Object.entries(labels).slice(0,5)),events:'Встреча по расписанию',record:'Запись эфира'}
 return `<form class="card" data-op="post"><h3>${edit?'Изменить материал':'Новая публикация'}</h3><select name="type">${Object.entries(opts).map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''}>${v}</option>`).join('')}</select>
 <section class="stack" id="signal" ${p.type==='trade'?'':'hidden'}>
 <input name="symbol" placeholder="Тикер пары" value="${e(p.signal?.symbol)}">
 <select name="side"><option>LONG</option><option ${p.signal?.side==='SHORT'?'selected':''}>SHORT</option></select>
 ${['entry','stop','target'].map((k,i)=>`<label>${['Вход','Стоп','Цель'][i]}<input name="${k}" type="number" step="any" min="0" value="${p.signal?.[k]??''}"></label>`).join('')}</section>
 <input name="title" maxlength="150" placeholder="Заголовок" ${p.type==='trade'?'hidden':'required'} value="${e(p.title)}"><textarea name="body" rows="4" maxlength="8000" placeholder="Текст или описание">${e(p.body)}</textarea>
 <input type="url" name="url" value="${e(p.url)}" placeholder="Ссылка на материал или эфир">
 <label>Фото, видео, аудио или файл<input type="file" name="upload"></label>
 <label id="time" ${p.type==='events'?'':'hidden'}>Дата и время встречи<input name="time" type="datetime-local" value="${p.time?new Date(p.time-new Date(p.time).getTimezoneOffset()*60000).toISOString().slice(0,16):''}"></label>
 <button class="action primary">Опубликовать</button><button class="action" value="draft">В черновики</button></form>
 <h2>Материалы · ${c.posts.length}</h2>`+c.posts.map(x=>`<div class="card"><small>${x.draft?'Черновик · ':''}${opts[x.type]}</small><b>${e(x.title)}</b><div class="row">${nav('edit/'+x.id,'Изменить','blue')}${x.draft?nav('publish/'+x.id,'Опубликовать','blue'):''}${nav('delete/'+x.id,'Удалить','muted')}</div></div>`).join('')
}
function view(){
 if(page==='clubs')return home()
 if(page==='profile')return profile()
 if(page==='author')return author()
 if(page==='streams')return streams()
 if(page==='chat')return chatView()
 if(page==='staff')return employees()
 if(page==='studio')return studio()
 const all=posts(c),of=k=>all.filter(p=>p.type===k)
 switch(page){
 case 'club':return `<div class="club">${logo(c)}<span class="copy"><b>${e(c.name)}</b><span class="status">Доступ открыт</span></span>${owner(c)?nav('edit','Редактор','blue'):''}</div>`+tiles(0,7)+'<h2>Последние публикации</h2>'+(all.filter(x=>x.type!=='events').slice(0,5).map(x=>nav(x.type==='record'||x.type==='live'?'events':x.type,icon(x.type==='record'||x.type==='live'?'events':x.type,color(x.type))+`<span class="copy"><b>${e(x.title)}</b><small>${stamp(x.date)}</small></span>`+icon('right'),'link')).join('')||empty())
 case 'info':return `<details class="card"><summary><small class="blue">ЗАКРЕПЛЕНО</small><h3>Добро пожаловать в ${e(c.name)}</h3></summary><p>${e(c.about)}</p></details><h2>О клубе</h2>`+tiles(7,11)+'<h2>Публикации</h2>'+feed(of('info'))
 case 'steps':return checklist(steps,'step')+nav('learning','К урокам')
 case 'rules':return rules.map((x,i)=>`<div class="card"><strong>0${i+1}</strong><p>${x}</p></div>`).join('')+nav('support','Поддержка')
 case 'support':return c.support?`<div class="card"><h3>Администратор ${e(c.name)}</h3><p>@${e(c.support)}</p>${link('https://t.me/'+c.support,'Написать в Telegram')}</div>`:nav('chat','Задать вопрос в чате')
 case 'schedule':return calendar()
 case 'learning':return (of(page).length?progress(of(page).filter(x=>user.state[c.id+x.id]).length,of(page).length):'')+feed(of(page))
 case 'events':return nav('schedule',icon('schedule')+'Расписание эфиров')+nav('streams','Сейчас в эфире')+'<h2>Записи эфиров</h2>'+feed(of('record'))
 default:return feed(of(page))
 }
}
function render(){
 const root=['clubs','profile','streams','chat'].includes(page)
 const inside=['info','market','trade','analysis','learning','events','rules','steps','schedule','support','edit'].includes(page)
 const back=['steps','rules','support','schedule'].includes(page)?'info':inside?'club':page==='staff'?'profile':page==='studio'?'author':'clubs'
 const title={streams:'Стримы',author:'Кабинет автора',staff:'Панель команды',studio:'Студия',chat:'Общий чат'}[page]||labels[page]
 app.innerHTML=`<header>${root?'':nav(back,icon('back'),'')}${icon('brand')}CONTINENTAL</header>${inside?`<div class="eyebrow">${e(c.name)}</div>`:''}${title?`<h1>${e(title)}</h1>`:''}<div class="${page==='clubs'?'home':'stack'}">${view()}</div>`
 $('nav').innerHTML=['clubs','streams','chat','profile'].map((k,i)=>nav(k,icon(i===1?'events':k)+['Мои клубы','Стримы','Общий чат','Профиль'][i],page===k||!root&&!i?'on':'')).join('')
 if(page==='chat')refreshChat()
}
async function go(to){
 const [k,id]=to.split('/')
 if(k==='manage'){c=clubs.find(x=>x.id===id);return go('edit')}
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
  check(c&&active(c),'Доступ истёк')
  await api({op:'read',club:id})
 }
 if(k==='watch')return watch(id)
 if(k==='hide'){await request({op:'hideMessage',id});return loadPanel()}
 if(k==='logout'){await request({op:'logout'});ticket='';panel=null;return go('profile')}
 if(k==='stop'){await endStream();return go('author')}
 if(stream&&page==='studio'&&k!=='studio'){
  if(!confirm('Завершить трансляцию?'))return
  await endStream()
 }
 clearInterval(chatTimer);clearTimeout(watchTimer);clearTimeout(stopTimer);watching=null
 if(['clubs','author','profile','streams'].includes(k))await api()
 if(k==='staff'&&ticket)return loadPanel()
 if(page==='staff'&&k!=='staff'){panel=null;ticket='';clearTimeout(lockTimer)}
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
 if(ev.target.name==='type'){
 $('#time').hidden=ev.target.value!=='events'
 $('#signal').hidden=ev.target.value!=='trade'
 const t=$('input[name=title]');t.hidden=!$('#signal').hidden;t.required=!t.hidden
 }
}
const btn=(s,value='')=>`<button class="action primary" value="${value}">${s}</button>`
const box=(key,text,on=false)=>`<label class="check"><input type="checkbox" name="${key}" ${on?'checked':''}>${text}</label>`
const ads=()=>box('ads','Хочу получать рекламу и новости CONTINENTAL в Telegram',user?.ads)
const fee=n=>`${Number(n)/100} у. е.`
const statusName=k=>({pending:'На проверке',returned:'Доработать',approved:'Допущен',suspended:'Приостановлен',paid:'Выплачено',rejected:'Отклонено'}[k]||'')
const field=(label,key,val='',type='text',attrs='required')=>`<label>${label}<input type="${type}" name="${key}" value="${e(val)}" ${attrs}></label>`
const cash=(label,k,v)=>field(label+' · у. е.',k,v==null?'':v/100,'number','min="0" step="0.01" required')
const area=(text,k,v='',min=20,max=1000)=>`<label>${text}<textarea name="${k}" rows="4" required minlength="${min}" maxlength="${max}">${e(v)}</textarea></label>`
function register(){
 app.innerHTML=`<header>${icon('brand')}CONTINENTAL</header><h1>Регистрация</h1><form data-op="register" class="card"><h3>${e(data.name)}</h3><p>Telegram подтвердил твой аккаунт. Для входа, подписок и модерации сохраним Telegram ID, имя, username и дату регистрации. Участники чата увидят твоё имя и сообщения.</p>${box('terms','Согласен на обработку данных для работы сервиса')}${ads()}<small>Реклама добровольна. Отказаться можно в профиле.</small>${btn('Зарегистрироваться')}</form>`
 $('nav').hidden=true
}
function profile(){
 return `<div class="card"><h3>${e(user.name)}</h3><small>Telegram ID · ${user.id}</small><span class="done">Аккаунт Telegram подтверждён</span></div>`+nav('author','Кабинет автора')+
 (user.role?nav('staff',user.role==='admin'?'Администратор':'Поддержка · панель сотрудника'):'')+
 `<form class="card" data-op="consent">${ads()}${btn('Сохранить выбор')}</form><h2>Мои подписки</h2>`+list()
}
function catalog(x,top){
 return `<div class="card"><div class="row">${logo(x)}<div class="copy"><b>${e(x.name)}</b><small>${top?x.sales+' продаж · ':''}${fee(x.price)} за 30 дней</small></div></div><p>${e(x.about)}</p>${x.sub?nav('club/'+x.id,'Открыть клуб'):x.live?nav('streams','К эфирам'):'<small>Покупка подписки пока недоступна</small>'}</div>`
}
const mine=()=>clubs.find(x=>x.owner===user.id)
const tasks=['Описание клуба и аудитория','Пример авторского разбора','Программа первого эфира']
function author(){
 const a=data.application||{},x=mine()
 const welcome=`<div class="card"><b>Условия площадки</b><small>Тариф автора · ${fee(data.config.fee)} / 30 дней<br>Комиссия · ${data.config.percent}%</small><p>Платежи отключены. Все суммы указаны для предварительной настройки.</p></div>`
 if(x)return `<div class="card"><h3>${e(x.name)}</h3>${nav('club/'+x.id,'Открыть клуб')}${nav('manage/'+x.id,'Редактор публикаций')}${nav('studio','Выйти в эфир')}</div>
 <form data-op="price" class="card">${cash('Цена подписки за 30 дней','price',x.price)}${btn('Сохранить цену')}</form>`+welcome+
 `<h2>Выплаты</h2><form class="card" data-op="withdraw">Доступно · ${fee(data.available)}${data.available>0?cash('Сумма','amount')+btn('Запросить выплату'):'<small>Заявки доступны после подтверждённых продаж.</small>'}</form>`+
 data.withdrawals.map(w=>`<div class="card">${stamp(w.created)} · ${fee(w.amount)} · ${statusName(w.status)}</div>`).join('')
 if(a.status==='suspended')return empty('Доступ автора приостановлен администратором')
 const note=a.status?`<div class="card"><h3>${statusName(a.status)}</h3>${tasks.map((t,i)=>`<span>${icon(a.checks[i]?'yes':'no')} ${t}</span>`).join('')}<p>${e(a.note)}</p></div>`:''
 if(a.status==='pending')return note+nav('author','Обновить статус')
 return note+welcome+`<form class="card" data-op="apply"><h3>Заявка автора</h3>
 ${field('Название клуба','name',a.name,'text','required minlength="2" maxlength="48"')}
 ${field('Поддержка в Telegram без @','support',a.support,'text','maxlength="32"')}
 ${cash('Стоимость 30 дней для участника','price',a.price)}
 <h3>Три задания</h3><small>Ответы увидит администратор. Описание клуба после одобрения увидят все участники.</small>
 ${area('1. Для кого клуб и что получит участник?','about',a.about,20,800)}
 ${area('2. Покажи пример своего разбора с объяснением рисков','sample',a.sample,30,3000)}
 ${area('3. Укажи тему и план первого эфира','plan',a.plan,20,1500)}
 ${btn('Отправить на модерацию')}</form><h2>Академия</h2>`+academy.map((x,i)=>`<div class="card">${i+1}. ${e(x)}</div>`).join('')
}
function application(a){
 const s=`<b>${e(a.name)} · ${statusName(a.status)}</b>`
 if(panel.access!=='admin')return `<div class="card">${s}</div>`
 const head=s+`<small>ID ${a.id} · ${fee(a.price)} / 30 дней · ${e(a.support)}</small>`
 if(a.status!=='pending')return `<form data-op="suspend" data-author="${a.id}" class="card">${head}${a.status==='returned'?'':btn(a.status==='approved'?'Приостановить':'Вернуть доступ')}</form>`
 return `<form class="card" data-op="review" data-author="${a.id}" data-version="${a.version}">${head}
 ${['about','sample','plan'].map((k,i)=>`<p>${e(a[k])}</p>${box('task'+i,tasks[i],a.checks[i])}`).join('')}
 <textarea name="note" placeholder="Комментарий автору">${e(a.note)}</textarea>
 ${btn('Сохранить отметки','pending')}${btn('Вернуть на доработку','returned')}${btn('Одобрить автора','approved')}</form>`
}
function employees(){
 if(!ticket||!panel)return `<form class="card" data-op="unlock"><h3>${user.role==='admin'?'Администратор':'Поддержка'}</h3>${field('Пароль сотрудника','password','','password')}${btn('Войти')}</form>`
 const admin=panel.access==='admin'
 const adsList=panel.people.filter(x=>x.ads)
 return nav('logout','Закрыть панель')+nav('staff','Обновить')+
 `<h2>Авторы</h2>${panel.tasks.map(application).join('')||empty('Нет заявок')}`+
 (admin?`<details class="card"><summary>Тариф и комиссия</summary><form data-op="rates">${cash('Тариф на 30 дней','fee',panel.config.fee)}${field('Комиссия, %','percent',panel.config.percent,'number','min="0" max="100" required')}${btn('Сохранить без списаний')}</form></details>
 <details class="card"><summary>База участников · ${panel.people.length}</summary><p>Согласились на рекламу · ${adsList.length}. Отправка отключена.</p>${panel.people.map(x=>`<p>${e(x.name)} · ${e(x.handle)} · ${x.id}<br><small>${stamp(x.joined)} · ${x.ads?'Согласие':'Без рекламы'}</small></p>`).join('')}</details>
 ${data.directory.length?`<details class="card"><summary>Выдать доступ без оплаты</summary><form data-op="grant"><select name="club">${data.directory.map(x=>`<option value="${x.id}">${e(x.name)}</option>`).join('')}</select>${field('Telegram ID участника','uid')}${btn('Добавить 30 дней')}</form></details>`:''}
 <h2>Ручные выплаты</h2><small>Отметка фиксирует уже выполненный перевод. Приложение не отправляет деньги.</small>
 ${panel.withdrawals.map(w=>`<form class="card" data-op="settle" data-id="${w.id}">${w.author} · ${fee(w.amount)} · ${statusName(w.status)}${w.status==='pending'?field('Номер проведённого перевода','ref','','text','')+btn('Отметить выплаченным','paid')+btn('Отклонить','rejected'):e(w.ref)}</form>`).join('')||empty('Запросов пока нет')}`:'')+
 '<h2>Модерация чата</h2>'+messages(panel.messages,true)
}
let lockTimer
async function loadPanel(){
 try{panel=await request({op:'staff'})}catch(err){ticket='';panel=null;notify(err.message)}
 page='staff';render();scrollTo(0,0)
}
const messages=(l,mod=false)=>l.map(m=>`<article class="card"><small>${e(m.name)} · ${stamp(m.created)}</small><p>${e(m.body)}</p>${mod?nav('hide/'+m.id,'Удалить сообщение'):''}</article>`).join('')||empty('Начни разговор')
const chatView=()=>`<small>Только текст. Ссылки, упоминания и вложения запрещены.</small><div class="stack thread" id="thread"></div><form data-op="chat" class="row"><input name="body" autocomplete="off" maxlength="800" required placeholder="Написать сообщение">${btn('Отправить')}</form>`
function updateThread(l){
 const el=$('#thread');if(!el)return
 const end=el.scrollHeight-el.scrollTop-el.clientHeight<50
 el.innerHTML=messages(l)
 if(end)el.scrollTop=el.scrollHeight
}
function refreshChat(){
 clearInterval(chatTimer)
 const refresh=()=>request({op:'messages'}).then(d=>updateThread(d.messages)).catch(err=>{clearInterval(chatTimer);notify(err.message)})
 refresh();chatTimer=setInterval(refresh,4000)
}
function streams(){
 return `<div id="player" class="stack"></div>${nav('streams','Обновить список')}<small>Для встроенных эфиров доступны 5 минут с первого запуска у каждого автора. Внешние площадки открываются подписчикам.</small>`+
 (data.directory.filter(x=>x.live).map(x=>`<div class="card"><b class="risk">● LIVE · ${e(x.name)}</b><h3>${e(x.live.title)}</h3><small>${x.live.external?'Внешний сервис':'В CONTINENTAL'} · ${fee(x.price)} за 30 дней</small>${x.live.external&&!x.sub?'<small>Только по подписке. Оплата отключена.</small>':nav('watch/'+x.id,x.sub?'Смотреть эфир':'Пробный просмотр · 5 мин')}</div>`).join('')||empty('Сейчас никто не ведёт эфир'))
}
function studio(){
 const l=data.directory.find(x=>x.id===mine()?.id)?.live
 return l?`<div class="card"><b class="risk">● LIVE</b>${e(l.title)}<video muted autoplay playsinline id="camera" ${l.external?'hidden':''}></video>${nav('stop','Завершить эфир')}</div>`:
 `<form class="card" data-op="start">${field('Тема эфира','title')}<label>Способ трансляции<select name="mode"><option value="camera">Камера и микрофон</option><option value="screen">Показ экрана со звуком устройства</option><option value="external">Внешний сервис</option></select></label>
 ${field('Ссылка HTTPS для внешнего сервиса','url','','url','')}<small>Встроенный эфир передаётся небольшими фрагментами с задержкой. Держи студию открытой. На внешней площадке заверши трансляцию отдельно.</small>${btn('Начать трансляцию')}</form>`
}
const readFile=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
async function broadcast(a){
 const local=a.mode!=='external',club=mine().id
 if(local){
  check(navigator.mediaDevices&&window.MediaRecorder,'Запись недоступна в этом клиенте. Выбери внешний сервис.')
  if(a.mode==='screen')check(navigator.mediaDevices.getDisplayMedia,'Показ экрана недоступен в этом клиенте')
  stream=await (a.mode==='screen'?navigator.mediaDevices.getDisplayMedia({video:true,audio:true}):navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:360}},audio:true}))
  a.url=''
 }else check(a.url,'Добавь ссылку на сервис')
 try{
  await api({...a,club});render()
  if(!local)return
  const el=$('#camera');el.srcObject=stream;el.muted=true
  const session=data.directory.find(x=>x.id===club).live.stream,src=stream
  const finish=async err=>{
   if(src!==stream)return
   await endStream().catch(()=>{})
   if(page==='studio')await go('author').catch(()=>{})
   notify(err?.message||'Эфир завершён')
  }
  src.getVideoTracks()[0].onended=()=>finish()
  let chain=Promise.resolve(),pending=0
  function part(){
   if(src!==stream)return
   try{
    const r=recording=new MediaRecorder(src,{videoBitsPerSecond:600000,audioBitsPerSecond:64000})
    const pieces=[]
    r.ondataavailable=ev=>{if(ev.data.size)pieces.push(ev.data)}
    r.onerror=()=>finish(Error('Ошибка захвата видео'))
    r.onstop=()=>{
     if(src!==stream)return
     if(++pending>4||!pieces.length)return finish(Error('Проверь скорость соединения и доступ к камере'))
     const blob=new Blob(pieces,{type:r.mimeType.split(';')[0]})
     chain=chain.then(async()=>{if(src===stream)await request({op:'push',club,stream:session,data:await readFile(blob)});pending--}).catch(finish)
     part()
    }
    r.start();setTimeout(()=>{if(r.state==='recording')r.stop()},2300)
   }catch(err){finish(err)}
  }
  part()
 }catch(err){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}throw err}
}
async function endStream(){
 const s=stream;stream=null
 if(recording?.state==='recording')recording.stop()
 s?.getTracks().forEach(t=>t.stop())
 await api({op:'stop',club:mine().id})
}
async function watch(club){
 const x=data.directory.find(x=>x.id===club)
 const current=watching=Symbol()
 clearTimeout(watchTimer);clearTimeout(stopTimer)
 const root=$('#player');root.innerHTML=''
 const paywall=()=>{if(current!==watching)return;watching=null;root.innerHTML=`<div class="card">Пробное время закончилось. Для продолжения нужна подписка на 30 дней · ${fee(x.price)}. Оплата пока отключена.</div>`}
 const result=await request({op:'watch',club})
 if(current!==watching)return
 if(result.waiting){root.textContent='Автор подключает камеру. Нажми «Смотреть» через несколько секунд.';return}
 if(result.locked)return paywall()
 if(result.url){root.innerHTML=link(result.url,'Открыть внешний эфир');return}
 root.innerHTML=`<div class="card"><b>${e(x.live.title)}</b><video id="live" controls playsinline autoplay muted></video><small id="clock">Подключение…</small><button class="action" id="sound">Включить звук</button></div>`
 root.scrollIntoView({block:'center'})
 const video=$('#live'),clock=$('#clock'),queue=[]
 $('#sound').onclick=()=>{video.muted=!video.muted;$('#sound').textContent=video.muted?'Включить звук':'Выключить звук';video.play().catch(()=>{})}
 let seq=0
 function play(){
  if(!queue.length||watching!==current)return
  video.src=queue.shift()
  video.play().catch(()=>{clock.textContent='Нажми ▶ для просмотра'})
 }
 video.onended=play
 function limit(ms){
  clearTimeout(stopTimer)
  if(ms!==null)stopTimer=setTimeout(paywall,ms)
  clock.textContent=ms===null?'Просмотр по подписке':'Осталось '+Math.ceil(ms/1000)+' сек.'
 }
 limit(result.remain)
 async function poll(){
  if(current!==watching)return
  try{
   const r=await request({op:'segment',club,seq})
   if(current!==watching)return
   if(r.waiting||r.url){root.textContent='Эфир изменился. Обнови список.';return}
   if(r.locked)return paywall()
   limit(r.remain)
   if(r.seg){seq=r.seg.seq;queue.push(r.seg.data);if(queue.length>2)queue.shift();if(!video.src||video.ended)play()}
   watchTimer=setTimeout(poll,950)
  }catch(err){if(current===watching){watching=null;root.textContent=err.message}}
 }
 poll()
}
document.onsubmit=async ev=>{
 ev.preventDefault()
 const f=ev.target,b=ev.submitter||f.querySelector('button'),a={...Object.fromEntries(new FormData(f)),...f.dataset}
 try{
  b.disabled=true
  if(a.op==='chat'){const r=await request(a);f.reset();updateThread(r.messages);$('#thread').scrollTop=$('#thread').scrollHeight;return}
  if(a.op==='unlock'){
   ticket=(await request(a)).ticket;f.reset();clearTimeout(lockTimer)
   lockTimer=setTimeout(()=>{ticket='';panel=null;if(page==='staff')render()},900000)
   return await loadPanel()
  }
  if(a.op==='start')return await broadcast(a)
  if(['settle','review'].includes(a.op))a.status=b.value
  if(a.op==='review')a.checks=tasks.map((_,i)=>!!a['task'+i])
  if(['settle','suspend','grant'].includes(a.op)&&!confirm('Подтвердить действие?'))return
  if(['price','fee','amount'].some(k=>k in a))for(const k of ['price','fee','amount'])if(k in a)a[k]=Math.round(Number(a[k])*100)
  if(a.op==='post'){
   a.club=c.id;a.id=edit;a.draft=b.value==='draft'
   if(a.type==='trade'){a.symbol=a.symbol.trim().toUpperCase();a.title=a.symbol}
   if(a.type==='events'&&a.time)a.time=new Date(a.time).toISOString()
   else a.time=''
   const file=a.upload;delete a.upload
   if(file?.size){check(file.size<=30*1024*1024,'Размер до 30 МБ');a.file={name:file.name,type:file.type,url:await readFile(file)}}
  }
  if(a.op==='register'||a.op==='consent'){a.terms=!!a.terms;a.ads=!!a.ads}
  await api(a);edit=''
  if(page==='staff')return await loadPanel()
  $('nav').hidden=false;render();notify(a.op==='post'&&!a.draft?'Опубликовано':'Сохранено')
 }catch(err){notify(err.message)}
 finally{b.disabled=false}
}
tg?.ready();tg?.expand()
api().then(()=>data.registration?register():render()).catch(err=>{app.textContent=err.message;$('nav').hidden=true})
