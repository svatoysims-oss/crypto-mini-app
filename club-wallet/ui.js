// CONTINENTAL CLUB WALLET 6
function clubFee6(form,info,target){
 const section=form.elements.wallet.closest('section')
 showDeposit5(form,info)
 section.classList.add('clubFee6')
 const club=target&&data.orbit.owned.find(x=>x.id===target)
 section.querySelector('h3').textContent=target?'Продление · '+club.name:'Подписка на создание клуба'
 section.querySelector('h2').textContent='99 USDT / 30 дней'
 const note=document.createElement('small')
 note.textContent=(target?'Продление на 30 дней после проверки. Неиспользованные дни сохраняются.':'Клуб откроется на 30 дней после подтверждения администратором.')+' Оплата за один клуб. Без автосписания.'
 section.querySelector('h2').after(note)
 const preview=document.createElement('img')
 preview.hidden=true;preview.alt='Скриншот оплаты'
 const proof=form.elements.proof
 proof.after(preview)
 let url
 const release=()=>{if(url)URL.revokeObjectURL(url);url=null}
 form.closest('dialog').addEventListener('close',release,{once:true})
 proof.onchange=()=>{
  release()
  const file=proof.files[0]
  preview.hidden=true
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))return
  url=URL.createObjectURL(file);preview.src=url;preview.hidden=false
 }
 form.querySelector('button[type=submit]:not([data-save-only])').textContent=target?'Отправить на продление':'Отправить на рассмотрение'
}
