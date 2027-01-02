import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Другая версия проекта. Проверь '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL REVIEW 7' not in s or 'CONTINENTAL SKY 8' in s:raise ValueError('Нужна версия Review 7 без Sky 8')
    s=once(s,'function staff5(u,a,access){',SERVER+'\nfunction staff5(u,a,access){')
    s=once(s,"if(op==='desk5money'&&a.kind==='client')throw Error('Изменение клиентского баланса доступно только через подтверждение заявки')","if(op==='register'||op==='consent')consent8(u,a)")
    s=once(s,"if(op==='desk5user')return {","""if(op==='desk5user')return {
  ...(admin?{avatarHidden:!!one('SELECT 1 FROM ct_avatar8 WHERE uid=?',uid),marketing:!!one('SELECT ads FROM people WHERE id=?',uid)?.ads,consent:one('SELECT at FROM ct_consent8 WHERE uid=? ORDER BY seq DESC LIMIT 1',uid)}:{}),""")
    s=once(s,"}else if(op==='desk5money'){","""}else if(op==='desk5avatar'){
  check(admin&&String(u)!==uid&&roleFor(uid)!=='admin'&&typeof a.hide==='boolean','Только администратор может модерировать фото')
  if(a.hide)run('INSERT OR REPLACE INTO ct_avatar8 VALUES(?,?,?,?)',uid,u,reason,now())
  else run('DELETE FROM ct_avatar8 WHERE uid=?',uid)
  const msg=a.hide?'Аватар скрыт в CONTINENTAL':'Аватар восстановлен'
  audit(msg);note(msg+'. '+reason)
 }else if(op==='desk5money'){
  check(admin&&String(u)!==uid,'Только администратор может менять баланс')""")
    return once(s,'const data=update(u,action,ticket,web,verified)','const data=update(u,action,ticket,web,verified)\n  cleanPhotos8(data)')
def client(s):
    if 'CONTINENTAL REVIEW 7' not in s or 'CONTINENTAL SKY 8' in s:raise ValueError('Нужен интерфейс Review 7')
    s=s.replace("${icon('brand')}CONTINENTAL","${brand8()}CONTINENTAL")
    s=once(s,"if(page==='clubs')return orbitHome()","if(page==='clubs')return home8()")
    s=once(s,"if(page==='profile')return profile()","if(page==='profile')return account8()")
    s=once(s,' studioMount();',' studioMount();mount8();')
    s=once(s,'data.registration?register():render()', 'data.registration?welcome8():render()')
    s=once(s,'a.terms=!!a.terms;a.ads=!!a.ads','a.terms=!!a.terms;a.confirm8=a.terms;a.ads=!!a.ads')
    s=once(s,"notify('Настройки сохранены');","user.ads=fd.has('ads');notify('Настройки сохранены');")
    i=s.index("  if(kind==='client')return '<article>")
    j=s.index('  return `<article>',i)
    s=s[:i]+"""  const title=kind==='client'?'Баланс клиента':'Баланс автора к выводу'
"""+s[j:]
    s=once(s,"${money('client',r.client)}${money('author',r.author)}","""${admin?'<article>'+btn('Публичный профиль',()=>ctSocialOpen(uid))+'<b>Рассылка · '+(r.marketing?'включена':'отключена')+'</b>'+(r.consent?'<small>'+date(r.consent.at)+'</small>':'')+(r.role==='admin'?'':btn(r.avatarHidden?'Восстановить аватар':'Скрыть аватар',()=>ask('Аватар в CONTINENTAL','<small>Фото в Telegram останется без изменений.</small>',save('desk5avatar',{hide:!r.avatarHidden}))))+'</article>':''}
  ${admin&&!r.role?money('client',r.client)+money('author',r.author):''}""")
    return s+'\n'+UI+'\n'
