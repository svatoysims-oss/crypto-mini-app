SERVER='// CONTINENTAL DEPOSIT ADDRESS 5\nimport {tronHex as validateDeposit5} from \'./payments.mjs\'\ndb.exec(`CREATE TABLE IF NOT EXISTS ct_deposit_addresses5(\n revision INTEGER PRIMARY KEY, wallet TEXT NOT NULL, actor TEXT NOT NULL, changed INTEGER NOT NULL);\n CREATE TABLE IF NOT EXISTS ct_deposit_seen5(\n uid TEXT NOT NULL, revision INTEGER NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(uid,revision));`)\nconst firstDeposit5=\'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F\'\nvalidateDeposit5(firstDeposit5)\nrun("INSERT INTO ct_deposit_addresses5(wallet,actor,changed) SELECT ?,\'initial\',? WHERE NOT EXISTS(SELECT 1 FROM ct_deposit_addresses5)",firstDeposit5,now())\nfunction currentDeposit5(){\n const item=one(\'SELECT revision,wallet,changed FROM ct_deposit_addresses5 ORDER BY revision DESC LIMIT 1\')\n validateDeposit5(item.wallet)\n return item\n}\nfunction depositSettings5(u,a,admin){\n const cur=currentDeposit5()\n if(a.op===\'orbitDepositAddress\'){\n  run(\'INSERT OR IGNORE INTO ct_deposit_seen5(uid,revision,seen) VALUES(?,?,?)\',u,cur.revision,now())\n  return cur\n }\n check(admin,\'Только администратор может менять реквизиты\')\n check(a.revision===cur.revision,\'Реквизиты уже изменены. Открой настройки заново.\')\n const address=typeof a.wallet===\'string\'?a.wallet.trim():\'\'\n validateDeposit5(address)\n check(address!==cur.wallet,\'Этот адрес уже установлен\')\n run(\'INSERT INTO ct_deposit_addresses5(wallet,actor,changed) VALUES(?,?,?)\',address,u,now())\n const updated=currentDeposit5()\n orbitMail(\'deposit-wallet-\'+updated.revision,process.env.ADMIN_ID,\'Изменён адрес пополнений CONTINENTAL. Администратор \'+u+\'\\nБыло \'+cur.wallet+\'\\nСтало \'+address)\n return updated\n}\nfunction submittedDeposit5(u,a){\n const seen=Number.isSafeInteger(a.revision)&&one(\'SELECT w.wallet FROM ct_deposit_addresses5 w JOIN ct_deposit_seen5 s ON s.revision=w.revision WHERE s.uid=? AND w.revision=?\',u,a.revision)\n check(seen&&a.wallet===seen.wallet,\'Не удалось сверить адрес. Сохрани чек и открой форму заново. Не переводи повторно.\')\n return seen.wallet\n}\n'
UI='// CONTINENTAL DEPOSIT ADDRESS 5\nasync function editDeposit5(){\n const {d,body,err}=ctMultiDialog(\'Кошелёк пополнений\')\n d.classList.add(\'sheet3\');d.dataset.desk5=\'1\'\n try{\n const cur=await request({op:\'orbitDepositAddress\'})\n body.innerHTML=`<form class="stack deposit5"><small>Действующий адрес · USDT TRC20</small>\n <code>${e(cur.wallet)}</code><small>Обновлён ${stamp(cur.changed)}</small>\n <label>Новый публичный адрес<input required autocomplete="off" spellcheck="false" autocapitalize="none" name="address" pattern="T[1-9A-HJ-NP-Za-km-z]{33}" minlength="34" maxlength="34"></label>\n <p>Изменится адрес новых пополнений клиентов и авторов. В ранее поданных заявках останется прежний адрес.</p>\n <button type="submit" class="action primary">Сохранить адрес</button></form>`\n const f=body.querySelector(\'form\')\n f.onsubmit=async ev=>{\n  ev.preventDefault();ev.stopPropagation()\n  const wallet=f.elements.address.value.trim(),b=f.querySelector(\'button\')\n  if(b.disabled)return\n  if(!confirm(\'Заменить адрес пополнений USDT TRC20?\\n\\nБыло\\n\'+cur.wallet+\'\\n\\nСтанет\\n\'+wallet))return\n  b.disabled=true;err.textContent=\'\'\n  try{\n   const saved=await request({op:\'orbitSetDepositAddress\',revision:cur.revision,wallet})\n   body.innerHTML=\'<div class="deposit5"><b>Адрес сохранён</b><code>\'+e(saved.wallet)+\'</code><small>Действует для новых пополнений</small></div>\'\n  }catch(ex){err.textContent=ex.message;b.disabled=false}\n }\n }catch(ex){err.textContent=ex.message}\n}\nfunction showDeposit5(form,info){\n const field=form.elements.wallet\n const section=field.closest(\'section\')\n section.classList.add(\'deposit5\')\n const label=field.closest(\'label\')\n label.replaceChildren()\n const caption=document.createElement(\'b\')\n caption.textContent=data.webMode?\'Кошелёк CONTINENTAL\':\'Адрес получателя для сверки с чеком\'\n const address=document.createElement(\'code\')\n address.textContent=info.wallet\n field.type=\'hidden\'\n label.append(caption,address,field)\n const copy=form.querySelector(\'#ctCopyAuthorWallet\')\n const network=section.querySelector(\'p\')\n network.textContent=\'USDT · TRON (TRC20)\'\n if(!data.webMode)copy.remove()\n else copy.textContent=\'Скопировать адрес\'\n form.querySelector(\'h3\').textContent=data.webMode?\'Пополнение вручную\':\'Проверка перевода\'\n form.querySelector(\'button[type=submit]\').textContent=\'Отправить в обработку\'\n}\n'
CSS='body dialog.desk5.sheet3 .deposit5 code{display:block;box-sizing:border-box;background:#0a1c2a;border:1px solid #275272;padding:12px;border-radius:11px;white-space:normal;word-break:break-all;user-select:text;-webkit-user-select:text;letter-spacing:.01em;font:600 15px/1.55 ui-monospace,monospace;color:#7cd0ff;max-width:100%}\nbody dialog.desk5.sheet3 .deposit5{display:grid;gap:11px;min-width:0}\nbody dialog.desk5.sheet3 .deposit5 [type=hidden]{display:none!important}\nbody dialog.desk5.sheet3 .deposit5 p{font-size:14px;line-height:1.45;margin:0}\nbody dialog.desk5.sheet3 .deposit5 #ctCopyAuthorWallet{color:#79cbff;background:#132d42;margin:0}\nbody dialog.desk5.sheet3 .deposit5 label{display:grid;gap:6px}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:55])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL DEPOSIT ADDRESS 5' in s:raise ValueError('Уже установлено')
    if 'BEGIN IMMEDIATE' not in s:raise ValueError('Нужна поддержка транзакций')
    s=once(s,"function orbitAction(",SERVER+"\nfunction orbitAction(")
    s=once(s,"a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid}", "a={op:'orbitSubmit',target:'deposit',cents:a.cents,proof:a.proof,txid:a.txid,revision:a.revision,wallet:a.wallet}")
    s=once(s," const wallet=pay.settings()?.wallet||'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'", """ if(['orbitDepositAddress','orbitSetDepositAddress'].includes(a.op))return depositSettings5(u,a,admin)
 const wallet=a.op==='orbitSubmit'&&a.target==='deposit'?submittedDeposit5(u,a):pay.settings()?.wallet||'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'""")
    s=once(s,"payload={cents:studioCents(a.cents),source:receiptOnly?", "payload={revision:a.revision,cents:studioCents(a.cents),source:receiptOnly?")
    s=once(s,"return {...q,payload:JSON.parse(q.payload)}","return {...q,previousWallet:q.target==='deposit'&&q.wallet!==currentDeposit5().wallet,payload:JSON.parse(q.payload)}")
    return s
