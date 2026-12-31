#!/usr/bin/env python3
import os,sys,hashlib,shutil,subprocess as sp,tempfile,time,json,re,urllib.request
from pathlib import Path
def require(cond,msg):
 if not cond: raise SystemExit(msg)
def digest(s):return hashlib.sha256(s.rstrip().encode()).hexdigest()
def patch(j,s,m):
 require(digest(j)=='1c1b9b4944dad9f93abf9bd41f4c6095db9c3d09f4df7d59c2f86e48ca3f73f4' and digest(m)=='28b4a2022bc7aad83be4b670292d906d58f4df57f16eb2da6150aef96aa8c284','Версия app.js или model.js отличается. Изменений нет.')
 for key in ["function operate(user,a={},ticket=''){","const allClubs=","const saveClub=","SELECT * FROM people WHERE id=?","BEGIN IMMEDIATE","operate(u,action,ticket)","auth(init)","c.members[","c.visible","const u=user.id","if(!person)","const op=a.op||'load'"]:
  require(key in s,'Другая версия server.mjs, проверка '+key+' не пройдена. Изменений нет.')
 require('continentalTestAccess' not in s,'Сервер уже обновлён')
 marker="function operate(user,a={},ticket=''){"
 require(s.count(marker)==1,'Неоднозначная версия сервера')
 s=s.replace(marker,marker+"""
 if(a?.op==='continentalTestAccess'||a?.op==='testSubscription'){
  check(process.env.CONTINENTAL_TEST_ACCESS!=='off','Тестовые подписки отключены')
  check(one('SELECT id FROM people WHERE id=?',user.id),'Сначала зарегистрируйся')
  const channel=allClubs().find(x=>x.id===a.club)
  check(channel?.visible&&channel.owner!==user.id,'Клуб недоступен')
  const nowMs=Date.now()
  if(!(channel.members[user.id]>nowMs)){
   channel.members[user.id]=nowMs+30*86400000
   saveClub(channel)
  }
  return {ok:true,until:channel.members[user.id]}
 }
""")
 j=j[:j.index('function editor(){')]+r"""const sections={info:'Информация',market:'Мнение по рынку',trade:'Торговля',analysis:'Разбор',learning:'Обучение',record:'Запись эфира',events:'Расписание',rules:'Правила клуба',steps:'С чего начать',support:'Поддержка'}
const directChannelSections={club:'info',info:'info',market:'market',trade:'trade',analysis:'analysis',learning:'learning',events:'record',rules:'rules',steps:'steps',schedule:'events',support:'support'}
const typePage=k=>k==='events'?'schedule':k==='record'?'events':k
let previewObject='',savingPost=false
function localTime(t){
 if(!t)return ''
 const d=new Date(t)
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function postFields(p){
 const sig=p.signal||{}
 const num=(k,label)=>`<label>${label}<input type="number" step="any" min="0" name="${k}" value="${e(sig[k])}" inputmode="decimal"></label>`
 return `<label>Раздел<select name="type">${Object.entries(sections).map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>Заголовок<input name="title" maxlength="150" placeholder="Можно оставить пустым" value="${e(p.title)}"></label>
 <label>Текст<textarea name="body" rows="5" maxlength="8000" placeholder="Напиши сообщение для подписчиков">${e(p.body)}</textarea></label>
 <section id="signal" class="stack" ${p.type==='trade'?'':'hidden'}>
 <small>Для обычного поста оставь параметры сигнала пустыми.</small>
 <div class="row"><input name="symbol" placeholder="Тикер пары" maxlength="24" value="${e(sig.symbol)}"><select name="side"><option>LONG</option><option ${sig.side==='SHORT'?'selected':''}>SHORT</option></select></div>
 ${num('entry','Цена входа')}${num('stop','Стоп-лосс')}${num('target','Тейк-профит')}
 </section>
 <label id="time" ${p.type==='events'?'':'hidden'}>Время встречи на твоём устройстве<input name="time" type="datetime-local" value="${localTime(p.time)}" ${p.type==='events'?'required':''}></label>
 <label>Ссылка<input type="url" name="url" placeholder="https://…" value="${e(p.url)}"></label>
 <label>Фото, видео, аудио или документ до 30 МБ<input type="file" name="upload"></label>
 ${p.file?`<small>Вложение сохранится, если не выбрать новое.</small>${media({...p,url:''})}`:''}
 <div id="direct-media-preview"></div><small id="direct-post-status" role="status"></small>
 <button class="action primary" type="submit">${p.id&&!p.draft?'Сохранить изменения':'Опубликовать'}</button>
 <button class="action" type="submit" value="draft">${p.id&&!p.draft?'Снять с публикации':'Сохранить черновик'}</button>`
}
function compose(p){
 return `<form id="direct-channel-form" class="card stack" data-club="${e(c.id)}" data-post="${e(p.id)}"><h3>${p.id?'Редактирование':'Новая публикация'}</h3>${postFields(p)}</form>`
}
function editor(){
 const p=c.posts.find(x=>x.id===edit)
 return compose(p||{type:channelPostType||'market'})+
 (p?nav('edit','Отменить редактирование'):'')+
 `<h2>Материалы · ${c.posts.length}</h2>`+
 [...c.posts].sort((a,b)=>Number(!!b.draft)-Number(!!a.draft)).map(x=>`<div class="card"><small>${x.draft?'Черновик':'Опубликовано'} · ${e(sections[x.type])} · ${stamp(x.date)}</small><b>${e(x.title)}</b><div class="row" style="flex-wrap:wrap">${nav('edit/'+x.id,'Изменить','blue')}${x.draft?nav('publish/'+x.id,'Опубликовать','blue'):''}${nav('delete/'+x.id,'Удалить','muted')}</div></div>`).join('')
}
function directChannelComposer(){
 const type=directChannelSections[page]
 if(!type||!c||!user||!owner(c))return ''
 return `<details class="card" id="channel-composer-details"><summary class="action primary" style="cursor:pointer;list-style:none">＋ Добавить публикацию</summary>${compose({type})}</details>`
}
"""+j[j.index('function view(){'):]
 j=j[:j.index("document.addEventListener('change',ev=>{",j.index("function directExtraFeed()"))]+r"""document.addEventListener('change',ev=>{
 const input=ev.target
 if(input.name!=='upload'||input.form?.id!=='direct-channel-form')return
 const box=$('#direct-media-preview'),file=input.files[0]
 releasePreview()
 box.textContent=''
 if(!file)return
 if(file.size>30*1024*1024){input.value='';box.textContent='Файл больше 30 МБ';return}
 box.textContent=file.name
 const tag={image:'img',video:'video',audio:'audio'}[file.type.split('/')[0]]
 if(tag){
  const item=document.createElement(tag)
  item.controls=true
  item.style.maxWidth='100%'
  item.src=previewObject=URL.createObjectURL(file)
  box.append(item)
 }
})
function releasePreview(){
 if(previewObject)URL.revokeObjectURL(previewObject)
 previewObject=''
}
document.addEventListener('submit',async ev=>{
 const f=ev.target
 if(f.id!=='direct-channel-form')return
 ev.preventDefault()
 ev.stopImmediatePropagation()
 if(savingPost)return
 const status=f.querySelector('#direct-post-status'),buttons=f.querySelectorAll('button')
 savingPost=true
 buttons.forEach(b=>b.disabled=true)
 try{
  const d=Object.fromEntries(new FormData(f))
  const {type,upload:file}=d,id=f.dataset.post
  check(c&&owner(c)&&c.id===f.dataset.club)
  const previous=c.posts.find(x=>x.id===id)
  check(!id||previous,'Материал уже удалён')
  const body=d.body.trim(),url=d.url.trim(),title=d.title.trim()
  if(url)check(new URL(url).protocol==='https:','Нужна HTTPS-ссылка')
  const a={op:'post',id,type,club:c.id,title:title||body.slice(0,80)||file?.name||sections[type],body,url,time:'',draft:ev.submitter?.value==='draft'}
  if(type==='trade'){
   for(const key of ['symbol','side','entry','stop','target'])a[key]=d[key].trim().toUpperCase()
  }
  check(title||body||url||file?.size||previous?.file||a.symbol,'Добавь текст, ссылку, сигнал или файл')
  if(type==='events'){
   check(+new Date(d.time)>Date.now(),'Выбери будущее время')
   a.time=new Date(d.time).toISOString()
  }
  if(file?.size){
   check(file.size<=30*1024*1024,'Размер файла до 30 МБ')
   status.textContent='Загрузка файла…'
   a.file={name:file.name,type:file.type,url:await readFile(file)}
  }
  status.textContent='Сохранение…'
  await api(a)
  edit=''
  channelPostType=type
  page=a.draft?'edit':typePage(type)
  week=0
  selected=''
  render()
  scrollTo(0,0)
  notify(a.draft?'Черновик сохранён':'Опубликовано')
 }catch(err){status.textContent=err.message;notify(err.message)}
 finally{savingPost=false;buttons.forEach(b=>b.disabled=false)}
},true)
function testPaymentButton(x){
 return `<details class="stack"><summary class="action primary">Тестовая подписка · 30 дней</summary><p>${e(x.name)} · Бесплатно, без списаний и автопродления.</p><button type="button" class="action primary" data-test-subscription="${e(x.id)}">Активировать на 30 дней</button></details>`
}
let activating=false
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-test-subscription]')
 if(!b)return
 ev.preventDefault()
 ev.stopImmediatePropagation()
 if(activating)return
 const cid=b.dataset.testSubscription
 activating=b.disabled=true
 b.textContent='Проверяем доступ…'
 try{
  await request({op:'continentalTestAccess',club:cid})
  await api()
  const x=clubs.find(i=>i.id===cid)
  check(x&&active(x),'Доступ ещё не подтверждён. Обнови список клубов.')
  await go('club/'+cid)
  notify('Доступ открыт до '+stamp(x.members[user.id]))
 }catch(err){notify(err.message);b.textContent='Повторить'}
 finally{activating=b.disabled=false}
},true)
"""
 j=j[:j.index("  if(a.op==='post'){")]+j[j.index("  if(a.op==='register'"):]
 j=j.replace("function view(){","function view(){\n if(page==='edit')return c&&owner(c)?editor():empty('Доступ только для автора')")
 j=j.replace('function render(){','function render(){\n releasePreview()')
 j=j.replace("${view()}${directExtraFeed()}${directChannelComposer()}","${directChannelComposer()}${view()}${directExtraFeed()}")
 j=j.replace("async function go(to){","async function go(to){\n if(savingPost)return notify('Дождись сохранения')")
 j=j.replace(" if(k==='manage')"," if(k==='createpost'){c=clubs.find(x=>x.id===id);check(c&&owner(c));channelPostType='info';return go('edit')}\n if(k==='manage')")
 j=j.replace("${nav('manage/'","\n ${nav('createpost/'+x.id,'＋ Добавить публикацию','action primary')}${nav('manage/'")
 j=j.replace("${channelVoteButtons(p)}","${owner(c)?nav('edit/'+p.id,'Изменить','blue'):''}${channelVoteButtons(p)}")
 j=j.replace("const t=$('input[name=title]');t.hidden=!$('#signal').hidden;t.required=!t.hidden","$('input[name=time]').required=ev.target.value==='events'")
 j=j.replace("'<small>Только по подписке. Оплата отключена.</small>'","testPaymentButton(x)").replace("Оплата пока отключена.</div>","${testPaymentButton(x)}</div>")
 j=j.replace('Комиссия платформы: 16%', 'Комиссия платформы: ${e(data.config.percent)}%')
 return j,s


