import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:55])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL DEPOSIT ADDRESS 5' in s:raise ValueError('Уже установлено')
    if 'BEGIN IMMEDIATE' not in s:raise ValueError('Нужна поддержка транзакций')
    s=once(s,"function orbitAction(",SERVER+"\nfunction orbitAction(")
    s=once(s,"a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid}", "a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid,revision:a.revision,wallet:a.wallet}")
    s=once(s," const wallet=pay.settings()?.wallet||'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'", """ if(['orbitDepositAddress','orbitSetDepositAddress'].includes(a.op))return depositSettings5(u,a,admin)
 const wallet=a.op==='orbitSubmit'&&a.target==='deposit'?submittedDeposit5(u,a):pay.settings()?.wallet||'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'""")
    s=once(s,"payload={cents:studioCents(a.cents),source:receiptOnly?", "payload={revision:a.revision,cents:studioCents(a.cents),source:receiptOnly?")
    s=once(s,"return {...q,payload:JSON.parse(q.payload)}","return {...q,previousWallet:q.target==='deposit'&&q.wallet!==currentDeposit5().wallet,payload:JSON.parse(q.payload)}")
    return s
def client(s):
    s=once(s,"const info=data.webMode?await request({op:'orbitInfo'}):{wallet:''}", "const info=target==='deposit'?await request({op:'orbitDepositAddress'}):data.webMode?await request({op:'orbitInfo'}):{wallet:''}")
    start=s.index("    if(!data.webMode){\n     form.elements.wallet.closest('label').remove()")
    end=s.index("    const preview=",start)
    s=s[:start]+"    showDeposit5(form,info)\n"+s[end:]
    s=once(s,"  if(form.elements.wallet)body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{","  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{")
    s=once(s,"    form.elements.wallet.select();", """     if(target==='deposit'){
      const range=document.createRange();range.selectNodeContents(form.querySelector('.deposit5 code'))
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range)
     }else form.elements.wallet.select();""")
    s=once(s,"wallet:info.wallet,proof:await readImage(v.get('proof'))","revision:info.revision,wallet:info.wallet,proof:await readImage(v.get('proof'))")
    s=once(s," if(ob==='wallet')return await wallet3()", " if(ob==='depositSettings')return await editDeposit5()\n if(ob==='wallet')return await wallet3()")
    s=once(s,"${orbitButton('queue','Заявки, пополнения и клубы','','blue')}","""${orbitButton('queue','Заявки, пополнения и клубы','','blue')}
 ${orbitButton('depositSettings','Кошелёк пополнений · USDT TRC20')}""")
    s=once(s,"<p>${e(q.wallet)}</p><p>TXID", """${q.previousWallet?'<b>Прежний адрес. Проверь поступление именно на него.</b>':''}<p>${e(q.wallet)}</p><p>TXID""")
    s=once(s,"target==='deposit'?'Отправить администратору'","target==='deposit'?'Отправить в обработку'")
    s=once(s,"  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{","""  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{
   if(target==='deposit'){
    try{
     const latest=await request({op:'orbitDepositAddress'})
     if(latest.revision!==info.revision){
      ctx.err.textContent='Адрес изменился. Если уже оплатили, отправьте чек в этой форме. Для нового перевода откройте пополнение заново.'
      form.querySelector('.deposit5 code').textContent='Прежний адрес · '+info.wallet
      form.querySelector('#ctCopyAuthorWallet').disabled=true
      form.querySelector('.deposit5 code').after(ctx.err)
      return
     }
    }catch(ex){ctx.err.textContent=ex.message;return}
   }""")
    s=once(s,'<h2>Приём USDT TRC20</h2>', '<h2>Другие платежи USDT TRC20</h2><small>Адрес пополнения баланса настраивается отдельно в разделе «Кошелёк пополнений».</small>')
    return s+'\n'+UI
