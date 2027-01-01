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
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({init:window.CONTINENTAL_WEB?undefined:tg?.initData,action,ticket})})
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
const canEdit=x=>owner(x)||(x.editors||[]).includes(user.id)
const active=x=>owner(x)||x.members[user.id]>Date.now()
const posts=x=>x.posts.filter(p=>!p.draft&&(!p.publishAt||p.publishAt<=Date.now()))
function logo(x){
 if(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.logo||''))return `<img class="logo" src="${e(x.logo)}" alt="${e(x.name)}">`
 return `<span class="logo" style="--color:#236e9e">${e(x.name.slice(0,2).toUpperCase())}</span>`
}
const status='<span class="status"><span>Активна</span></span>'
function list(){
 return clubs.filter(x=>active(x)&&x.name.toLowerCase().includes(query.toLowerCase().trim())).map(x=>{
 const n=posts(x).filter(p=>Math.max(p.date,p.publishAt||0)>(user.state[x.id]||0)).length
 return nav('club/'+x.id,logo(x)+`<span class="copy"><b>${e(x.name)}</b>${status}<small>${owner(x)?'Владелец · доступ открыт':'Доступ до '+date(x.members[user.id])}</small></span><span class="end">${n?`<span class="count">${n}</span>`:''}${icon('right')}</span>`,'club')
 }).join('')||empty(query?'Клубы не найдены':'У вас пока нет клубов')
}
const academy=['Сформулируй тему клуба и опиши, кому он полезен.','Укажи название клуба и контакт поддержки в заявке.','Подготовь приветствие в разделе «Информация».','Загрузи первый урок и запланируй встречу.','После одобрения проверь, как выглядит клуб, и открой общий чат.']
const count=(prefix,n)=>Array.from({length:n},(_,i)=>user.state[prefix+i]).filter(Boolean).length
function home(){
 const top=data.directory.filter(x=>x.sales>0).slice(0,10)
 return `<h1>Мои клубы</h1><div class="eyebrow">Клубов с доступом · ${clubs.length}</div>`+nav('author',icon('learning')+`<span class="copy"><b>${data.application?'Кабинет автора':count('academy',5)?'Продолжить обучение':'Создайте свой клуб'}</b><small>CONTINENTAL Academy · ${count('academy',5)?count('academy',5)+'/5 шагов':'Бесплатный пилот'}</small></span>`+icon('right'),'academy')+`<label class="search">${icon('analysis')}<input type="search" placeholder="Поиск по клубам" value="${e(query)}"></label><div class="stack" id="list">${list()}</div><h2>Топ авторов</h2><div class="stack">${top.map(x=>catalog(x,true)).join('')||empty('Пока нет подтверждённых продаж')}</div><h2>Все авторы</h2><div class="stack">${data.directory.map(x=>catalog(x,false)).join('')||empty('Здесь появятся одобренные авторы')}</div>`
}
const steps=['Изучи правила клуба и условия доступа.','Посмотри вводный урок в «Обучении».','Открой аналитику, разборы и эфиры.','Запиши первое наблюдение в дневник сделок.','Задай вопрос ментору в чате.']
const rules=['Уважай участников. Общайся без оскорблений и провокаций.','Не публикуй рекламу и ссылки без согласования.','Сохраняй конфиденциальность закрытых материалов и личных данных.','Обсуждай рынок и обучение в соответствующих разделах.','Принимай решения самостоятельно. Прибыль не гарантирована.']
const progress=(n,total)=>`<div class="card"><div class="line"><b>Пройдено ${n} из ${total}</b>${Math.round(n*100/total)}%</div><progress value="${n}" max="${total}"></progress></div>`
function checklist(items,prefix){
 const base=prefix==='academy'?'':c.id
 return progress(count(base+prefix,5),5)+items.map((x,i)=>`<button class="link" data-toggle="${prefix+i}"><span class="copy"><strong>0${i+1}</strong>${x}</span>${user.state[base+prefix+i]?icon('yes','#50ec8e'):icon('no')}</button>`).join('')
}
const tiles=(i,j)=>`<div class="grid ${i?'two':''}">`+Object.keys(labels).slice(i,j).map(k=>nav(k==='chat'?'clubchat':k,icon(k)+labels[k],'tile').replace('<button',`<button style="--t:${color(k)}"`)).join('')+'</div>'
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
 if(type.startsWith('image/')||/\.(png|jpg|webp|jpeg|gif)$/i.test(src))return `<img src="${src}" alt="${e(p.title)}">`
 if(type.startsWith('audio/')||/\.(mp3|ogg|wav|m4a)$/i.test(src))return `<audio controls preload="none" src="${src}"></audio>`
 if(type.startsWith('video/')||/\.(mp4|webm)$/i.test(src))return `<video controls playsinline preload="metadata" ${p.type==='learning'?`data-lesson="${e(p.id)}"`:''} src="${src}"></video>`
 return link(p.file?.url||p.url,p.file?'Скачать файл':p.type==='live'?'Присоединиться':'Открыть материал')
}
function card(p){
 return `<article class="card"><small>${e(c.name)} · ${stamp(p.date)}${p.eventId?' · Запись встречи':''}</small><h3>${e(p.title)}</h3>${p.signal?`<div class="card"><b>${e(p.signal.symbol)} · ${e(p.signal.side)}</b>Вход · ${p.signal.entry}<span class="risk">Стоп · ${p.signal.stop}</span><span class="done">Цель · ${p.signal.target}</span><small>Торговля связана с риском. Решение принимает участник.</small></div>`:''}<p>${e(p.body)}</p>${media(p)}${p.file&&p.url?link(p.url,'Открыть ресурс'):''}${p.type==='learning'?`<button class="action" data-toggle="${p.id}">${user.state[c.id+p.id]?'✓ Урок пройден':'Отметить пройденным'}</button>`:''}${canEdit(c)?nav('edit/'+p.id,'Изменить','blue'):''}${channelVoteButtons(p)}</article>`
}
const feed=l=>
 (c&&owner(c)&&
 ['market','trade','analysis','learning','info'].includes(page)
 ?'':'')+
 (l.map(card).join('')||empty())
