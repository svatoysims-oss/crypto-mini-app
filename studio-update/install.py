SERVER='// CONTINENTAL STUDIO 2\nfunction studioCents(n){\n check(Number.isSafeInteger(n)&&n>0&&n<=100000000,\'Проверь сумму в USDT\')\n return n\n}\nfunction studioEntry(u,actor,ref,delta,reason){\n const previous=adj5(u,\'client\'),result=previous+delta\n check(Number.isSafeInteger(result)&&result>=0,\'Недостаточно средств\')\n run(\'INSERT INTO ct_staff_money5(ref,uid,actor,kind,delta,previous,result,reason,at) VALUES(?,?,?,?,?,?,?,?,?)\',ref,u,actor,\'client\',delta,previous,result,reason,now())\n return result\n}\nfunction studioOps(u,a,admin,web){\n if(a.op===\'orbitLedger\')return {balance:adj5(u,\'client\'),rows:all("SELECT delta,reason,at,result FROM ct_staff_money5 WHERE uid=? AND kind=\'client\' ORDER BY at DESC,rowid DESC LIMIT 100",u)}\n if(a.op===\'orbitStats\'){\n  check(admin)\n  return {queue:one("SELECT count(*) n FROM ct_orbit WHERE status=\'pending\'").n,people:one(\'SELECT count(*) n FROM people\').n,clubs:allClubs().filter(x=>x.visible).length,\n   topups:one("SELECT coalesce(sum(delta),0) n FROM ct_staff_money5 WHERE kind=\'client\' AND ref LIKE \'deposit:%\'").n,\n   sales:one(\'SELECT coalesce(sum(gross),0) gross,coalesce(sum(net),0) net FROM sales WHERE paid=1\'),\n   payouts:one("SELECT count(*) n,coalesce(sum(amount),0) total FROM withdrawals WHERE status=\'pending\'")}\n }\n check(web,\'Расчёты в USDT доступны в веб-версии\')\n check([\'sub\',\'tip\'].includes(a.kind)&&typeof a.ref===\'string\'&&/^[a-f0-9-]{36}$/.test(a.ref),\'Неверная операция\')\n const ref=\'order:\'+u+\':\'+a.ref\n check(!one(\'SELECT 1 FROM ct_staff_money5 WHERE ref=?\',ref),\'Платёж уже проведён\')\n const x=allClubs().find(v=>v.id===a.club)\n check(x?.visible&&x.owner!==u&&!blocked5(\'club\',x.id)&&!blocked5(\'account\',x.owner),\'Клуб недоступен\')\n const n=studioCents(a.cents)\n if(a.kind===\'sub\'){\n  check(n===x.price,\'Цена изменилась. Обнови страницу\')\n  check(!(x.members[u]>now()),\'Подписка уже активна\')\n  x.members[u]=now()+2592000000\n  saveClub(x)\n }else{\n  const live=onAir.get(x.id)\n  check(live&&live.until>now(),\'Эфир завершён\')\n }\n const net=Math.round(n*84/100)\n const balance=studioEntry(u,u,ref,-n,(a.kind===\'sub\'?\'Подписка · \':\'Донат · \')+x.name)\n run(\'INSERT INTO sales(ref,author,uid,gross,net,paid,created) VALUES(?,?,?,?,?,1,?)\',ref,x.owner,u,n,net,now())\n return {balance,net}\n}\n'
UI='// CONTINENTAL STUDIO 2\nfunction studioMount(){\n const h=app.querySelector(\':scope>header\')\n if(h&&user){\n h.classList.add(\'shead\')\n h.insertAdjacentHTML(\'beforeend\',orbitButton(\'ledger\',\'<span>Баланс</span><b>\'+fee(user.credit5)+\'</b>\',\'\',\'samount\'))\n if([\'clubs\',\'profile\',\'discover\',\'streams\'].includes(page)){\n h.insertAdjacentHTML(\'afterend\',\'<div class="sactions">\'+(data.webMode?orbitButton(\'deposit\',\'＋ Пополнить\'):orbitButton(\'ledger\',\'История баланса\'))+orbitButton(\'payout\',\'↗ Вывод\')+\'</div>\')\n }\n }\n const stats=$(\'#smetrics\')\n if(stats)request({op:\'orbitStats\'}).then(r=>{\n const metrics=[[\'Участники\',r.people],[\'Активные клубы\',r.clubs],[\'На проверке\',r.queue],[\'Выплаты · \'+r.payouts.n,fee(r.payouts.total)],[\'Продажи и донаты\',fee(r.sales.gross)],[\'Комиссия\',fee(r.sales.gross-r.sales.net)],[\'Доход авторов\',fee(r.sales.net)],[\'Ручные пополнения\',fee(r.topups)]]\n stats.innerHTML=metrics.map(([k,v])=>\'<div><small>\'+k+\'</small><b>\'+v+\'</b></div>\').join(\'\')\n }).catch(err=>stats.textContent=err.message)\n}\nfunction studioFeed(){\n const livePosts=clubs.filter(active).flatMap(x=>posts(x).map(p=>({p,x}))).sort((a,b)=>(b.p.publishAt||b.p.date)-(a.p.publishAt||a.p.date))\n const catalog=home()\n return \'<section class="sfeed"><h1>Лента</h1><h2>Новости моих клубов</h2>\'+ (livePosts.length?livePosts.slice(0,30).map(({p,x})=>nav(\'club/\'+x.id,\'<small>\'+e(x.name)+\' · \'+stamp(p.publishAt||p.date)+\'</small><b>\'+e(p.title||labels[p.type]||\'Материал\')+\'</b><span>\'+e(String(p.body||\'\').slice(0,130))+\'</span>\',\'snews\')).join(\'\'):empty(\'Пока нет новых публикаций\'))+\n \'<label class="osearch ct26-search">\'+icon(\'analysis\')+\'<input type="search" placeholder="Найти клуб"></label>\'+\n catalog.slice(catalog.indexOf(\'<section class="ct26-section">\',catalog.indexOf(\'id="list"\'))).replace(\'Популярные клубы\',\'Топ клубов\')+\'</section>\'\n}\nfunction studioAdmin(){\n const open=panel.supportThreads?.filter(t=>t.status===\'open\').length||0\n const legacy=studioLegacy()\n const due=panel.withdrawals.filter(w=>w.status===\'pending\')\n return `<section class="sadmin">\n <div class="sline"><b>CONTINENTAL</b>${nav(\'staff\',\'Обновить\')}${nav(\'logout\',\'Выйти\')}</div>\n <div id="smetrics" aria-live="polite">Собираем сводку…</div>\n ${orbitButton(\'queue\',\'Заявки, пополнения и клубы\',\'\',\'blue\')}\n ${orbitButton(\'people\',\'Поиск пользователей и управление доступом\')}\n <details class="card" ${staffThread?\'open\':\'\'}><summary>Поддержка · ${open}</summary>${staffSupportView()}</details>\n <details class="card"><summary>Выплаты авторам · ${due.length}</summary>${due.map(w=>`<form data-op="settle" data-id="${e(w.id)}"><b>ID ${e(w.author)} · ${fee(w.amount)}</b><small>${stamp(w.created)}</small><label>USDT TRC20<input readonly value="${e(w.wallet)}"></label>${field(\'TXID перевода\',\'ref\',\'\',\'text\',\'maxlength="64"\')+btn(\'Оплачено\',\'paid\')+btn(\'Отклонить\',\'rejected\')}</form>`).join(\'\')||empty(\'Ожидающих выплат нет\')}</details>\n <details class="card"><summary>Архив выплат</summary>${panel.withdrawals.filter(w=>w.status!==\'pending\').map(w=>\'<p>\'+e(w.author)+\' · \'+fee(w.amount)+\' · \'+statusName(w.status)+\'<small>\'+e(w.ref)+\'</small></p>\').join(\'\')||empty(\'Нет выплат\')}</details>\n <details class="card"><summary>Предыдущие заявки</summary>${orbitButton(\'legacy\',\'Платежи\')}${orbitButton(\'prior\',\'Создание клубов\')}</details>\n <details class="card"><summary>Настройки, чаты и модерация</summary>${legacy.slice(Math.max(0,legacy.indexOf(\'<h2>Приём USDT\')))}</details>\n </section>`\n}\nasync function studioClick(ob,key){\n if(ob===\'queue\'){await orbitDesk();return}\n if(ob===\'people\')return open5(false)\n if(ob===\'legacy\')return continentalPaymentAdmin()\n if(ob===\'prior\')return ctMultiAdmin()\n if(ob===\'deposit\')return continentalAuthorSetup(\'deposit\')\n if(ob===\'ledger\'){\n const r=await request({op:\'orbitLedger\'})\n const {body}=ctMultiDialog(\'Клиентский баланс\')\n const requests=data.orbit.requests.filter(q=>q.target===\'deposit\'&&q.status!==\'approved\').map(q=>\'<article>\'+e(q.name)+\' · \'+stamp(q.created)+\'<small>\'+(q.status===\'pending\'?\'На проверке\':\'Отклонено · \'+e(q.reason))+\'</small></article>\').join(\'\')\n body.innerHTML=\'<h2>\'+fee(r.balance)+\'</h2>\'+requests+\'<small>Подписки и донаты · последние 100 операций</small>\'+r.rows.map(x=>\'<article><b>\'+(x.delta>0?\'+\':\'\')+fee(x.delta)+\'</b><p>\'+e(x.reason)+\'</p><small>\'+stamp(x.at)+\' · остаток \'+fee(x.result)+\'</small></article>\').join(\'\')+(r.rows.length?\'\':empty(\'Операций пока нет\'))\n return\n }\n if(ob===\'payout\'){\n const {body,d,err}=ctMultiDialog(\'Вывод заработка\')\n body.innerHTML=\'<h2>\'+fee(data.available)+\'</h2><p>Доступно автору после комиссии и резервов. Минимум 10 USDT. Клиентский баланс расходуется только на подписки и донаты.</p>\'+\n (data.available>=1000?`<form class="stack">${field(\'Сумма в USDT\',\'amount\',\'\',\'number\',\'required min="10" max="\'+data.available/100+\'" step=".01"\')}${field(\'Адрес USDT TRC20\',\'wallet\',\'\',\'text\',\'required minlength="34" maxlength="34"\')}${btn(\'Запросить выплату\')}</form>`:\'\')+\n (data.withdrawals||[]).map(w=>\'<article>\'+stamp(w.created)+\' · \'+fee(w.amount)+\' · \'+statusName(w.status)+\'</article>\').join(\'\')\n const form=body.querySelector(\'form\')\n if(form)form.onsubmit=async ev=>{\n ev.preventDefault();ev.stopPropagation();const b=ev.submitter;b.disabled=true\n try{\n const wallet=form.elements.wallet.value.trim(),amount=Math.round(form.elements.amount.value*100)\n if(!confirm(\'Запросить \'+fee(amount)+\' на \'+wallet+\'?\'))return\n await api({op:\'withdraw\',amount,wallet});d.close();render();notify(\'Запрос на выплату отправлен\')\n }catch(ex){err.textContent=ex.message}finally{b.disabled=false}\n }\n return\n }\n const x=data.directory.find(x=>x.id===key)\n if(!x)throw Error(\'Обнови список клубов\')\n const sub=ob===\'subscribe\'\n let cents=x.price\n if(!sub){\n const input=prompt(\'Донат автору · USDT\')?.trim().replace(\',\',\'.\')\n if(!input)return\n if(!/^\\d{1,7}(\\.\\d{1,2})?$/.test(input))throw Error(\'Проверь сумму\')\n cents=Math.round(Number(input)*100)\n }\n if(cents>(user.credit5||0)){if(confirm(\'На балансе \'+fee(user.credit5)+\'. Пополнить?\'))await continentalAuthorSetup(\'deposit\');return}\n if(!confirm((sub?\'Подписка на 30 дней · \':\'Донат · \')+x.name+\'\\nСписать \'+fee(cents)+\' с баланса?\'))return\n const r=await request({op:\'orbitSpend\',ref:crypto.randomUUID(),kind:sub?\'sub\':\'tip\',club:key,cents})\n user.credit5=r.balance\n if(sub){await api();await go(\'club/\'+key)}\n else{const el=$(\'.samount b\');if(el)el.textContent=fee(r.balance);notify(\'Донат отправлен\')}\n}\n'
CSS='html body>nav:not([hidden]){display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;max-width:640px!important;margin-inline:auto!important;border-radius:0!important}\nhtml body>nav:not([hidden]) button{padding:4px 1px!important;min-width:0!important;font-size:12px!important;letter-spacing:0!important;line-height:16px!important;min-height:52px!important;background:none!important}\nhtml body>nav:not([hidden]) button.on{color:#38a9e8!important;box-shadow:inset 0 2px #38a9e8!important;border-radius:0!important}\n#app#app header.shead{font-size:14px!important;letter-spacing:.15em!important;gap:6px!important;margin:0!important;padding:0!important;align-items:center;min-width:0}\n#app#app header.shead>svg{width:25px!important;flex:none}\n#app#app header.shead button.samount{display:grid!important;align-content:center!important;justify-items:end!important;gap:1px!important;flex:0 1 auto!important;min-width:0!important;width:auto!important;max-width:48%!important;letter-spacing:0!important;margin:0 0 0 auto!important;color:#65c5ff!important;padding:0!important;line-height:16px!important;min-height:44px!important;background:none!important;border:0!important;font-size:12px!important;overflow-wrap:anywhere}\n#app#app .samount span{color:#a2b5c6!important;font-size:11px!important;font-weight:500}\n#app .sactions,#app .screate,#app #smetrics{display:grid;grid-template-columns:1fr 1fr;gap:9px}\n#app#app .sactions{margin:0 0 12px}\n#app#app .sactions .ob,#app#app .screate button,#app .sline button{font-size:14px!important;min-height:44px!important;border-radius:13px!important;color:#a2dfff!important;background:#112332!important;border:1px solid #23415b!important;box-shadow:none!important}\n#app#app .sactions .ob:last-child,#app#app .screate button:last-child{background:#151c24!important;color:#e2eaf2!important;border-color:#283542!important}\n#app#app .screate{grid-template-columns:1.25fr 1fr}\n#app#app .screate button:only-child{grid-column:1/-1}\n#app#app .screate small{display:block!important;font-size:11px!important;color:#a9c2d7!important}\n#app#app .oh .oa{background:linear-gradient(110deg,#102a40,#111e2b)!important;border-color:#248bc5!important}\n#app#app .oh .oa svg{color:#38a9e8!important}\n#app#app .oh .osearch input,#app#app .sfeed .osearch input{border:0!important;background:none!important;outline:none!important}\n#app .sadmin,#app .sfeed{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr)}\n#app .sadmin .sline{display:flex;align-items:center;gap:8px}\n#app .sline b{font-size:11px;letter-spacing:1px}\n#app #smetrics>div,#app#app .snews{background:linear-gradient(140deg,#182431,#121a23)!important;border:1px solid #293a49!important;border-radius:15px!important;display:grid;gap:7px;text-align:left;padding:13px;min-width:0;overflow-wrap:anywhere;color:#f4f6f8!important}\n#app #smetrics>div:nth-child(3) b,#app .snews small{color:#4abaff!important}\n#app #smetrics b{font-size:17px;letter-spacing:-.03em}\n#app .sadmin summary{min-height:44px;cursor:pointer;font-weight:650}\n#app .sadmin details.card{display:block!important;padding:10px!important;overflow-wrap:anywhere}\n#app .sadmin details.card[open]>summary{color:#54bfff}\n#app .sadmin form,.desk5 section article{display:grid;gap:9px;padding:12px 0;border-top:1px solid #2b3948}\n#app .snews span{color:#b6c5d4;font-size:14px}\n#app .sfeed .ct26-search{position:static!important;display:flex!important}\n#app .sfeed .ct26-search svg{position:static!important;transform:none!important;width:22px}\n@media(max-width:375px){#app#app header.shead{font-size:11px!important;letter-spacing:.09em!important;gap:4px!important}#app#app header.shead button.samount{font-size:11px!important}html body>nav:not([hidden]) button{font-size:11px!important}#app .sline b{display:none}}\n@layer ctPremium{\n html body>nav:not([hidden]) button{background:transparent!important;border-radius:0!important}\n html body>nav:not([hidden]) button.on{color:#39b4fa!important;background:linear-gradient(0deg,#0d2437,transparent)!important}\n #app header.shead button.samount{background:none!important;border:none!important;color:#56bfff!important;box-shadow:none!important;padding:0!important}\n #app .sactions button.ob,#app .screate button{color:#c2e4ff!important;background:#122639!important;border:1px solid #23435c!important}\n #app .sactions button.ob:first-child{color:#061827!important;background:#3eb4f6!important;border:0!important}\n #app .screate button:last-child,#app .sactions button.ob:last-child{background:#161f29!important;color:#f3f7fc!important;border-color:#2b3b49!important}\n #app .oh .oa{background:linear-gradient(110deg,#102f48,#101d2c)!important;border:1px solid #279eda!important}\n #app .oh .oa svg{color:#42baff!important}\n #app .oh .club,#app .card{background:#151c24!important;border-color:#293542!important}\n #app .osearch input[type=search]{outline:none!important;background:transparent!important;box-shadow:none!important;border:0!important}\n #app .danger,.desk5 .danger{color:#ffa8ad!important;background:#381e27!important}\n #app .blue,.desk5 .blue{background:#38a9e8!important;color:#061523!important}\n #app .snews{background:#151c24!important;border:1px solid #293542!important}\n}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Не совпадает версия: '+a[:65])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL STUDIO 2' in s:raise ValueError('Уже установлено')
    for k in ('adj5(', 'ct_staff_money5','BEGIN IMMEDIATE','onAir.get('):
        if k not in s:raise ValueError('Не найден '+k)
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," if(a.op==='orbitStart'){",""" if(['orbitLedger','orbitSpend','orbitStats'].includes(a.op))return studioOps(u,a,admin,web)
 if(a.op==='orbitStart'){""")
    s=once(s,"if(a.target==='academy'){","""if(a.target==='deposit'){
   target='deposit';payload={cents:studioCents(a.cents)};name='Пополнение · '+(a.cents/100).toFixed(2)+' USDT'
  }else if(a.target==='academy'){""")
    s=once(s,"  if(target==='academy'){","""  if(target==='deposit'){
   const p=JSON.parse(q.payload),n=studioCents(a.cents)
   check(n===p.cents||a.correct===true,'Подтверди исправление суммы')
   studioEntry(q.owner,u,'deposit:'+q.id,n,'Пополнение TRC20 · '+q.txid)
   reason='Зачислено '+(n/100).toFixed(2)+' USDT'
   run('UPDATE ct_orbit SET payload=? WHERE id=?',JSON.stringify({...p,credited:n}),q.id)
  }else if(target==='academy'){""")
    s=s.replace('Проверь перевод и аккаунт','Проверь зачисление, TXID и аккаунт')
    return once(s,"(ok?(target==='academy'?", "(ok?(target==='deposit'?reason:target==='academy'?")
