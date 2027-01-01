import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Несовместимая версия: '+a[:120])
    return s.replace(a,b,1)
def patch_server(s):
    if 'CONTINENTAL MULTI CLUBS 2' in s:raise ValueError('Обновление уже установлено')
    if 'CONTINENTAL MULTI CLUBS 1' in s:raise ValueError('На сервере версия 1. Нужна отдельная миграция; не заменяю её автоматически.')
    s="import {installMultiClubs} from './multi-clubs.mjs'\n"+s
    s=once(s,'function operate(user,a={},ticket=\'\',web=false,verified=null){',"""// CONTINENTAL MULTI CLUBS 2
const multiClubs=installMultiClubs(db,{allClubs,formFor,saveClub,club,settings:()=>pay.settings(),blocked:(k,v)=>typeof blocked5==='function'&&!!blocked5(k,v),now})
function operate(user,a={},ticket='',web=false,verified=null){""")
    s=once(s,"if(op==='unlock')return {ticket:unlock(u,a.password)}", """const multiResult=multiClubs.operation(u,a,admin,web,verified);if(multiResult)return multiResult
 if(op==='price'&&a.club){
  const target=allClubs().find(x=>x.id===a.club&&String(x.owner)===String(u))
  check(target?.visible,'Клуб недоступен');target.price=money(a.price,1);saveClub(target)
  return operate(user,{op:'load'},ticket,web,verified)
 }
 if(op==='suspend'&&allClubs().filter(x=>x.owner===a.author).length>1)throw Error('Для автора с несколькими клубами используй карточку конкретного клуба в панели управления платформой')
 if(op==='unlock')return {ticket:unlock(u,a.password)}""")
    s=once(s,'const data=update(u,action,ticket,web,verified)',"""const data=update(u,action,ticket,web,verified)
  if(data.user)data.multiClubs=multiClubs.status(u.id)""")
    return s
def patch_client(s,addition):
    if 'CONTINENTAL MULTI CLUBS 2' in s:raise ValueError('Обновление уже установлено')
    if 'CONTINENTAL MULTI CLUBS 1' in s:raise ValueError('На сервере версия 1. Нужна отдельная миграция; не заменяю её автоматически.')
    s=once(s,'const mine=()=>clubs.find(x=>x.owner===user.id)',"""let ctSelectedClub=''
const mine=()=>clubs.find(x=>x.owner===user.id&&x.id===ctSelectedClub)||clubs.find(x=>x.owner===user.id)""")
    s=once(s,' const bottomNav=$('+"'nav'"+');',' ctMultiMount();\n const bottomNav=$('+"'nav'"+');')
    s=once(s,'const a=data.application||{},x=mine()',"""const a=data.application||{},x=mine()
 if(!x&&!a.status&&data.multiClubs?.owned?.length)return '<div class="card">Существующие клубы приостановлены. Для восстановления доступа обратись в поддержку.</div>'+nav('help','Поддержка')""")
    s=once(s,"<form data-op=\"price\" class=\"card\">","<form data-op=\"price\" data-club=\"${e(x.id)}\" class=\"card\">")
    s=once(s,"if(a?.status==='approved'&&data.ownerClub)return;", """if(data.multiClubs?.owned?.length&&(!a||mine()))return;
 if(a?.status==='approved'&&data.ownerClub)return;""")
    s=once(s,"const existing=data.application;\n const editing=!!existing;", """const existing=data.application;
 if(data.multiClubs?.additional&&(!existing||existing.status==='approved'))return ctMultiForm();
 const editing=!!existing;""")
    s=s.replace('data.ownerClub||mine()', 'ctMultiSelected()')
    s=once(s,'function ctBrandSettings(){\n\n const club=data.ownerClub;', 'function ctBrandSettings(){\n\n const club=ctMultiSelected();')
    s=s.replace('club:data.ownerClub.id,','club:ctMultiSelected()?.id,').replace('x=>x.id===data.ownerClub.id','x=>x.id===ctMultiSelected()?.id')
    s=once(s,"data.application?'Кабинет автора':'Стать автором'","(data.application||data.multiClubs?.owned?.length)?'Кабинет автора':'Стать автором'")
    s=once(s,"  data.ownerClub?.visible&&","  (data.multiClubs?.owned?.some(x=>x.visible)||data.ownerClub?.visible)&&")
    s=once(s,' const box=d.querySelector(\'main\'),error=d.querySelector(\'[role=alert]\')',""" if(!notes&&user?.role==='admin'){
  const b=document.createElement('button');b.type='button';b.textContent='Заявки на новые клубы';b.onclick=()=>ctMultiAdmin();d.querySelector('header').after(b);
 }
 const box=d.querySelector('main'),error=d.querySelector('[role=alert]')""")
    s=once(s,"const orderName=o=>o.kind==='author'?", "const orderName=o=>o.kind==='club_setup'?'Создание клуба':o.kind==='author'?")
    s=once(s,"if(o.status==='paid')return ", """if(o.kind==='club_setup'&&o.status==='paid')return '<div class="card"><h3 class="done">Оплата клуба подтверждена</h3><p>Заявка ожидает модерации.</p>'+nav('author','Кабинет автора')+'</div>'
 if(o.status==='paid')return """)
    s=once(s,'${e(orderName(o))} · 30 дней',"${e(orderName(o))}${o.kind==='club_setup'?'':' · 30 дней'}")
    # Legacy archive is supplemented by explicit list in new author panel.
    return s+'\n'+addition+'\n'