const sections={info:'Информация',market:'Мнение по рынку',trade:'Торговля',analysis:'Разбор',learning:'Обучение',record:'Запись эфира',events:'Расписание',rules:'Правила клуба',steps:'С чего начать',support:'Поддержка'}
const directChannelSections={club:'info',info:'info',market:'market',trade:'trade',analysis:'analysis',learning:'learning',events:'record',rules:'rules',steps:'steps',schedule:'events',support:'support'}
const typePage=k=>k==='events'?'schedule':k==='record'?'events':k
let previewObject='',savingPost=false
function localTime(t){
 if(!t)return ''
 const d=new Date(t)
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function postFields(p){
 const sig=p.signal||{}
 const num=(k,label)=>`<label>${label}<input type="number" step="any" min="0" name="${k}" value="${e(sig[k])}" inputmode="decimal"></label>`
 return `<label>Раздел<select name="type">${Object.entries(sections).map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>Заголовок<input name="title" maxlength="150" placeholder="Можно оставить пустым" value="${e(p.title)}"></label>
 <label>Текст<textarea name="body" rows="5" maxlength="8000" placeholder="Напиши сообщение для подписчиков">${e(p.body)}</textarea></label>
 <section id="signal" class="stack" ${p.type==='trade'?'':'hidden'}>
 <small>Для обычного поста оставь параметры сигнала пустыми.</small>
 <div class="row"><input name="symbol" placeholder="Тикер пары" maxlength="24" value="${e(sig.symbol)}"><select name="side"><option>LONG</option><option ${sig.side==='SHORT'?'selected':''}>SHORT</option></select></div>
 ${num('entry','Цена входа')}${num('stop','Стоп-лосс')}${num('target','Тейк-профит')}
 </section>
 <label id="time" ${p.type==='events'?'':'hidden'}>Время встречи на твоём устройстве<input name="time" type="datetime-local" value="${localTime(p.time)}" ${p.type==='events'?'required':''}></label>
 <label id="record-event" ${p.type==='record'?'':'hidden'}>Встреча из расписания<select name="eventId"><option value="">Без привязки</option>${posts(c).filter(x=>x.type==='events').map(x=>`<option value="${e(x.id)}" ${x.id===p.eventId?'selected':''}>${e(x.title)} · ${stamp(x.time)}</option>`).join('')}</select></label>
 <label>Запланировать публикацию (необязательно)<input type="datetime-local" name="publishAt" value="${p.publishAt>Date.now()?localTime(p.publishAt):''}"></label>
 <label>Ссылка<input type="url" name="url" placeholder="https://…" value="${e(p.url)}"></label>
 <label>Фото, видео, аудио или документ до 30 МБ<input type="file" name="upload"></label>
 ${p.file?`<small>Вложение сохранится, если не выбрать новое.</small>${media({...p,url:''})}`:''}
 <div id="direct-media-preview"></div><small id="direct-post-status" role="status"></small>
 <button class="action primary" type="submit">${p.id&&!p.draft?'Сохранить изменения':'Опубликовать'}</button>
 <button class="action" type="submit" value="draft">${p.id&&!p.draft?'Снять с публикации':'Сохранить черновик'}</button>`
}
function compose(p){
 return `<form id="direct-channel-form" class="card stack" data-club="${e(c.id)}" data-post="${e(p.id)}"><h3>${p.id?'Редактирование':'Новая публикация'}</h3>${postFields(p)}</form>`
}
function editor(){
 const p=c.posts.find(x=>x.id===edit)
 return compose(p||templatePost||{type:channelPostType||'market'})+
 (p?nav('edit','Отменить редактирование'):'')+
 `<h2>Материалы · ${c.posts.length}</h2>`+
 [...c.posts].sort((a,b)=>Number(!!b.draft)-Number(!!a.draft)).map(x=>`<div class="card"><small>${x.draft?'Черновик':x.publishAt>Date.now()?'Запланировано · '+stamp(x.publishAt):'Опубликовано'} · ${e(sections[x.type])} · ${stamp(x.date)}</small><b>${e(x.title)}</b><div class="row" style="flex-wrap:wrap">${nav('edit/'+x.id,'Изменить','blue')}${(x.draft||x.publishAt>Date.now())?nav('publish/'+x.id,'Опубликовать','blue'):''}${nav('delete/'+x.id,'Удалить','muted')}</div></div>`).join('')
}
function directChannelComposer(){
 const type=directChannelSections[page]
 if(!type||!c||!user||!canEdit(c))return ''
 return `<details class="card" id="channel-composer-details"><summary class="action primary" style="cursor:pointer;list-style:none">＋ Добавить публикацию</summary>${compose({type})}</details>`
}
function view(){
 if(page==='edit')return c&&canEdit(c)?editor():empty('Доступ только для автора')
 if(page==='clubs')return home()
 if(page==='profile')return profile()
 if(page==='author')return author()
 if(page==='setup')return authorSetup()
 if(page==='help')return helpView()
 if(page==='checkout')return checkoutView()
 if(page==='orders')return ordersView()
 if(page==='channelsettings')return channelSettings()
 if(page==='streams')return streams()
 if(page==='chat')return chatView()
 if(page==='clubchat')return clubChatView()
 if(page==='staff')return employees()
 if(page==='studio')return studio()
 const all=posts(c),of=k=>all.filter(p=>p.type===k)
 switch(page){
 case 'club':return `<div class="club">${logo(c)}<span class="copy"><b>${e(c.name)}</b><span class="status">Доступ открыт</span></span>${canEdit(c)?nav('edit','Редактор','blue'):''}</div>`+tiles(0,7)+nav('clubchat','Чат клуба')+'<h2>Последние публикации</h2>'+(all.filter(x=>x.type!=='events').slice(0,5).map(x=>nav(x.type==='record'||x.type==='live'?'events':x.type,icon(x.type==='record'||x.type==='live'?'events':x.type,color(x.type))+`<span class="copy"><b>${e(x.title)}</b><small>${stamp(x.date)}</small></span>`+icon('right'),'link')).join('')||empty())
 case 'info':return `<details class="card"><summary><small class="blue">ЗАКРЕПЛЕНО</small><h3>Добро пожаловать в ${e(c.name)}</h3></summary><p>${e(c.about)}</p></details><h2>О клубе</h2>`+tiles(7,11)+'<h2>Публикации</h2>'+feed(of('info'))
 case 'steps':return checklist(c.steps||steps,'step')+nav('learning','К урокам')
 case 'rules':return (c.rules||rules).map((x,i)=>`<div class="card"><strong>0${i+1}</strong><p>${e(x)}</p></div>`).join('')+nav('support','Поддержка')
 case 'support':{const contact=c.platformSupport||c.support;return nav('helpclub/'+c.id,'Обратиться в поддержку CONTINENTAL','action primary')+(contact?`<div class="card"><h3>${c.platformSupport?'Команда CONTINENTAL':'Администратор '+e(c.name)}</h3><p>@${e(contact)}</p>${link('https://t.me/'+contact,'Написать в Telegram')}</div>`:'')}
 case 'schedule':return calendar()
 case 'learning':return (of(page).length?progress(of(page).filter(x=>user.state[c.id+x.id]).length,of(page).length):'')+feed(of(page))
 case 'events':{const x=data.directory.find(i=>i.id===c.id);const next=of('events').filter(p=>p.time>Date.now()).sort((a,b)=>a.time-b.time)[0];return '<div id="player" class="stack"></div>'+ (x?.live?`<div class="card"><b class="risk">● LIVE · ${e(x.live.title)}</b>${nav('watch/'+x.id,'Присоединиться')}</div>`:next?`<div class="card"><small>Ближайший эфир · ${stamp(next.time)}</small><b>${e(next.title)}</b>${nav('ics/'+next.id,'Напомнить')}</div>`:'')+nav('schedule',icon('schedule')+'Расписание эфиров')+'<h2>Записи эфиров</h2>'+feed(of('record'))}
 case 'trade':return (c.bing?`<small>Партнёрская ссылка автора, возможна комиссия</small>`+link(c.bing,'BingX'):'')+feed(of('trade'))
 default:return feed(of(page))
 }
}
function render(){
 releasePreview()
 const root=['clubs','profile','streams','chat'].includes(page)
 const inside=['info','market','trade','analysis','learning','events','rules','steps','schedule','support','edit'].includes(page)
 const back=page==='checkout'?'orders':page==='orders'?'profile':page==='help'?'profile':page==='setup'||page==='channelsettings'?'author':page==='clubchat'?'club':['steps','rules','support','schedule'].includes(page)?'info':inside?'club':page==='staff'?'profile':page==='studio'?'author':'clubs'
 const title={streams:'Стримы',author:'Кабинет автора',staff:'Панель команды',studio:'Студия',setup:'Настройка клуба',help:'Поддержка',checkout:'Оплата',orders:'Платежи',chat:'Общий чат',clubchat:'Чат клуба'}[page]||labels[page]
 app.innerHTML=`<header>${root?'':nav(back,icon('back'),'')}${icon('brand')}CONTINENTAL</header>${inside?`<div class="eyebrow">${e(c.name)}</div>`:''}${title?`<h1>${e(title)}</h1>`:''}<div class="${page==='clubs'?'home':'stack'}">${directChannelComposer()}${view()}${directExtraFeed()}</div>`
 $('nav').innerHTML=['club','clubchat','info','market','trade',
 'analysis','learning','events','rules','steps',
 'schedule','support','edit'].includes(page)
 ?nav('clubs','Мои клубы')+
 nav('club','Канал')+
 nav('clubchat','Группа')+
 nav('profile','Профиль')
 :['clubs','streams','chat','profile'].map((k,i)=>nav(k,icon(i===1?'events':k)+['Мои клубы','Стримы','Общий чат','Профиль'][i],page===k||!root&&!i?'on':'')).join('')
 if(page==='learning'&&document.querySelectorAll){for(const v of document.querySelectorAll('video[data-lesson]'))trackLesson(v,c.id)}
 if(page==='chat')refreshChat()
 if(c&&['club','market','trade','analysis',
 'learning','info','events'].includes(page)){
  refreshChannelVotes(c.id).catch(()=>{})
 }
 if(page==='clubchat')refreshClubChat()
 if(page==='studio'&&mine()&&$('#live-chat-player')?.querySelector)attachLiveChat(mine().id,$('#live-chat-player'))
}
async function go(to){
 if(savingPost)return notify('Дождись сохранения')
 if(to.startsWith('newpost/')){
  channelPostType=to.split('/')[1]
  return go('edit')
 }

 const [k,id]=to.split('/')
 if(k==='webLogout'&&data.webMode){await fetch('/web/logout',{method:'POST'});location.reload();return}
 if(k==='buy'||k==='authorpay'){
  check(data.webMode&&data.paymentReady,'Оплата пока недоступна')
  const {order}=await request({op:'payCreate',kind:k==='buy'?'client':'author',club:id})
  checkoutOrder=order;await api();page='checkout';render();scrollTo(0,0);return
 }
 if(k==='order'){check(data.webMode);checkoutOrder=(data.payOrders||[]).find(x=>x.id===id);check(checkoutOrder);page='checkout';render();scrollTo(0,0);return}
 if(k==='orders'){await api()}
 if(k==='help'||k==='helpclub'){
  if(page==='staff'){ticket='';panel=null;staffThread=null;clearTimeout(lockTimer)}
  clearInterval(chatTimer);clearTimeout(watchTimer);clearTimeout(stopTimer);watching=null
  return loadHelp(k==='help'?id:'',k==='helpclub'?id:'')
 }
 if(k==='staffhelp'){
  check(ticket&&panel,'Нужен вход сотрудника')
  staffThread=id?await request({op:'supportRead',thread:id}):null
  return loadPanel()
 }
 if(k==='template'){
  c=mine();check(c&&owner(c));check(Object.hasOwn(sections,id));templatePost=preset(id);channelPostType=id
  page='edit';edit='';render();scrollTo(0,0);return
 }
 if(k!=='edit')templatePost=null

 if(k==='createpost'){templatePost=null;c=clubs.find(x=>x.id===id);check(c&&canEdit(c));channelPostType='info';return go('edit')}
 if(k==='manage'){templatePost=null;c=clubs.find(x=>x.id===id);check(c&&canEdit(c));return go('edit')}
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
 if(k==='watch'){if(!$('#player')){page='streams';render()}return watch(id)}
 if(k==='hide'){await request({op:'hideMessage',id});return loadPanel()}
 if(k==='logout'){await request({op:'logout'});ticket='';panel=null;return go('profile')}
 if(k==='stop'){await endStream();return go('author')}
 if(!stream&&page==='studio'&&k!=='studio'&&typeof studioCleanup==='function'&&studioSources.length)studioCleanup()
 if(stream&&page==='studio'&&k!=='studio'){
  if(!confirm('Завершить трансляцию?'))return
  await endStream()
 }
 clearInterval(chatTimer);clearTimeout(watchTimer);clearTimeout(stopTimer);watching=null
 if(['clubs','author','profile','streams'].includes(k))await api()
 if(k==='staff'&&ticket)return loadPanel()
 if(page==='staff'&&k!=='staff'){panel=null;ticket='';staffThread=null;clearTimeout(lockTimer)}
 week=0;selected='';edit=k==='edit'?id||'':''
 page=k;query='';render();scrollTo(0,0)
}
document.onclick=async ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 try{
 if('copyAddress' in b.dataset||'copyAmount' in b.dataset){await navigator.clipboard.writeText('copyAddress' in b.dataset?checkoutOrder.wallet:usdtUnits(checkoutOrder.units));notify('Скопировано');return}
 if(b.dataset.go)await go(b.dataset.go)
 if(b.dataset.toggle){if(b.dataset.toggle.startsWith('academy')){await request({op:'academyToggle',key:b.dataset.toggle});await api()}else await api({op:'toggle',club:c?.id,key:b.dataset.toggle});render()}
 }catch(err){notify(err.message)}
}
document.oninput=ev=>{
 if(ev.target.type==='search'){query=ev.target.value;$('#list').innerHTML=list()}
 if(ev.target.name==='type'){
 $('#time').hidden=ev.target.value!=='events'
 $('#signal').hidden=ev.target.value!=='trade'
 $('input[name=time]').required=ev.target.value==='events'
 $('#record-event').hidden=ev.target.value!=='record'
 }
}
const btn=(s,value='')=>`<button class="action primary" value="${value}">${s}</button>`
const box=(key,text,on=false)=>`<label class="check"><input type="checkbox" name="${key}" ${on?'checked':''}>${text}</label>`
const ads=()=>box('ads','Хочу получать рекламу и новости CONTINENTAL в Telegram',user?.ads)
const fee=n=>`${(Number(n||0)/100).toFixed(2)} USDT`
const statusName=k=>({pending:'На проверке',returned:'Доработать',approved:'Допущен',suspended:'Приостановлен',paid:'Выплачено',rejected:'Отклонено'}[k]||'')
const field=(label,key,val='',type='text',attrs='required')=>`<label>${label}<input type="${type}" name="${key}" value="${e(val)}" ${attrs}></label>`
const cash=(label,k,v)=>field(label+' · USDT',k,v==null?'':v/100,'number','min="0" step="0.01" required')
const area=(text,k,v='',min=20,max=1000)=>`<label>${text}<textarea name="${k}" rows="4" required minlength="${min}" maxlength="${max}">${e(v)}</textarea></label>`
function register(){
 app.innerHTML=`<header>${icon('brand')}CONTINENTAL</header><h1>Регистрация</h1><form data-op="register" class="card"><h3>${e(data.name)}</h3><p>Telegram подтвердил твой аккаунт. Для входа, подписок и модерации сохраним Telegram ID, имя, username и дату регистрации. Участники чата увидят твоё имя и сообщения.</p>${box('terms','Согласен на обработку данных для работы сервиса')}${ads()}<small>Реклама добровольна. Отказаться можно в профиле.</small>${btn('Зарегистрироваться')}</form>`
 $('nav').hidden=true
}
let helpState={threads:[],selected:null,club:''},staffThread=null,templatePost=null
function platformContact(){
 const handle=data?.adminContact
 return /^[A-Za-z0-9_]{5,32}$/.test(handle||'')?link('https://t.me/'+handle,'Написать администратору в Telegram'):''
}
function threadDetail(d){
 if(!d)return ''
 const t=d.thread
 return `<div class="card"><h3>${e(t.subject)}</h3><small>${t.status==='open'?'Открыто':'Закрыто'} · ${stamp(t.updated)}</small></div>`+
 d.messages.map(m=>`<article class="card"><small>${m.staff?'Команда CONTINENTAL':'Пользователь'} · ${stamp(m.created)}</small><p>${e(m.body)}</p></article>`).join('')+
 (t.status==='open'?`<form class="card" data-op="supportReply" data-thread="${e(t.id)}"><label>Ответ<textarea name="body" rows="4" maxlength="3000" required></textarea></label>${btn('Отправить')}</form><form data-op="supportClose" data-thread="${e(t.id)}">${btn('Закрыть обращение')}</form>`:`<form data-op="supportReopen" data-thread="${e(t.id)}">${btn('Открыть повторно')}</form>`)
}
function helpView(){
 return `<div class="card"><h3>Поддержка CONTINENTAL</h3><p>Вопросы доступа, платежей и работы платформы. Переписку видят только ты и сотрудники.</p>${platformContact()}</div>`+
 (helpState.selected?nav('help','Все мои обращения')+threadDetail(helpState.selected):`<form class="card" data-op="supportOpen" data-club="${e(helpState.club)}"><h3>Новое обращение</h3>${field('Тема','subject','','text','required maxlength="100" minlength="3"')}${area('Опиши вопрос','body','',3,3000)}${btn('Отправить администратору')}</form><h2>Мои обращения</h2>`+
 (helpState.threads.map(t=>nav('help/'+e(t.id),`<span class="copy"><b>${e(t.subject)}</b><small>${t.status==='open'?'Открыто':'Закрыто'} · ${stamp(t.updated)}</small></span>${icon('right')}`,'link')).join('')||empty('Обращений нет')))
}
function staffSupportView(){
 return '<h2>Поддержка пользователей</h2>'+
 (staffThread?nav('staffhelp','Все обращения')+threadDetail(staffThread):
 (panel.supportThreads||[]).map(t=>nav('staffhelp/'+e(t.id),`<span class="copy"><b>${e(t.subject)}</b><small>${e(t.name)} · ${t.status==='open'?'Открыто':'Закрыто'} · ${stamp(t.updated)}</small></span>${icon('right')}`,'link')).join('')||empty('Нет обращений'))
}
async function loadHelp(id,club=''){
 helpState={threads:(await request({op:'supportList'})).threads,selected:id?await request({op:'supportRead',thread:id}):null,club}
 page='help';render();scrollTo(0,0)
}
function authorSetup(){
 const x=mine();if(!x)return nav('author','Кабинет автора')
 const entries=[
  ['Оформление и контакты',!!x.logo&&!!x.about,'channelsettings'],
  ['Цена, правила и первые шаги',x.price>0&&!!x.steps?.length&&!!x.rules?.length,'channelsettings'],
  ['Приветственная публикация',posts(x).some(p=>p.type==='info'),'template/info'],
  ['Первый полезный урок',posts(x).some(p=>p.type==='learning'),'template/learning'],
  ['Расписание первой встречи',posts(x).some(p=>p.type==='events'&&p.time>Date.now()),'template/events']
 ]
 const n=entries.filter(x=>x[1]).length
 return progress(n,entries.length)+entries.map(([title,done,route])=>nav(route,`<span class="copy"><b>${title}</b></span>${icon(done?'yes':'right',done?'#50ec8e':'currentColor')}`,'link')).join('')+
 '<h2>Быстрое создание</h2>'+['market','trade','analysis','learning','events','info'].map(k=>nav('template/'+k,icon(k==='events'?'schedule':k)+' '+sections[k])).join('')+nav('studio','Студия эфиров')+nav('help','Помощь администратора')
}
function preset(type){
 const titles={info:'Добро пожаловать',market:'Обзор рынка',analysis:'Разбор',learning:'Вводный урок',events:'Первая встреча'}
 const texts={info:'Расскажи участникам о клубе, правилах и о том, с чего лучше начать.',market:'Опиши своё наблюдение, ключевые уровни и факторы риска.',analysis:'Опиши ситуацию, аргументы, сценарии и результат разбора.',learning:'Укажи цель урока, материал и задание для участника.',events:'Укажи тему, программу встречи и ответы на вопросы.'}
 return {type,title:titles[type]||'',body:texts[type]||''}
}