def client(s):
    s=once(s,"const tabs=['clubs','profile'];","const tabs=['clubs','discover','streams','profile'];")
    s=once(s,"clubs:'Мои клубы',","clubs:'Мои клубы',discover:'Лента',")
    s=once(s,"icon(k==='streams'?'events':k)","icon(k==='streams'?'events':k==='discover'?'info':k)")
    s=once(s,"if(page==='discover')return home()","if(page==='discover')return studioFeed()")
    s=once(s,"['clubs','author','profile','streams'].includes(k)","['clubs','author','profile','streams','discover','academy'].includes(k)")
    s=once(s,"const activeTab=tabs.includes(page)?page:'clubs';","const activeTab=tabs.includes(page)?page:['staff','help','author'].includes(page)?'profile':'clubs';")
    s=once(s," ctMultiMount();" if " ctMultiMount();" in s else " const bottomNav=$('nav');"," studioMount();\n const bottomNav=$('nav');")
    s=s.replace("s.week?'Продолжить обучение':'Создайте свой клуб'", "s.week?'Продолжить обучение':'Обучение авторов'").replace("'7 дней бесплатно')","'Academy · 7 дней бесплатно')").replace('<h2>Создайте свой клуб</h2><p>По одному','<h2>Обучение авторов</h2><p>По одному')
    s=once(s,"<div class=\"os\">${n} ${title}</div>", """<div class="os">${n} ${title}</div>
 <div class="screate">${data.webMode?orbitButton('new','＋ Создать клуб <small>99 USDT / 30 дней</small>'):nav('author','Кабинет автора')}${data.webMode?nav('author','Управление'):''}</div>""")
    s=s.replace("${nav('author','Кабинет автора')}${nav('streams','Эфиры')}${nav('discover','Лента и клубы')}","")
    s=s.replace('Учётный остаток. Покупка и вывод с него не подключены.','Для подписок и донатов в веб-версии.')
    s=once(s,"target==='academy'?'Academy · 7 дней':target?", "target==='deposit'?'Пополнение баланса':target==='academy'?'Academy · 7 дней':target?")
    s=once(s,"form.querySelector('h3').textContent=target===","""if(target==='deposit'){
    form.querySelector('h3').textContent='Сколько зачислить?'
    form.querySelector('h2').outerHTML='<label>Сумма в USDT<input required name="deposit" min="0.01" max="1000000" step="0.01" type="number" inputmode="decimal"></label>'
   }else form.querySelector('h3').textContent=target===""")
    s=once(s,"     txid:v.get('txid').trim().toLowerCase(),\n     cover:", "     cover:")
    s=once(s,"wallet:info.wallet,proof:await readImage", "txid:v.get('txid').trim().toLowerCase(),cents:Math.round(Number(v.get('deposit'))*100),wallet:info.wallet,proof:await readImage")
    s=once(s,"q.target==='academy'?'Обучение · 7 дней'", "q.target==='deposit'?'Баланс клиента':q.target==='academy'?'Обучение · 7 дней'")
    s=once(s,'<p>99 USDT · TRC20</p>',"""<p>${q.target==='deposit'?fee(p.cents):'99 USDT'} · TRC20</p>${p.credited?'<p>Зачислено '+fee(p.credited)+'</p>':''}""")
    s=s.replace('Проверил зачисление 99 USDT на кошелёк, TXID и материалы','Проверил сумму зачисления, адрес, TXID и материалы')
    s=once(s,"+orbitButton('reject','Отклонить'", "+(q.target==='deposit'?orbitButton('correct','Исправить сумму и зачислить'):'')+orbitButton('reject','Отклонить'")
    s=once(s,"if(['approve','reject'].includes(ob)){","if(['approve','correct','reject'].includes(ob)){")
    s=once(s,"const approve=ob==='approve',reason=", "const approve=ob!=='reject',reason=")
    s=once(s,"await request({op:'orbitReview',id:q.id,","""let cents=q.payload?.cents
 if(ob==='correct'){
  const input=prompt('Фактически поступило USDT',String(cents/100))?.trim().replace(',','.')
  if(!input)return
  if(!/^\\d{1,7}(\\.\\d{1,2})?$/.test(input))throw Error('Проверь сумму')
  cents=Math.round(Number(input)*100)
  if(!confirm('Зачислить '+fee(cents)+' на ID '+q.owner+'?'))return
 }
 await request({op:'orbitReview',cents,correct:ob==='correct',id:q.id,""")
    s=s.replace('Заявки · Клубы и Academy','Заявки · Клубы, пополнения и Academy')
    s=once(s,"function employees(){", "function employees(){if(ticket&&panel&&panel.access==='admin')return studioAdmin();return studioLegacy()}\nfunction studioLegacy(){")
    s=once(s,"function testPaymentButton(x){","""function testPaymentButton(x){
 if(data.webMode&&!x.sub&&x.price>0)return orbitButton('subscribe','Подписаться · '+fee(x.price),x.id,'blue')
""")
    s=once(s,'<button class="action" id="sound">',"""${data.webMode&&!clubs.some(y=>y.id===club&&owner(y))?orbitButton('tip','Поддержать автора',club):''}<button class="action" id="sound">""")
    s=once(s,"if(ob==='old')","if(['subscribe','tip','ledger','deposit','payout','queue','people','legacy','prior'].includes(ob))return await studioClick(ob,key)\n if(ob==='old')")
    s=once(s,"const existing=document.getElementById('ctPaymentAdminButton');","if(data?.orbit)return;const existing=document.getElementById('ctPaymentAdminButton');")
    s=once(s,"const {d,body,err}=ctMultiDialog('Клубы и Academy')","const {d,body,err}=ctMultiDialog('Заявки и клубы')")
    s=once(s,"let catalog=[]","let catalog=[],filter='all'")
    s=once(s,"body.innerHTML=orbitButton('week'", """body.innerHTML='<select aria-label="Тип заявки"><option value="all">Все заявки</option><option value="club">Клубы и продления</option><option value="deposit">Пополнения</option><option value="academy">Обучение</option></select>'+orbitButton('week'""")
    s=once(s,"const rows=r.items.filter(x=>(x.status==='pending')===!i)","const rows=r.items.filter(x=>(x.status==='pending')===!i&&(filter==='all'||filter===(['academy','deposit'].includes(x.target)?x.target:'club')))")
    s=once(s,"body.querySelector('input').oninput=ev=>{ev.stopPropagation();for(const x of body.querySelectorAll('article'))", """const pick=body.querySelector('select');pick.value=filter;pick.onchange=()=>{filter=pick.value;load().catch(x=>err.textContent=x.message)}
 body.querySelector('input').oninput=ev=>{ev.stopPropagation();for(const x of body.querySelectorAll('article'))""")
    s=once(s,"const {owned,requests}=data.orbit","const owned=data.orbit.owned,requests=data.orbit.requests.filter(x=>x.target!=='deposit')")
    s=once(s,"if(!approve&&!reason)return","if(!approve&&!reason)return")
    s=once(s,"notify('Заявка и оплата отправлены администратору')","notify(target==='deposit'?'Пополнение на проверке':'Заявка отправлена администратору')")
    return s+'\n'+UI
