import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Не совпадает версия кода: '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL ORBIT 1' in s:raise ValueError('Уже установлено')
    for a in ['const r5=staff5(u,a,access)','BEGIN IMMEDIATE','saveForm(','pay.settings()','onAir','blocked5(']:
        if a not in s:raise ValueError('Нет компонента '+a)
    anchor="const allClubs=()=>all('SELECT data FROM clubs').map(x=>JSON.parse(x.data)).filter(x=>x.v===3)"
    s=once(s,anchor,'const allClubs=()=>orbitView('+anchor.split('()=>')[1]+')')
    s=once(s,'const multiClubs=installMultiClubs',SERVER+'\nconst multiClubs=installMultiClubs')
    a='const r5=staff5(u,a,access)'
    s=once(s,a,"if(typeof op==='string'&&op.startsWith('orbit'))return orbitAction(String(u),a,admin,web)\n "+a)
    a='const data=update(u,action,ticket,web,verified)'
    return once(s,a,a+"\n  if(data.user)data.orbit=orbitSummary(u.id)")
def client(s):
    s=once(s,"if(page==='clubs')return home()","if(page==='clubs')return orbitHome()\n if(page==='discover')return home()\n if(page==='academy')return orbitSchoolView()")
    s=once(s,"if(page==='author')return author()","if(page==='author')return orbitOwner()")
    s=once(s," ctMultiMount();","")
    s=once(s,"const tabs=authorChat\n  ?['clubs','streams','chat','profile']\n  :['clubs','streams','profile'];","const tabs=['clubs','profile'];")
    s=once(s,"clubs:'Клубы',","clubs:'Мои клубы',")
    s=once(s,"function ctMountSubscriptions(){","function ctMountSubscriptions(){return;")
    s=once(s,"function ctUnifiedAuthorHome(){","function ctUnifiedAuthorHome(){return;")
    s=once(s,"if(document.getElementById('setupProof'))return;","if(data.orbit||document.getElementById('setupProof'))return;")
    s=once(s,"if(ev.target.type==='search'){","if(ev.target.type==='search'&&page==='clubs'&&$('#list')){")
    s=once(s,"const ctx=modal('Создание и настройка клуба');","const ctx=ctMultiDialog(target==='academy'?'Academy · 7 дней':target?'Продлить клуб на 30 дней':'Создание и настройка клуба');")
    s=once(s,'async function continentalAuthorSetup(){',"async function continentalAuthorSetup(target=''){")
    start=s.index('async function continentalAuthorSetup(')
    t=s[start:].replace("'authorSetupInfo'","'orbitInfo'").replace("'submitFullApplication'","'orbitSubmit',target,category:v.get('category')")
    t=once(t,'<h3>Настройки клуба</h3>','<fieldset><h3>Настройки клуба</h3><label>Категория<input name="category" minlength="2" maxlength="60" required></label>')
    t=once(t,'<section class="card">','</fieldset><section class="card">')
    t=once(t,'form.elements.wallet.value=info.wallet;',"""if(target){
   form.querySelector('fieldset').remove()
   form.querySelector('h3').textContent=target==='academy'?'Academy · 7 дней':data.orbit.owned.find(x=>x.id===target).name+' · 30 дней'
   form.querySelector('button[type=submit]').textContent='Подать на рассмотрение'
  }
  form.elements.wallet.value=info.wallet;""")
    t=once(t,"name:v.get('name').trim(),","...(target?{}:{name:v.get('name').trim(),")
    t=once(t,"logo:await readImage(v.get('logo')),","logo:await readImage(v.get('logo'))}),")
    t=once(t,"wallet:info.wallet,","").replace("proof:await readImage","wallet:info.wallet,proof:await readImage")
    s=s[:start]+t
    a="if(!notes&&user?.role==='admin'){"
    s=once(s,a,a+"""const ob=document.createElement('button');ob.textContent='Заявки · Клубы и Academy';ob.onclick=()=>orbitDesk();d.querySelector('header').after(ob);""")
    s=s.replace("b.textContent='Заявки на новые клубы'","b.textContent='Прежние заявки'")
    s=once(s,"if(data.multiClubs?.additional&&(!existing||existing.status==='approved'))return ctMultiForm();","if(!existing||existing.status==='approved')return continentalAuthorSetup();")
    s=once(s,"${data.paymentReady?nav('authorpay/'+x.id,'Оплатить 30 дней'):''}","")
    s=once(s,"if(k==='buy'||k==='authorpay'){","if(k==='authorpay')return continentalAuthorSetup(id)\n if(k==='buy'){")
    s=once(s,"const existing=document.getElementById('ctAuthorArchiveButton');","if(data?.orbit)return;const existing=document.getElementById('ctAuthorArchiveButton');")
    s=once(s,"if(k==='club'&&id){","if(k==='club'&&id){if(clubs.some(x=>owner(x)&&x.id===id))ctSelectedClub=id;")
    s=once(s,"data.authorUntil>Date.now()?'Оплачен до '+stamp(data.authorUntil):'Период не оплачен'","(data.orbit.owned.find(y=>y.id===x.id)?.expiry||data.authorUntil)>Date.now()?'Оплачен до '+stamp(data.orbit.owned.find(y=>y.id===x.id)?.expiry||data.authorUntil):'Период не оплачен'")
    return s+'\n'+UI
