// CONTINENTAL BOT 1 — imported by the existing application bundle.
function ctBotButton(label,action){return '<button type="button" class="action" data-ctbot="'+action+'">'+label+'</button>'}
function ctBotLink(x){return 'https://t.me/ContinentalClubsBot?start=buy_'+encodeURIComponent(x.id)}
function ctBotOpen(url){if(tg?.initData&&typeof tg.openTelegramLink==='function')tg.openTelegramLink(url);else window.open(url,'_blank','noopener')}
function ctBotPrice(x){return data.webMode?fee(x.price):(x.stars?x.stars+' ⭐':'Цена уточняется')}
function ctBotPurchase(x){
 if(!data.webMode)return x.stars&&data.starEnabled?ctBotButton('Купить / продлить · '+Number(x.stars)+' ⭐','buy:'+e(x.id)):empty('Цена в Stars ещё не настроена')
 return data.paymentReady?nav('buy/'+e(x.id),'Купить / продлить · '+fee(x.price),'action primary'):ctLegacyPaymentButton(x)
}
function ctBotAuthorPay(){return data.webMode&&data.ownerClub&&data.config.fee>0&&data.paymentReady?nav('authorpay/'+e(data.ownerClub.id),'Оплатить тариф автора','action primary'):'<small>Тариф автора настраивается администрацией. Перед оплатой зарегистрируй клуб.</small>'}
async function ctBotDialog(mode){
 const d=document.createElement('dialog');d.className='desk5';d.innerHTML='<header><strong>CONTINENTAL · '+({admin:'Маркетинг и Stars',author:'Цена в Stars',user:'Бот и приглашения'}[mode])+'</strong><button type="button">Закрыть</button></header><main></main><p role="alert"></p>'
 d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal()
 const box=d.querySelector('main'),err=d.querySelector('[role=alert]'),esc=v=>e(String(v??''));let busy=false,actions=[]
 const b=(label,f)=>'<button type="button" data-bot-do="'+(actions.push(f)-1)+'">'+esc(label)+'</button>'
 const field=(name,placeholder,type='text')=>'<input name="'+name+'" type="'+type+'" placeholder="'+esc(placeholder)+'" required>'
 async function load(){
  actions=[]
  if(mode==='admin'){
   const r=await request({op:'botAdmin'})
   box.innerHTML='<article><b>Бот: '+esc(r.state)+'</b><p>Согласились на рассылки и запустили бота: '+r.audience+'</p><p>Stars: '+(r.enabled?'включены':'выключены')+'</p>'+b(r.enabled?'Отключить Stars':'Включить Stars',async()=>{await request({op:'botEnable',enabled:!r.enabled});await load()})+'</article>'+
   '<article><b>Рекламная ссылка</b>'+field('label','Название кампании')+b('Создать ссылку',async()=>{const x=await request({op:'botCampaignLink',label:box.querySelector('[name=label]').value});await load();err.textContent=x.url})+'</article>'+
   '<article><b>Рассылка по согласию</b><textarea name="body" maxlength="3000" rows="5" placeholder="Текст рассылки"></textarea>'+b('Предпросмотр и отправка',async()=>{const body=box.querySelector('[name=body]').value.trim();if(!body)throw Error('Введи текст');if(!confirm('Поставить в очередь для '+r.audience+' подписчиков?\n\n'+body))return;await request({op:'botBroadcast',body,confirm:'SEND',id:crypto.randomUUID()});await load();err.textContent='Рассылка поставлена в очередь'})+'</article>'+
   '<h3>Ссылки и регистрации</h3>'+r.links.map(x=>'<article><b>'+esc(x.label)+'</b><small>Первые переходы: '+x.clicks+' · регистрации: '+x.registered+' · Stars: '+x.starSales+' · USDT: '+x.webSales+'</small><input readonly value="'+esc(x.url)+'">'+b('Копировать',()=>navigator.clipboard.writeText(x.url))+'</article>').join('')+
   '<h3>Рассылки</h3>'+r.campaigns.map(x=>'<article><p>'+esc(x.body)+'</p><small>'+esc(x.status||'нет получателей')+' · '+x.n+'</small></article>').join('')+
   '<h3>Платежи для ручной проверки</h3>'+r.issues.map(x=>'<article><b>'+x.amount+' ⭐ · '+esc(x.uid)+'</b><small>'+esc(x.charge)+'</small></article>').join('')+'<h3>Платежи Stars</h3>'+r.orders.map(x=>'<article><b>'+x.stars+' ⭐ · '+esc(x.status)+'</b><small>ID '+esc(x.id)+' · клиент '+esc(x.uid)+' · клуб '+esc(x.club)+'</small><small>Charge: '+esc(x.charge||'—')+'</small></article>').join('')
  }else{
   const r=await request({op:'botOverview'})
   if(mode==='author'){
    const id=data.ownerClub?.id,old=r.prices.find(x=>x.club===id)?.stars||''
    box.innerHTML='<article><b>Подписка на 30 дней в Telegram</b><label>Цена в Stars <input name="stars" type="number" min="1" max="100000" step="1" value="'+esc(old)+'"></label>'+b('Сохранить',async()=>{await request({op:'botPrice',club:id,stars:Number(box.querySelector('[name=stars]').value)});data=await request({op:'load'});user=data.user;clubs=data.clubs;render();await load();err.textContent='Цена сохранена'})+'<small>Оборот: '+r.earned.gross+' ⭐ · после комиссии: '+r.earned.net+' ⭐. Отдельный учёт, не USDT и не доступный к выводу баланс.</small></article>'
   }else{
    box.innerHTML='<article><b>Открыть бота</b>'+b('Перейти в Telegram',()=>ctBotOpen(r.url))+'<p>Бот '+(r.connected?'подключён':'ещё не запущен')+'</p><p>Маркетинговые новости '+(r.ads?'разрешены':'отключены')+'</p>'+b(r.ads?'Отписаться от новостей':'Разрешить новости',async()=>{await request({op:'consent',ads:!r.ads});await load()})+'</article><article><b>Личная ссылка приглашения</b><input readonly value="'+esc(r.invite)+'">'+b('Копировать ссылку',()=>navigator.clipboard.writeText(r.invite))+'</article><h3>Платежи Stars</h3>'+r.orders.map(x=>'<article>'+x.stars+' ⭐ · '+esc(x.status)+'<small>'+esc(x.club)+'</small></article>').join('')
   }
  }
 }
 box.onclick=async ev=>{const x=ev.target.closest('[data-bot-do]');if(!x||busy)return;ev.stopPropagation();busy=true;err.textContent='';try{await actions[Number(x.dataset.botDo)]()}catch(ex){err.textContent=ex.message}finally{busy=false}}
 try{await load()}catch(ex){err.textContent=ex.message}
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ctbot]');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();const a=b.dataset.ctbot;if(a.startsWith('buy:'))ctBotOpen(ctBotLink({id:a.slice(4)}));else ctBotDialog(a)},true)