def run(*cmd,stdin='',required=True):
 r=sp.run(cmd,input=stdin,capture_output=True,text=True,timeout=65)
 require(not required or r.returncode==0,'Ошибка команды '+cmd[0]+' '+cmd[1])
 return r.stdout.strip() if r.returncode==0 else ''

def targets():
 if shutil.which('docker'):
  for cid in run('docker','ps','-q',required=False).split():
   args=run('docker','inspect','--format','{{json .Args}}',cid)
   if not any(Path(a).name=='server.mjs' for a in json.loads(args) or []):continue
   wd=run('docker','inspect','--format','{{.Config.WorkingDir}}',cid)
   mounts=json.loads(run('docker','inspect','--format','{{json .Mounts}}',cid))
   for mount in mounts or []:
    if mount['Type']=='bind' and mount['Destination']==wd:
     yield Path(mount['Source']),['docker','exec','-i',cid,'node'],['docker','restart',cid]
 for p in Path('/proc').glob('[0-9]*'):
  try:
   if (p/'comm').read_text().strip() not in ['node','nodejs']:continue
   args=(p/'cmdline').read_bytes().split(b'\0')
   if not any(a.split(b'/')[-1]==b'server.mjs' for a in args):continue
   unit=re.search(r'/system\.slice/([\w@.-]+\.service)(?:\n|$)',(p/'cgroup').read_text())
   if not unit or 'continental' not in unit[1].lower():continue
   yield (p/'cwd').resolve(strict=True),[str((p/'exe').resolve(strict=True))],['systemctl','restart',unit[1]]
  except OSError:continue
 if shutil.which('pm2') and Path('/root/.pm2/rpc.sock').exists():
  for item in json.loads(run('pm2','jlist',required=False) or '[]'):
   script=Path(item['pm2_env'].get('pm_exec_path',''))
   if script.name=='server.mjs' and item.get('pid'):
    yield script.parent,['node'],['pm2','restart',str(item['pm_id'])]

