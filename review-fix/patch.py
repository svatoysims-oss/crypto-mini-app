import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Проверь версию исходников: '+a[:70])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL REVIEW 7' in s:raise ValueError('Обновление уже установлено')
    for k in ['BEGIN IMMEDIATE','ROLLBACK','function studioEntry','function clubReceipt6','function balanceHistory4']:
        if k not in s:raise ValueError('Не найден компонент '+k)
    s=once(s,"check(!old||old.status==='approved','Сначала заверши проверку основной анкеты автора')","""const replace7=!target&&['pending','returned'].includes(old?.status)&&!allClubs().some(c=>c.owner===q.owner)
  check(!old||old.status==='approved'||replace7,'Проверьте статус автора. Публикация запрещена.')
  if(replace7){
   db.exec('CREATE TABLE IF NOT EXISTS ct_form_archive7(request TEXT PRIMARY KEY,uid TEXT,data TEXT)')
   run('INSERT INTO ct_form_archive7 VALUES(?,?,?)',q.id,q.owner,JSON.stringify(old))
  }""")
    s=once(s,'if(!old)saveForm({id:q.owner','if(!old||replace7)saveForm({id:q.owner')
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," if(a.op==='orbitStart'){", """ if(a.op==='orbitBalance7')return {balance:adj5(u,'client'),pending:!!one("SELECT 1 FROM ct_orbit WHERE owner=? AND target='deposit' AND status='pending'",u),seq:one("SELECT COALESCE(MAX(COALESCE(reviewed,created)),0) n FROM ct_orbit WHERE owner=? AND target='deposit'",u).n}
 if(a.op==='orbitStart'){""")
    s=once(s,"if(a.op==='orbitDetail')return {...q,", "if(a.op==='orbitDetail')return {...q,audit:q.target==='deposit'&&q.status==='approved'?creditAudit7(q):null,")
    s=once(s,"check(a.op==='orbitReview'&&q.status==='pending'&&q.owner!==u,'Проверь статус и владельца заявки')","""check(a.op==='orbitReview','Неизвестная операция')
 check(q.status==='pending','Заявка уже обработана. Проверь архив.')
 check(q.owner!==u,'Нельзя подтвердить свою заявку')""")
    s=once(s,"studioEntry(q.owner,u,'deposit:'+q.id,n,'Пополнение TRC20 · '+q.txid)","applyDeposit7(q,u,n)")
    s=once(s,"saveClub(x);target=x.id","saveClub(x);target=x.id;check(raw(target)?.visible,'Не удалось опубликовать клуб')")
    s=once(s,"run('UPDATE ct_orbit SET status=?,target=?,reviewed=?,reviewer=?,reason=? WHERE id=?',ok?'approved':'rejected',target,now(),u,reason,q.id)", """check(run("UPDATE ct_orbit SET status=?,target=?,reviewed=?,reviewer=?,reason=? WHERE id=? AND status='pending'",ok?'approved':'rejected',target,now(),u,reason,q.id).changes===1,'Заявка уже обработана')
 const audit7=ok&&target==='deposit'?creditAudit7(one('SELECT * FROM ct_orbit WHERE id=?',q.id)):null
 if(audit7)check(audit7.posted,'Запись в журнале не совпадает с заявкой')""")
    return once(s,'return {reviewed:q.id}',"return {reviewed:q.id,owner:q.owner,target,status:ok?'approved':'rejected',...audit7}")
def client(s):
    s=once(s,'type="submit" data-save-only formnovalidate','type="button" data-save-only')
    s=once(s,"target?'Отправить на продление':'Отправить на рассмотрение'","target?'Отправить на продление':'Подать на одобрение'")
    i=s.index('  form.onsubmit=async ev=>{',s.index('if(![\'academy\',\'deposit\'].includes(target))clubFee6'))
    j=s.index("   err.textContent='';",i)
    s=s[:i]+"""  form.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();submitSetup7(false)}
  const saveOnly=form.querySelector('[data-save-only]')
  if(saveOnly)saveOnly.onclick=()=>submitSetup7(true)
  async function submitSetup7(saving){
   const err=form.querySelector('.ctAuthorError')
   if(form.dataset.busy)return
   form.dataset.busy='1'
   const buttons=form.querySelectorAll('[type=submit],[data-save-only]')
   for(const el of buttons)el.disabled=true
"""+s[j:]
    i=s.index('async function orbitDesk(){')
    j=s.index(" if(ob==='detail'){",i)
    k=s.index(' try{await load()}catch(x){err.textContent=x.message}',j)
    s=s[:i]+s[i:j].replace("d.dataset.desk5='1'","d.dataset.desk5='1';d.classList.add('review7')").replace('ev.stopPropagation();b.disabled=true;',"""ev.stopPropagation();if(d.dataset.busy)return
 d.dataset.busy='1';b.disabled=true;""")+r""" if(ob==='detail'){
  q=await request({op:'orbitDetail',id:key})
  body.innerHTML=reviewCard7(q);d.scrollTop=0;return
 }
 if(['approve','correct','reject'].includes(ob)){
  if(!q||q.id!==key||q.status!=='pending')throw Error('Откройте заявку заново')
  const approve=ob!=='reject',reason=approve?'':body.querySelector('[data-reason]').value.trim()
  if(!approve&&reason.length<2)throw Error('Укажите причину отказа')
  let cents=q.payload.cents
  if(ob==='correct'){
   const input=body.querySelector('[data-actual]').value.trim().replace(',','.')
   if(!/^\d{1,7}(\.\d{1,2})?$/.test(input)||Number(input)<=0)throw Error('Введите сумму в USDT, до двух знаков после запятой')
   cents=Math.round(Number(input)*100)
  }
  const r=await request({op:'orbitReview',id:q.id,txid:q.txid,checked:approve,approve,cents,correct:ob==='correct',reason})
  if(r.reviewed!==q.id||approve&&q.target==='deposit'&&!r.posted)throw Error('Проверьте результат в архиве перед повторной попыткой')
  const msg=!approve?'Заявка отклонена':q.target==='deposit'?'Зачислено '+fee(r.amount)+' · ID '+q.owner+' · баланс '+fee(r.balance):q.target==='academy'?'Доступ открыт на 7 дней':q.target?'Подписка продлена на 30 дней':'Клуб «'+q.name+'» опубликован на 30 дней'
  q=null
  body.innerHTML='<div class="success7" role="status">'+e(msg)+'</div>'+orbitButton('back','К заявкам')
  d.scrollTop=0
  if(page==='staff')loadPanel().catch(x=>err.textContent='Обновите сводку. '+x.message)
  return
 }
 await load();d.scrollTop=0
 }catch(x){err.textContent=x.message;err.scrollIntoView({block:'nearest'})}finally{delete d.dataset.busy;b.disabled=false}
 }
"""+s[k:]
    s=once(s,"    ctx.d.close();\n    document.querySelector('dialog.wallet3')", "    if(target==='deposit')pending7=true\n    ctx.d.close();\n    document.querySelector('dialog.wallet3')")
    i=s.index(' const rows=r.deposits||[]')
    j=s.index(' return\n }',i)
    return s[:i]+" d.dataset.history7='1';body.innerHTML=history7(r)\n"+s[j:]+'\n'+UI+'\n'
