import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL MANUAL BALANCE 4' in s:raise ValueError('Уже установлено')
    for a in ['BEGIN IMMEDIATE',"check(admin,'Только для администратора')","q.owner!==u","studioEntry(q.owner,u,'deposit:'+q.id", "const adj5="]:
        if a not in s:raise ValueError('Не найден компонент '+a)
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," if(['orbitInfo','orbitSubmit'].includes(a.op))check(web,", """ const receiptOnly=a.op==='orbitReceipt'
 if(receiptOnly){
  check(a.target==='deposit'&&!a.draft,'Допустим только запрос на проверку пополнения')
  a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid}
 }
 if(!receiptOnly&&['orbitInfo','orbitSubmit'].includes(a.op))check(web,""")
    s=once(s,"  check(a.wallet===wallet,'Реквизиты изменились')","""  check(receiptOnly||a.wallet===wallet,'Реквизиты изменились')
  if(a.target==='deposit'){
   check(/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(wallet),'Администратору нужно проверить адрес')
   balanceProof4(photo('proof'))
  }""")
    s=once(s,"target='deposit';payload={cents:studioCents(a.cents)};name='Пополнение · '","""target='deposit'
   const author=allClubs().some(x=>String(x.owner)===u)
   payload={cents:studioCents(a.cents),source:receiptOnly?'receipt':'web',author}
   name=(author?'Пополнение автора · ':'Пополнение клиента · ')""")
    s=once(s,"if(a.op==='orbitLedger')return {balance:adj5(u,'client'),rows:","if(a.op==='orbitLedger')return {balance:adj5(u,'client'),deposits:balanceHistory4(u),rows:")
    s=once(s,"const r5=staff5(u,a,access)", """ if(op==='desk5money'&&a.kind==='client')throw Error('Изменение клиентского баланса доступно только через подтверждение заявки')
 const r5=staff5(u,a,access)""")
    return s
def client(s):
    start=s.index("   if(key==='help'){d.close();await go('help');return}",s.index('async function wallet3()'))
    end=s.index("   await studioClick(key,'')",start)
    s=s[:start]+s[end:]
    s=once(s,'<small>Баланс клиента</small><strong>','<small>Баланс для подписок и донатов</small><strong>')
    s=once(s,"    form.querySelector('h3').textContent='Сколько зачислить?'","""    form.classList.add('proof4')
    form.querySelector('h3').textContent='Проверка перевода'
    form.querySelector('h3').insertAdjacentHTML('afterend','<small>Укажи точную сумму перевода, прикрепи скриншот и введи TXID. Баланс изменится после проверки администратором.</small>')
    if(!data.webMode){
     form.elements.wallet.closest('label').remove()
     form.querySelector('#ctCopyAuthorWallet').remove()
     form.querySelector('section p').textContent='Для уже выполненного перевода'
    }
    const preview=document.createElement('img')
    preview.hidden=true;preview.alt='Скриншот перевода'
    form.elements.proof.after(preview)
    form.elements.proof.onchange=async()=>{
     const f=form.elements.proof.files[0]
     preview.hidden=true;ctx.err.textContent=''
     if(!f)return
     try{preview.src=await readImage(f);preview.hidden=false}
     catch(ex){ctx.err.textContent=ex.message;form.elements.proof.value=''}
    }""")
    s=once(s,"form.querySelector('button[type=submit]').textContent='Подать на рассмотрение'","form.querySelector('button[type=submit]').textContent=target==='deposit'?'Отправить администратору':'Подать на рассмотрение'")
    s=once(s,"op:saving?'orbitDraftSave':'orbitSubmit',draft,", "op:saving?'orbitDraftSave':target==='deposit'&&!data.webMode?'orbitReceipt':'orbitSubmit',draft,")
    s=once(s,"  const title=kind==='author'?'Баланс автора к выводу':'Внутренний баланс клиента'", """  if(kind==='client')return '<article><b>Баланс · '+cash(prev)+'</b><small>Пополнение только через проверку чека и TXID</small></article>'
  const title='Баланс автора к выводу'""")
    s=once(s,"<p>Автор · ${e(q.owner)} · ${stamp(q.created)}</p>","<p>ID · ${e(q.owner)} · ${stamp(q.created)}</p>")
    s=once(s,"q.target==='deposit'?'Баланс клиента':","q.target==='deposit'?'Баланс для подписок и донатов':")
    s=once(s,"q.target?'Подтвердить оплату':'Оплачено · опубликовать'","q.target==='deposit'?'Оплата пришла · зачислить '+fee(p.cents):q.target?'Подтвердить оплату':'Оплачено · опубликовать'")
    s=once(s,"Проверил сумму зачисления, адрес, TXID и материалы","Проверил зачисление, сумму, адрес, отправителя и TXID")
    start=s.index(' const requests=data.orbit.requests.filter',s.index("async function studioClick("))
    end=s.index(' return\n }',start)
    s=s[:start]+""" const rows=r.deposits||[]
 body.innerHTML='<h2>'+fee(r.balance)+'</h2><h3>Пополнения</h3>'+(balanceRows4(rows)||empty('Заявок пока нет'))+
 '<h3>Операции по балансу</h3>'+ (r.rows.map(x=>'<article><b>'+(x.delta>0?'+':'')+fee(x.delta)+'</b><p>'+e(x.reason)+'</p><small>'+stamp(x.at)+' · остаток '+fee(x.result)+'</small></article>').join('')||empty('Операций пока нет'))
"""+s[end:]
    return s+'\n'+UI
