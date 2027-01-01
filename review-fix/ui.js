// CONTINENTAL REVIEW 7
function reviewCard7(q){
 const p=q.payload,deposit=q.target==='deposit',academy=q.target==='academy',newClub=!!p.cover
 const amount=deposit?p.cents:9900
 const heading=deposit?'Пополнение баланса':academy?'Обучение автора':newClub?'Создание клуба':'Продление клуба'
 const action=deposit?'Подтвердить и зачислить '+fee(amount):academy?'Подтвердить и открыть неделю':newClub?'Подтвердить и опубликовать клуб':'Подтвердить и продлить на 30 дней'
 const part=(title,v)=>'<div><small>'+title+'</small><p>'+e(v)+'</p></div>'
 const info=newClub?`<article class="rc7"><h3>Настройки и контент</h3><img alt="Обложка" src="${e(p.cover)}"><img alt="Логотип" width="64" src="${e(p.logo)}">
 ${part('Категория',p.category)}${part('Цена подписки участника',fee(p.price))}${part('Поддержка',p.support||'Не указана')}${part('Описание',p.about)}${part('Пример контента',p.sample)}${part('План работы',p.plan)}</article>`:''
 const bill=`<article class="rc7"><h3>${fee(amount)} · TRC20</h3>${q.previousWallet?'<strong>Прежний адрес. Сверьте получателя.</strong>':''}${part('Получатель',q.wallet)}${part('TXID',q.txid)}
 <img alt="Чек" src="${e(q.proof)}"></article>`
 let actions=''
 if(q.status==='pending'){
  actions=String(q.owner)===String(user.id)?'<p>Свою заявку подтвердить нельзя. Её должен проверить другой администратор.</p>':
   `<div class="rc7"><small>Подтверждаю, что проверил поступление, сумму, отправителя и TXID${newClub?', а также настройки и контент клуба':''}.</small>
   ${orbitButton('approve',action,q.id,'blue')}
   ${deposit?'<details><summary>Исправить сумму</summary><label>Фактически получено, USDT<input data-actual type="text" inputmode="decimal" autocomplete="off"></label>'+orbitButton('correct','Зачислить исправленную сумму',q.id)+'</details>':''}
   <details><summary>Отклонить заявку</summary><textarea data-reason maxlength="400" placeholder="Причина отказа"></textarea>${orbitButton('reject','Отправить отказ',q.id,'danger')}</details></div>`
 }else if(q.status==='rejected')actions=part('Отклонено',q.reason)
 else if(deposit)actions=q.audit?.posted?part('Зачислено',fee(q.audit.amount)+' · текущий баланс '+fee(q.audit.balance)):'<p role="alert">Нет совпадающей записи в журнале. Сверьте операции вручную. ID '+e(q.id)+'</p>'
 else actions='<b>Одобрено · '+stamp(q.reviewed)+'</b>'
 return orbitButton('back','← К списку')+'<h3>'+heading+'</h3><b>'+e(q.name)+'</b><small>ID '+e(q.owner)+' · '+stamp(q.created)+'</small>'+info+bill+actions
}
let syncBusy7=false,pending7
async function syncBalance7(){
 if(syncBusy7||document.hidden||!user?.id||!data?.orbit)return
 const current=user,prev=current.credit5
 syncBusy7=true
 try{
  const r=await request({op:'orbitBalance7'})
  if(user!==current||prev!==user.credit5||!Number.isSafeInteger(r.balance))return
  pending7=r.pending
  const note=document.querySelector('.wallet3 .w3note')
  if(note)note.textContent=''
  user.credit5=r.balance
  for(const el of document.querySelectorAll('.samount b, .w3total strong'))el.textContent=fee(r.balance)
  if(r.balance>prev)notify('Баланс обновлён · '+fee(r.balance))
  const history=document.querySelector('dialog[data-history7] section')
  if(history&&history.dataset.seq!==String(r.seq)){
   const ledger=await request({op:'orbitLedger'})
   if(history.isConnected&&current===user){history.innerHTML=history7(ledger);history.dataset.seq=String(r.seq)}
  }
 }catch(ex){
  const note=document.querySelector('.wallet3 .w3note')
  if(note)note.textContent='Не удалось обновить баланс. '+ex.message
 }finally{syncBusy7=false}
}
function history7(r){
 return '<h2>'+fee(r.balance)+'</h2><h3>Пополнения</h3>'+(balanceRows4(r.deposits||[])||empty('Заявок пока нет'))+'<h3>Операции по балансу</h3>'+(r.rows.map(x=>'<article><b>'+(x.delta>0?'+':'')+fee(x.delta)+'</b><p>'+e(x.reason)+'</p><small>'+stamp(x.at)+' · остаток '+fee(x.result)+'</small></article>').join('')||empty('Операций пока нет'))
}
document.addEventListener('visibilitychange',syncBalance7)
window.addEventListener('focus',syncBalance7)
async function loop7(){
 await syncBalance7()
 const pending=pending7??data?.orbit?.requests?.some(x=>x.target==='deposit'&&x.status==='pending')
 setTimeout(loop7,pending||document.querySelector('dialog.wallet3,dialog[data-history7]')?5000:20000)
}
setTimeout(loop7,5000)