let checkoutOrder=null
const usdtUnits=n=>(Number(n)/1000000).toFixed(6)
const orderName=o=>o.kind==='author'?'Тариф автора':(data.directory.find(x=>x.id===o.club)?.name||'Подписка')
function checkoutView(){
 if(!checkoutOrder)return empty('Заказ не выбран')
 const o=checkoutOrder,expired=Date.now()>o.expires
 if(o.status==='paid')return `<div class="card"><h3 class="done">Оплата подтверждена</h3><p>${e(orderName(o))} · до ${stamp(o.access_until)}</p><small>TXID: ${e(o.txid)}</small>${nav(o.kind==='author'?'author':'clubs','Продолжить')}</div>`
 return `<div class="card"><h3>${e(orderName(o))} · 30 дней</h3><small>Заказ действителен до ${stamp(o.expires)}</small><h2>${usdtUnits(o.units)} USDT</h2><p>Сеть TRON (TRC20). Отправь ровно указанную сумму одной транзакцией. Добавка менее 0.01 USDT нужна для идентификации заказа. Комиссия сети оплачивается отдельно.</p><label>Адрес получения<input readonly value="${e(o.wallet)}"></label><button class="action" type="button" data-copy-address>Скопировать адрес</button><label>Точная сумма USDT<input readonly value="${usdtUnits(o.units)}"></label><button class="action" type="button" data-copy-amount>Скопировать сумму</button>${expired?'<small class="risk">Срок перевода истёк. Не отправляй деньги по этому адресу для нового заказа. Уже отправленный вовремя перевод можно проверить.</small>':''}</div><form class="card" data-op="trcVerify" data-order="${e(o.id)}"><h3>Подтверждение перевода</h3><p>После отправки скопируй TXID из TronLink. Доступ будет выдан только после подтверждения сети.</p>${field('TXID транзакции','txid','','text','required minlength="64" maxlength="64" autocomplete="off"')}${btn('Проверить оплату')}</form>${nav('help','Есть вопрос по платежу?')}${nav('orders','История заказов')}`
}
function ordersView(){
 return '<h2>Мои заказы</h2>'+((data.payOrders||[]).map(o=>nav('order/'+e(o.id),`<span class="copy"><b>${e(orderName(o))} · ${usdtUnits(o.units)} USDT</b><small>${o.status==='paid'?'Оплачено':Date.now()>o.expires?'Срок истёк':'Ожидается перевод'} · ${stamp(o.created)}</small></span>${icon('right')}`,'link')).join('')||empty('Заказов пока нет'))
}
function paymentAdmin(){
 const p=panel.paymentSettings;if(!p)return ''
 const rows=panel.paymentOrders||[]
 return `<h2>Приём USDT TRC20</h2><form data-op="paySettings" class="card"><small>Только самостоятельный сайт. Здесь указывается публичный адрес, ключи не нужны.</small>${field('Кошелёк получения','wallet',p.wallet,'text','required minlength="34" maxlength="34"')}<label>Режим<select name="payMode"><option value="trial" ${p.trial?'selected':''}>Бесплатный тест</option><option value="off" ${!p.trial&&!p.enabled?'selected':''}>Приём отключён</option><option value="live" ${p.enabled?'selected':''}>Приём USDT на сайте</option></select></label><small>При включении реальной оплаты новые бесплатные тестовые подписки отключаются. Существующие доступы остаются.</small>${btn('Сохранить режим')}</form><h2>Заказы</h2>`+
 (rows.map(o=>`<div class="card"><b>${e(o.name||o.uid)} · ${o.kind==='author'?'Тариф автора':'Клуб'} · ${usdtUnits(o.units)} USDT</b><small>${o.status==='paid'?'Подтверждён':'Ожидает подтверждения'} · ${stamp(o.created)}</small>${o.txid?`<small>TXID: ${e(o.txid)}</small>`:''}</div>`).join('')||empty('Заказов пока нет'))
}

