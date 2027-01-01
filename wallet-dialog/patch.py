import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:55])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL WALLET 3' in s:raise ValueError('Обновление уже установлено')
    if 'BEGIN IMMEDIATE' not in s:raise ValueError('Не найдены транзакции')
    s=once(s,'function orbitSummary(u){',SERVER+'\nfunction orbitSummary(u){')
    s=once(s,'return {school:orbitSchool(String(u)),owned,','return {drafts:drafts3(u),school:orbitSchool(String(u)),owned,')
    s=once(s," if(a.op==='orbitStart'){",""" if(['orbitDraftRead','orbitDraftSave','orbitDraftDrop'].includes(a.op))return draft3(u,a,field,photo)
 if(a.op==='orbitStart'){""")
    return once(s,"  return {sent:key}","""  if(a.draft){
   check(!a.target&&Number.isSafeInteger(a.version))
   check(run('DELETE FROM ct_drafts3 WHERE uid=? AND id=? AND version=?',u,a.draft,a.version).changes===1,'Черновик уже отправлен или изменён')
  }
  return {sent:key}""")
def client(s):
    s=once(s,"orbitButton('ledger','<span>Баланс</span>", "orbitButton('wallet','<span>Баланс</span>")
    start=s.index(" if(['clubs','profile','discover','streams'].includes(page)){",s.index('function studioMount()'))
    end=s.index("\n }\n }",start)
    s=s[:start]+s[end+3:]
    s=once(s,"${user.credit5?`<small>Внутренний баланс · ${fee(user.credit5)}</small>`:''}","")
    s=once(s," if(ob==='new'||ob==='renew')", """ if(ob==='wallet')return await wallet3()
 if(ob==='draft')return await continentalAuthorSetup('',key)
 if(ob==='discard'){
  const draft=data.orbit.drafts.find(x=>x.id===key)
  if(!draft||!confirm('Удалить черновик «'+draft.name+'»?'))return
  await request({op:'orbitDraftDrop',draft:key,version:draft.version})
  await api();render();return
 }
 if(ob==='new'||ob==='renew')""")
    s=once(s,"async function continentalAuthorSetup(target=''){","async function continentalAuthorSetup(target='',draft=''){")
    s=once(s,"  const info=await request({op:'orbitInfo'});","""  const stored=draft?await request({op:'orbitDraftRead',draft}):null
  const previous=stored?.payload||{}
  const info=data.webMode?await request({op:'orbitInfo'}):{wallet:''}
""")
    s=once(s,"  form.elements.wallet.value=info.wallet;","""  if(!target){
   const fs=form.querySelector('fieldset')
   for(const key of ['category','name','about','sample','plan','support','price']){
    if(previous[key]!=null)form.elements[key].value=key==='price'?previous[key]/100:previous[key]
   }
   for(const key of ['cover','logo']){
    const input=form.elements[key],preview=document.createElement('img')
    preview.alt=key==='cover'?'Обложка':'Логотип';preview.hidden=true
    input.after(preview)
    if(previous[key]){input.required=false;preview.src=previous[key];preview.hidden=false}
    input.onchange=async()=>{
     try{
      preview.src=input.files.length?await readImage(input.files[0]):previous[key]||''
      preview.hidden=!input.files.length&&!previous[key]
     }catch(ex){ctx.err.textContent=ex.message}
    }
   }
   if(data.webMode)fs.insertAdjacentHTML('beforeend','<button class="action" type="submit" data-save-only formnovalidate>Сохранить черновик</button>')
   else{
    form.querySelector('section').remove()
    fs.insertAdjacentHTML('beforeend','<small>Настройки сохранятся в кабинете. До оплаты и одобрения администратора клуб не публикуется.</small>')
    form.querySelector('[type=submit]').textContent='Сохранить черновик'
   }
  }
  if(form.elements.wallet)form.elements.wallet.value=info.wallet;""")
    s=once(s,"  body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{","  if(form.elements.wallet)body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{")
    s=once(s,"   const err=form.querySelector('.ctAuthorError');","""   const err=form.querySelector('.ctAuthorError')
   const saving=!target&&(!data.webMode||ev.submitter?.hasAttribute('data-save-only'))
   if(form.dataset.busy)return
   form.dataset.busy='1'
   const buttons=form.querySelectorAll('[type=submit]')
   for(const el of buttons)el.disabled=true""")
    s=once(s,"     op:'orbitSubmit',target,category:v.get('category'),","     op:saving?'orbitDraftSave':'orbitSubmit',draft,version:stored?.version,target,category:v.get('category'),")
    s=once(s,"     cover:await readImage(v.get('cover')),","     cover:v.get('cover').size?await readImage(v.get('cover')):previous.cover,")
    s=once(s,"     logo:await readImage(v.get('logo'))}),","     logo:v.get('logo').size?await readImage(v.get('logo')):previous.logo}),")
    s=once(s,"     txid:v.get('txid').trim().toLowerCase(),cents:Math.round(Number(v.get('deposit'))*100),wallet:info.wallet,proof:await readImage(v.get('proof'))","     ...(saving?{}:{txid:v.get('txid').trim().toLowerCase(),cents:Math.round(Number(v.get('deposit'))*100),wallet:info.wallet,proof:await readImage(v.get('proof'))})")
    s=once(s,"notify(target==='deposit'?'Пополнение на проверке':'Заявка отправлена администратору');","notify(saving?'Черновик сохранён':target==='deposit'?'Пополнение на проверке':'Заявка отправлена администратору');")
    start=s.index('async function continentalAuthorSetup')
    end=s.index('window.continentalAuthorSetup=',start)
    s=s[:start]+once(s[start:end],'    b.disabled=false;',"""    delete form.dataset.busy
    for(const el of buttons)el.disabled=false""")+s[end:]
    start=s.index(' const create=data.webMode?',s.index('function orbitOwner()'))
    end=s.index(' owned.map(x=>',start)
    s=s[:start]+""" const create=orbitButton('new','＋ Добавить новый клуб','','blue')
 return `<section class="om"><div class="card"><h2>Мои клубы · ${owned.length}</h2>${create}<small>${data.webMode?'99 USDT за каждый клуб на 30 дней. Каждая заявка проходит отдельную проверку.':'Подготовь настройки клуба и сохрани черновик. Обучение в Academy необязательно.'}</small></div>${draftCards3()}`+
"""+s[end:]
    s=once(s,"mine()?.id===x.id?'К настройкам':'Управлять'","'Настройки'")
    s=once(s,"if(ob==='select'){ctSelectedClub=key;render();$('#orbitSelected').scrollIntoView({block:'start'});return}","if(ob==='select'){ctSelectedClub=key;check(mine()?.id===key,'Клуб недоступен');render();$('#orbitSelected').scrollIntoView({block:'start'});return}")
    s=once(s," const {body,d,err}=ctMultiDialog('Вывод заработка')"," const {body,d,err}=ctMultiDialog('Вывод заработка')")
    s=once(s,"await api({op:'withdraw',amount,wallet});d.close();render();","await api({op:'withdraw',amount,wallet});d.close();document.querySelector('dialog.wallet3')?.close();render();")
    s=once(s,"    ctx.d.close();\n    await api();\n    render();\n    notify(saving?", "    ctx.d.close();\n    document.querySelector('dialog.wallet3')?.close();\n    await api();\n    render();\n    notify(saving?")
    s=once(s," const body=ctx.body;\n body.textContent='Загрузка реквизитов…';"," ctx.d.classList.add('sheet3');const body=ctx.body;\n body.textContent='Загрузка формы…';")
    s=once(s,"const {body}=ctMultiDialog('Клиентский баланс')","const {body,d}=ctMultiDialog('История баланса');d.classList.add('sheet3')")
    s=once(s,"const {body,d,err}=ctMultiDialog('Вывод заработка')","const {body,d,err}=ctMultiDialog('Вывод заработка');d.classList.add('sheet3')")
    return s+'\n'+UI
