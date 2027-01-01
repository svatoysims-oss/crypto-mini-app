SERVER="// CONTINENTAL WALLET 3\ndb.exec(`CREATE TABLE IF NOT EXISTS ct_drafts3(\n id TEXT PRIMARY KEY,uid TEXT NOT NULL,name TEXT NOT NULL,payload TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL);\n CREATE INDEX IF NOT EXISTS drafts3_owner ON ct_drafts3(uid,updated)`)\nfunction drafts3(u){\n return all('SELECT id,name,version,updated FROM ct_drafts3 WHERE uid=? ORDER BY updated DESC',String(u))\n}\nfunction draft3(u,a,field,photo){\n const old=a.draft?one('SELECT * FROM ct_drafts3 WHERE id=? AND uid=?',field('draft',1,64),u):null\n if(a.draft)check(old,'Черновик не найден')\n if(a.op==='orbitDraftRead'){\n  check(old);return {version:old.version,payload:JSON.parse(old.payload)}\n }\n if(old)check(old.version===a.version,'Черновик изменился. Открой его заново')\n if(a.op==='orbitDraftDrop'){\n  check(old);run('DELETE FROM ct_drafts3 WHERE id=? AND uid=?',old.id,u);return {removed:true}\n }\n const payload={name:field('name',2,48),category:field('category',2,60),about:field('about',20,800),sample:field('sample',30,3000),plan:field('plan',20,1500),cover:photo('cover'),logo:photo('logo'),price:a.price,support:a.support||''}\n check(Number.isSafeInteger(a.price)&&a.price>0&&a.price<=10000000,'Проверь стоимость')\n check(typeof payload.support==='string'&&(!payload.support||/^[a-zA-Z0-9_]{5,32}$/.test(payload.support)),'Проверь Telegram поддержки')\n const id=old?.id||crypto.randomUUID(),version=(old?.version||0)+1\n if(old)run('UPDATE ct_drafts3 SET name=?,payload=?,version=?,updated=? WHERE id=? AND uid=?',payload.name,JSON.stringify(payload),version,now(),id,u)\n else run('INSERT INTO ct_drafts3 VALUES(?,?,?,?,?,?)',id,u,payload.name,JSON.stringify(payload),version,now())\n return {id,version}\n}\n"
UI='// CONTINENTAL WALLET 3\nasync function wallet3(){\n const {d,body,err}=ctMultiDialog(\'Кошелёк\')\n d.classList.add(\'wallet3\')\n const show=()=>{\n body.innerHTML=`<section class="w3total"><small>Баланс клиента</small><strong>${fee(user.credit5)}</strong><small>Заработок к выводу · ${fee(data.available)}</small></section>\n <div class="w3actions"><button type="button" data-wallet="deposit">Пополнить</button><button type="button" data-wallet="payout">Вывод</button><button type="button" data-wallet="ledger">История</button></div>\n <div class="w3note" aria-live="polite"></div>`\n }\n show()\n body.onclick=async ev=>{\n  const b=ev.target.closest(\'[data-wallet]\');if(!b)return\n  ev.stopPropagation()\n  const key=b.dataset.wallet\n  b.disabled=true;err.textContent=\'\'\n  try{\n   if(key===\'help\'){d.close();await go(\'help\');return}\n   if(key===\'deposit\'&&!data.webMode){\n    body.querySelector(\'.w3note\').innerHTML=\'<b>Пополнение в Telegram</b><p>Telegram разрешает оплачивать цифровые услуги только в Stars. Приём Stars не подключён. USDT здесь не принимается.</p><button type="button" data-wallet="help">Вопрос по пополнению</button>\'\n    return\n   }\n   await studioClick(key,\'\')\n  }catch(ex){err.textContent=ex.message}finally{b.disabled=false}\n }\n try{\n  const r=await request({op:\'orbitLedger\'})\n  if(!d.open)return\n  user.credit5=r.balance\n  const header=$(\'.samount b\')\n  if(header)header.textContent=fee(r.balance)\n  body.querySelector(\'strong\').textContent=fee(r.balance)\n }catch(ex){err.textContent=ex.message}\n}\nfunction draftCards3(){\n const rows=data.orbit.drafts||[]\n return rows.length?\'<h3>Черновики · \'+rows.length+\'</h3>\'+rows.map(x=>`<div class="card"><b>${e(x.name)}</b><small>${stamp(x.updated)}</small><div class="otools">${orbitButton(\'draft\',\'Продолжить\',x.id,\'blue\')}${orbitButton(\'discard\',\'Удалить\',x.id,\'danger\')}</div></div>`).join(\'\'):\'\'\n}\n'
CSS='@layer ctPremium{\n #app#app header.shead button.samount{min-width:84px!important;padding:3px 0 3px 8px!important;cursor:pointer;font-variant-numeric:tabular-nums}\n dialog.wallet3 .w3total{background:linear-gradient(115deg,#10324c,#101e2d);border:1px solid #26547a;border-radius:16px;padding:20px 16px;display:grid;gap:7px}\n dialog.wallet3 .w3total strong{font-size:27px;letter-spacing:-.04em;color:#fff;overflow-wrap:anywhere}\n dialog.wallet3 .w3total small{color:#b7cce0}\n dialog.wallet3 .w3actions{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:6px}\n dialog.wallet3 .w3actions button,dialog.wallet3 .w3note button{background:#192d40!important;color:#cbe7fd!important;min-height:46px;border-radius:12px!important;font-size:13px!important;padding:8px 3px!important;min-width:0!important}\n dialog.wallet3 .w3actions button:first-child,#app .om button[data-ob=new]{color:#041924!important;background:#38aff0!important;font-weight:700}\n dialog.wallet3 .w3note:empty{display:none}\n .desk5 fieldset{min-width:0;border:0;padding:0;display:grid;gap:14px}\n .desk5 fieldset img{max-height:116px;object-fit:contain}\n .desk5 fieldset label{min-width:0;display:grid;gap:6px}\n .desk5 input[type=file]{max-width:100%;box-sizing:border-box}\n #app .om>.card:first-child{display:grid;gap:12px}\n}\nbody dialog.desk5.wallet3[open],body dialog.desk5.sheet3[open]{height:auto!important;max-height:88dvh!important;width:min(94vw,450px)!important;padding:16px!important;display:grid!important;grid-template-columns:1fr auto;align-items:center;gap:14px 8px;overflow-y:auto!important}\nbody dialog.desk5.sheet3[open]{width:min(94vw,540px)!important}\nbody dialog.desk5:is(.wallet3,.sheet3)>h2{font-size:19px!important;line-height:1.2!important;margin:0!important}\nbody dialog.desk5:is(.wallet3,.sheet3)>h2:after{display:none!important}\nbody dialog.desk5:is(.wallet3,.sheet3)>button{font-size:13px!important;min-height:44px!important;width:auto!important;padding-inline:11px!important}\nbody dialog.desk5:is(.wallet3,.sheet3)>section,body dialog.desk5:is(.wallet3,.sheet3)>p{grid-column:1/-1;margin:0}\nbody dialog.desk5:is(.wallet3,.sheet3)>p:empty{display:none}\nbody dialog.desk5.wallet3 .w3actions button{min-height:44px!important}\nbody dialog.desk5.wallet3 .w3total :is(small,strong){margin:0}\nbody dialog.desk5 .w3note p{font-size:14px}\nbody dialog.desk5.sheet3 form :is(button,input,textarea){min-height:44px}\nbody dialog.desk5.sheet3 fieldset{margin:0;padding:0;border:none}\nbody dialog.desk5.sheet3 :is(section,form,fieldset){grid-template-columns:minmax(0,1fr)}\nbody dialog.desk5.sheet3 form .card{padding:12px}\nbody dialog.desk5.sheet3 form input[name=wallet]{font-family:monospace;font-size:12px}\nbody dialog.desk5:is(.wallet3,.sheet3)[open]{height:fit-content!important;min-height:0!important;align-content:start!important;inset:0!important;margin:auto!important}\n'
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
    source=(root/'server.mjs').read_text();client_source=(root/'app.js').read_text()
    require('CONTINENTAL STAFF 5' in source and 'CONTINENTAL STAFF 5' in client_source,'Текущая версия не STAFF 5. Обновление не применяется.')
    require((root/'multi-clubs.mjs').is_file(),'Не найден multi-clubs.mjs')
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True) as src:
        tables={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        require({'ct_staff_money5','ct_orbit','sales','ct_author_periods','ct_pay_orders','people','clubs','forms'}<=tables,'Проверь структуру базы данных')
    new={'server.mjs':server(source),'app.js':client(client_source),'style.css':(root/'style.css').read_text()+'\n'+CSS}
    for n in ['platform.html','index.html']:
        if (root/n).is_file():
            old=(root/n).read_text()
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=wallet3',old)
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        for n,b in new.items():(t/n).write_text(b)
        for n in ['server.mjs','app.js']:sp.run(['node','--check',str(t/n)],check=True)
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
            with tempfile.NamedTemporaryFile(dir=root,delete=False,mode='w') as output:output.write(body)
            p=Path(output.name)
            shutil.copymode(root/n,p);st=(root/n).stat();os.chown(p,st.st_uid,st.st_gid)
            p.replace(root/n)
        restart()
        require(b'CONTINENTAL WALLET 3' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
        with sqlite3.connect(dbpath,timeout=10) as c:
            require(c.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка проверки SQLite')
            require(c.execute("SELECT count(*) FROM sqlite_master WHERE name='ct_drafts3'").fetchone()[0]==1,'Модуль не запущен')
        req=urllib.request.Request(base+'/api',data=b'{"action":{"op":"orbitQueue"}}',headers={'Content-Type':'application/json'})
        try:
            with urllib.request.urlopen(req,timeout=5) as r:require(r.status>=400,'Запрос без авторизации не отклонён')
        except urllib.error.HTTPError as e:require(e.code in (400,401,403),'Unexpected API status '+str(e.code))
        print('OK — обновление установлено. Проверены /health, SQLite, app.js и отказ без авторизации.')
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