def fetch(path):
 with urllib.request.urlopen('https://continental-app.duckdns.org/'+path,timeout=10) as r:
  return r.read(1500000).decode()
def healthy(js,tries):
 for n in range(tries):
  try:
   if fetch('health').strip()=='ok' and digest(fetch('app.js'))==digest(js) and 'app.js' in fetch(''):return True
  except Exception:pass
  if n+1<tries:time.sleep(2)
 return False

def put(p,b):
 fd,name=tempfile.mkstemp(dir=p.parent)
 try:
  meta=p.stat()
  with os.fdopen(fd,'wb') as f:
   f.write(b)
   f.flush()
   os.fchown(fd,meta.st_uid,meta.st_gid)
   os.fchmod(fd,meta.st_mode&0o777)
   os.fsync(fd)
  os.replace(name,p)
 finally:
  if os.path.exists(name):os.unlink(name)

def main():
 require(os.geteuid()==0,'Запусти через sudo или от root')
 candidates=[]
 for d,node,restart in targets():
  paths=[d/n for n in ['app.js','server.mjs','model.js']]
  if not all(p.is_file() and not p.is_symlink() for p in paths):continue
  j=paths[0].read_text()
  if 'directChannelComposer' not in j:continue
  candidates.append((paths,node,restart))
 require(len(candidates)==1,'Подходящих запущенных экземпляров CONTINENTAL: '+str(len(candidates))+'. Изменений нет. Нужен Docker с папкой /app, systemd continental или PM2.')
 paths,node,restart=candidates[0]
 old=[p.read_bytes() for p in paths]
 j,s,m=[v.decode().replace('\r\n','\n') for v in old]
 if 'continentalTestAccess' in j and 'continentalTestAccess' in s:
  require(healthy(j,2),'Обновление найдено, но сайт не прошёл проверку')
  print('Обновление уже установлено')
  return
 new=patch(j,s,m)
 for source,kind in zip(new,['commonjs','module']):
  run(*node,'--check','--input-type='+kind,stdin=source)
 require(healthy(j,2),'Проверка домена, /health или версии app.js не прошла. Изменений нет.')
 require(old==[p.read_bytes() for p in paths],'Файлы изменились во время проверки. Повтори запуск.')
 backup=Path(tempfile.mkdtemp(prefix='continental-backup-',dir='/root'))
 for p,b in zip(paths,old):
  (backup/p.name).write_bytes(b)
 print('Копия кода:',backup,flush=True)
 try:
  for i in [1,0]:put(paths[i],new[i].encode())
  run(*restart)
  require(healthy(new[0],8),'Не пройдена проверка после перезапуска')
 except BaseException:
  print('Восстанавливаю исходный код…',flush=True)
  for p,b in zip(paths[:2],old):put(p,b)
  run(*restart,required=False)
  print('Код восстановлен. Сайт отвечает.' if healthy(j,6) else 'Код восстановлен. Проверь запуск сервиса.')
  raise
 print('CONTINENTAL обновлён. /health и app.js проверены. Закрой и заново открой Mini App.')
if __name__=='__main__':
 import fcntl
 with open('/root/.continental-update.lock','a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  main()

