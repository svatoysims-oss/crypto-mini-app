import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Требуется Live 11 · '+a[:50])
    return s.replace(a,b)
def client(s):
    s=once(s,'async function obs10(){',"""// OBS DIRECT 12
async function obs10(){
 if(document.querySelector('#key10'))return""")
    s=once(s,'<option value="screen">Захват экрана', '<option value="obs">OBS · Сервер и ключ</option><option value="screen">Захват экрана')
    s=once(s,"stage.hidden=mode==='external'", """stage.hidden=mode==='external'||mode==='obs'
  if(form){
   const obs=mode==='obs'
   preview.hidden=obs
   for(const k of ['cameraId','micId','quality','fps','position','mic','url'])if(form.elements[k])form.elements[k].closest('label').hidden=obs
   for(const k of ['studio-preview','studio-devices'])$('#'+k).hidden=obs
   form.querySelector('button.primary').textContent=obs?'Получить сервер и ключ OBS':'Начать трансляцию'
  }""")
    s=once(s,'async function broadcast(a){',"async function broadcast(a){\n if(a.mode==='obs')return obs10()")
    s=once(s,"'Внешняя программа · OBS'","'OBS · Сервер и ключ'")
    s=once(s,"const title=$('form[data-op=start] [name=title]')?.value||mine().name","const title=$('form[data-op=start] [name=title]')?.value.trim()||mine().name")
    s=once(s,"   if(b.dataset.do10==='key'){","""   if(b.dataset.do10==='key'){
    if(b.dataset.done&&!confirm('Заменить ключ? Прежний ключ перестанет работать.'))return""")
    s=once(s,"op:'tenOBS',club,title:body","op:'tenOBS',club,replace:!!b.dataset.done,title:body")
    s=once(s,"field('Сервер','rtmps://continental-app.duckdns.org:1936/live')","field('Сервер',r.server)")
    s=once(s,"    b.hidden=true\n   }\n\n  }catch(ex){err.textContent", """    b.dataset.done='1';b.textContent='Заменить ключ'
    body.querySelector('[name=title]').readOnly=true
   }

  }catch(ex){err.textContent""")
    s=once(s,' await show()\n}\nlet player10',""" try{
  await show()
  if(!data.directory.find(x=>x.id===club)?.live)body.querySelector('[data-do10=key]')?.click()
 }catch(ex){err.textContent=ex.message}
}
let player10""")
    return s
def server(s):
    s=once(s,'function prepare10(c,a){',"""// OBS DIRECT 12
function prepare10(c,a){
 const server='rtmps://continental-app.duckdns.org:1936/live'""")
    s=once(s,' for(const [k,v] of pending10)if(v.until<now()||c.id===v.club)pending10.delete(k)',""" for(const [k,v] of pending10){
  if(v.until<=now())pending10.delete(k)
  else if(c.id===v.club){
   if(!a.replace&&v.owner===c.owner&&v.title===a.title&&v.until>now()+60000)return {server,key:k,until:v.until}
   pending10.delete(k)
  }
 }""")
    s=once(s,'pending10.set(key,{club:c.id,title:', 'pending10.set(key,{club:c.id,owner:c.owner,title:')
    s=once(s,' return {key}\n}\nfunction publish10',' return {server,key,until:pending10.get(key).until}\n}\nfunction publish10')
    return once(s,"check(c?.visible&&!blocked5('account',c.owner)&&!blocked5('club',c.id)&&!(onAir", "check(c?.visible&&c.owner===p.owner&&!blocked5('account',c.owner)&&!blocked5('club',c.id)&&!(onAir")
