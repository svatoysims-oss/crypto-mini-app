SERVER='// CONTINENTAL REVIEW 7\nfunction creditAudit7(q){\n const entry=one("SELECT uid,delta,result FROM ct_staff_money5 WHERE ref=? AND kind=\'client\'",\'deposit:\'+q.id)\n const amount=JSON.parse(q.payload).credited\n return {posted:!!entry&&entry.uid===q.owner&&entry.delta===amount,balance:adj5(q.owner,\'client\'),amount}\n}\nfunction applyDeposit7(q,adminId,amount){\n const prior=adj5(q.owner,\'client\')\n check(!one(\'SELECT 1 FROM ct_staff_money5 WHERE ref=?\',\'deposit:\'+q.id),\'В журнале уже есть эта операция. Повторное зачисление заблокировано.\')\n try{\n  studioEntry(q.owner,adminId,\'deposit:\'+q.id,amount,\'Пополнение TRC20 · \'+q.txid)\n  const result=adj5(q.owner,\'client\')\n  check(result===prior+amount,\'Остаток не совпадает\')\n  return result\n }catch(err){\n  console.error(\'CONTINENTAL deposit failed\',q.id,err.code||err.name,err.message)\n  throw Error(\'Зачисление не выполнено. Заявка остаётся на проверке. Код заявки \'+q.id)\n }\n}\n'
UI='// CONTINENTAL REVIEW 7\nfunction reviewCard7(q){\n const p=q.payload,deposit=q.target===\'deposit\',academy=q.target===\'academy\',newClub=!!p.cover\n const amount=deposit?p.cents:9900\n const heading=deposit?\'Пополнение баланса\':academy?\'Обучение автора\':newClub?\'Создание клуба\':\'Продление клуба\'\n const action=deposit?\'Подтвердить и зачислить \'+fee(amount):academy?\'Подтвердить и открыть неделю\':newClub?\'Подтвердить и опубликовать клуб\':\'Подтвердить и продлить на 30 дней\'\n const part=(title,v)=>\'<div><small>\'+title+\'</small><p>\'+e(v)+\'</p></div>\'\n const info=newClub?`<article class="rc7"><h3>Настройки и контент</h3><img alt="Обложка" src="${e(p.cover)}"><img alt="Логотип" width="64" src="${e(p.logo)}">\n ${part(\'Категория\',p.category)}${part(\'Цена подписки участника\',fee(p.price))}${part(\'Поддержка\',p.support||\'Не указана\')}${part(\'Описание\',p.about)}${part(\'Пример контента\',p.sample)}${part(\'План работы\',p.plan)}</article>`:\'\'\n const bill=`<article class="rc7"><h3>${fee(amount)} · TRC20</h3>${q.previousWallet?\'<strong>Прежний адрес. Сверьте получателя.</strong>\':\'\'}${part(\'Получатель\',q.wallet)}${part(\'TXID\',q.txid)}\n <img alt="Чек" src="${e(q.proof)}"></article>`\n let actions=\'\'\n if(q.status===\'pending\'){\n  actions=String(q.owner)===String(user.id)?\'<p>Свою заявку подтвердить нельзя. Её должен проверить другой администратор.</p>\':\n   `<div class="rc7"><small>Подтверждаю, что проверил поступление, сумму, отправителя и TXID${newClub?\', а также настройки и контент клуба\':\'\'}.</small>\n   ${orbitButton(\'approve\',action,q.id,\'blue\')}\n   ${deposit?\'<details><summary>Исправить сумму</summary><label>Фактически получено, USDT<input data-actual type="text" inputmode="decimal" autocomplete="off"></label>\'+orbitButton(\'correct\',\'Зачислить исправленную сумму\',q.id)+\'</details>\':\'\'}\n   <details><summary>Отклонить заявку</summary><textarea data-reason maxlength="400" placeholder="Причина отказа"></textarea>${orbitButton(\'reject\',\'Отправить отказ\',q.id,\'danger\')}</details></div>`\n }else if(q.status===\'rejected\')actions=part(\'Отклонено\',q.reason)\n else if(deposit)actions=q.audit?.posted?part(\'Зачислено\',fee(q.audit.amount)+\' · текущий баланс \'+fee(q.audit.balance)):\'<p role="alert">Нет совпадающей записи в журнале. Сверьте операции вручную. ID \'+e(q.id)+\'</p>\'\n else actions=\'<b>Одобрено · \'+stamp(q.reviewed)+\'</b>\'\n return orbitButton(\'back\',\'← К списку\')+\'<h3>\'+heading+\'</h3><b>\'+e(q.name)+\'</b><small>ID \'+e(q.owner)+\' · \'+stamp(q.created)+\'</small>\'+info+bill+actions\n}\nlet syncBusy7=false,pending7\nasync function syncBalance7(){\n if(syncBusy7||document.hidden||!user?.id||!data?.orbit)return\n const current=user,prev=current.credit5\n syncBusy7=true\n try{\n  const r=await request({op:\'orbitBalance7\'})\n  if(user!==current||prev!==user.credit5||!Number.isSafeInteger(r.balance))return\n  pending7=r.pending\n  const note=document.querySelector(\'.wallet3 .w3note\')\n  if(note)note.textContent=\'\'\n  user.credit5=r.balance\n  for(const el of document.querySelectorAll(\'.samount b, .w3total strong\'))el.textContent=fee(r.balance)\n  if(r.balance>prev)notify(\'Баланс обновлён · \'+fee(r.balance))\n  const history=document.querySelector(\'dialog[data-history7] section\')\n  if(history&&history.dataset.seq!==String(r.seq)){\n   const ledger=await request({op:\'orbitLedger\'})\n   if(history.isConnected&&current===user){history.innerHTML=history7(ledger);history.dataset.seq=String(r.seq)}\n  }\n }catch(ex){\n  const note=document.querySelector(\'.wallet3 .w3note\')\n  if(note)note.textContent=\'Не удалось обновить баланс. \'+ex.message\n }finally{syncBusy7=false}\n}\nfunction history7(r){\n return \'<h2>\'+fee(r.balance)+\'</h2><h3>Пополнения</h3>\'+(balanceRows4(r.deposits||[])||empty(\'Заявок пока нет\'))+\'<h3>Операции по балансу</h3>\'+(r.rows.map(x=>\'<article><b>\'+(x.delta>0?\'+\':\'\')+fee(x.delta)+\'</b><p>\'+e(x.reason)+\'</p><small>\'+stamp(x.at)+\' · остаток \'+fee(x.result)+\'</small></article>\').join(\'\')||empty(\'Операций пока нет\'))\n}\ndocument.addEventListener(\'visibilitychange\',syncBalance7)\nwindow.addEventListener(\'focus\',syncBalance7)\nasync function loop7(){\n await syncBalance7()\n const pending=pending7??data?.orbit?.requests?.some(x=>x.target===\'deposit\'&&x.status===\'pending\')\n setTimeout(loop7,pending||document.querySelector(\'dialog.wallet3,dialog[data-history7]\')?5000:20000)\n}\nsetTimeout(loop7,5000)\n'
CSS='body dialog.desk5.review7[open]{display:block!important;overflow-y:auto!important;padding:14px!important}\nbody dialog.review7>button{margin-bottom:12px}\nbody dialog.review7>section{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}\nbody dialog.review7 .rc7{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);background:#141f2b;padding:14px;border:1px solid #2c4054;border-radius:14px;overflow-wrap:anywhere}\nbody dialog.review7 .rc7 p{margin:4px 0;font-size:15px;line-height:1.5;white-space:pre-wrap}\nbody dialog.review7 .rc7 small{color:#a8bed2;line-height:1.45}\nbody dialog.review7 .rc7 img{height:auto;max-width:100%}\nbody dialog.review7 button,body dialog.review7 summary{min-height:44px!important;white-space:normal;cursor:pointer}\nbody dialog.review7 .rc7 input,body dialog.review7 textarea{margin:8px 0}\nbody dialog.review7>[role=alert]:not(:empty){position:sticky;bottom:0;padding:12px;color:#ffc0c3;background:#3b1d28;border-radius:12px}\nbody dialog.review7 .success7{border-radius:14px;color:#89f2bc;background:#103127;padding:16px;line-height:1.6}\nbody dialog.review7 button:disabled{opacity:.6}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Проверь версию исходников: '+a[:70])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL REVIEW 7' in s:raise ValueError('Обновление уже установлено')
    for k in ['BEGIN IMMEDIATE','ROLLBACK','function studioEntry','function clubReceipt6','function balanceHistory4']:
        if k not in s:raise ValueError('Не найден компонент '+k)
    s=once(s,"check(!old||old.status==='approved','Сначала заверши проверку основной анкеты автора')","""const replace7=!target&&['pending','returned'].includes(old?.status)&&!allClubs().some(c=>c.owner===q.owner)
  check(!old||old.status==='approved'||replace7,'Проверьте статус автора. Публикация запрещена.')
  if(replace7){
   db.exec('CREATE TABLE IF NOT EXISTS ct_form_archive7(request TEXT PRIMARY KEY,uid TEXT,data TEXT)')
   run('INSERT INTO ct_form_archive7 VALUES(?,?,?)',q.id,q.owner,JSON.stringify(old))
  }""")
    s=once(s,'if(!old)saveForm({id:q.owner','if(!old||replace7)saveForm({id:q.owner')
    s=once(s,'function orbitAction(',SERVER+'\nfunction orbitAction(')
    s=once(s," if(a.op==='orbitStart'){", """ if(a.op==='orbitBalance7')return {balance:adj5(u,'client'),pending:!!one("SELECT 1 FROM ct_orbit WHERE owner=? AND target='deposit' AND status='pending'",u),seq:one("SELECT COALESCE(MAX(COALESCE(reviewed,created)),0) n FROM ct_orbit WHERE owner=? AND target='deposit'",u).n}
 if(a.op==='orbitStart'){""")
    s=once(s,"if(a.op==='orbitDetail')return {...q,", "if(a.op==='orbitDetail')return {...q,audit:q.target==='deposit'&&q.status==='approved'?creditAudit7(q):null,")
    s=once(s,"check(a.op==='orbitReview'&&q.status==='pending'&&q.owner!==u,'Проверь статус и владельца заявки')","""check(a.op==='orbitReview','Неизвестная операция')
 check(q.status==='pending','Заявка уже обработана. Проверь архив.')
 check(q.owner!==u,'Нельзя подтвердить свою заявку')""")
    s=once(s,"studioEntry(q.owner,u,'deposit:'+q.id,n,'Пополнение TRC20 · '+q.txid)","applyDeposit7(q,u,n)")
    s=once(s,"saveClub(x);target=x.id","saveClub(x);target=x.id;check(raw(target)?.visible,'Не удалось опубликовать клуб')")
    s=once(s,"run('UPDATE ct_orbit SET status=?,target=?,reviewed=?,reviewer=?,reason=? WHERE id=?',ok?'approved':'rejected',target,now(),u,reason,q.id)", """check(run("UPDATE ct_orbit SET status=?,target=?,reviewed=?,reviewer=?,reason=? WHERE id=? AND status='pending'",ok?'approved':'rejected',target,now(),u,reason,q.id).changes===1,'Заявка уже обработана')
 const audit7=ok&&target==='deposit'?creditAudit7(one('SELECT * FROM ct_orbit WHERE id=?',q.id)):null
 if(audit7)check(audit7.posted,'Запись в журнале не совпадает с заявкой')""")
    return once(s,'return {reviewed:q.id}',"return {reviewed:q.id,owner:q.owner,target,status:ok?'approved':'rejected',...audit7}")
