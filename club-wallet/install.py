SERVER="// CONTINENTAL CLUB WALLET 6\nfunction clubReceipt6(a){\n check(typeof a.target==='string'&&!['academy','deposit'].includes(a.target),'Неверный вид заявки')\n check(!a.target||!a.draft,'Черновик относится только к созданию клуба')\n return {...a,op:'orbitSubmit'}\n}\n"
UI="// CONTINENTAL CLUB WALLET 6\nfunction clubFee6(form,info,target){\n const section=form.elements.wallet.closest('section')\n showDeposit5(form,info)\n section.classList.add('clubFee6')\n const club=target&&data.orbit.owned.find(x=>x.id===target)\n section.querySelector('h3').textContent=target?'Продление · '+club.name:'Подписка на создание клуба'\n section.querySelector('h2').textContent='99 USDT / 30 дней'\n const note=document.createElement('small')\n note.textContent=(target?'Продление на 30 дней после проверки. Неиспользованные дни сохраняются.':'Клуб откроется на 30 дней после подтверждения администратором.')+' Оплата за один клуб. Без автосписания.'\n section.querySelector('h2').after(note)\n const preview=document.createElement('img')\n preview.hidden=true;preview.alt='Скриншот оплаты'\n const proof=form.elements.proof\n proof.after(preview)\n let url\n const release=()=>{if(url)URL.revokeObjectURL(url);url=null}\n form.closest('dialog').addEventListener('close',release,{once:true})\n proof.onchange=()=>{\n  release()\n  const file=proof.files[0]\n  preview.hidden=true\n  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))return\n  url=URL.createObjectURL(file);preview.src=url;preview.hidden=false\n }\n form.querySelector('button[type=submit]:not([data-save-only])').textContent=target?'Отправить на продление':'Отправить на рассмотрение'\n}\n"
CSS='body dialog.desk5.sheet3 form .clubFee6{border:1px solid #295476!important;background:#101e2c!important;border-radius:16px;padding:15px}\nbody dialog.desk5.sheet3 .clubFee6 h2{font-size:21px!important;letter-spacing:-.02em;margin:0!important;color:#61c8ff!important}\nbody dialog.desk5.sheet3 .clubFee6 h3{margin:0;font-size:17px}\nbody dialog.desk5.sheet3 .clubFee6 small{line-height:1.4;color:#b8cadd}\nbody dialog.desk5.sheet3 .clubFee6 img{max-height:95px;object-fit:contain}\nbody dialog.desk5.sheet3 .clubFee6 img[hidden]{display:none!important}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Версия отличается: '+a[:55])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL CLUB WALLET 6' in s:raise ValueError('Уже установлено')
    for k in ['BEGIN IMMEDIATE','const end=Math.max(now(),s?.expiry||0)+2592000000','function submittedDeposit5','function balanceProof4']:
        if k not in s:raise ValueError('Не найден компонент '+k)
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," const receiptOnly=a.op==='orbitReceipt'\n if(receiptOnly){",""" const clubProof=a.op==='orbitClubReceipt'
 const receiptOnly=a.op==='orbitReceipt'||clubProof
 if(clubProof)a=clubReceipt6(a)
 else if(receiptOnly){""")
    s=once(s,"const wallet=a.op==='orbitSubmit'&&a.target==='deposit'?submittedDeposit5(u,a)","const wallet=a.op==='orbitSubmit'&&a.target!=='academy'?submittedDeposit5(u,a)")
    s=once(s,"  check(receiptOnly||a.wallet===wallet,'Реквизиты изменились')","""  check(a.wallet===wallet,'Реквизиты изменились')
  if(a.target!=='academy'&&a.target!=='deposit')balanceProof4(photo('proof'))""")
    s=once(s,'  const key=crypto.randomUUID()\n  run(\'INSERT INTO ct_orbit(', """  if(a.target!=='academy'&&a.target!=='deposit'){
   payload={...payload,cents:9900,days:30,revision:a.revision,source:clubProof?'receipt':'web',kind:target?'renewal':'creation'}
  }
  const key=crypto.randomUUID()
  run('INSERT INTO ct_orbit(""")
    s=once(s,"previousWallet:q.target==='deposit'&&q.wallet!==currentDeposit5().wallet","previousWallet:q.target!=='academy'&&q.wallet!==currentDeposit5().wallet")
    return s.replace('Изменён адрес пополнений CONTINENTAL','Изменён адрес пополнений и оплаты клубов CONTINENTAL')