def client(s):
    s=once(s,"const info=data.webMode?await request({op:'orbitInfo'}):{wallet:''}", "const info=target==='deposit'?await request({op:'orbitDepositAddress'}):data.webMode?await request({op:'orbitInfo'}):{wallet:''}")
    start=s.index("    if(!data.webMode){\n     form.elements.wallet.closest('label').remove()")
    end=s.index("    const preview=",start)
    s=s[:start]+"    showDeposit5(form,info)\n"+s[end:]
    s=once(s,"  if(form.elements.wallet)body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{","  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{")
    s=once(s,"    form.elements.wallet.select();", """     if(target==='deposit'){
      const range=document.createRange();range.selectNodeContents(form.querySelector('.deposit5 code'))
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range)
     }else form.elements.wallet.select();""")
    s=once(s,"wallet:info.wallet,proof:await readImage(v.get('proof'))","revision:info.revision,wallet:info.wallet,proof:await readImage(v.get('proof'))")
    s=once(s," if(ob==='wallet')return await wallet3()", " if(ob==='depositSettings')return await editDeposit5()\n if(ob==='wallet')return await wallet3()")
    s=once(s,"${orbitButton('queue','Заявки, пополнения и клубы','','blue')}","""${orbitButton('queue','Заявки, пополнения и клубы','','blue')}
 ${orbitButton('depositSettings','Кошелёк пополнений · USDT TRC20')}""")
    s=once(s,"<p>${e(q.wallet)}</p><p>TXID", """${q.previousWallet?'<b>Прежний адрес. Проверь поступление именно на него.</b>':''}<p>${e(q.wallet)}</p><p>TXID""")
    s=once(s,"target==='deposit'?'Отправить администратору'","target==='deposit'?'Отправить в обработку'")
    s=once(s,"  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{","""  if(body.querySelector('#ctCopyAuthorWallet'))body.querySelector('#ctCopyAuthorWallet').onclick=async()=>{
   if(target==='deposit'){
    try{
     const latest=await request({op:'orbitDepositAddress'})
     if(latest.revision!==info.revision){
      ctx.err.textContent='Адрес изменился. Если уже оплатили, отправьте чек в этой форме. Для нового перевода откройте пополнение заново.'
      form.querySelector('.deposit5 code').textContent='Прежний адрес · '+info.wallet
      form.querySelector('#ctCopyAuthorWallet').disabled=true
      form.querySelector('.deposit5 code').after(ctx.err)
      return
     }
    }catch(ex){ctx.err.textContent=ex.message;return}
   }""")
    s=once(s,'<h2>Приём USDT TRC20</h2>', '<h2>Другие платежи USDT TRC20</h2><small>Адрес пополнения баланса настраивается отдельно в разделе «Кошелёк пополнений».</small>')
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
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=address5',old)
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
        require(b'CONTINENTAL DEPOSIT ADDRESS 5' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
        with sqlite3.connect(dbpath,timeout=10) as c:
            require(c.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка проверки SQLite')
            require(c.execute("SELECT count(*) FROM sqlite_master WHERE name='ct_deposit_addresses5'").fetchone()[0]==1,'Модуль не запущен')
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
