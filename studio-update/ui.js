// CONTINENTAL STUDIO 2
function studioMount(){
 const h=app.querySelector(':scope>header')
 if(h&&user){
 h.classList.add('shead')
 h.insertAdjacentHTML('beforeend',orbitButton('ledger','<span>Баланс</span><b>'+fee(user.credit5)+'</b>','','samount'))
 if(['clubs','profile','discover','streams'].includes(page)){
 h.insertAdjacentHTML('afterend','<div class="sactions">'+(data.webMode?orbitButton('deposit','＋ Пополнить'):orbitButton('ledger','История баланса'))+orbitButton('payout','↗ Вывод')+'</div>')
 }
 }
 const stats=$('#smetrics')
 if(stats)request({op:'orbitStats'}).then(r=>{
 const metrics=[['Участники',r.people],['Активные клубы',r.clubs],['На проверке',r.queue],['Выплаты · '+r.payouts.n,fee(r.payouts.total)],['Продажи и донаты',fee(r.sales.gross)],['Комиссия',fee(r.sales.gross-r.sales.net)],['Доход авторов',fee(r.sales.net)],['Ручные пополнения',fee(r.topups)]]
 stats.innerHTML=metrics.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 }).catch(err=>stats.textContent=err.message)
}
function studioFeed(){
 const livePosts=clubs.filter(active).flatMap(x=>posts(x).map(p=>({p,x}))).sort((a,b)=>(b.p.publishAt||b.p.date)-(a.p.publishAt||a.p.date))
 const catalog=home()
 return '<section class="sfeed"><h1>Лента</h1><h2>Новости моих клубов</h2>'+ (livePosts.length?livePosts.slice(0,30).map(({p,x})=>nav('club/'+x.id,'<small>'+e(x.name)+' · '+stamp(p.publishAt||p.date)+'</small><b>'+e(p.title||labels[p.type]||'Материал')+'</b><span>'+e(String(p.body||'').slice(0,130))+'</span>','snews')).join(''):empty('Пока нет новых публикаций'))+
 '<label class="osearch ct26-search">'+icon('analysis')+'<input type="search" placeholder="Найти клуб"></label>'+
 catalog.slice(catalog.indexOf('<section class="ct26-section">',catalog.indexOf('id="list"'))).replace('Популярные клубы','Топ клубов')+'</section>'
}
function studioAdmin(){
 const open=panel.supportThreads?.filter(t=>t.status==='open').length||0
 const legacy=studioLegacy()
 const due=panel.withdrawals.filter(w=>w.status==='pending')
 return `<section class="sadmin">
 <div class="sline"><b>CONTINENTAL</b>${nav('staff','Обновить')}${nav('logout','Выйти')}</div>
 <div id="smetrics" aria-live="polite">Собираем сводку…</div>
 ${orbitButton('queue','Заявки, пополнения и клубы','','blue')}
 ${orbitButton('people','Поиск пользователей и управление доступом')}
 <details class="card" ${staffThread?'open':''}><summary>Поддержка · ${open}</summary>${staffSupportView()}</details>
 <details class="card"><summary>Выплаты авторам · ${due.length}</summary>${due.map(w=>`<form data-op="settle" data-id="${e(w.id)}"><b>ID ${e(w.author)} · ${fee(w.amount)}</b><small>${stamp(w.created)}</small><label>USDT TRC20<input readonly value="${e(w.wallet)}"></label>${field('TXID перевода','ref','','text','maxlength="64"')+btn('Оплачено','paid')+btn('Отклонить','rejected')}</form>`).join('')||empty('Ожидающих выплат нет')}</details>
 <details class="card"><summary>Архив выплат</summary>${panel.withdrawals.filter(w=>w.status!=='pending').map(w=>'<p>'+e(w.author)+' · '+fee(w.amount)+' · '+statusName(w.status)+'<small>'+e(w.ref)+'</small></p>').join('')||empty('Нет выплат')}</details>
 <details class="card"><summary>Предыдущие заявки</summary>${orbitButton('legacy','Платежи')}${orbitButton('prior','Создание клубов')}</details>
 <details class="card"><summary>Настройки, чаты и модерация</summary>${legacy.slice(Math.max(0,legacy.indexOf('<h2>Приём USDT')))}</details>
 </section>`
}
async function studioClick(ob,key){
 if(ob==='queue'){await orbitDesk();return}
 if(ob==='people')return open5(false)
 if(ob==='legacy')return continentalPaymentAdmin()
 if(ob==='prior')return ctMultiAdmin()
 if(ob==='deposit')return continentalAuthorSetup('deposit')
 if(ob==='ledger'){
 const r=await request({op:'orbitLedger'})
 const {body}=ctMultiDialog('Клиентский баланс')
 const requests=data.orbit.requests.filter(q=>q.target==='deposit'&&q.status!=='approved').map(q=>'<article>'+e(q.name)+' · '+stamp(q.created)+'<small>'+(q.status==='pending'?'На проверке':'Отклонено · '+e(q.reason))+'</small></article>').join('')
 body.innerHTML='<h2>'+fee(r.balance)+'</h2>'+requests+'<small>Подписки и донаты · последние 100 операций</small>'+r.rows.map(x=>'<article><b>'+(x.delta>0?'+':'')+fee(x.delta)+'</b><p>'+e(x.reason)+'</p><small>'+stamp(x.at)+' · остаток '+fee(x.result)+'</small></article>').join('')+(r.rows.length?'':empty('Операций пока нет'))
 return
 }
 if(ob==='payout'){
 const {body,d,err}=ctMultiDialog('Вывод заработка')
 body.innerHTML='<h2>'+fee(data.available)+'</h2><p>Доступно автору после комиссии и резервов. Минимум 10 USDT. Клиентский баланс расходуется только на подписки и донаты.</p>'+
 (data.available>=1000?`<form class="stack">${field('Сумма в USDT','amount','','number','required min="10" max="'+data.available/100+'" step=".01"')}${field('Адрес USDT TRC20','wallet','','text','required minlength="34" maxlength="34"')}${btn('Запросить выплату')}</form>`:'')+
 (data.withdrawals||[]).map(w=>'<article>'+stamp(w.created)+' · '+fee(w.amount)+' · '+statusName(w.status)+'</article>').join('')
 const form=body.querySelector('form')
 if(form)form.onsubmit=async ev=>{
 ev.preventDefault();ev.stopPropagation();const b=ev.submitter;b.disabled=true
 try{
 const wallet=form.elements.wallet.value.trim(),amount=Math.round(form.elements.amount.value*100)
 if(!confirm('Запросить '+fee(amount)+' на '+wallet+'?'))return
 await api({op:'withdraw',amount,wallet});d.close();render();notify('Запрос на выплату отправлен')
 }catch(ex){err.textContent=ex.message}finally{b.disabled=false}
 }
 return
 }
 const x=data.directory.find(x=>x.id===key)
 if(!x)throw Error('Обнови список клубов')
 const sub=ob==='subscribe'
 let cents=x.price
 if(!sub){
 const input=prompt('Донат автору · USDT')?.trim().replace(',','.')
 if(!input)return
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(input))throw Error('Проверь сумму')
 cents=Math.round(Number(input)*100)
 }
 if(cents>(user.credit5||0)){if(confirm('На балансе '+fee(user.credit5)+'. Пополнить?'))await continentalAuthorSetup('deposit');return}
 if(!confirm((sub?'Подписка на 30 дней · ':'Донат · ')+x.name+'\nСписать '+fee(cents)+' с баланса?'))return
 const r=await request({op:'orbitSpend',ref:crypto.randomUUID(),kind:sub?'sub':'tip',club:key,cents})
 user.credit5=r.balance
 if(sub){await api();await go('club/'+key)}
 else{const el=$('.samount b');if(el)el.textContent=fee(r.balance);notify('Донат отправлен')}
}
