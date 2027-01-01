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

MODULE='// Additional clubs: independent moderation per club, existing author billing retained.\nimport {randomUUID} from \'node:crypto\'\nexport function installMultiClubs(db,{allClubs,formFor,saveClub,club,authorUntil,blocked,now=Date.now}){\n db.exec(`CREATE TABLE IF NOT EXISTS ct_multi_apps (\n id TEXT PRIMARY KEY, owner TEXT NOT NULL, nonce TEXT NOT NULL, name TEXT NOT NULL,\n normalized TEXT NOT NULL, about TEXT NOT NULL, sample TEXT NOT NULL, plan TEXT NOT NULL,\n price INTEGER NOT NULL, support TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN (\'pending\',\'returned\',\'approved\')),\n note TEXT NOT NULL DEFAULT \'\', version TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,\n club_id TEXT UNIQUE, UNIQUE(owner,nonce));\n CREATE INDEX IF NOT EXISTS ct_multi_owner ON ct_multi_apps(owner,created);\n CREATE INDEX IF NOT EXISTS ct_multi_pending ON ct_multi_apps(status,created);`)\n const all=(s,...p)=>db.prepare(s).all(...p),one=(s,...p)=>db.prepare(s).get(...p),run=(s,...p)=>db.prepare(s).run(...p)\n const check=(ok,msg=\'Нет доступа\')=>{if(!ok)throw Error(msg)}\n const norm=s=>String(s).normalize(\'NFKC\').trim().replace(/\\s+/g,\' \').toLocaleLowerCase(\'ru\')\n const own=u=>allClubs().filter(c=>String(c.owner)===String(u))\n const row=(id)=>one(\'SELECT * FROM ct_multi_apps WHERE id=?\',String(id||\'\'))\n function status(u){\n  u=String(u)\n  const owned=own(u).map(c=>({id:c.id,name:c.name,visible:!!c.visible,blocked:!!blocked(\'club\',c.id)}))\n  return {owned,applications:all(\'SELECT id,name,about,sample,plan,price,support,status,note,version,created,updated,club_id FROM ct_multi_apps WHERE owner=? ORDER BY created DESC\',u),\n   additional:owned.length>0||!!formFor(u)}\n }\n function text(x,min,max){check(typeof x===\'string\'&&x.trim().length>=min&&x.trim().length<=max,\'Проверь поля заявки\');return x.trim()}\n function values(a){\n  const name=text(a.name,2,48),about=text(a.about,20,800),sample=text(a.sample,30,3000),plan=text(a.plan,20,1500)\n  const support=String(a.support||\'\').trim().replace(/^@/,\'\')\n  check(!support||/^[A-Za-z0-9_]{5,32}$/.test(support),\'Проверь Telegram поддержки\')\n  check(Number.isSafeInteger(a.price)&&a.price>=1&&a.price<=100000000,\'Проверь цену подписки\')\n  return [name,norm(name),about,sample,plan,a.price,support]\n }\n function distinct(u,normalized,except=\'\'){\n  check(!own(u).some(c=>norm(c.name)===normalized),\'У тебя уже есть клуб с таким названием\')\n  const primary=formFor(u)\n  check(!primary||norm(primary.name)!==normalized,\'У тебя уже есть основная заявка с таким названием\')\n  check(!one(\'SELECT id FROM ct_multi_apps WHERE owner=? AND normalized=? AND id<>?\',u,normalized,except),\'Заявка с таким названием уже есть\')\n }\n function operation(u,a,admin){\n  const op=a.op; if(![\'multiSubmit\',\'multiEdit\',\'multiQueue\',\'multiReview\',\'multiList\'].includes(op))return null\n  u=String(u);check(!blocked(\'account\',u),\'Аккаунт закрыт\')\n  if(op===\'multiList\')return status(u)\n  if(op===\'multiQueue\'){\n   check(admin,\'Нужен вход администратора\')\n   return {rows:all("SELECT * FROM ct_multi_apps WHERE status=\'pending\' ORDER BY created LIMIT 100")}\n  }\n  if(op===\'multiSubmit\'){\n   check(status(u).additional,\'Сначала подай основную заявку автора\')\n   check(typeof a.nonce===\'string\'&&/^[0-9a-f-]{36}$/.test(a.nonce),\'Обнови форму\')\n   const prev=one(\'SELECT id FROM ct_multi_apps WHERE owner=? AND nonce=?\',u,a.nonce)\n   if(prev)return {ok:true,id:prev.id}\n   const v=values(a);distinct(u,v[1])\n   const id=randomUUID(),t=now()\n   run("INSERT INTO ct_multi_apps(id,owner,nonce,name,normalized,about,sample,plan,price,support,status,version,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,\'pending\',?,?,?)",id,u,a.nonce,...v,randomUUID(),t,t)\n   return {ok:true,id}\n  }\n  const q=row(a.id);check(q&&q.version===a.version,\'Заявка изменилась. Обнови список.\')\n  if(op===\'multiEdit\'){\n   check(q.owner===u&&[\'pending\',\'returned\'].includes(q.status),\'Заявка недоступна\')\n   const v=values(a);distinct(u,v[1],q.id)\n   run("UPDATE ct_multi_apps SET name=?,normalized=?,about=?,sample=?,plan=?,price=?,support=?,status=\'pending\',note=\'\',version=?,updated=? WHERE id=?",...v,randomUUID(),now(),q.id)\n   return {ok:true,id:q.id}\n  }\n  check(admin,\'Нужен вход администратора\')\n  check(q.status===\'pending\',\'Заявка уже обработана\')\n  check([\'approved\',\'returned\'].includes(a.status),\'Проверь решение\')\n  const note=text(a.note||\'\',a.status===\'returned\'?3:0,1000)\n  let cid=null\n  if(a.status===\'approved\'){\n   check(Array.isArray(a.checks)&&a.checks.length===3&&a.checks.every(x=>x===true),\'Проверь все задания\')\n   check(!blocked(\'account\',q.owner),\'Аккаунт автора закрыт\')\n   check(formFor(q.owner)?.status===\'approved\',\'Основная заявка автора должна быть одобрена\')\n   check(authorUntil(q.owner)>now(),\'Тариф автора не активен\')\n   distinct(q.owner,q.normalized,q.id)\n   const c={...club(q.name,q.owner),v:3,visible:true,about:q.about,price:q.price,support:q.support}\n   check(c.id&&!allClubs().some(x=>x.id===c.id),\'Ошибка идентификатора клуба\')\n   saveClub(c);cid=c.id\n  }\n  run(\'UPDATE ct_multi_apps SET status=?,note=?,version=?,updated=?,club_id=? WHERE id=?\',a.status,note,randomUUID(),now(),cid,q.id)\n  run(\'INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)\',u,\'multiReview\',JSON.stringify({application:q.id,club:cid,status:a.status}),now())\n  return {ok:true,club:cid}\n }\n return {status,operation}\n}\n'
CLIENT='// CONTINENTAL MULTI CLUBS 1\nfunction ctMultiSelected(){return mine()||data?.ownerClub||null}\nfunction ctMultiStatus(s){return ({pending:\'На модерации\',returned:\'Требуются исправления\',approved:\'Одобрено\'})[s]||s}\nfunction ctMultiMount(){\n if(page!==\'author\'||!data?.multiClubs)return;\n const state=data.multiClubs;\n if(!state.additional)return;\n const box=document.createElement(\'section\');box.className=\'card\';box.id=\'ctMultiClubs\';\n box.innerHTML=\'<h2>Мои клубы автора</h2><p>Выбери клуб для управления. Каждый новый клуб проходит отдельную модерацию.</p>\';\n const button=(label,fn)=>{const b=document.createElement(\'button\');b.type=\'button\';b.className=\'action\';b.textContent=label;b.onclick=fn;return b};\n for(const x of state.owned){\n  const item=document.createElement(\'div\');item.className=\'card\';\n  const title=document.createElement(\'b\');title.textContent=x.name;item.append(title);\n  const can=clubs.some(c=>c.id===x.id&&owner(c));\n  const h=document.createElement(\'small\');h.textContent=x.blocked?\'Ограничен администрацией\':can?\'Доступ открыт\':\'Приостановлен\';item.append(h);\n  if(can)item.append(button(mine()?.id===x.id?\'✓ Выбран для управления\':\'Управлять клубом\',()=>{\n   ctSelectedClub=x.id;render();\n  }));\n  box.append(item);\n }\n box.append(button(\'＋ Создать ещё клуб\',()=>ctMultiForm()));\n if(state.applications.length){\n  const h=document.createElement(\'h3\');h.textContent=\'Заявки на новые клубы\';box.append(h);\n  for(const x of state.applications){\n   const card=document.createElement(\'div\');card.className=\'card\';\n   const title=document.createElement(\'b\');title.textContent=x.name;card.append(title);\n   const st=document.createElement(\'small\');st.textContent=ctMultiStatus(x.status);card.append(st);\n   if(x.note){const note=document.createElement(\'p\');note.textContent=x.note;card.append(note)}\n   if(x.status!==\'approved\')card.append(button(\'Редактировать заявку\',()=>ctMultiForm(x)));\n   box.append(card);\n  }\n }\n app.querySelector(\'.stack\')?.prepend(box);\n}\nfunction ctMultiDialog(title){\n const d=document.createElement(\'dialog\');d.className=\'desk5\';\n d.style.cssText=\'width:min(94vw,520px);max-height:90dvh;overflow:auto;background:#111923;color:#fff;border:1px solid #344252;border-radius:14px;padding:16px\';\n const h=document.createElement(\'h2\');h.textContent=title;\n const close=document.createElement(\'button\');close.type=\'button\';close.textContent=\'Закрыть\';close.onclick=()=>d.close();\n const body=document.createElement(\'section\');const err=document.createElement(\'p\');err.setAttribute(\'role\',\'alert\');\n d.append(h,close,body,err);document.body.append(d);d.onclose=()=>d.remove();d.showModal();\n return {d,body,err};\n}\nfunction ctMultiForm(item){\n const {d,body,err}=ctMultiDialog(item?\'Редактирование заявки\':\'Новый клуб\');\n body.innerHTML=\'<p>Тариф автора общий. Дополнительная оплата за эту заявку не нужна. Публикация после одобрения и при активном тарифе.</p>\'+\n \'<form><label>Название<input name="name" required minlength="2" maxlength="48"></label><label>Описание<textarea name="about" required minlength="20" maxlength="800"></textarea></label><label>Цена подписки (USDT)<input name="price" type="number" required min="0.01" max="1000000" step="0.01"></label><label>Telegram поддержки<input name="support" maxlength="33"></label><label>Пример контента<textarea name="sample" required minlength="30" maxlength="3000"></textarea></label><label>План первого эфира<textarea name="plan" required minlength="20" maxlength="1500"></textarea></label><button class="action primary" type="submit">Отправить на модерацию</button></form>\';\n const f=body.querySelector(\'form\'),b=f.querySelector(\'button\'),nonce=crypto.randomUUID();\n if(item)for(const k of [\'name\',\'about\',\'price\',\'support\',\'sample\',\'plan\'])f.elements[k].value=k===\'price\'?item.price/100:item[k]||\'\';\n f.onsubmit=async ev=>{\n  ev.preventDefault();ev.stopPropagation();b.disabled=true;err.textContent=\'\';\n  try{\n   const a=Object.fromEntries(new FormData(f));a.price=Math.round(Number(a.price)*100);\n   await request({...a,op:item?\'multiEdit\':\'multiSubmit\',id:item?.id,version:item?.version,nonce});\n   await api();d.close();render();notify(\'Заявка отправлена\');\n  }catch(x){err.textContent=x.message}finally{b.disabled=false}\n };\n}\nasync function ctMultiAdmin(){\n const {d,body,err}=ctMultiDialog(\'Модерация дополнительных клубов\');d.dataset.desk5=\'1\';\n async function reload(){\n  body.replaceChildren();err.textContent=\'\';\n  try{\n   const {rows}=await request({op:\'multiQueue\'});\n   if(!rows.length){body.textContent=\'Нет заявок на проверку\';return}\n   for(const q of rows){\n    const card=document.createElement(\'article\');card.className=\'card\';\n    const h=document.createElement(\'h3\');h.textContent=q.name;card.append(h);\n    for(const [name,value] of [[\'Автор\',q.owner],[\'Описание\',q.about],[\'Цена\',q.price/100+\' USDT\'],[\'Поддержка\',q.support],[\'Пример\',q.sample],[\'План\',q.plan]]){\n     const p=document.createElement(\'p\');p.textContent=name+\': \'+value;card.append(p);\n    }\n    const f=document.createElement(\'form\');\n    f.innerHTML=\'<label><input type="checkbox" name="a"> Описание проверено</label><label><input type="checkbox" name="b"> Контент проверен</label><label><input type="checkbox" name="c"> План проверен</label><label>Комментарий<textarea name="note" maxlength="1000"></textarea></label><button type="submit" value="approved" class="action primary">Одобрить клуб</button><button type="submit" value="returned" class="action">Вернуть на доработку</button>\';\n    card.append(f);body.append(card);\n    f.onsubmit=async ev=>{\n     ev.preventDefault();ev.stopPropagation();const b=ev.submitter;if(!b)return;\n     const buttons=f.querySelectorAll(\'button\');buttons.forEach(x=>x.disabled=true);err.textContent=\'\';\n     try{await request({op:\'multiReview\',id:q.id,version:q.version,status:b.value,checks:[\'a\',\'b\',\'c\'].map(k=>f.elements[k].checked),note:f.elements.note.value});await reload()}\n     catch(x){err.textContent=x.message}finally{buttons.forEach(x=>x.disabled=false)}\n    }\n   }\n  }catch(x){err.textContent=x.message+\' — открой панель администратора и войди по паролю.\'}\n }\n await reload();\n}\ndocument.addEventListener(\'click\',ev=>{if(ev.target.closest(\'[data-ct-multi-admin]\'))ctMultiAdmin()});\n'
TEST="import assert from 'node:assert/strict'\nimport {DatabaseSync} from 'node:sqlite'\nimport {randomUUID} from 'node:crypto'\nimport {installMultiClubs} from './multi-clubs.mjs'\nconst db=new DatabaseSync(':memory:')\ndb.exec('CREATE TABLE clubs(id TEXT PRIMARY KEY,data TEXT); CREATE TABLE audit(uid TEXT,action TEXT,target TEXT,created INTEGER)')\nconst allClubs=()=>db.prepare('SELECT data FROM clubs').all().map(x=>JSON.parse(x.data))\nconst saveClub=c=>db.prepare('INSERT OR REPLACE INTO clubs VALUES(?,?)').run(c.id,JSON.stringify(c))\nconst forms=new Map([['a',{name:'First',status:'approved'}],['b',{name:'Other',status:'approved'}]])\nconst blocks=new Set();let paid=true\nconst club=(name,owner)=>({id:randomUUID(),name,owner,members:{[owner]:123456},posts:[],chat:[]})\nconst first={...club('First','a'),v:3,visible:true,price:500,posts:[{id:'p'}],members:{a:12345,b:99999}}\nsaveClub(first)\nconst multi=installMultiClubs(db,{allClubs,formFor:u=>forms.get(u),saveClub,club,authorUntil:u=>paid?Date.now()+10000:0,blocked:(k,v)=>blocks.has(k+v)})\nconst op=(u,a,admin=false)=>{db.exec('BEGIN IMMEDIATE');try{let r=multi.operation(u,a,admin);db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}\nconst application=(name)=>({op:'multiSubmit',nonce:randomUUID(),name,about:'This is a legitimate club description',sample:'This is the author content sample for review',plan:'This is the plan for the first broadcast',price:1200,support:'support1'})\nconst approve=(q)=>({op:'multiReview',id:q.id,version:q.version,status:'approved',checks:[true,true,true],note:''})\nassert.throws(()=>op('new',application('New')), /основную/)\nassert.throws(()=>op('a',application(' FIRST ')), /названием/)\nconst a=application('Second'),r=op('a',a)\nassert.equal(op('a',a).id,r.id)\nconst r2=op('a',application('Third'));assert.notEqual(r.id,r2.id)\nassert.throws(()=>op('a',application('SECOND')), /названием/)\nassert.equal(op('a',{op:'multiList'}).applications.length,2)\nassert.equal(op('b',{op:'multiList'}).applications.length,0)\nassert.throws(()=>op('a',{op:'multiQueue'}),/администратора/)\nlet q=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r.id)\nassert.throws(()=>op('b',{...application('Stolen'),op:'multiEdit',id:q.id,version:q.version}),/недоступна/)\nassert.throws(()=>op('a',approve(q)),/администратора/)\nassert.throws(()=>op('admin',{...approve(q),checks:[true,false,true]},true),/задания/)\npaid=false;assert.throws(()=>op('admin',approve(q),true),/Тариф/);paid=true\nblocks.add('accounta');assert.throws(()=>op('admin',approve(q),true),/закрыт/);blocks.clear()\nconst c2=op('admin',approve(q),true).club\nassert.throws(()=>op('admin',approve(q),true),/изменилась/)\nq=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r2.id)\nop('admin',{...approve(q),status:'returned',note:'Please fix'},true)\nq=op('a',{op:'multiList'}).applications.find(x=>x.id===r2.id)\nassert.equal(q.status,'returned')\nop('a',{...application('Third revised'),op:'multiEdit',id:q.id,version:q.version})\nq=op('admin',{op:'multiQueue'},true).rows.find(x=>x.id===r2.id)\nconst c3=op('admin',approve(q),true).club\nassert.notEqual(c2,c3)\nassert.deepEqual(allClubs().find(c=>c.id===first.id),first)\nassert.equal(allClubs().length,3)\nassert.equal(op('a',{op:'multiList'}).owned.length,3)\nassert.equal(op('b',{op:'multiList'}).owned.length,0)\nassert.equal(allClubs().find(c=>c.id===c2).members.b,undefined)\nconsole.log('OK: multiple clubs, preserved original content and membership, separate moderation, retry, edit, ownership, staff permissions, active tariff and block checks')\n"
import os,sys,subprocess as sp,sqlite3,time,tempfile,shutil,urllib.request,json,fcntl
from pathlib import Path
def require(ok,msg):
    if not ok:raise ValueError(msg)