function profile(){
 const completed=clubs.reduce((n,x)=>n+x.posts.filter(p=>p.type==='learning'&&user.state[x.id+p.id]).length,0),xp=completed*40,level=1+Math.floor(xp/200)
 return `<div class="card"><h3>${e(user.name)}</h3><small>Telegram ID · ${user.id}</small><span class="done">Аккаунт Telegram подтверждён</span></div><div class="card"><h3>Уровень ${level}</h3><small>${xp} XP · ${completed} уроков завершено</small><progress value="${xp%200}" max="200"></progress></div>`+nav('author','Кабинет автора')+
 (user.role?nav('staff',user.role==='admin'?'Администратор':'Поддержка · панель сотрудника'):'')+nav('help','Поддержка CONTINENTAL')+(data.webMode?nav('orders','Мои платежи')+nav('webLogout','Выйти из сайта'):'')+
 `<form class="card" data-op="consent">${ads()}${btn('Сохранить выбор')}</form><h2>Мои подписки</h2>`+list()+`<h2>История тестовых подписок</h2>`+((data.trialOrders||[]).map(o=>`<div class="card"><b>${e(data.directory.find(x=>x.id===o.club)?.name||'Клуб')}</b><small>Тест · до ${stamp(o.expires)} · 0 USDT</small></div>`).join('')||empty('Нет тестовых заказов'))
}
function catalog(x,top){
 return `<div class="card"><div class="row">${logo(x)}<div class="copy"><b>${e(x.name)}</b><small>${top?x.sales+' продаж · ':''}${data.webMode||data.testAccess?fee(x.price)+' за 30 дней':'Подписка на 30 дней'}</small></div></div><p>${e(x.about)}</p>${x.sub?nav('club/'+x.id,'Открыть клуб')+(data.paymentReady&&!owner(clubs.find(c=>c.id===x.id)||{owner:''})?nav('buy/'+x.id,'Продлить на 30 дней'):''):testPaymentButton(x)}</div>`
}
const mine=()=>clubs.find(x=>x.owner===user.id)
const tasks=['Описание клуба и аудитория','Пример авторского разбора','Программа первого эфира']
function author(){
 const a=data.application||{},x=mine()
 const welcome=`<div class="card"><b>Условия площадки</b><small>Тариф автора · ${fee(data.config.fee)} / 30 дней<br>Комиссия · ${data.config.percent}%</small><small>Доступ к клубу, публикациям и эфирам открыт после одобрения. Способ оплаты будет указан при покупке.</small></div>`
 if(x)return `<div class="card"><h3>${e(x.name)}</h3><span class="done">Клуб активен</span>${nav('setup','Настроить клуб','action primary')}${nav('club/'+x.id,'Открыть клуб')}
 ${nav('createpost/'+x.id,'＋ Добавить публикацию','action primary')}${nav('manage/'+x.id,'Редактор публикаций')}
 ${nav('channelsettings','Настройки канала')}${nav('studio','Выйти в эфир')}</div>
 <form data-op="price" class="card">${cash('Цена подписки за 30 дней','price',x.price)}${btn('Сохранить цену')}</form>`+welcome+(data.webMode&&data.config.fee>0?`<div class="card"><b>Тариф автора · ${fee(data.config.fee)}</b><small>${data.authorUntil>Date.now()?'Оплачен до '+stamp(data.authorUntil):'Период не оплачен'}</small>${data.paymentReady?nav('authorpay/'+x.id,'Оплатить 30 дней'):''}</div>`:'')+
 `<h2>Мои финансы</h2>
 <div class="card">
 <small>Общий оборот</small>
 <h2>${fee(data.finance?.gross)}</h2>
 <p>Комиссия платформы: ${e(data.config.percent)}%</p>
 <p>Удержано: ${fee((data.finance?.gross||0)-(data.finance?.net||0))}</p>
 <p>Чистый заработок: ${fee(data.finance?.net)}</p>
 <p>Уже выплачено: ${fee(data.finance?.paid)}</p>
 <p>В обработке: ${fee(data.finance?.pending)}</p>
 <small>Доступно к выводу</small>
 <h2>${fee(data.available)}</h2>
 </div>
 <form class="card" data-op="withdraw">
 <h3>Запрос вывода</h3>
 <small>Минимальная сумма: 10 USDT</small>
 ${data.available>=1000?
 field('Сумма USDT','amount','','number','min="10" max="'+data.available/100+'" step="0.01" required')+
 field('Кошелёк USDT TRC20','wallet','','text','minlength="34" maxlength="34" required')+
 btn('Запросить вывод'):
 '<p>Недостаточно средств для вывода</p>'}
 </form>`+
 data.withdrawals.map(w=>`<div class="card">${stamp(w.created)} · ${fee(w.amount)} · ${statusName(w.status)}</div>`).join('')
 if(a.status==='suspended'||data.ownerClub?.visible===false)return `<div class="card"><h3>Клуб пока закрыт</h3><p>Администратор может возобновить работу ранее одобренного клуба. Настройки и материалы сохранены.</p>${nav('help','Связаться с администратором','action primary')}${user.role==='admin'?nav('staff','В панель администратора'):''}</div>`
 const note=a.status?`<div class="card"><h3>${statusName(a.status)}</h3>${tasks.map((t,i)=>`<span>${icon(a.checks?.[i]?'yes':'no')} ${t}</span>`).join('')}<p>${e(a.note)}</p></div>`:''
 if(a.status==='pending')return note+nav('author','Обновить статус')+nav('help','Связаться с администратором')
 return note+welcome+`<form class="card" data-op="apply"><h3>Заявка автора</h3>
 ${field('Название клуба','name',a.name,'text','required minlength="2" maxlength="48"')}
 ${field('Поддержка в Telegram без @','support',a.support,'text','maxlength="32"')}
 ${cash('Стоимость 30 дней для участника','price',a.price)}
 <h3>Три задания</h3><small>Ответы увидит администратор. Описание клуба после одобрения увидят все участники.</small>
 ${area('1. Для кого клуб и что получит участник?','about',a.about,20,800)}
 ${area('2. Покажи пример своего разбора с объяснением рисков','sample',a.sample,30,3000)}
 ${area('3. Укажи тему и план первого эфира','plan',a.plan,20,1500)}
 ${btn('Отправить на модерацию')}</form><h2>Академия</h2>`+checklist(academy,'academy')
}
function application(a){
 const s=`<b>${e(a.name)} · ${statusName(a.status)}</b>`
 if(panel.access!=='admin')return `<div class="card">${s}</div>`
 const head=s+`<small>ID ${a.id} · ${fee(a.price)} / 30 дней · ${e(a.support)}</small>`
 if(a.status!=='pending')return `<div class="card">${head}${['approved','suspended'].includes(a.status)?`<form data-op="suspend" data-author="${e(a.id)}" data-enabled="${a.status==='suspended'}">${btn(a.status==='approved'?'Приостановить':'Вернуть доступ')}</form>`:''}</div>`
 return `<form class="card" data-op="review" data-author="${a.id}" data-version="${a.version}">${head}
 ${['about','sample','plan'].map((k,i)=>`<p>${e(a[k])}</p>${box('task'+i,tasks[i],a.checks?.[i])}`).join('')}
 <textarea name="note" placeholder="Комментарий автору">${e(a.note)}</textarea>
 ${btn('Сохранить отметки','pending')}${btn('Вернуть на доработку','returned')}${btn('Одобрить автора','approved')}</form>`
}
function employees(){
 if(!user.role)return nav('help','Обратиться в поддержку')
 if(!ticket||!panel)return `<form class="card" data-op="unlock"><h3>${user.role==='admin'?'Администратор':'Поддержка'}</h3>${user.staffConfigured===false?'<small>Пароль сотрудника пока не настроен на сервере.</small>':''}${field('Пароль сотрудника','password','','password')}${btn('Войти')}</form>`
 const admin=panel.access==='admin'
 const adsList=panel.people.filter(x=>x.ads)
 return nav('logout','Закрыть панель')+nav('staff','Обновить')+staffSupportView()+(admin?paymentAdmin():'')+
 (admin?`<div class="card">
 <h2>Управление чатами</h2>
 <button type="button" id="admin-chat-list">
 Все чаты клубов
 </button>
 <div id="admin-chat-content"></div>
 </div>`:'')+

 (admin?`<div class="card">
 <h2>SUPER ADMIN</h2>
 <p>Диагностика платформы</p>
 <button type="button" id="continental-full-test">
 ПОЛНЫЙ ТЕСТ
 </button>
 <pre id="continental-test-result"
 style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
 </div>`:'')+

 `<h2>Авторы</h2>${admin?`<form class="card" data-op="resumeApproved"><b>Клубы: ${(panel.authorCatalog||[]).filter(c=>c.visible).length} активных / ${(panel.authorCatalog||[]).length} всего</b><small>Возвращает доступ ранее допущенным авторам. Новые заявки остаются на модерации.</small>${btn('Возобновить одобренные клубы')}</form>`:''}${panel.tasks.map(application).join('')||empty('Нет заявок')}`+
 (admin?`<div class="card">
 <b>Финансовые условия</b>
 <p>Комиссия CONTINENTAL: ${e(panel.config.percent)}%</p>
 <p>Доход автора: ${100-panel.config.percent}%</p>
 <form data-op="rates" class="stack">${cash('Тариф автора за 30 дней','fee',panel.config.fee)}${field('Комиссия, %','percent',panel.config.percent,'number','min="0" max="100" required')}${btn('Сохранить условия')}</form>
 <p>Минимальный вывод: 10 USDT</p>
 </div>
 <details class="card"><summary>База участников · ${panel.people.length}</summary><p>Согласились на рекламу · ${adsList.length}. Отправка отключена.</p>${panel.people.map(x=>`<p>${e(x.name)} · ${e(x.handle)} · ${x.id}<br><small>${stamp(x.joined)} · ${x.ads?'Согласие':'Без рекламы'}</small></p>`).join('')}</details>
 ${data.directory.length?`<details class="card"><summary>Выдать доступ без оплаты</summary><form data-op="grant"><select name="club">${data.directory.map(x=>`<option value="${x.id}">${e(x.name)}</option>`).join('')}</select>${field('Telegram ID участника','uid')}${btn('Добавить 30 дней')}</form><form data-op="revoke"><select name="club">${data.directory.map(x=>`<option value="${x.id}">${e(x.name)}</option>`).join('')}</select>${field('Telegram ID для закрытия доступа','uid')}${btn('Закрыть доступ')}</form></details>`:''}
 <h2>Поддержка клубов</h2><form class="card" data-op="supportRoute"><label>Клуб<select name="club">${data.directory.map(x=>`<option value="${e(x.id)}">${e(x.name)}</option>`).join('')}</select></label>${field('Контакт команды без @ (пусто — вернуть контакт владельца)','handle')}${btn('Сохранить маршрут поддержки')}</form><h2>Ручные выплаты</h2><small>Отметка фиксирует уже выполненный перевод. Приложение не отправляет деньги.</small>
 ${panel.withdrawals.map(w=>`<form class="card" data-op="settle" data-id="${w.id}">Автор ID: ${e(w.author)}
 <h2>${fee(w.amount)}</h2>
 <p>Статус: ${statusName(w.status)}</p>
 <label>Кошелёк USDT TRC20
 <input readonly value="${e(w.wallet)}">
 </label>${w.status==='pending'?field('TXID перевода','ref','','text','maxlength="64"')+btn('Оплачено','paid')+btn('Отклонить','rejected'):e(w.ref)}</form>`).join('')||empty('Запросов пока нет')}`:'')+
 '<h2>Модерация чата</h2>'+messages(panel.messages,true)
}
let lockTimer
async function loadPanel(){
 try{panel=await request({op:'staff'})}catch(err){ticket='';panel=null;notify(err.message)}
 page='staff';render();scrollTo(0,0)
}
function messages(l,mod=false){
 return l.map(m=>{
  const action=(op,label)=>`<button type="button" class="action" data-general-op="${op}" data-mid="${m.id}">${label}</button>`
  const actions=(m.mine?action('chatEdit','Изменить'):'')+(mod||m.mine?action('chatDelete','Удалить'):'')+(mod?action(m.meta?.pinned?'chatUnpin':'chatPin',m.meta?.pinned?'Открепить':'Закрепить')+action('chatMute','Ограничить')+action('chatUnmute','Снять ограничение'):'')
  return `<article class="card" data-general-message="${m.id}"><small>${e(m.name)} · ${stamp(m.created)}${m.meta?.edited?' · изменено':''}</small><p>${e(m.body)}</p>${actions?`<details><summary>Действия</summary><div class="row">${actions}</div></details>`:''}</article>`
 }).join('')||empty('Начни разговор')
}
const chatView=()=>`<small>Только текст. Ссылки, упоминания и вложения запрещены.</small><div id="general-pins"></div><div class="stack thread" id="thread"></div><form data-op="chat" class="row"><input name="body" autocomplete="off" maxlength="800" required placeholder="Написать сообщение">${btn('Отправить')}</form>`
function updateThread(d){
 const el=$('#thread');if(!el)return
 const end=el.scrollHeight-el.scrollTop-el.clientHeight<50
 el.innerHTML=messages(d.messages,d.moderator)
 const pins=$('#general-pins');if(pins)pins.innerHTML=(d.pins||[]).map(p=>`<div class="card"><small>ЗАКРЕПЛЕНО</small><p>${e(p.body)}</p></div>`).join('')
 if(end)el.scrollTop=el.scrollHeight
}
function refreshChat(){
 clearInterval(chatTimer)
 const refresh=()=>request({op:'messages'}).then(updateThread).catch(err=>{clearInterval(chatTimer);notify(err.message)})
 refresh();chatTimer=setInterval(refresh,4000)
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-general-op]');if(!b)return
 const op=b.dataset.generalOp,a={op,id:Number(b.dataset.mid)}
 if(op==='chatEdit'){const original=b.closest('[data-general-message]').querySelector('p').textContent;const value=prompt('Изменить сообщение',original);if(value===null)return;a.body=value}
 if(op==='chatDelete'&&!confirm('Удалить сообщение?'))return
 if(op==='chatMute'){const value=prompt('Ограничить участника на сколько минут?','60');if(value===null)return;a.minutes=Number(value)}
 b.disabled=true
 try{const d=await request(a);if(page==='staff')await loadPanel();else updateThread(d)}catch(err){notify(err.message)}finally{b.disabled=false}
})
function streams(){
 return `<div id="player" class="stack"></div>${nav('streams','Обновить список')}<small>Для встроенных эфиров доступны 5 минут с первого запуска у каждого автора. Внешние площадки открываются подписчикам.</small>`+
 (data.directory.filter(x=>x.live).map(x=>`<div class="card"><b class="risk">● LIVE · ${e(x.name)}</b><h3>${e(x.live.title)}</h3><small>${x.live.viewers||0} зрителей · ${x.live.external?'Внешний сервис':'В CONTINENTAL'} · ${fee(x.price)} за 30 дней</small>${x.live.external&&!x.sub?testPaymentButton(x):nav('watch/'+x.id,x.sub?'Смотреть эфир':'Пробный просмотр · 5 мин')}</div>`).join('')||empty('Сейчас никто не ведёт эфир'))
}