import os,sys,subprocess as sp,sqlite3,time,tempfile,shutil,urllib.request,json,fcntl
from pathlib import Path
def require(ok,msg):
    if not ok:raise ValueError(msg)
def get(url,timeout=5):
    with urllib.request.urlopen(url,timeout=timeout) as r:return r.read(3000000)
def deploy():
    require(os.geteuid()==0,'Запусти в root-консоли DigitalOcean')
    lock=open('/run/lock/continental-multi-clubs.lock','w');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    service='continental.service'
    pid=sp.check_output(['systemctl','show','-p','MainPID','--value',service],text=True).strip()
    require(pid.isdigit() and int(pid)>0,'Служба CONTINENTAL не работает')
    proc=Path('/proc')/pid;root=(proc/'cwd').resolve()
    require(root==Path('/opt/continental/app'),'Неизвестная папка проекта')
    env=dict(x.split(b'=',1) for x in (proc/'environ').read_bytes().split(b'\0') if b'=' in x)
    dbpath=(root/Path(env.get(b'DB',b'./clubs.sqlite').decode())).resolve()
    base='http://127.0.0.1:'+env.get(b'PORT',b'8080').decode()
    require(dbpath.is_file() and get(base+'/health')==b'ok','Служба или база недоступна')
    source=(root/'server.mjs').read_text();client_source=(root/'app.js').read_text()
    require('CONTINENTAL STAFF 5' in source and 'CONTINENTAL STAFF 5' in client_source,'Текущая версия не STAFF 5. Обновление не применяется.')
    require((root/'multi-clubs.mjs').is_file(),'Не найден multi-clubs.mjs')
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True) as src:
        tables={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        require({'ct_staff_money5','ct_orbit','sales','ct_author_periods','ct_pay_orders','people','clubs','forms'}<=tables,'Проверь структуру базы данных')
    new={'server.mjs':server(source),'app.js':client(client_source),'style.css':(root/'style.css').read_text()+'\n'+CSS}
    for n in ['platform.html','index.html']:
        if (root/n).is_file():
            old=(root/n).read_text()
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=studio2',old)
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        for n,b in new.items():(t/n).write_text(b)
        for n in ['server.mjs','app.js']:sp.run(['node','--check',str(t/n)],check=True)
    backup=Path('/opt/continental/multi-club-backups')/str(time.time_ns());backup.mkdir(mode=0o700,parents=True)
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True,timeout=15) as src,sqlite3.connect(backup/'continental.sqlite') as dst:
        src.backup(dst)
        require(dst.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка резервной копии')
    for n in new:
        if (root/n).exists():shutil.copy2(root/n,backup/n)
    print('Резервная копия:',backup,flush=True)
    def restart():
        sp.run(['systemctl','restart',service],check=True)
        for _ in range(20):
            time.sleep(1)
            try:
                if get(base+'/health',2)==b'ok':return
            except OSError:pass
        raise ValueError('Сервер не отвечает')
    try:
        for n,body in new.items():
            with tempfile.NamedTemporaryFile(dir=root,delete=False,mode='w') as output:output.write(body)
            p=Path(output.name)
            shutil.copymode(root/n,p);st=(root/n).stat();os.chown(p,st.st_uid,st.st_gid)
            p.replace(root/n)
        restart()
        require(b'CONTINENTAL STUDIO 2' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
        with sqlite3.connect(dbpath,timeout=10) as c:
            require(c.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка проверки SQLite')
            require(c.execute("SELECT count(*) FROM sqlite_master WHERE name='ct_staff_money5'").fetchone()[0]==1,'Модуль не запущен')
        req=urllib.request.Request(base+'/api',data=b'{"action":{"op":"orbitQueue"}}',headers={'Content-Type':'application/json'})
        try:
            with urllib.request.urlopen(req,timeout=5) as r:require(r.status>=400,'Запрос без авторизации не отклонён')
        except urllib.error.HTTPError as e:require(e.code in (400,401,403),'Unexpected API status '+str(e.code))
        print('OK — обновление установлено. Проверены /health, SQLite, app.js и отказ без авторизации.')
    except BaseException:
        print('Ошибка запуска. Восстанавливаю код; новые данные не удаляются.',flush=True)
        for n in new:
            if (backup/n).exists():shutil.copy2(backup/n,root/n)
            else:(root/n).unlink(missing_ok=True)
        restart()
        raise
if __name__=='__main__':
    try:deploy()
    except Exception as e:
        print('СТОП:',str(e)[:350],file=sys.stderr);sys.exit(1)