def get(url,timeout=5):
    with urllib.request.urlopen(url,timeout=timeout) as r:return r.read(3000000)
def deploy():
    require(os.geteuid()==0,'Запусти в root-консоли DigitalOcean')
    lock=open('/run/lock/continental-multi-clubs.lock','w');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    service='continental.service'
    pid=sp.check_output(['systemctl','show','-p','MainPID','--value',service],text=True).strip()
    require(pid.isdigit() and int(pid)>0,'Служба CONTINENTAL не работает')
    proc=Path('/proc')/pid;root=(proc/'cwd').resolve()
    require(root==Path('/opt/continental/app'),'Неизвестная папка проекта')
    env=dict(x.split(b'=',1) for x in (proc/'environ').read_bytes().split(b'\0') if b'=' in x)
    dbpath=(root/Path(env.get(b'DB',b'./clubs.sqlite').decode())).resolve()
    base='http://127.0.0.1:'+env.get(b'PORT',b'8080').decode()
    require(dbpath.is_file() and get(base+'/health')==b'ok','Служба или база недоступна')
    source=(root/'server.mjs').read_text();client=(root/'app.js').read_text()
    require('CONTINENTAL STAFF 5' in source and 'CONTINENTAL STAFF 5' in client,'Текущая версия не STAFF 5. Обновление не применяется.')
    require(not (root/'multi-clubs.mjs').exists(),'Модуль уже существует. Повторная установка не нужна.')
    # Build against the current server; never replace it with a repo snapshot.
    new={'server.mjs':patch_server(source),'app.js':patch_client(client,CLIENT),'multi-clubs.mjs':MODULE}
    for n in ['platform.html','index.html']:
        if (root/n).is_file():
            old=(root/n).read_text()
            new[n]=re.sub(r'(app\.js)(?:\?[^"\s]*)?(?=")',r'\1?v=multi1',old)
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        for n,b in new.items():(t/n).write_text(b)
        (t/'test.mjs').write_text(TEST)
        for n in ['server.mjs','app.js','multi-clubs.mjs']:sp.run(['node','--check',str(t/n)],check=True)
        sp.run(['node',str(t/'test.mjs')],check=True)
    backup=Path('/opt/continental/multi-club-backups')/str(time.time_ns());backup.mkdir(mode=0o700,parents=True)
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True,timeout=15) as src,sqlite3.connect(backup/'continental.sqlite') as dst:
        src.backup(dst)
        require(dst.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка резервной копии')
    for n in new:
        if (root/n).exists():shutil.copy2(root/n,backup/n)
    print('Резервная копия:',backup,flush=True)
    def restart():
        sp.run(['systemctl','restart',service],check=True)
        for _ in range(20):
            time.sleep(1)
            try:
                if get(base+'/health',2)==b'ok':return
            except OSError:pass
        raise ValueError('Сервер не отвечает')
    try:
        for n,body in new.items():
            p=root/(n+'.multi-tmp');p.write_text(body)
            if (root/n).exists():shutil.copymode(root/n,p)
            p.replace(root/n)
        restart()
        require(b'CONTINENTAL MULTI CLUBS 1' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
        with sqlite3.connect(dbpath,timeout=10) as c:
            require(c.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка проверки SQLite')
            require(c.execute("SELECT count(*) FROM sqlite_master WHERE name='ct_multi_apps'").fetchone()[0]==1,'Модуль не запущен')
        req=urllib.request.Request(base+'/api',data=b'{"action":{"op":"multiQueue"}}',headers={'Content-Type':'application/json'})
        try:
            with urllib.request.urlopen(req,timeout=5) as r:require(r.status>=400,'Запрос без авторизации не отклонён')
        except urllib.error.HTTPError as e:require(e.code in (400,401,403),'Unexpected API status '+str(e.code))
        print('OK — несколько клубов: код установлен, SQLite и /health проверены. Открой кабинет автора заново.')
    except BaseException:
        print('Ошибка запуска. Восстанавливаю код; новые данные не удаляются.',flush=True)
        for n in new:
            if (backup/n).exists():shutil.copy2(backup/n,root/n)
            else:(root/n).unlink(missing_ok=True)
        restart()
        raise
if __name__=='__main__':
    try:deploy()
    except Exception as e:
        print('СТОП:',str(e)[:350],file=sys.stderr);sys.exit(1)