let studioSources=[]
let studioFrame=0
let studioAudio=null

function studio(){
 const l=data.directory.find(
  x=>x.id===mine()?.id
 )?.live

 return `
 <div class="card stack">
  <h2>CONTINENTAL STUDIO</h2>

  <small>${l?'● В ЭФИРЕ · '+(l.viewers||0)+' зрителей':'Настройка трансляции'}</small>

  <video id="camera"
   muted autoplay playsinline
   style="width:100%;aspect-ratio:16/9;background:#090d13"
  ></video>

  ${l?nav('stop','Завершить эфир'):`
   <form class="stack" data-op="start">

    ${field('Название трансляции','title')}
    <label>Встреча из расписания<select name="eventId"><option value="">Новый эфир</option>${posts(mine()).filter(p=>p.type==='events').map(p=>`<option value="${e(p.id)}">${e(p.title)} · ${stamp(p.time)}</option>`).join('')}</select></label>

    <label>Источник видео
     <select name="mode">
      <option value="camera">Камера / OBS Virtual Camera</option>
      <option value="screen">Захват экрана</option>
      <option value="combined">Экран + камера</option>
      <option value="external">Внешняя трансляция</option>
     </select>
    </label>

    <label>Камера
     <select name="cameraId" id="studio-cameras">
      <option value="">По умолчанию</option>
     </select>
    </label>

    <label>Микрофон
     <select name="micId" id="studio-mics">
      <option value="">По умолчанию</option>
     </select>
    </label>

    <label>Качество
     <select name="quality">
      <option value="360">360p</option>
      <option value="480">480p</option>
      <option value="720" selected>720p HD</option>
      <option value="1080">1080p Full HD</option>
     </select>
    </label>

    <label>Частота кадров
     <select name="fps">
      <option value="15">15 FPS</option>
      <option value="24">24 FPS</option>
      <option value="30" selected>30 FPS</option>
     </select>
    </label>

    <label>Положение камеры
     <select name="position">
      <option value="br">Справа снизу</option>
      <option value="bl">Слева снизу</option>
      <option value="tr">Справа сверху</option>
      <option value="tl">Слева сверху</option>
     </select>
    </label>

    <label>
     <input type="checkbox" name="mic" checked>
     Микрофон
    </label>

    ${field('Ссылка внешнего эфира','url','','url','')}

    <button type="button" class="action"
     id="studio-devices">
     Обновить список устройств
    </button>

    <button type="button" class="action"
     id="studio-preview">
     Предпросмотр
    </button>

    ${btn('Начать трансляцию')}

   </form>
  `}

  <small id="studio-status"></small>
 </div>

 <div class="card">
  <h3>Чат трансляции</h3>
  <small>Чат клуба доступен во время трансляции.</small><div id="live-chat-player"></div>
 </div>

 <div class="card">
  <h3>Донаты</h3>
  <b>0 USDT</b>
  <small>Приём реальных донатов отключён.</small>
 </div>`
}

function studioCleanup(){
 cancelAnimationFrame(studioFrame)

 for(const source of studioSources){
  source.getTracks().forEach(t=>t.stop())
 }

 studioSources=[]

 if(studioAudio){
  studioAudio.close().catch(()=>{})
  studioAudio=null
 }
}

