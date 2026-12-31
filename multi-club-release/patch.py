import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Несовместимая версия: '+a[:120])
    return s.replace(a,b,1)
def patch_server(s):
    if 'CONTINENTAL MULTI CLUBS 1' in s:raise ValueError('Обновление уже установлено')
    s="import {installMultiClubs} from './multi-clubs.mjs'\n"+s
    s=once(s,'function operate(user,a={},ticket=\'\',web=false,verified=null){',"""// CONTINENTAL MULTI CLUBS 1
const multiClubs=installMultiClubs(db,{allClubs,formFor,saveClub,club,authorUntil:u=>pay.authorUntil(u),blocked:(k,v)=>typeof blocked5==='function'&&!!blocked5(k,v),now})
function operate(user,a={},ticket='',web=false,verified=null){""")
    s=once(s,"if(op==='unlock')return {ticket:unlock(u,a.password)}", """const multiResult=multiClubs.operation(u,a,admin);if(multiResult)return multiResult
 if(op==='suspend'&&allClubs().filter(x=>x.owner===a.author).length>1)throw Error('Для автора с несколькими клубами используй карточку конкретного клуба в панели управления платформой')
 if(op==='unlock')return {ticket:unlock(u,a.password)}""")
    s=once(s,'const data=update(u,action,ticket,web,verified)',"""const data=update(u,action,ticket,web,verified)
  if(data.user)data.multiClubs=multiClubs.status(u.id)""")
    s=once(s,'check(mine?.visible);mine.price=money(a.price,1);saveClub(mine)',"""const target=a.club?clubs.find(x=>x.id===a.club&&x.owner===u):mine
  check(target?.visible,'Клуб недоступен');target.price=money(a.price,1);saveClub(target)""")
    return s
def patch_client(s,addition):
    if 'CONTINENTAL MULTI CLUBS 1' in s:raise ValueError('Обновление уже установлено')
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
    # Legacy archive is supplemented by explicit list in new author panel.
    return s+'\n'+addition+'\n'