def client(s):
    s=once(s,"const info=target==='deposit'?await request({op:'orbitDepositAddress'}):","const info=target!=='academy'?await request({op:'orbitDepositAddress'}):")
    start=s.index("   if(data.webMode)fs.insertAdjacentHTML('beforeend','<button class=\"action\" type=\"submit\" data-save-only")
    end=s.index('  if(form.elements.wallet)form.elements.wallet.value=',start)
    s=s[:start]+"""   fs.insertAdjacentHTML('beforeend','<button class="action" type="submit" data-save-only formnovalidate>Сохранить черновик</button>')
  }
  if(!['academy','deposit'].includes(target))clubFee6(form,info,target)
"""+s[end:]
    s=once(s,"   if(target==='deposit'){\n    try{\n     const latest=", "   if(target!=='academy'){\n    try{\n     const latest=")
    s=once(s,"if(target==='deposit'){\n      const range=", "if(target!=='academy'){\n      const range=")
    s=once(s,"const saving=!target&&(!data.webMode||ev.submitter?.hasAttribute('data-save-only'))","const saving=!target&&ev.submitter?.hasAttribute('data-save-only')")
    s=once(s,"op:saving?'orbitDraftSave':target==='deposit'&&!data.webMode?'orbitReceipt':'orbitSubmit'", "op:saving?'orbitDraftSave':data.webMode?'orbitSubmit':target==='deposit'?'orbitReceipt':'orbitClubReceipt'")
    s=once(s,"x.expiry&&data.webMode&&x.state!=='blocked'", "x.expiry&&x.state!=='blocked'")
    s=once(s,"'Подготовь настройки клуба и сохрани черновик. Обучение в Academy необязательно.'","'99 USDT за один клуб на 30 дней. Сохрани черновик или передай чек на проверку.'")
    s=once(s,"orbitButton('renew','Продлить',x.id)","orbitButton('renew','Продлить · 99 USDT',x.id)")
    s=s.replace('Тариф автора · ${fee(data.config.fee)}','Тариф за клуб · 99 USDT')
    s=s.replace('Кошелёк пополнений · USDT TRC20','Кошелёк пополнений и клубов · USDT TRC20').replace("ctMultiDialog('Кошелёк пополнений')","ctMultiDialog('Кошелёк пополнений и клубов')")
    s=s.replace('Изменится адрес новых пополнений клиентов и авторов.', 'Новый адрес будет использоваться для пополнения баланса, создания и продления клубов. Реквизиты Academy останутся прежними.')
    s=s.replace('Заменить адрес пополнений USDT TRC20?', 'Сменить адрес для пополнений, создания и продления клубов?').replace('Действует для новых пополнений','Действует для пополнений, создания и продления клубов')
    s=s.replace("q.target==='academy'?'Обучение · 7 дней':'Продление клуба · 30 дней'", "q.target==='academy'?'Обучение · 7 дней':'Продление клуба · 30 дней'")
    s=once(s,'<p>${e(p.category)} · ${fee(p.price)} · ${e(p.support)}</p>', '<p>Создание клуба · 30 дней</p><p>${e(p.category)} · Подписка участника ${fee(p.price)} · ${e(p.support)}</p>')
    s=once(s," form.querySelector('h3').textContent=data.webMode?'Пополнение вручную':'Проверка перевода'", " section.querySelector('h3').textContent=data.webMode?'Пополнение вручную':'Проверка перевода'")
    s=once(s," form.querySelector('button[type=submit]').textContent='Отправить в обработку'", " form.querySelector('button[type=submit]:not([data-save-only])').textContent='Отправить в обработку'")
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
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=clubwallet6',old)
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
        require(b'CONTINENTAL CLUB WALLET 6' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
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