async function studioCapture(a){
 studioCleanup()

 try{
  const h=Number(a.quality)||720
  const w=Math.round(h*16/9)
  const fps=Number(a.fps)||30

  const cam={
   width:{ideal:w},
   height:{ideal:h},
   frameRate:{ideal:fps}
  }

  if(a.cameraId){
   cam.deviceId={exact:a.cameraId}
  }

  const mic=a.mic?(
   a.micId?{deviceId:{exact:a.micId}}:true
  ):false

  if(a.mode==='camera'){
   const src=await navigator.mediaDevices.getUserMedia({
    video:cam,audio:mic
   })
   studioSources.push(src)
   return src
  }

  check(navigator.mediaDevices.getDisplayMedia,
   'Захват экрана недоступен. Открой сайт в Chrome или Edge.')

  const screen=await navigator.mediaDevices.getDisplayMedia({
   video:{frameRate:{ideal:fps}},
   audio:true
  })

  studioSources.push(screen)

  let camera=null

  if(a.mode==='combined'||mic){
   camera=await navigator.mediaDevices.getUserMedia({
    video:a.mode==='combined'?cam:false,
    audio:mic
   })
   studioSources.push(camera)
  }

  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h

  const ctx=canvas.getContext('2d')

  async function player(src){
   const v=document.createElement('video')
   v.srcObject=src
   v.muted=true
   v.playsInline=true
   await v.play()
   return v
  }

  const main=await player(screen)
  const face=a.mode==='combined'?
   await player(camera):null

  function draw(){
   ctx.fillStyle='#090d13'
   ctx.fillRect(0,0,w,h)

   const ratio=Math.min(
    w/(main.videoWidth||w),
    h/(main.videoHeight||h)
   )

   const mw=(main.videoWidth||w)*ratio
   const mh=(main.videoHeight||h)*ratio

   ctx.drawImage(main,
    (w-mw)/2,(h-mh)/2,mw,mh)

   if(face){
    const cw=Math.round(w*.25)
    const ch=Math.round(cw*(
     (face.videoHeight||3)/(face.videoWidth||4)
    ))

    const x=a.position?.endsWith('l')?
     16:w-cw-16

    const y=a.position?.startsWith('t')?
     16:h-ch-16

    ctx.fillStyle='#26bbff'
    ctx.fillRect(x-2,y-2,cw+4,ch+4)
    ctx.drawImage(face,x,y,cw,ch)
   }

   studioFrame=requestAnimationFrame(draw)
  }

  draw()

  const output=canvas.captureStream(fps)

  const audioSources=studioSources.filter(
   src=>src.getAudioTracks().length
  )

  if(audioSources.length){
   studioAudio=new AudioContext()
   await studioAudio.resume()

   const destination=
    studioAudio.createMediaStreamDestination()

   for(const src of audioSources){
    studioAudio.createMediaStreamSource(src)
     .connect(destination)
   }

   destination.stream.getAudioTracks()
    .forEach(t=>output.addTrack(t))
  }

  screen.getVideoTracks()[0].onended=()=>{
   output.getTracks().forEach(t=>t.stop())
   if(stream===output){
    endStream().then(()=>go('author'))
     .catch(err=>notify(err.message))
   }else studioCleanup()
  }

  return output

 }catch(err){
  studioCleanup()
  throw err
 }
}

document.addEventListener('click',async ev=>{
 const b=ev.target.closest(
  '#studio-devices,#studio-preview'
 )

 if(!b)return

 ev.preventDefault()
 ev.stopImmediatePropagation()

 try{
  check(navigator.mediaDevices,
   'Нужен браузер с доступом к камере')

  if(b.id==='studio-devices'){
   const temp=await navigator.mediaDevices.getUserMedia({
    video:true,audio:true
   })

   temp.getTracks().forEach(t=>t.stop())

   const devices=
    await navigator.mediaDevices.enumerateDevices()

   for(const [id,kind] of [
    ['studio-cameras','videoinput'],
    ['studio-mics','audioinput']
   ]){
    const el=document.getElementById(id)
    if(!el)continue

    el.innerHTML='<option value="">По умолчанию</option>'

    for(const d of devices.filter(x=>x.kind===kind)){
     const option=document.createElement('option')
     option.value=d.deviceId
     option.textContent=d.label||kind
     el.append(option)
    }
   }

  }else{
   const a=Object.fromEntries(new FormData(b.form))

   if(a.mode==='external'){
    return notify('Предпросмотр внешнего эфира недоступен')
   }

   const src=await studioCapture(a)
   document.getElementById('camera').srcObject=src

   notify('Предпросмотр запущен')
  }

 }catch(err){
  notify(err.message)
 }
},true)

const readFile=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
async function broadcast(a){
 const local=a.mode!=='external',club=mine().id
 if(local){
  check(navigator.mediaDevices&&window.MediaRecorder,'Запись недоступна в этом клиенте. Выбери внешний сервис.')
  if(a.mode==='screen')check(navigator.mediaDevices.getDisplayMedia,'Показ экрана недоступен в этом клиенте')
  stream=await studioCapture(a)
  a.url=''
 }else check(a.url,'Добавь ссылку на сервис')
 try{
  await api({
   op:'start',
   club,
   title:a.title,eventId:a.eventId||'',
   mode:a.mode==='combined'?'screen':a.mode,
   url:a.url||''
  });render()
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
    const r=recording=new MediaRecorder(src,{videoBitsPerSecond:({360:600000,480:1000000,720:2000000,1080:3500000}[Number(a.quality)]||1000000),audioBitsPerSecond:64000})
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
 studioCleanup()
 if(recording?.state==='recording')recording.stop()
 s?.getTracks().forEach(t=>t.stop())
 await api({op:'stop',club:mine().id})
}
async function watch(club){
 const x=data.directory.find(x=>x.id===club)
 const current=watching=Symbol()
 clearTimeout(watchTimer);clearTimeout(stopTimer)
 const root=$('#player');root.innerHTML=''
 const paywall=()=>{if(current!==watching)return;watching=null;root.innerHTML=`<div class="card">Пробное время закончилось. Для продолжения нужна подписка на 30 дней · ${fee(x.price)}. ${testPaymentButton(x)}</div>`}
 const result=await request({op:'watch',club})
 if(current!==watching)return
 if(result.waiting){root.textContent='Автор подключает камеру. Нажми «Смотреть» через несколько секунд.';return}
 if(result.locked)return paywall()
 if(result.url){root.innerHTML=link(result.url,'Открыть внешний эфир');return}
 root.innerHTML=`<div class="card"><b>${e(x.live.title)}</b><video id="live" controls playsinline autoplay muted></video><small id="clock">Подключение…</small><small id="viewers"></small><button class="action" id="sound">Включить звук</button></div>`
 if(x.sub){const holder=document.createElement('div');root.append(holder);attachLiveChat(club,holder)}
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
   $('#viewers').textContent=(r.viewers||0)+' зрителей'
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
  if(a.op==='chat'){const r=await request(a);f.reset();updateThread(r);$('#thread').scrollTop=$('#thread').scrollHeight;return}
  if(a.op==='unlock'){
   ticket=(await request(a)).ticket;f.reset();clearTimeout(lockTimer)
   lockTimer=setTimeout(()=>{ticket='';panel=null;if(page==='staff')render()},900000)
   return await loadPanel()
  }
  if(a.op==='paySettings'){
   if(a.payMode==='live'&&!confirm('Включить реальный приём USDT на самостоятельном сайте и отключить новые бесплатные подписки?'))return
   await request({op:'paySettings',wallet:a.wallet,enabled:a.payMode==='live',trial:a.payMode==='trial'})
   return await loadPanel()
  }
  if(a.op==='trcVerify'){
   const d=await request(a);checkoutOrder=d.order;await api();render();notify('Платёж подтверждён');return
  }
  if(['supportOpen','supportReply','supportClose','supportReopen'].includes(a.op)){
   const d=await request(a)
   if(page==='staff'){staffThread=d;return await loadPanel()}
   helpState.selected=d;helpState.threads=(await request({op:'supportList'})).threads;render();notify('Сохранено');return
  }
  if(a.op==='suspend')a.enabled=a.enabled==='true'
  if(a.op==='start')return await broadcast(a)
  if(['settle','review'].includes(a.op))a.status=b.value
  if(a.op==='review')a.checks=tasks.map((_,i)=>!!a['task'+i])
  if(['settle','suspend','resumeApproved','grant','revoke'].includes(a.op)&&!confirm('Подтвердить действие?'))return
  if(['price','fee','amount'].some(k=>k in a))for(const k of ['price','fee','amount'])if(k in a)a[k]=Math.round(Number(a[k])*100)
  if(['clubRole','supportRoute'].includes(a.op)){await request(a);await api();if(page==='staff')await loadPanel();else render();notify('Сохранено');return}
  if(a.op==='register'||a.op==='consent'){a.terms=!!a.terms;a.ads=!!a.ads}
  await api(a);edit='';templatePost=null
  if(page==='staff')return await loadPanel()
  $('nav').hidden=false;render();notify(a.op==='post'&&!a.draft?'Опубликовано':'Сохранено')
 }catch(err){notify(err.message)}
 finally{b.disabled=false}
}
tg?.ready();tg?.expand()
api().then(()=>data.registration?register():render()).catch(err=>{if(window.CONTINENTAL_WEB&&err.message==='Войди на сайт через Telegram'){window.continentalWebLogin();return}app.textContent=err.message;$('nav').hidden=true})

