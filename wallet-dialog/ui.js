// CONTINENTAL WALLET 3
async function wallet3(){
 const {d,body,err}=ctMultiDialog('Кошелёк')
 d.classList.add('wallet3')
 const show=()=>{
 body.innerHTML=`<section class="w3total"><small>Баланс клиента</small><strong>${fee(user.credit5)}</strong><small>Заработок к выводу · ${fee(data.available)}</small></section>
 <div class="w3actions"><button type="button" data-wallet="deposit">Пополнить</button><button type="button" data-wallet="payout">Вывод</button><button type="button" data-wallet="ledger">История</button></div>
 <div class="w3note" aria-live="polite"></div>`
 }
 show()
 body.onclick=async ev=>{
  const b=ev.target.closest('[data-wallet]');if(!b)return
  ev.stopPropagation()
  const key=b.dataset.wallet
  b.disabled=true;err.textContent=''
  try{
   if(key==='help'){d.close();await go('help');return}
   if(key==='deposit'&&!data.webMode){
    body.querySelector('.w3note').innerHTML='<b>Пополнение в Telegram</b><p>Telegram разрешает оплачивать цифровые услуги только в Stars. Приём Stars не подключён. USDT здесь не принимается.</p><button type="button" data-wallet="help">Вопрос по пополнению</button>'
    return
   }
   await studioClick(key,'')
  }catch(ex){err.textContent=ex.message}finally{b.disabled=false}
 }
 try{
  const r=await request({op:'orbitLedger'})
  if(!d.open)return
  user.credit5=r.balance
  const header=$('.samount b')
  if(header)header.textContent=fee(r.balance)
  body.querySelector('strong').textContent=fee(r.balance)
 }catch(ex){err.textContent=ex.message}
}
function draftCards3(){
 const rows=data.orbit.drafts||[]
 return rows.length?'<h3>Черновики · '+rows.length+'</h3>'+rows.map(x=>`<div class="card"><b>${e(x.name)}</b><small>${stamp(x.updated)}</small><div class="otools">${orbitButton('draft','Продолжить',x.id,'blue')}${orbitButton('discard','Удалить',x.id,'danger')}</div></div>`).join(''):''
}
