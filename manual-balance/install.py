SERVER='// CONTINENTAL MANUAL BALANCE 4\nfunction balanceProof4(proof){\n const bytes=Buffer.from(proof.slice(\'data:image/jpeg;base64,\'.length),\'base64\')\n check(bytes.length>100&&bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217,\'Загрузи скриншот перевода ещё раз\')\n return proof\n}\nfunction balanceHistory4(uid){\n return all("SELECT id,created,reviewed,status,reason,txid,payload FROM ct_orbit WHERE owner=? AND target=\'deposit\' ORDER BY created DESC LIMIT 100",uid).map(({payload,...row})=>{\n  const p=JSON.parse(payload)\n  return {...row,cents:p.cents,credited:p.credited}\n })\n}\n'
UI='// CONTINENTAL MANUAL BALANCE 4\nfunction balanceRows4(rows){\n return rows.map(q=>`<article class="bill4"><b>${q.status===\'approved\'?\'Зачислено\':q.status===\'rejected\'?\'Отклонено\':\'На проверке\'} · ${fee(q.credited??q.cents)}</b><small>${stamp(q.created)}</small>${q.credited!=null&&q.credited!==q.cents?\'<small>В заявке \'+fee(q.cents)+\'</small>\':\'\'}<small>TXID · ${e(q.txid)}</small>${q.status===\'rejected\'?\'<p>\'+e(q.reason)+\'</p>\':\'\'}</article>`).join(\'\')\n}\n'
CSS='body dialog.desk5.sheet3 .proof4{display:grid;gap:12px;min-width:0}\nbody dialog.desk5.sheet3 .proof4 img{max-height:36dvh;max-width:100%;border-radius:10px;object-fit:contain}\nbody dialog.desk5.sheet3 .proof4 img[hidden]{display:none}\nbody dialog.desk5.sheet3 .proof4 label{display:grid;gap:6px;font-weight:600}\nbody dialog.desk5.sheet3 .proof4 input{padding:10px;font-size:15px;min-width:0;width:100%}\nbody dialog.desk5.sheet3 .bill4 small{font-size:12px;word-break:break-word;color:#a9bfd3}\nbody dialog.desk5.sheet3 .proof4 small{line-height:1.45;color:#b0c4d7}\nbody dialog.desk5.sheet3 .proof4 [role=alert]{padding:0}\nbody dialog.desk5.sheet3 .proof4 img{max-height:96px;justify-self:start}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL MANUAL BALANCE 4' in s:raise ValueError('Уже установлено')
    for a in ['BEGIN IMMEDIATE',"check(admin,'Только для администратора')","q.owner!==u","studioEntry(q.owner,u,'deposit:'+q.id", "const adj5="]:
        if a not in s:raise ValueError('Не найден компонент '+a)
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," if(['orbitInfo','orbitSubmit'].includes(a.op))check(web,", """ const receiptOnly=a.op==='orbitReceipt'
 if(receiptOnly){
  check(a.target==='deposit'&&!a.draft,'Допустим только запрос на проверку пополнения')
  a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid}
 }
 if(!receiptOnly&&['orbitInfo','orbitSubmit'].includes(a.op))check(web,""")
    s=once(s,"  check(a.wallet===wallet,'Реквизиты изменились')","""  check(receiptOnly||a.wallet===wallet,'Реквизиты изменились')
  if(a.target==='deposit'){
   check(/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(wallet),'Администратору нужно проверить адрес')
   balanceProof4(photo('proof'))
  }""")
    s=once(s,"target='deposit';payload={cents:studioCents(a.cents)};name='Пополнение · '","""target='deposit'
   const author=allClubs().some(x=>String(x.owner)===u)
   payload={cents:studioCents(a.cents),source:receiptOnly?'receipt':'web',author}
   name=(author?'Пополнение автора · ':'Пополнение клиента · ')""")
    s=once(s,"if(a.op==='orbitLedger')return {balance:adj5(u,'client'),rows:","if(a.op==='orbitLedger')return {balance:adj5(u,'client'),deposits:balanceHistory4(u),rows:")
    s=once(s,"const r5=staff5(u,a,access)", """ if(op==='desk5money'&&a.kind==='client')throw Error('Изменение клиентского баланса доступно только через подтверждение заявки')
 const r5=staff5(u,a,access)""")
    return s
