// CONTINENTAL DEPOSIT ADDRESS 5
async function editDeposit5(){
 const {d,body,err}=ctMultiDialog('Кошелёк пополнений')
 d.classList.add('sheet3');d.dataset.desk5='1'
 try{
 const cur=await request({op:'orbitDepositAddress'})
 body.innerHTML=`<form class="stack deposit5"><small>Действующий адрес · USDT TRC20</small>
 <code>${e(cur.wallet)}</code><small>Обновлён ${stamp(cur.changed)}</small>
 <label>Новый публичный адрес<input required autocomplete="off" spellcheck="false" autocapitalize="none" name="address" pattern="T[1-9A-HJ-NP-Za-km-z]{33}" minlength="34" maxlength="34"></label>
 <p>Изменится адрес новых пополнений клиентов и авторов. В ранее поданных заявках останется прежний адрес.</p>
 <button type="submit" class="action primary">Сохранить адрес</button></form>`
 const f=body.querySelector('form')
 f.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation()
  const wallet=f.elements.address.value.trim(),b=f.querySelector('button')
  if(b.disabled)return
  if(!confirm('Заменить адрес пополнений USDT TRC20?\n\nБыло\n'+cur.wallet+'\n\nСтанет\n'+wallet))return
  b.disabled=true;err.textContent=''
  try{
   const saved=await request({op:'orbitSetDepositAddress',revision:cur.revision,wallet})
   body.innerHTML='<div class="deposit5"><b>Адрес сохранён</b><code>'+e(saved.wallet)+'</code><small>Действует для новых пополнений</small></div>'
  }catch(ex){err.textContent=ex.message;b.disabled=false}
 }
 }catch(ex){err.textContent=ex.message}
}
function showDeposit5(form,info){
 const field=form.elements.wallet
 const section=field.closest('section')
 section.classList.add('deposit5')
 const label=field.closest('label')
 label.replaceChildren()
 const caption=document.createElement('b')
 caption.textContent=data.webMode?'Кошелёк CONTINENTAL':'Адрес получателя для сверки с чеком'
 const address=document.createElement('code')
 address.textContent=info.wallet
 field.type='hidden'
 label.append(caption,address,field)
 const copy=form.querySelector('#ctCopyAuthorWallet')
 const network=section.querySelector('p')
 network.textContent='USDT · TRON (TRC20)'
 if(!data.webMode)copy.remove()
 else copy.textContent='Скопировать адрес'
 form.querySelector('h3').textContent=data.webMode?'Пополнение вручную':'Проверка перевода'
 form.querySelector('button[type=submit]').textContent='Отправить в обработку'
}
