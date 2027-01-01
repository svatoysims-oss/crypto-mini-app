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
