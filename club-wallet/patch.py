import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:55])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL CLUB WALLET 6' in s:raise ValueError('Уже установлено')
    for k in ['BEGIN IMMEDIATE','const end=Math.max(now(),s?.expiry||0)+2592000000','function submittedDeposit5','function balanceProof4']:
        if k not in s:raise ValueError('Не найден компонент '+k)
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," const receiptOnly=a.op==='orbitReceipt'\n if(receiptOnly){",""" const clubProof=a.op==='orbitClubReceipt'
 const receiptOnly=a.op==='orbitReceipt'||clubProof
 if(clubProof)a=clubReceipt6(a)
 else if(receiptOnly){""")
    s=once(s,"const wallet=a.op==='orbitSubmit'&&a.target==='deposit'?submittedDeposit5(u,a)","const wallet=a.op==='orbitSubmit'&&a.target!=='academy'?submittedDeposit5(u,a)")
    s=once(s,"  check(receiptOnly||a.wallet===wallet,'Реквизиты изменились')","""  check(a.wallet===wallet,'Реквизиты изменились')
  if(a.target!=='academy'&&a.target!=='deposit')balanceProof4(photo('proof'))""")
    s=once(s,'  const key=crypto.randomUUID()\n  run(\'INSERT INTO ct_orbit(', """  if(a.target!=='academy'&&a.target!=='deposit'){
   payload={...payload,cents:9900,days:30,revision:a.revision,source:clubProof?'receipt':'web',kind:target?'renewal':'creation'}
  }
  const key=crypto.randomUUID()
  run('INSERT INTO ct_orbit(""")
    s=once(s,"previousWallet:q.target==='deposit'&&q.wallet!==currentDeposit5().wallet","previousWallet:q.target!=='academy'&&q.wallet!==currentDeposit5().wallet")
    return s.replace('Изменён адрес пополнений CONTINENTAL','Изменён адрес пополнений и оплаты клубов CONTINENTAL')
def client(s):
    s=once(s,"const info=target==='deposit'?await request({op:'orbitDepositAddress'}):","const info=target!=='academy'?await request({op:'orbitDepositAddress'}):")
    start=s.index("   if(data.webMode)fs.insertAdjacentHTML('beforeend','<button class=\"action\" type=\"submit\" data-save-only")
    end=s.index('  if(form.elements.wallet)form.elements.wallet.value=',start)
    s=s[:start]+"""   fs.insertAdjacentHTML('beforeend','<button class="action" type="submit" data-save-only formnovalidate>Сохранить черновик</button>')
  }
  if(!['academy','deposit'].includes(target))clubFee6(form,info,target)
"""+s[end:]
    s=once(s,"   if(target==='deposit'){\n    try{\n     const latest=", "   if(target!=='academy'){\n    try{\n     const latest=")
    s=once(s,"if(target==='deposit'){\n      const range=", "if(target!=='academy'){\n      const range=")
    s=once(s,"const saving=!target&&(!data.webMode||ev.submitter?.hasAttribute('data-save-only'))","const saving=!target&&ev.submitter?.hasAttribute('data-save-only')")
    s=once(s,"op:saving?'orbitDraftSave':target==='deposit'&&!data.webMode?'orbitReceipt':'orbitSubmit'", "op:saving?'orbitDraftSave':data.webMode?'orbitSubmit':target==='deposit'?'orbitReceipt':'orbitClubReceipt'")
    s=once(s,"x.expiry&&data.webMode&&x.state!=='blocked'", "x.expiry&&x.state!=='blocked'")
    s=once(s,"'Подготовь настройки клуба и сохрани черновик. Обучение в Academy необязательно.'","'99 USDT за один клуб на 30 дней. Сохрани черновик или передай чек на проверку.'")
    s=once(s,"orbitButton('renew','Продлить',x.id)","orbitButton('renew','Продлить · 99 USDT',x.id)")
    s=s.replace('Тариф автора · ${fee(data.config.fee)}','Тариф за клуб · 99 USDT')
    s=s.replace('Кошелёк пополнений · USDT TRC20','Кошелёк пополнений и клубов · USDT TRC20').replace("ctMultiDialog('Кошелёк пополнений')","ctMultiDialog('Кошелёк пополнений и клубов')")
    s=s.replace('Изменится адрес новых пополнений клиентов и авторов.', 'Новый адрес будет использоваться для пополнения баланса, создания и продления клубов. Реквизиты Academy останутся прежними.')
    s=s.replace('Заменить адрес пополнений USDT TRC20?', 'Сменить адрес для пополнений, создания и продления клубов?').replace('Действует для новых пополнений','Действует для пополнений, создания и продления клубов')
    s=s.replace("q.target==='academy'?'Обучение · 7 дней':'Продление клуба · 30 дней'", "q.target==='academy'?'Обучение · 7 дней':'Продление клуба · 30 дней'")
    s=once(s,'<p>${e(p.category)} · ${fee(p.price)} · ${e(p.support)}</p>', '<p>Создание клуба · 30 дней</p><p>${e(p.category)} · Подписка участника ${fee(p.price)} · ${e(p.support)}</p>')
    s=once(s," form.querySelector('h3').textContent=data.webMode?'Пополнение вручную':'Проверка перевода'", " section.querySelector('h3').textContent=data.webMode?'Пополнение вручную':'Проверка перевода'")
    s=once(s," form.querySelector('button[type=submit]').textContent='Отправить в обработку'", " form.querySelector('button[type=submit]:not([data-save-only])').textContent='Отправить в обработку'")
    return s+'\n'+UI
