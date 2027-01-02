// CONTINENTAL SKY 8
paths.gear8='M10 2h4l1 3 3 1 3 0 1 4-2 2 2 2-1 4-3 0-3 1-1 3h-4l-1-3-3-1H3l-1-4 2-2-2-2 1-4h3l3-1z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
function art8(src,kind){
 return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src||'')?'<img class="picture8" alt="" src="'+e(src)+'">':'<span class="picture8 atlas8 a'+kind+'" aria-hidden="true"></span>'
}
function grid8(){
 return list()
}
function home8(){
 const s=data.orbit.school
 const items=data.directory.filter(x=>x.live).sort((a,b)=>Number(!!b.sub)-Number(!!a.sub)).slice(0,4).map(x=>{
  const locked=x.live.external&&!x.sub
  return [locked?'streams':'watch/'+x.id,3,'В ЭФИРЕ',x.live.title||'Прямой эфир',x.name,locked?'К эфирам':x.sub?'Смотреть':'Пробные 5 минут',x.cover]
 })
 items.push(['discover',1,'CONTINENTAL','Откройте клубы','Новости и топ клубов','Перейти'],['academy',2,'ACADEMY','Обучение авторов',s.week?'Неделя '+s.week:'Первая неделя бесплатно',s.week?'Продолжить':'Подробнее'])
 if(items.length===2)items.push(['author',0,'ДЛЯ АВТОРОВ','Свой клуб','99 USDT за 30 дней','В кабинет'])
 const n=clubs.filter(x=>active(x)&&!owner(x)).length
 const plural=new Intl.PluralRules('ru').select(n)
 const label=plural==='one'?'активная подписка':plural==='few'?'активные подписки':'активных подписок'
 items.unshift(items.splice(items.findIndex(x=>x[0]==='academy'),1)[0])
 return '<section class="sky8"><h1>Мои клубы</h1><div class="sub8">'+n+' '+label+'</div><div class="rail8"  aria-label="Рекомендации">'+items.map(([to,k,tag,title,sub,link,img])=>nav(e(to),art8(img,k)+'<span class="tag8 '+(k===3?'live8':'')+'">'+tag+'</span><b>'+e(title)+'</b><small>'+e(sub)+'</small><span class="cta8">'+(k===3?'▷  ':'')+link+'</span>','slide8')).join('')+'</div><div class="dots8">'+items.map((v,i)=>'<button aria-label="Слайд '+(i+1)+'" aria-pressed="'+(!i)+'"></button>').join('')+'</div>'+
 '<label class="find8">'+icon('analysis')+'<input type="search" aria-label="Поиск по клубам" placeholder="Поиск по клубам" value="'+e(query)+'"></label><div id="list">'+list()+'</div><div class="tools8">'+nav('author','Кабинет автора')+(ctCanAuthorChat()?nav('chat','Чат авторов'):'')+orbitButton('history','Мои подписки')+'</div></section>'
}
function account8(){
 const tgUser=tg?.initDataUnsafe?.user,handle=user.username||user.handle||tgUser?.username||''
 const tile=(attr,key,title)=>'<button '+attr+'>'+icon(key)+title+'</button>'
 const club=ctMultiSelected()
 return '<section class="sky8 account8"><h1>Профиль</h1><div class="ct-profile-hero">'+(user.cover?ctBrandCoverMarkup(user.cover):'')+ctAvatar(user.avatarHidden?'':user.photo||tgUser?.photo_url,user.name,'ct-profile-avatar')+'<h1>'+e(user.name)+'</h1><small>'+(handle?'@'+e(handle.replace(/^@/,'')):'ID '+e(user.id))+'</small></div>'+
 '<div class="quick8">'+tile('data-go="author"','learning','Кабинет автора')+tile('data-ct-subscriptions','clubs','Мои подписки')+'</div>'+
 '<div class="more8">'+(user.role?tile('data-go="staff"','profile','Панель администрации'):'')+tile('data-go="academy"','learning','Обучение')+tile('data-open5="notes"','info','Уведомления · '+Number(user.unread5||0))+tile('data-go="help"','support','Поддержка')+tile('data-ct-settings','gear8','Настройки')+(club?nav('club/'+e(club.id),'Мой клуб'):'')+'<button data-ct-social-own>Моя публичная страница</button><button data-ct-social-create>Создать бесплатную публикацию</button><button data-ct-copy-id>Скопировать ID · '+e(user.id)+'</button></div></section>'
}
function mount8(){
 const root=app.querySelector('.sky8')
 app.classList.toggle('skin8',!!root)
 if(!root)return
 const rail=root.querySelector('.rail8')
 if(!rail)return
 const dots=[...root.querySelectorAll('.dots8 button')]
 const step=()=>rail.children[1].offsetLeft-rail.children[0].offsetLeft
 const update=()=>dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.round(rail.scrollLeft/step()))))
 dots.forEach((b,i)=>b.onclick=()=>rail.scrollTo({left:i*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}))
 rail.onscroll=update
}
function welcome8(){
 const slides=[['Клубы по интересам','Соберите любимых авторов в одном месте.',1],['Эфиры и общение','Смотрите трансляции и задавайте вопросы в чате.',3],['Учитесь и создавайте','Начните с бесплатной недели в Academy.',2]]
 app.classList.add('skin8')
 app.innerHTML='<header class="shead">'+brand8()+'CONTINENTAL</header><section class="sky8 intro8"><div class="rail8">'+slides.map(([title,copy,pic])=>'<article class="slide8">'+art8('',pic)+'<b>'+title+'</b><p>'+copy+'</p></article>').join('')+'</div><div class="dots8">'+slides.map((_,i)=>'<button aria-label="Слайд '+(i+1)+'" aria-pressed="'+(!i)+'"></button>').join('')+'</div><button class="pause8" type="button"></button>'+
 '<form data-op="register"><h1>Регистрация</h1><p>'+e(data.name)+' · Telegram</p><p>Сохраним ваш Telegram ID, имя, username и дату регистрации для входа, подписок и модерации. В чате видны ваше имя и сообщения.</p><label class="check"><input type="checkbox" required name="terms">Подтверждаю регистрацию в CONTINENTAL и обработку данных для работы сервиса.</label>'+ads()+'<small>Рассылка по желанию. Отписаться можно в профиле в разделе «Настройки».</small><button class="author8" type="submit">Зарегистрироваться</button></form></section>'
 $('nav').hidden=true
 mount8()
 const pause=app.querySelector('.pause8'),dots=[...app.querySelectorAll('.dots8 button')],rail=app.querySelector('.rail8')
 let timer
 const play=on=>{
  clearInterval(timer);timer=null
  pause.textContent=on?'Ⅱ Пауза':'▷ Продолжить показ'
  if(on)timer=setInterval(()=>{
   if(!rail.isConnected)return clearInterval(timer)
   if(!document.hidden)dots[(dots.findIndex(b=>b.getAttribute('aria-pressed')==='true')+1)%dots.length].click()
  },4800)
 }
 pause.onclick=()=>play(!timer)
 for(const el of [rail,...dots])el.onpointerdown=()=>play(false)
 play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
function brand8(){return '<img class="brand8" alt="" src="data:image/webp;base64,LOGODATA">'}
