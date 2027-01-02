// CONTINENTAL STUDIO 10
const click10=(key,title,attr='')=>'<button type="button" class="b10" data-do10="'+key+'" '+attr+'>'+title+'</button>'
const file10=(name,title)=>'<label>'+title+'<input type="file" name="'+name+'" accept="image/png,image/webp,image/jpeg"></label>'
const mark10=()=>data?.skin10?.logo?'<img class="brand8" alt="" src="'+e(data.skin10.logo)+'">':'<svg class="orbit10" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M58 21A26 26 0 1 0 57 44L49 42A18 18 0 1 1 50 24Z"/><ellipse cx="32" cy="31" rx="32" ry="8" fill="none" stroke="currentColor" stroke-width="4" transform="rotate(-31 32 31)"/></svg>'
function brand10(){return mark10()+'<span class="name10">'+e(data?.skin10?.name||'CONTINENTAL')+'</span>'}
let tab10='mine'
function home10(){
 const s=data.orbit.school,n=clubs.filter(x=>active(x)&&!owner(x)).length
 const slides=[['mine','Мои клубы','Подписок · '+n,1],['all','Все клубы','Выбрать сообщество',0],['academy','Academy',s.week?'Продолжить обучение':'7 дней бесплатно',2]]
 return `<section class="sky8 home10">
 <label class="find8">${icon('analysis')}<input id="find10" type="search" aria-label="Поиск по клубам" placeholder="Поиск по клубам" value="${e(query)}"></label>
 ${click10('guide','<span><small>ПЕРВЫЕ ШАГИ</small><b>Как начать?</b>Участникам и авторам →</span><span class="graph10" aria-hidden="true">'+[24,39,33,52,38,24,35,48,64,52,72,86].map((n,i)=>'<i style="--n:'+n+'%;--delay:-'+i*.23+'s"></i>').join('')+'</span>')}
 <div class="rail8">${slides.map(([key,label,sub,img])=>click10(key,art8('',img)+'<b>'+label+'</b><small>'+sub+'</small>','data-slide10')).join('')}</div>
 <div class="dots8">${slides.map((_,i)=>'<button aria-label="Слайд '+(i+1)+'" aria-pressed="'+(!i)+'"></button>').join('')}</div>
 <div class="tabs10">${click10('mine','Мои клубы')+click10('all','Все клубы')}</div>
 <div id="list"></div><div class="tools8"></div>
 <section id="news10"></section></section>`
}
function redraw10(){
 const root=$('.home10');if(!root)return
 for(const b of root.querySelectorAll('.tabs10 button'))b.setAttribute('aria-pressed',String(b.dataset.do10===tab10))
 const term=query.trim().toLowerCase()
 const entries=data.directory.filter(x=>x.name.toLowerCase().includes(term))
 const listEl=root.querySelector('#list')
 listEl.innerHTML=tab10==='mine'?list():entries.map(x=>catalog(x,false)).join('')||empty('Клубы не найдены')
 if(term&&tab10==='mine'&&!clubs.some(x=>active(x)&&x.name.toLowerCase().includes(term)))listEl.insertAdjacentHTML('beforeend',click10('all','Искать во всех клубах'))
 const feedItems=clubs.filter(x=>active(x)&&x.name.toLowerCase().includes(term)).flatMap(x=>posts(x).map(p=>({x,p}))).sort((a,b)=>(b.p.publishAt||b.p.date)-(a.p.publishAt||a.p.date))
 root.querySelector('#news10').innerHTML='<h2>Лента</h2>'+(feedItems.map(({x,p})=>'<article class="card">'+nav('club/'+e(x.id),e(x.name)+' · '+stamp(p.publishAt||p.date),'blue')+'<h3>'+e(p.title)+'</h3>'+media(p)+'<p>'+e(p.body)+'</p>'+click10('openPost','К публикации','data-room="'+e(x.id)+'" data-p="'+e(p.id)+'"')+'</article>').join('')||empty('Здесь появятся новости ваших клубов'))
}
function guide10(){
 const {body}=ctMultiDialog('Как начать в CONTINENTAL')
 body.innerHTML='<h3>Стать участником</h3><ol><li>Откройте «Все клубы» и выберите клуб. Проверьте цену за 30 дней.</li><li>Нажмите синий кошелёк → «Пополнить». Сверьте адрес и сеть USDT TRC20. После перевода приложите чек и TXID один раз.</li><li>После проверки откройте карточку клуба и подтвердите подписку. Публикации появятся в ленте, а доступные эфиры — в разделе «Стримы».</li></ol>'+click10('all','Выбрать клуб')+
 '<h3>Стать автором</h3><ol><li>В профиле откройте «Кабинет автора» и нажмите «Добавить новый клуб».</li><li>Добавьте название, логотип, баннер, описание, пример контента и цену подписки для участников.</li><li>За каждый клуб отдельно оплатите 99 USDT за 30 дней на указанный в заявке адрес. Прикрепите чек и TXID, нажмите «Подать на одобрение».</li><li>После одобрения откройте клуб. В разделах публикуйте материалы, в «Управлении» меняйте оформление и запускайте эфиры.</li></ol><p>В Academy первая неделя обучения бесплатна. Оплата клуба в неё не входит.</p>'+click10('author','Кабинет автора')
}
function club10(all){
 const x=data.directory.find(x=>x.id===c.id)
 return '<section class="banner10">'+art8(x?.cover||c.cover,0)+'<div>'+logo(c)+'<b>'+e(c.name)+'</b></div></section><p>'+e(c.about)+'</p>'+
 (canEdit(c)?'<div class="tools8">'+(owner(c)?nav('channelsettings','Управление')+nav('studio','Студия'):'')+nav('edit','Редактор')+'</div>':'')+tiles(0,7)+'<h2>Новости клуба</h2>'+feed([...all].sort((a,b)=>(b.publishAt||b.date)-(a.publishAt||a.date)))
}
function poll10(){
 return '<details class="poll10"><summary>Добавить голосование</summary><label>Вопрос<input name="pollTitle" maxlength="180"></label><div><input name="pollOption" placeholder="Вариант 1" maxlength="150"><input name="pollOption" placeholder="Вариант 2" maxlength="150"></div>'+click10('option','＋ Вариант')+'<small>Оставьте пустым, чтобы сохранить существующий опрос. После первого голоса менять его нельзя.</small></details>'
}
async function social10(box,op='tenRead',extra={}){
 const club=box.dataset.room,pid=box.dataset.social10
 const r=await request({op,club,pid,...extra})
 if(!box.isConnected)return
 box.innerHTML=(r.poll?'<div class="poll10"><b>'+e(r.poll.title)+'</b>'+r.poll.options.map((v,i)=>click10('vote',(r.poll.choice===i?'✓ ':'')+e(v)+' · '+r.poll.counts[i],'data-i="'+i+'" '+(r.poll.choice!=null?'disabled':''))).join('')+'</div>':'')+'<div class="bar10"><small>Просмотры · '+r.views+'</small>'+click10('comments','Комментарии · '+r.count)+'</div>'
 return r
}
async function comments10(box){
 const {body,err}=ctMultiDialog('Комментарии')
 body.innerHTML='<section></section><textarea rows="3" placeholder="Ваш комментарий" maxlength="1000"></textarea>'+click10('reply','Отправить')
 const section=body.querySelector('section'),input=body.querySelector('textarea')
 async function load(op,extra){
  const r=await social10(box,op,{...extra,comments:true});if(!r)return
  const html=r.comments.map(x=>'<article><b>'+e(x.name)+'</b><p>'+e(x.body)+'</p>'+(x.remove?click10('del','Удалить','data-seq="'+x.seq+'"'):'')+'</article>').join('')
  if(!extra?.before)section.innerHTML=''
  section.querySelector('[data-do10=older]')?.remove()
  section.insertAdjacentHTML('beforeend',(html||empty('Комментариев пока нет'))+(r.comments.length===30?click10('older','Ещё','data-seq="'+r.comments.at(-1).seq+'"'):''))
 }
 body.onclick=async ev=>{
  const b=ev.target.closest('[data-do10]');if(!b)return
  ev.stopPropagation();b.disabled=true;err.textContent=''
  try{
   if(b.dataset.do10==='reply'){await load('tenComment',{body:input.value});input.value=''}
   else if(b.dataset.do10==='older')await load('tenRead',{before:+b.dataset.seq})
   else if(confirm('Удалить комментарий?'))await load('tenDelete',{seq:+b.dataset.seq})
  }catch(x){err.textContent=x.message}finally{b.disabled=false}
 }
 await load('tenRead')
}
let seen10
function mountSocial10(){
 seen10?.disconnect()
 seen10=new IntersectionObserver(items=>items.forEach(({isIntersecting,target})=>{
  if(isIntersecting){seen10.unobserve(target);social10(target.querySelector('[data-social10]')).catch(x=>{target.querySelector('[data-social10]').textContent=x.message})}
 }),{threshold:.1})
 for(const b of app.querySelectorAll('[data-social10]'))seen10.observe(b.closest('article'))
}
function admin10(){
 const root=app.querySelector('.sadmin')
 if(!root)return
 const grid=document.createElement('div');grid.className='admin10'
 const title=root.querySelector('.sline')
 const names={queue:'Заявки',depositSettings:'Кошелёк',people:'Участники',edit:'Уроки',pending:'Задания',inbox:'Вопросы',config:'Настройки'}
 const groups=[...root.querySelectorAll(':scope>details')]
 const entries=[...root.querySelectorAll(':scope>.controls9>button,:scope>button')]
 const urls=['gear8','learning','info','steps','analysis','support','profile','market','trade','events','clubs','rules']
 function tile(b,label){
  b.setAttribute('aria-label',label);b.innerHTML=icon(urls[grid.children.length%urls.length])+'<span>'+e(label)+'</span>';grid.append(b)
 }
 entries.forEach(b=>tile(b,names[b.dataset.nine||b.dataset.ob]||b.textContent))
 groups.forEach((g,i)=>{
  const b=document.createElement('button');b.type='button'
  const label=['Поддержка','Выплаты','Архив выплат','Старые заявки','Модерация'][i]||g.querySelector('summary').textContent
  tile(b,label);g.hidden=!g.open
  b.onclick=()=>{const open=!g.open;for(const node of groups){node.open=false;node.hidden=true}if(open){g.hidden=false;g.open=true;g.scrollIntoView({block:'start'})}}
 })
 if(title)title.after(grid);else root.prepend(grid)
}