document.addEventListener('click',async ev=>{
 const b=ev.target.closest('#continental-full-test')
 if(!b)return

 const out=document.getElementById('continental-test-result')
 b.disabled=true
 out.textContent='Проверка системы...'

 try{
  const result=await request({op:'fullTest'})
  const passed=result.results.filter(x=>x.ok).length

  out.textContent=
   'CONTINENTAL — ДИАГНОСТИКА\\n'+
   passed+' / '+result.results.length+' проверок пройдено\\n\\n'+
   result.results.map(x=>
    (x.ok?'✅ ':'❌ ')+x.name
   ).join('\\n')

 }catch(err){
  out.textContent='Ошибка: '+err.message
 }finally{
  b.disabled=false
 }
})


let adminChatId=''

const clubChatView=()=>`
 <div class="card">
  <b>${e(c.name)}</b>
  <small>Закрытый чат участников клуба</small>
 </div>
 <div id="club-pins"></div>
 <div class="stack thread" id="club-thread"></div>
 <form id="club-chat-form" class="row">
  <input name="body" maxlength="800"
   required autocomplete="off"
   placeholder="Написать сообщение">
  <button type="submit">Отправить</button>
 </form>
`


const continentalMessages=new Map()

function clubChatMessages(d,club){
 return d.messages.map(m=>{
  continentalMessages.set(club+':'+m.id,{
   ...m,moderator:d.moderator,club
  })

  return `<article class="card"
   data-chat-message="${m.id}"
   data-chat-room="${e(club)}">
   <div class="row">
    <small>${e(m.name)} · ${stamp(m.created)}
     ${m.meta?.edited?' · изменено':''}
    </small>
    <button type="button"
     data-chat-menu="${m.id}"
     data-room="${e(club)}"
     aria-label="Действия">⋮</button>
   </div>
   <p>${e(m.body)}</p>
   <div class="row">
    ${(m.reactions||[]).map(r=>
     `<button type="button"
      data-react="${e(r.emoji)}"
      data-mid="${m.id}"
      data-room="${e(club)}">
      ${e(r.emoji)} ${Number(r.count)}
     </button>`
    ).join('')}
   </div>
  </article>`
 }).join('')||'<small>Сообщений пока нет</small>'
}

function continentalChatMenu(room,mid){
 const m=continentalMessages.get(room+':'+mid)
 if(!m)return

 document.getElementById('continental-menu')?.remove()

 const mine=String(m.uid)===String(user.id)
 const dialog=document.createElement('dialog')
 dialog.id='continental-menu'
 dialog.className='card'

 dialog.style.cssText=
  'width:min(90%,380px);max-height:80vh;overflow:auto;'+
  'background:var(--bg,#090d13);color:inherit;'+
  'border:1px solid #334155;border-radius:14px;padding:16px'

 const action=(op,label)=>`
  <button type="button"
   data-menu-op="${op}">${label}</button>`

 dialog.innerHTML=`
  <div class="stack">
   <b>Действия с сообщением</b>
   <small>${e(m.name)}</small>
   <p>${e(m.body.slice(0,150))}</p>
   <div class="row">
    ${['👍','❤️','🔥','😂','😮','😢'].map(x=>
     action('reaction:'+x,x)
    ).join('')}
   </div>
   ${action('copy','Копировать')}
   ${mine?action('clubChatEdit','Редактировать'):''}
   ${mine||m.moderator?
    action('clubChatDelete','Удалить'):''}
   ${m.moderator?
    action('clubChatPin','Закрепить')+
    action('clubChatUnpin','Открепить')+
    action('clubChatMute','Ограничить участника')+
    action('clubChatUnmute','Снять ограничение'):''
   }
   ${action('close','Закрыть')}
  </div>`

 document.body.append(dialog)

 dialog.addEventListener('close',()=>dialog.remove())

 dialog.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-menu-op]')
  if(!b)return

  let op=b.dataset.menuOp

  try{
   if(op==='close')return dialog.close()

   if(op==='copy'){
    await navigator.clipboard.writeText(m.body)
    dialog.close()
    return
   }

   const payload={
    op,club:room,id:m.id,uid:m.uid
   }

   if(op.startsWith('reaction:')){
    payload.op='clubChatReact'
    payload.emoji=op.slice(9)
   }

   if(op==='clubChatEdit'){
    const body=prompt('Редактировать сообщение',m.body)
    if(body===null)return
    payload.body=body
   }

   if(op==='clubChatDelete'&&
      !confirm('Удалить сообщение?'))return

   if(op==='clubChatMute'){
    const value=prompt('Ограничить на сколько минут?','60')
    if(value===null)return
    payload.minutes=Number(value)
   }

   await request(payload)
   dialog.close()

   await loadClubChat(room,
    document.getElementById(
     page==='staff'?'admin-room':'club-thread'
    )
   )

  }catch(err){
   notify(err.message)
  }
 })

 dialog.showModal()
}

document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button')
 if(!b)return

 if(b.dataset.chatMenu){
  continentalChatMenu(
   b.dataset.room,b.dataset.chatMenu
  )
 }

 if(b.dataset.react){
  try{
   await request({
    op:'clubChatReact',
    club:b.dataset.room,
    id:b.dataset.mid,
    emoji:b.dataset.react
   })

   await loadClubChat(
    b.dataset.room,
    document.getElementById(
     page==='staff'?'admin-room':'club-thread'
    )
   )
  }catch(err){
   notify(err.message)
  }
 }
})

async function loadClubChat(room,target){
 const d=await request({
  op:'clubChatLoad',club:room
 })

 if(!target||!target.isConnected)return

 if(target.id==='club-thread'&&
    (page!=='clubchat'||c.id!==room))return

 if(target.id==='admin-room'&&
    (page!=='staff'||adminChatId!==room))return

 const bottom=target.scrollHeight-
  target.scrollTop-target.clientHeight<60

 target.innerHTML=clubChatMessages(d,room)

 if(bottom)target.scrollTop=target.scrollHeight

 const pins=document.getElementById('club-pins')

 if(pins&&page==='clubchat'){
  pins.innerHTML=(d.pins||[]).map(m=>
   `<div class="card">
    <small>ЗАКРЕПЛЕНО</small>
    <p>${e(m.body)}</p>
   </div>`
  ).join('')
 }
}

function refreshClubChat(){
 clearInterval(chatTimer)

 const room=c.id

 const refresh=()=>loadClubChat(
  room,document.getElementById('club-thread')
 ).catch(err=>{
  clearInterval(chatTimer)
  notify(err.message)
 })

 refresh()
 chatTimer=setInterval(refresh,4000)
}

document.addEventListener('submit',async ev=>{
 if(ev.target.id!=='club-chat-form')return

 ev.preventDefault()
 ev.stopImmediatePropagation()

 const form=ev.target
 const room=c.id
 const body=form.elements.body.value

 try{
  await request({
   op:'clubChatSend',club:room,body
  })

  form.reset()

  await loadClubChat(
   room,document.getElementById('club-thread')
  )
 }catch(err){
  notify(err.message)
 }
},true)

document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button')
 if(!b)return

 try{
  if(b.id==='admin-chat-list'){
   const d=await request({op:'adminChatList'})

   document.getElementById('admin-chat-content')
    .innerHTML=d.clubs.map(x=>`
     <button type="button"
      data-admin-room="${e(x.id)}">
      ${e(x.name)}
     </button>
    `).join('')+
    '<div id="admin-room"></div>'
  }

  if(b.dataset.adminRoom){
   adminChatId=b.dataset.adminRoom

   await loadClubChat(
    adminChatId,
    document.getElementById('admin-room')
   )
  }

  if(b.dataset.clubAction){
   const op=b.dataset.clubAction
   const room=b.dataset.room

   const action={
    op,club:room,
    id:b.dataset.mid,
    uid:b.dataset.uid
   }

   if(op==='clubChatDelete'&&
      !confirm('Удалить сообщение?'))return

   if(op==='clubChatMute'){
    const value=prompt(
     'Ограничить на сколько минут?','60'
    )

    if(value===null)return
    action.minutes=Number(value)
   }

   await request(action)

   await loadClubChat(
    room,
    document.getElementById(
     page==='staff'?'admin-room':'club-thread'
    )
   )
  }
 }catch(err){
  notify(err.message)
 }
})


let channelPostType='market'

function channelSettings(){
 const x=mine()

 if(!x)return empty('Канал не найден')

 return `<form id="channel-settings-form" class="card">
  <h2>Настройки канала</h2>

  <label>Название канала
   <input name="name" required maxlength="48"
    value="${e(x.name)}">
  </label>

  <label>Описание канала
   <textarea name="about" required
    maxlength="2000" rows="5">${e(x.about)}</textarea>
  </label>

  <label>Telegram для поддержки
   <input name="support"
    value="${e(x.support||'')}">
  </label>

  <label>Стоимость подписки
   <input name="price" type="number"
    min="0.01" step="0.01"
    value="${Number(x.price)/100}" required>
  </label>

  <label>Реакции подписчиков
   <select name="reactions">
    <option value="1" ${x.reactions!==false?'selected':''}>Разрешить</option>
    <option value="0" ${x.reactions===false?'selected':''}>Отключить</option>
   </select>
  </label>

  <label>Логотип (PNG, JPEG, WebP, до 250 КБ)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp"></label><label><input type="checkbox" name="clearLogo"> Удалить логотип</label><label>Реферальная ссылка BingX (необязательно)<input name="bing" type="url" value="${e(x.bing)}"></label><label>Пять шагов для начала, каждый с новой строки<textarea name="steps" rows="6">${e((x.steps||steps).join('\n'))}</textarea></label><label>Правила клуба, каждое с новой строки<textarea name="rules" rows="6">${e((x.rules||rules).join('\n'))}</textarea></label><small>Публикации может создавать владелец и назначенный редактор.</small>

  <button type="submit" class="action primary">
   Сохранить настройки
  </button>
 </form>
 <div class="card">
  <h3>Управление публикациями</h3>
  
 ${nav('createpost/'+x.id,'＋ Добавить публикацию','action primary')}${nav('manage/'+x.id,'Редактор публикаций')}
  ${nav('club/'+x.id,'Открыть канал')}
 </div><h2>Участники · ${(x.participants||[]).length}</h2>${(x.participants||[]).map(p=>`<div class="card"><b>${e(p.name)}</b><small>ID ${e(p.id)} · ${p.until>Date.now()?'до '+stamp(p.until):'доступ истёк'}</small><form data-op="clubRole" data-club="${e(x.id)}" data-uid="${e(p.id)}"><select name="role"><option value="none">Участник</option><option value="editor" ${p.role==='editor'?'selected':''}>Редактор</option><option value="moderator" ${p.role==='moderator'?'selected':''}>Модератор</option></select>${btn('Сохранить роль')}</form></div>`).join('')||''}`
}