def client(s):
    start=s.index("   if(key==='help'){d.close();await go('help');return}",s.index('async function wallet3()'))
    end=s.index("   await studioClick(key,'')",start)
    s=s[:start]+s[end:]
    s=once(s,'<small>Баланс клиента</small><strong>','<small>Баланс для подписок и донатов</small><strong>')
    s=once(s,"    form.querySelector('h3').textContent='Сколько зачислить?'","""    form.classList.add('proof4')
    form.querySelector('h3').textContent='Проверка перевода'
    form.querySelector('h3').insertAdjacentHTML('afterend','<small>Укажи точную сумму перевода, прикрепи скриншот и введи TXID. Баланс изменится после проверки администратором.</small>')
    if(!data.webMode){
     form.elements.wallet.closest('label').remove()
     form.querySelector('#ctCopyAuthorWallet').remove()
     form.querySelector('section p').textContent='Для уже выполненного перевода'
    }
    const preview=document.createElement('img')
    preview.hidden=true;preview.alt='Скриншот перевода'
    form.elements.proof.after(preview)
    form.elements.proof.onchange=async()=>{
     const f=form.elements.proof.files[0]
     preview.hidden=true;ctx.err.textContent=''
     if(!f)return
     try{preview.src=await readImage(f);preview.hidden=false}
     catch(ex){ctx.err.textContent=ex.message;form.elements.proof.value=''}
    }""")
    s=once(s,"form.querySelector('button[type=submit]').textContent='Подать на рассмотрение'","form.querySelector('button[type=submit]').textContent=target==='deposit'?'Отправить администратору':'Подать на рассмотрение'")
    s=once(s,"op:saving?'orbitDraftSave':'orbitSubmit',draft,", "op:saving?'orbitDraftSave':target==='deposit'&&!data.webMode?'orbitReceipt':'orbitSubmit',draft,")
    s=once(s,"  const title=kind==='author'?'Баланс автора к выводу':'Внутренний баланс клиента'", """  if(kind==='client')return '<article><b>Баланс · '+cash(prev)+'</b><small>Пополнение только через проверку чека и TXID</small></article>'
  const title='Баланс автора к выводу'""")
    s=once(s,"<p>Автор · ${e(q.owner)} · ${stamp(q.created)}</p>","<p>ID · ${e(q.owner)} · ${stamp(q.created)}</p>")
    s=once(s,"q.target==='deposit'?'Баланс клиента':","q.target==='deposit'?'Баланс для подписок и донатов':")
    s=once(s,"q.target?'Подтвердить оплату':'Оплачено · опубликовать'","q.target==='deposit'?'Оплата пришла · зачислить '+fee(p.cents):q.target?'Подтвердить оплату':'Оплачено · опубликовать'")
    s=once(s,"Проверил сумму зачисления, адрес, TXID и материалы","Проверил зачисление, сумму, адрес, отправителя и TXID")
    start=s.index(' const requests=data.orbit.requests.filter',s.index("async function studioClick("))
    end=s.index(' return\n }',start)
    s=s[:start]+""" const rows=r.deposits||[]
 body.innerHTML='<h2>'+fee(r.balance)+'</h2><h3>Пополнения</h3>'+(balanceRows4(rows)||empty('Заявок пока нет'))+
 '<h3>Операции по балансу</h3>'+ (r.rows.map(x=>'<article><b>'+(x.delta>0?'+':'')+fee(x.delta)+'</b><p>'+e(x.reason)+'</p><small>'+stamp(x.at)+' · остаток '+fee(x.result)+'</small></article>').join('')||empty('Операций пока нет'))
"""+s[end:]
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
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=manual4',old)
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
        require(b'CONTINENTAL MANUAL BALANCE 4' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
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
