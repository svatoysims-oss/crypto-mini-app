import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Проверь исходники · '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL SKY 8' not in s or 'CONTINENTAL CONTROL 9' in s:raise ValueError('Требуется Sky 8')
    s=once(s,'function staff5(u,a,access){',SERVER+'\nfunction staff5(u,a,access){')
    s=once(s,'const r5=staff5(u,a,access)',"""if(typeof op==='string'&&op.startsWith('nine'))return control9(u,a,access)
 const r5=staff5(u,a,access)""")
    s=once(s,"if(op==='desk5user')return {","if(op==='desk5user')return {canAdmin9:admin&&founder9(u),owner9:uid===String(ADMIN_ID),")
    s=once(s,"check(['support','moderator',''].includes(a.role),'Ошибка роли')","""check(['support','moderator','admin',''].includes(a.role),'Ошибка роли')
  check(u!==uid&&((a.role!=='admin'&&roleFor(uid)!=='admin')||founder9(u)),'Только создатель управляет администраторами')""")
    s=once(s,"const op5=action?.op||'load'","""const op5=action?.op||'load'
  if(op5==='staff'){
   identify9(u,data.access)
   data.creator9=founder9(u)&&data.access==='admin'
   data.primary9=String(u.id)===String(ADMIN_ID)
  }
  if(data.user){data.config9=cfg9();data.study9=student9(String(u.id))}""")
    s=once(s,"if(a.op==='orbitAnswer'){","""if(a.op==='orbitAnswer'){
  check(Number.isInteger(a.day)&&!day9(a.week,a.day+1).items.length,'Используйте тест и задание урока')""")
    return s
def client(s):
    if 'CONTINENTAL SKY 8' not in s or 'CONTINENTAL CONTROL 9' in s:raise ValueError('Требуется интерфейс Sky 8')
    s=once(s,' studioMount();mount8();',' studioMount();mount8();')
    s=once(s,"if(page==='learning'&&document.querySelectorAll)", "mount9()\n if(page==='learning'&&document.querySelectorAll)")
    s=once(s,"if(page==='academy')return orbitSchoolView()","if(page==='academy')return school9()")
    s=once(s,"admin&&r.role!=='admin'?btn('Роль и пароль'","admin&&!r.owner9&&(r.canAdmin9||r.role!=='admin')?btn('Роль и пароль'")
    s=once(s,'<option value="moderator">Модератор</option>',"""${r.canAdmin9?'<option value="admin">Администратор</option>':''}<option value="moderator">Модератор</option>""")
    s=once(s,'· ${role(r.role)} · ${status(r.status)}',"""· ${r.owner9?'Создатель':role(r.role)} · ${status(r.status)}""")
    s=s.replace('По одному уроку и заданию каждый день.', 'Смотрите уроки, проходите тесты и выполняйте практические задания.')
    return s+'\n'+UI+'\n'
