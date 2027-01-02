// CONTINENTAL CONTROL 9
const routes9={clubs:'Мои клубы',discover:'Лента',streams:'Стримы',profile:'Профиль',author:'Кабинет автора',academy:'Обучение',subscriptions:'Мои подписки',help:'Поддержка',settings:'Настройки',notes:'Уведомления',wallet:'Баланс',social:'Моя публичная страница',create:'Создать публикацию',history:'История',chat:'Чат авторов'}
const zones9={home:'Главная',quick:'Профиль · плитки',profile:'Профиль · список',nav:'Нижнее меню'}
const defaults9=()=>({accent:'#13bbff',button:'#112438',bg:'#060d14',font:15,height:50,radius:13,align:'center',avatar:108,columns:2,motion:'fade',order:'bottom',buttons:Object.entries({nav:['clubs','discover','streams','profile'],home:['author','chat','subscriptions'],quick:['author','subscriptions'],profile:['academy','notes','help','settings','social','create']}).flatMap(([zone,all])=>all.map(to=>({zone,to,title:routes9[to],size:0,color:''})))})
const tag9=(key,title)=>'<button type="button" data-nine="'+key+'">'+e(title)+'</button>'
const input9=(name,title,val,type='text',attr='')=>'<label>'+e(title)+'<input name="'+name+'" type="'+type+'" value="'+e(val)+'" '+attr+'></label>'
const select9=(name,items,val)=>'<select name="'+name+'">'+Object.entries(items).map(([k,v])=>'<option value="'+e(k)+'" '+(k===val?'selected':'')+'>'+e(v)+'</option>').join('')+'</select>'
const area9=(key,title,value)=>'<label>'+e(title)+'<textarea rows="4" name="'+key+'">'+e(value||'')+'</textarea></label>'
function theme9(ui){
 const x={...defaults9(),...ui},root=document.documentElement
 for(const k of ['accent','bg','button','radius','font','height','avatar','columns','align'])root.style.setProperty('--ct-'+k,x[k]+(['font','radius','avatar','height'].includes(k)?'px':''))
 root.dataset.motion9=x.motion;root.dataset.align9=x.align
 const panel=app.querySelector('.sky8:not(.intro8)')
 const draw=zone=>x.buttons.filter(b=>b.zone===zone&&(b.to!=='chat'||ctCanAuthorChat())).map(b=>{
  const to=b.to
  const act={settings:'data-ct-settings',subscriptions:'data-ct-subscriptions',notes:'data-open5="notes"',wallet:'data-ob="wallet"',history:'data-ob="ledger"',social:'data-ct-social-own',create:'data-ct-social-create'}[to]||'data-go="'+to+'"'
  const svg=icon(({author:'learning',academy:'learning',subscriptions:'clubs',settings:'gear8',discover:'info',streams:'events',help:'support',social:'profile'})[to]|| (paths[to]?to:'info'))
  return '<button type="button" '+act+' class="cfg9 '+(zone==='nav'&&to===page?'on':'')+'" style="'+(b.color?'--own:'+b.color+';':'')+(b.size?'--tall:'+b.size+'px':'')+'">'+(zone==='home'?'':svg)+'<span>'+e(b.title)+(to==='notes'?' · '+Number(user.unread5||0):'')+'</span></button>'
 }).join('')
 if(panel){
  const quick=panel.querySelector('.quick8'),more=panel.querySelector('.more8'),tools=panel.querySelector('.tools8')
  if(quick)quick.innerHTML=draw('quick')
  if(more){
   const keep=[...more.querySelectorAll('[data-go="staff"],[data-go^="club/"],[data-ct-copy-id]')]
   more.innerHTML=draw('profile');more.prepend(...keep.filter(b=>b.dataset.go==='staff'));more.append(...keep.filter(b=>b.dataset.go!=='staff'))
  }
  if(tools){tools.innerHTML=draw('home');if(x.order==='top')panel.querySelector('.find8').before(tools);else panel.append(tools)}
 }
 const bar=document.querySelector('body>nav')
 if(bar&&user){
  bar.innerHTML=draw('nav')
  bar.style.setProperty('grid-template-columns','repeat('+bar.children.length+',minmax(0,1fr))','important')
 }
}
function staff9(){
 if(page==='author'&&data.orbit.owned.length)app.querySelector('.om')?.insertAdjacentHTML('afterbegin','<div class="controls9">'+tag9('write','Задания от Academy')+'</div>')
 if(page!=='staff'||!ticket||!panel||!['admin','moderator'].includes(panel.access))return
 const target=app.querySelector('.sadmin')||app.querySelector('.stack')
 target?.insertAdjacentHTML('afterbegin','<section class="controls9">'+(panel.creator9?'<b>Создатель · @kimer7</b>'+tag9('config','Настройки программы'):panel.primary9?'<small>Для первой привязки войдите через Telegram с аккаунта @kimer7.</small>':'')+tag9('edit','Academy · уроки и тесты')+tag9('inbox','Вопросы от авторов')+tag9('pending','Проверить задания')+'</section>')
}
function school9(){
 const s=data.orbit.school,study=data.study9||{days:{},total:0}
 if(!s.week||!s.active)return orbitSchoolView()+'<p>Баллы за обучение · '+study.total+'</p>'
 return '<section class="school9"><h2>Academy · неделя '+s.week+'</h2><b>Баллы · '+study.total+'</b><p>Доступ до '+stamp(s.until)+'</p>'+
 Array.from({length:7},(_,i)=>{
  const lessons=study.days[i+1],l=s.lessons[i],v=s.answers[s.week+'-'+i]
  if(!l)return '<div class="card">День '+(i+1)+' · '+stamp(s.until-(7-i)*86400000)+'</div>'
  if(!lessons)return '<details class="card"><summary>День '+(i+1)+' · '+e(l[0])+'</summary><p>'+e(l[1])+'</p><b>'+e(l[2])+'</b><textarea maxlength="4000">'+e(v||'')+'</textarea>'+orbitButton('answer','Сохранить результат',i,'blue')+'</details>'
  return '<h3>День '+(i+1)+' · '+lessons.filter(x=>x.status==='done').length+' / '+lessons.length+'</h3>'+lessons.map((x,j)=>`<details class="card" data-lesson9="${x.id}"><summary>${x.status==='done'?'✓ ':''}${j+1}. ${e(x.title)} · ${x.points} б.</summary>
  <video playsinline controls preload="none" src="${e(x.video)}"></video>
  <small role="status">${x.watched?'Просмотрено':'Досмотрите видео, чтобы открыть тест'}</small><p>${e(x.body)}</p>
  ${x.quiz.length?'<b>Тест · '+x.testPts+' б.</b>'+x.quiz.map((q,k)=>'<fieldset><legend>'+e(q.text)+'</legend>'+q.options.map((v,n)=>'<label><input type="radio" name="'+x.id+k+'" value="'+n+'">'+e(v)+'</label>').join('')+'</fieldset>').join('')+tag9('quiz','Проверить ответы'):''}
  ${x.passed?'<b>✓ Тест сдан</b>':''}
  ${x.task?'<h3>Практика · '+x.taskPts+' б.</h3><p>'+e(x.task)+'</p>'+(['ready','redo'].includes(x.status)?area9('answer','Ваш ответ',x.answer)+tag9('task','Отправить на проверку'):'<p>'+e(x.answer)+'</p><b>'+(x.status==='done'?'Принято':'На проверке')+'</b>')+'<p>'+e(x.feedback)+'</p>':''}
  <small role="alert"></small></details>`).join('')
 }).join('')+'</section>'
}
async function refresh9(id){
 await api()
 if(page!=='academy')return
 render()
 const box=app.querySelector('[data-lesson9="'+id+'"]')
 if(box){box.open=true;box.scrollIntoView({block:'nearest'})}
}
function watch9(){
 for(const box of app.querySelectorAll('[data-lesson9]')){
  const v=box.querySelector('video'),id=box.dataset.lesson9,note=box.querySelector('[role=status]')
  const x=Object.values(data.study9.days).flat().find(t=>t.id===id)
  v.onerror=()=>note.textContent='Видео не загружается. Сообщите в поддержку.'
  if(x.watched)continue
  let last=0,started=false,busy=false
  async function ping(ended=false){
   if(busy)return
   busy=true
   try{
    const r=await request({op:'nineWatch',id,pos:started?v.currentTime:0,ended})
    if(!box.isConnected)return
    if(r.done){note.textContent='Видео просмотрено';await refresh9(id);return}
    if(!started&&r.pos>0)v.currentTime=Math.min(r.pos,Math.max(0,v.duration-1))
    started=true;last=r.pos
    note.textContent=ended?'Проверьте длительность видео с редактором':'Просмотрено · '+Math.floor(last)+' с'
   }catch(err){v.pause();v.currentTime=last;note.textContent=err.message}
   finally{busy=false;if(!ended&&v.ended&&box.isConnected)ping(true)}
  }
  v.onplaying=()=>ping()
  v.ontimeupdate=()=>{if(!v.ended&&!v.paused&&v.currentTime-last>=5)ping()}
  v.onended=()=>ping(true)
 }
}
function mount9(){theme9(data?.config9?.ui);staff9();watch9()}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('#app [data-nine]')
 if(!b||b.disabled)return
 const key=b.dataset.nine,box=b.closest('[data-lesson9]')
 b.disabled=true
 try{
  if(!box)return await desk9(key)
  const id=box.dataset.lesson9
  if(key==='quiz'){
   const answers=[...box.querySelectorAll('fieldset')].map(f=>Number(f.querySelector(':checked')?.value))
   if(!answers.every(Number.isInteger))throw Error('Ответьте на все вопросы')
   const r=await request({op:'nineQuiz',id,answers})
   if(!r.passed)throw Error('Верно '+r.correct+' из '+answers.length+'. Попробуйте ещё раз.')
  }else await request({op:'nineTask',id,answer:box.querySelector('textarea').value})
  await refresh9(id)
 }catch(err){if(box)box.querySelector('[role=alert]').textContent=err.message;else notify(err.message)}
 finally{b.disabled=false}
})
async function desk9(key){
 const {d,body,err}=ctMultiDialog(({inbox:'Вопросы от авторов',write:'Задания от Academy',edit:'Уроки и тесты',pending:'Проверка заданий',config:'Настройки программы'})[key])
 d.classList.add('desk9')
 const show=html=>{body.innerHTML=html;d.scrollTop=0}
 let locked=false
 const act=async f=>{
  if(locked)return
  locked=true;err.textContent=''
  try{await f()}catch(ex){err.textContent=ex.message;err.scrollIntoView({block:'nearest'})}finally{locked=false}
 }
 const get=(el,name)=>el.querySelector('[name="'+name+'"]').value
 const num=(name,title,v,lo,hi)=>input9(name,title,v,'number','min="'+lo+'" max="'+hi+'"')
 const put=(parent,html)=>parent.insertAdjacentHTML('beforeend',html)
 const move=(el,k)=>{if(k==='remove')el.remove();else if(k==='up'&&el.previousElementSibling)el.previousElementSibling.before(el);else if(k==='down'&&el.nextElementSibling)el.nextElementSibling.after(el)}
 const actions=tag9('up','↑')+tag9('down','↓')+tag9('remove','Удалить')
 if(key==='write'||key==='inbox'){
  const writer=key==='write'
  const reload=async()=>{
   const {rows}=await request({op:writer?'nineAssignments':'nineInbox'})
   show((writer?'':'<details><summary>Назначить вопрос автору</summary>'+input9('uid','Telegram ID автора','')+input9('topic','Тема вопроса','')+num('week','Неделя',1,1,999)+num('day','День',1,1,7)+num('n','Количество вариантов',4,2,12)+tag9('assign','Отправить автору')+'</details>')+(rows.map((r,i)=>{
    const q=r.body?JSON.parse(r.body):null
    return '<article data-row="'+i+'"><small>Неделя '+r.week+' · день '+r.day+(writer?'':' · ID '+e(r.uid))+'</small><b>'+e(r.topic)+'</b>'+
     (q?'<p>'+e(q.text)+'</p>'+q.options.map((v,j)=>'<p>'+(q.right===j?'✓ ':'')+e(v)+'</p>').join('')+'<small>'+(writer?'Отправлено редактору':'Доступно для импорта в редакторе уроков')+'</small>':writer?input9('text','Вопрос','')+Array.from({length:r.n},(_,j)=>input9('option','Вариант '+(j+1),'')).join('')+num('right','Номер верного варианта',1,1,r.n)+tag9('write','Отправить редактору'):'Ожидается ответ')+
     (writer?'':tag9('close','Закрыть задание'))+'</article>'
   }).join('')||'<p>Нет открытых заданий</p>'))
   body.onclick=ev=>{
    const b=ev.target.closest('[data-nine]');if(!b)return
    act(async()=>{
     const a=b.closest('article')
     if(!a)await request({op:'nineAssign',uid:get(body,'uid'),week:+get(body,'week'),day:+get(body,'day'),n:+get(body,'n'),topic:get(body,'topic')})
     else if(writer)await request({op:'nineWrite',id:rows[a.dataset.row].id,text:get(a,'text'),right:+get(a,'right')-1,options:[...a.querySelectorAll('[name=option]')].map(v=>v.value)})
     else await request({op:'nineClose',id:rows[a.dataset.row].id})
     await reload()
    })
   }
  }
  return act(reload)
 }
 if(key==='pending'){
  const reload=async()=>{
   const {rows}=await request({op:'ninePending'})
   show(rows.map((r,i)=>'<article data-row="'+i+'"><h3>'+e(r.title)+'</h3><b>'+e(r.name)+' · ID '+e(r.uid)+'</b><p>'+e(r.task)+'</p><p>'+e(r.answer)+'</p>'+area9('feedback','Комментарий','')+tag9('ok','Принять · +'+r.points)+tag9('redo','На доработку')+'</article>').join('')||'<p>Нет работ на проверке</p>')
   body.onclick=ev=>{const b=ev.target.closest('[data-nine]');if(b)act(async()=>{
    const a=b.closest('article'),r=rows[a.dataset.row]
    await request({op:'nineReview',uid:r.uid,id:r.lesson,changed:r.changed,ok:b.dataset.nine==='ok',feedback:get(a,'feedback')})
    await reload()
   })}
  }
  return act(reload)
 }
 if(key==='config'){
  let cfg
  const types={card:'Карты',bank:'Банк',wallet:'Кошелёк',crypto:'Криптовалюта',other:'Другое'}
  function row(b={zone:'profile',to:'academy',title:'Academy',size:0}){
   return '<details class="move9" '+(!b.color&&b.title==='Academy'?'open':'')+'><summary>'+e(zones9[b.zone])+' · '+e(b.title)+'</summary>Расположение'+select9('zone',zones9,b.zone)+input9('title','Название',b.title)+'Переход'+select9('to',routes9,b.to)+num('size','Высота в px · 0 по теме',b.size,0,80)+input9('color','Фон кнопки',b.color||'#112438','color')+'<label><input type="checkbox" name="custom" '+(b.color?'checked':'')+'> Свой цвет</label>'+actions+'</details>'
  }
  function method(m={name:'',code:'',type:'card'}){
   return '<article class="move9">'+input9('name','Название',m.name)+select9('type',types,m.type)+input9('code','Код провайдера, например STRIPE',m.code)+'<small>'+e(m.code?'CT_PAY_'+m.code+'_KEY · '+(m.present?'ключ задан':'ключ не задан'):'Используйте латинские буквы')+'</small>'+(m.present!==undefined?'<div data-code="'+e(m.code)+'">'+input9('secret','Новый API-ключ','','password','autocomplete="new-password"')+tag9('key','Сохранить ключ')+(m.stored?tag9('forget','Удалить ключ'):'')+'</div>':'')+tag9('remove','Удалить')+'</article>'
  }
  function draw(x,methods){
   show('<details open><summary>Стиль приложения</summary>'+input9('accent','Акцент и полосы',x.accent,'color')+input9('bg','Фон',x.bg,'color')+input9('button','Кнопки',x.button,'color')+num('height','Высота кнопки',x.height,44,80)+num('font','Размер текста',x.font,12,20)+num('radius','Скругление',x.radius,0,30)+'Анимация переходов'+select9('motion',{fade:'Проявление',slide:'Сдвиг',none:'Без анимации'},x.motion)+'Кнопки на главной'+select9('order',{top:'Над клубами',bottom:'Под клубами'},x.order)+'</details>'+
    '<details><summary>Профиль</summary>'+num('avatar','Диаметр аватара',x.avatar,64,150)+select9('align',{left:'Слева',center:'По центру',right:'Справа'},x.align)+num('columns','Плиток в ряду',x.columns,1,3)+'</details>'+
    '<details><summary>Кнопки и переходы</summary><small>Порядок внутри раздела задают стрелки. Внизу оставьте «Мои клубы» и «Профиль». Административные кнопки защищены.</small><div id="buttons9">'+x.buttons.map(row).join('')+'</div>'+tag9('add','Добавить кнопку')+'</details>'+
    '<details><summary>Способы оплаты</summary><p>Действует ручная проверка USDT TRC20.</p>'+tag9('wallet','Настроить адрес TRC20')+'<p>Подготовка интеграций. Сохраните код и название, затем откройте настройки и добавьте API-ключ. Ключ из панели имеет приоритет над CT_PAY_КОД_KEY. Сохранение ключа отдельное. Для приёма платежей требуется отдельный обработчик провайдера.</p><div id="methods9">'+methods.map(method).join('')+'</div>'+tag9('provider','Добавить провайдера')+'</details>'+
    '<div class="demo9">Пример кнопки</div>'+tag9('reset','Вернуть стиль и кнопки по умолчанию')+tag9('save','Сохранить для всех'))
   body.oninput=()=>{const z=body.querySelector('.demo9');z.style.background=get(body,'button');z.style.borderColor=get(body,'accent');for(const [n,k] of [['font','fontSize'],['height','minHeight'],['radius','borderRadius']])z.style[k]=+get(body,n)+'px'}
   body.oninput()
  }
  await act(async()=>{cfg=await request({op:'nineConfig'});draw({...defaults9(),...cfg.ui},cfg.methods)})
  body.onclick=ev=>{
   const b=ev.target.closest('[data-nine]');if(!b)return
   const k=b.dataset.nine
   if(k==='key'||k==='forget')return act(async()=>{
    const parent=b.closest('[data-code]'),input=parent.querySelector('[name=secret]'),code=parent.dataset.code
    if(get(parent.closest('article'),'code')!==code)throw Error('Сначала сохраните изменения способа оплаты')
    if(k==='forget'&&!confirm('Удалить ключ '+code+' из панели?'))return
    try{
     cfg=await request({op:'nineKey',code,rev:cfg.rev,remove:k==='forget',secret:k==='key'?input.value:undefined})
     const m=cfg.methods.find(v=>v.code===code)
     parent.closest('article').outerHTML=method(m)
     notify('Ключ обновлён')
    }finally{input.value=''}
   })
   if(k==='wallet')return act(editDeposit5)
   if(k==='reset')return draw(defaults9(),cfg.methods)
   if(k==='add')return put(body.querySelector('#buttons9'),row())
   if(k==='provider')return put(body.querySelector('#methods9'),method())
   if(k!=='save')return move(b.closest('.move9'),k)
   act(async()=>{
    if([...body.querySelectorAll('[name=secret]')].some(n=>n.value))throw Error('Сначала сохраните введённый ключ отдельной кнопкой')
    const ui=defaults9()
    for(const n of Object.keys(ui))if(n!=='buttons')ui[n]=typeof ui[n]==='number'?+get(body,n):get(body,n)
    ui.buttons=[...body.querySelectorAll('#buttons9 .move9')].map(el=>({zone:get(el,'zone'),to:get(el,'to'),title:get(el,'title'),size:+get(el,'size'),color:el.querySelector('[name=custom]').checked?get(el,'color'):''}))
    const methods=[...body.querySelectorAll('#methods9 article')].map(el=>({name:get(el,'name'),code:get(el,'code').trim().toUpperCase(),type:get(el,'type')}))
    cfg=await request({op:'nineSave',ui,methods,rev:cfg.rev})
    data.config9={rev:cfg.rev,ui:cfg.ui};theme9(cfg.ui);d.close();notify('Настройки сохранены')
   })
  }
  return
 }
 let week=1,day=1,rev,inbox=[]
 const option=(v='',right=false)=>'<div class="move9 opt9"><label><input type="radio" '+(right?'checked':'')+'> Верный</label>'+input9('option','Ответ',v)+tag9('remove','Убрать ответ')+'</div>'
 const question=(q={text:'',options:['',''],right:0})=>'<fieldset class="move9 question9"><legend>Вопрос</legend>'+input9('text','Формулировка',q.text)+'<div class="options9">'+q.options.map((v,i)=>option(v,i===q.right)).join('')+'</div>'+tag9('option','Добавить ответ')+tag9('remove','Убрать вопрос')+'</fieldset>'
 const item=(t={})=>'<details class="move9 lesson9" '+(!t.id?'open':'')+' data-id="'+e(t.id||'')+'"><summary>'+e(t.title||'Новый урок')+'</summary>'+input9('title','Название урока',t.title||'')+input9('video','Прямая HTTPS-ссылка на видео',t.video||'','url')+tag9('preview','Проверить видео и длительность')+'<video controls playsinline></video>'+num('seconds','Длительность, секунд',t.seconds||0,1,21600)+area9('body','Текст после видео',t.body)+num('testPts','Баллы за тест',t.testPts??10,0,1000)+'<div class="quiz9">'+(t.quiz||[undefined]).map(question).join('')+'</div>'+tag9('question','Добавить вопрос')+(inbox.length?select9('import',Object.fromEntries(inbox.map(r=>[r.id,r.topic])),inbox[0].id)+tag9('import','Вставить вопрос автора'):'')+area9('task','Практическое задание · необязательно',t.task)+num('taskPts','Баллы за практику',t.taskPts??10,0,1000)+actions+'</details>'
 async function load(){
  const r=await request({op:'nineDay',week,day});rev=r.rev
  inbox=(await request({op:'nineInbox'})).rows.filter(r=>r.body&&r.week===week&&r.day===day)
  show(num('week','Неделя из '+r.weeks,week,1,r.weeks)+num('day','День',day,1,7)+tag9('load','Открыть день')+'<h3>Неделя '+week+' · день '+day+'</h3><small>Один блок на урок. От 1 до 20 в день. Без блоков вернётся обычный урок. Изменённый урок проходится заново, заработанные баллы сохраняются.</small><div id="lessons9">'+r.items.map(item).join('')+'</div>'+tag9('add','Добавить урок')+tag9('save','Опубликовать день'))
 }
 await act(load)
 body.onchange=ev=>{
  const el=ev.target
  if(el.type==='radio')for(const b of el.closest('.options9').querySelectorAll('[type=radio]'))b.checked=b===el
 }
 body.onclick=ev=>{
  const b=ev.target.closest('[data-nine]');if(!b)return
  const k=b.dataset.nine,el=b.closest('.move9')
  if(k==='load')return act(async()=>{week=+get(body,'week');day=+get(body,'day');await load()})
  if(k==='add')return put(body.querySelector('#lessons9'),item())
  if(k==='import'){
   const q=JSON.parse(inbox.find(r=>r.id===get(el,'import')).body),quiz=el.querySelector('.quiz9')
   if(quiz.children.length===1&&!get(quiz,'text')&&![...quiz.querySelectorAll('[name=option]')].some(x=>x.value))quiz.innerHTML=''
   return put(quiz,question(q))
  }
  if(k==='question')return put(el.querySelector('.quiz9'),question())
  if(k==='option')return put(el.querySelector('.options9'),option())
  if(k==='preview'){
   const v=el.querySelector('video')
   if(!/^https:\/\//i.test(get(el,'video')))return notify('Нужна HTTPS-ссылка')
   v.onloadedmetadata=()=>el.querySelector('[name=seconds]').value=Math.round(v.duration)
   v.onerror=()=>{err.textContent='Видео недоступно. Нужна прямая ссылка на файл.'}
   v.src=get(el,'video');v.load();return
  }
  if(k!=='save')return move(el,k)
  act(async()=>{
   if(+get(body,'week')!==week||+get(body,'day')!==day)throw Error('Сначала откройте выбранный день')
   const items=[...body.querySelectorAll('.lesson9')].map(l=>({
    id:l.dataset.id,title:get(l,'title'),video:get(l,'video'),seconds:+get(l,'seconds'),body:get(l,'body'),task:get(l,'task'),taskPts:+get(l,'taskPts'),testPts:+get(l,'testPts'),
    quiz:[...l.querySelectorAll('.question9')].map(q=>({text:get(q,'text'),options:[...q.querySelectorAll('[name=option]')].map(v=>v.value),right:[...q.querySelectorAll('[type=radio]')].findIndex(v=>v.checked)}))
   }))
   await request({op:'ninePublish',items,rev,week,day});await load();notify('День опубликован')
  })
 }
}