function channelVoteButtons(p){
 return `<div class="row"
  data-channel-votes="${e(p.id)}"
  data-vote-club="${e(c.id)}">

  <button type="button" class="action"
   data-channel-vote="1"
   data-post="${e(p.id)}"
   data-club="${e(c.id)}">
   👍 0
  </button>

  <button type="button" class="action"
   data-channel-vote="-1"
   data-post="${e(p.id)}"
   data-club="${e(c.id)}">
   👎 0
  </button>
 </div>`
}

function paintChannelVote(el,r){
 const up=el.querySelector('[data-channel-vote="1"]')
 const down=el.querySelector('[data-channel-vote="-1"]')

 up.textContent='👍 '+r.likes
 down.textContent='👎 '+r.dislikes

 up.classList.toggle('primary',r.vote===1)
 down.classList.toggle('primary',r.vote===-1)

 up.setAttribute('aria-pressed',String(r.vote===1))
 down.setAttribute('aria-pressed',String(r.vote===-1))
}

async function refreshChannelVotes(cid){
 const d=await request({
  op:'channelStats',club:cid
 })

 document.querySelectorAll('[data-channel-votes]')
 .forEach(el=>{
  if(el.dataset.voteClub!==cid)return

  el.hidden=!d.enabled

  const r=d.posts.find(
   x=>x.id===el.dataset.channelVotes
  )

  if(r)paintChannelVote(el,r)
 })
}

document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-channel-vote]')

 if(!b)return

 b.disabled=true

 try{
  const r=await request({
   op:'channelVote',
   club:b.dataset.club,
   post:b.dataset.post,
   vote:Number(b.dataset.channelVote)
  })

  const el=b.closest('[data-channel-votes]')
  if(el)paintChannelVote(el,r)

 }catch(err){
  notify(err.message)
 }finally{
  b.disabled=false
 }
})

document.addEventListener('submit',async ev=>{
 const f=ev.target

 if(f.id!=='channel-settings-form')return

 ev.preventDefault()
 ev.stopImmediatePropagation()

 const x=mine()
 const d=Object.fromEntries(new FormData(f))

 try{
  check(!d.logo?.size||d.logo.size<=250*1024,'Логотип до 250 КБ')
  await request({
   op:'channelSettings',
   club:x.id,
   name:d.name,
   about:d.about,
   support:d.support,
   price:Math.round(Number(d.price)*100),
   reactions:d.reactions,steps:d.steps,rules:d.rules,bing:d.bing,clearLogo:!!d.clearLogo,logo:d.logo?.size?await readFile(d.logo):''
  })

  await api()
  render()
  notify('Настройки канала сохранены')

 }catch(err){
  notify(err.message)
 }
},true)



function directExtraFeed(){
 if(!c)return ''

 const type={
  rules:'rules',
  steps:'steps',
  support:'support',
  schedule:'events'
 }[page]

 if(!type)return ''

 return c.posts
  .filter(p=>p.type===type&&!p.draft&&(!p.publishAt||p.publishAt<=Date.now()))
  .map(card).join('')
}

document.addEventListener('change',ev=>{
 const input=ev.target
 if(input.name!=='upload'||input.form?.id!=='direct-channel-form')return
 const box=$('#direct-media-preview'),file=input.files[0]
 releasePreview()
 box.textContent=''
 if(!file)return
 if(file.size>30*1024*1024){input.value='';box.textContent='Файл больше 30 МБ';return}
 box.textContent=file.name
 const tag={image:'img',video:'video',audio:'audio'}[file.type.split('/')[0]]
 if(tag){
  const item=document.createElement(tag)
  item.controls=true
  item.style.maxWidth='100%'
  item.src=previewObject=URL.createObjectURL(file)
  box.append(item)
 }
})
function releasePreview(){
 if(previewObject)URL.revokeObjectURL(previewObject)
 previewObject=''
}
document.addEventListener('submit',async ev=>{
 const f=ev.target
 if(f.id!=='direct-channel-form')return
 ev.preventDefault()
 ev.stopImmediatePropagation()
 if(savingPost)return
 const status=f.querySelector('#direct-post-status'),buttons=f.querySelectorAll('button')
 savingPost=true
 buttons.forEach(b=>b.disabled=true)
 try{
  const d=Object.fromEntries(new FormData(f))
  const {type,upload:file}=d,id=f.dataset.post
  check(c&&canEdit(c)&&c.id===f.dataset.club)
  const previous=c.posts.find(x=>x.id===id)
  check(!id||previous,'Материал уже удалён')
  const body=d.body.trim(),url=d.url.trim(),title=d.title.trim()
  if(url)check(new URL(url).protocol==='https:','Нужна HTTPS-ссылка')
  const a={op:'post',id,type,club:c.id,eventId:type==='record'?d.eventId:'',title:title||body.slice(0,80)||file?.name||c.posts.find(p=>p.id===d.eventId)?.title||sections[type],body,url,time:'',draft:ev.submitter?.value==='draft',publishAt:d.publishAt?new Date(d.publishAt).toISOString():''}
  if(type==='trade'){
   for(const key of ['symbol','side','entry','stop','target'])a[key]=d[key].trim().toUpperCase()
  }
  check(title||body||url||file?.size||previous?.file||a.symbol,'Добавь текст, ссылку, сигнал или файл')
  if(type==='events'){
   check(+new Date(d.time)>Date.now(),'Выбери будущее время')
   a.time=new Date(d.time).toISOString()
  }
  if(file?.size){
   check(file.size<=30*1024*1024,'Размер файла до 30 МБ')
   status.textContent='Загрузка файла…'
   a.file={name:file.name,type:file.type,url:await readFile(file)}
  }
  status.textContent='Сохранение…'
  await api(a)
  edit=''
  channelPostType=type
  page=a.draft?'edit':typePage(type)
  week=0
  selected=''
  render()
  scrollTo(0,0)
  notify(a.draft?'Черновик сохранён':a.publishAt?'Запланировано':'Опубликовано')
 }catch(err){status.textContent=err.message;notify(err.message)}
 finally{savingPost=false;buttons.forEach(b=>b.disabled=false)}
},true)
function testPaymentButton(x){
 if(data.paymentReady&&data.webMode)return nav('buy/'+e(x.id),'Купить на 30 дней · '+fee(x.price),'action primary')
 if(data.testAccess===false)return empty('Для доступа нужна действующая подписка')
 return `<details class="stack"><summary class="action primary">Тестовая подписка · 30 дней</summary><p>${e(x.name)} · Бесплатно, без списаний и автопродления.</p><button type="button" class="action primary" data-test-subscription="${e(x.id)}">Активировать на 30 дней</button></details>`
}
let activating=false
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-test-subscription]')
 if(!b)return
 ev.preventDefault()
 ev.stopImmediatePropagation()
 if(activating)return
 const cid=b.dataset.testSubscription
 activating=b.disabled=true
 b.textContent='Проверяем доступ…'
 try{
  await request({op:'continentalTestAccess',club:cid})
  await api()
  const x=clubs.find(i=>i.id===cid)
  check(x&&active(x),'Доступ ещё не подтверждён. Обнови список клубов.')
  await go('club/'+cid)
  notify('Доступ открыт до '+stamp(x.members[user.id]))
 }catch(err){notify(err.message);b.textContent='Повторить'}
 finally{activating=b.disabled=false}
},true)

function attachLiveChat(room,target){
 target.innerHTML='<h3>Чат эфира</h3><div class="thread" data-live-thread></div><form class="row" data-live-chat><input name="body" maxlength="800" placeholder="Задать вопрос" required><button>Отправить</button></form>'
 const thread=target.querySelector('[data-live-thread]'),form=target.querySelector('form')
 clearInterval(chatTimer)
 const tick=async()=>{if(!target.isConnected)return;try{const d=await request({op:'clubChatLoad',club:room});thread.innerHTML=d.messages.map(m=>`<p><small>${e(m.name)}</small> ${e(m.body)}</p>`).join('');thread.scrollTop=thread.scrollHeight}catch(err){thread.textContent=err.message}}
 form.onsubmit=async ev=>{ev.preventDefault();ev.stopPropagation();try{await request({op:'clubChatSend',club:room,body:form.elements.body.value});form.reset();await tick()}catch(err){notify(err.message)}}
 tick();chatTimer=setInterval(tick,4000)
}

function trackLesson(video,room){
 let previous=-1
 const post=video.dataset.lesson,stored=(data.positions||[]).find(p=>p.club===room&&p.post===post)?.seconds||0
 video.addEventListener('loadedmetadata',()=>{if(stored>0&&stored<video.duration)video.currentTime=stored},{once:true})
 const save=()=>{const seconds=Math.floor(video.currentTime);if(seconds===previous||!Number.isFinite(seconds))return;previous=seconds;request({op:'lessonPosition',club:room,post,seconds}).catch(()=>{})}
 video.addEventListener('timeupdate',()=>{if(Math.abs(video.currentTime-previous)>=10)save()})
 video.addEventListener('pause',save)
 video.addEventListener('ended',save)
}