def client(s):
    s=once(s,'type="submit" data-save-only formnovalidate','type="button" data-save-only')
    s=once(s,"target?'Отправить на продление':'Отправить на рассмотрение'","target?'Отправить на продление':'Подать на одобрение'")
    i=s.index('  form.onsubmit=async ev=>{',s.index('if(![\'academy\',\'deposit\'].includes(target))clubFee6'))
    j=s.index("   err.textContent='';",i)
    s=s[:i]+"""  form.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();submitSetup7(false)}
  const saveOnly=form.querySelector('[data-save-only]')
  if(saveOnly)saveOnly.onclick=()=>submitSetup7(true)
  async function submitSetup7(saving){
   const err=form.querySelector('.ctAuthorError')
   if(form.dataset.busy)return
   form.dataset.busy='1'
   const buttons=form.querySelectorAll('[type=submit],[data-save-only]')
   for(const el of buttons)el.disabled=true
"""+s[j:]
    i=s.index('async function orbitDesk(){')
    j=s.index(" if(ob==='detail'){",i)
    k=s.index(' try{await load()}catch(x){err.textContent=x.message}',j)
    s=s[:i]+s[i:j].replace("d.dataset.desk5='1'","d.dataset.desk5='1';d.classList.add('review7')").replace('ev.stopPropagation();b.disabled=true;',"""ev.stopPropagation();if(d.dataset.busy)return
 d.dataset.busy='1';b.disabled=true;""")+r""" if(ob==='detail'){
  q=await request({op:'orbitDetail',id:key})
  body.innerHTML=reviewCard7(q);d.scrollTop=0;return
 }
 if(['approve','correct','reject'].includes(ob)){
  if(!q||q.id!==key||q.status!=='pending')throw Error('Откройте заявку заново')
  const approve=ob!=='reject',reason=approve?'':body.querySelector('[data-reason]').value.trim()
  if(!approve&&reason.length<2)throw Error('Укажите причину отказа')
  let cents=q.payload.cents
  if(ob==='correct'){
   const input=body.querySelector('[data-actual]').value.trim().replace(',','.')
   if(!/^\d{1,7}(\.\d{1,2})?$/.test(input)||Number(input)<=0)throw Error('Введите сумму в USDT, до двух знаков после запятой')
   cents=Math.round(Number(input)*100)
  }
  const r=await request({op:'orbitReview',id:q.id,txid:q.txid,checked:approve,approve,cents,correct:ob==='correct',reason})
  if(r.reviewed!==q.id||approve&&q.target==='deposit'&&!r.posted)throw Error('Проверьте результат в архиве перед повторной попыткой')
  const msg=!approve?'Заявка отклонена':q.target==='deposit'?'Зачислено '+fee(r.amount)+' · ID '+q.owner+' · баланс '+fee(r.balance):q.target==='academy'?'Доступ открыт на 7 дней':q.target?'Подписка продлена на 30 дней':'Клуб «'+q.name+'» опубликован на 30 дней'
  q=null
  body.innerHTML='<div class="success7" role="status">'+e(msg)+'</div>'+orbitButton('back','К заявкам')
  d.scrollTop=0
  if(page==='staff')loadPanel().catch(x=>err.textContent='Обновите сводку. '+x.message)
  return
 }
 await load();d.scrollTop=0
 }catch(x){err.textContent=x.message;err.scrollIntoView({block:'nearest'})}finally{delete d.dataset.busy;b.disabled=false}
 }
"""+s[k:]
    s=once(s,"    ctx.d.close();\n    document.querySelector('dialog.wallet3')", "    if(target==='deposit')pending7=true\n    ctx.d.close();\n    document.querySelector('dialog.wallet3')")
    i=s.index(' const rows=r.deposits||[]')
    j=s.index(' return\n }',i)
    return s[:i]+" d.dataset.history7='1';body.innerHTML=history7(r)\n"+s[j:]+'\n'+UI+'\n'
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
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=review7',old)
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
        require(b'CONTINENTAL REVIEW 7' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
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
