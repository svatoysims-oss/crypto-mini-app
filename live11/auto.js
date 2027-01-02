// CONTINENTAL LIVE 11
let refresh11,epoch11=0,dialog11,watchClub11,origin11
function launch11(preferred){
 const owned=clubs.filter(x=>owner(x)&&x.visible!==false&&data.directory.some(y=>x.id===y.id))
 if(!owned.length||preferred&&!owner(preferred))return ''
 const id=preferred?.id||ctSelectedClub
 return '<section class="launch11"><b>Студия автора</b><label>Клуб для трансляции<select id="choose11">'+owned.map(x=>'<option value="'+e(x.id)+'" '+(x.id===id?'selected':'')+'>'+e(x.name)+(data.directory.find(y=>x.id===y.id)?.live?' · LIVE':'')+'</option>').join('')+'</select></label><div><button type="button" data-start11="studio">Начать эфир</button><button type="button" data-start11="obs">OBS · Сервер и ключ</button></div></section>'
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-start11]')
 if(!b)return
 const club=$('#choose11')?.value
 if(!clubs.some(x=>x.id===club&&owner(x)))return notify('Выберите свой клуб')
 b.disabled=true
 try{
  if(watching&&!confirm('Закрыть просмотр и открыть студию?'))return
  origin11=page
  ctSelectedClub=club
  await go('studio')
  if(b.dataset.start11==='obs'&&page==='studio'&&!data.directory.find(x=>x.id===club)?.live)await obs10()
 }catch(ex){notify(ex.message)}finally{b.disabled=false}
})
function follow11(){
 const epoch=++epoch11
 clearTimeout(refresh11)
 const studio=page==='studio',events=page==='events'
 if(page!=='streams'&&!studio&&!events)return
 const id=studio?mine()?.id:events?c?.id:null
 const live=(d,k)=>d.directory.find(x=>x.id===k)?.live
 if(studio&&live(data,id)?.obs){
  const box=$('#monitor11')
  if(box){
   const session=watching=Symbol()
   request({op:'watch',club:id}).then(r=>{
    if(!box.isConnected||session!==watching)return
    if(!r.playlist)throw Error('Сигнал прерван')
    return playObs10(box,data.directory.find(x=>x.id===id),r,session,()=>{},true)
   }).catch(ex=>{box.textContent=ex.message})
  }
 }
 let rev=data.liveRev11
 async function tick(){
  try{
   if(document.hidden||epoch!==epoch11||stream)return
   const status=await request({op:'tenSignal'})
   if(status.rev===rev||epoch!==epoch11)return
   const next=await request({op:'load'})
   if(epoch!==epoch11||!next.directory||stream)return
   const old=id&&live(data,id),current=id&&live(next,id)
   if(id&&old?.obs===current?.obs&&!!old===!!current){rev=next.liveRev11;return}
   if(!studio&&watching&&live(next,watchClub11))return
   if(!studio&&watching&&!live(next,watchClub11))notify("Эфир завершён")
   if(!studio&&(document.querySelector('dialog[open]')||app.querySelector('form:focus-within,#channel-composer-details[open]')))return
   if(studio&&!current?.obs&&!old?.obs)return
   if(studio&&dialog11?.open)dialog11.close()
   if(studio&&studioSources.length)studioCleanup()
   if(events&&!next.clubs.some(x=>x.id===id))return go('clubs')
   clearInterval(chatTimer);clearTimeout(watchTimer);clearTimeout(stopTimer);watching=null
   data=next;clubs=data.clubs;user=data.user;c=clubs.find(x=>x.id===c?.id)
   render()
   if(studio)notify(current?.obs?'OBS подключён · Вы в эфире':'Эфир завершён')
  }catch(ex){
   if(epoch===epoch11&&dialog11?.open)dialog11.querySelector('[role=alert]').textContent='Нет связи с сервером. Повторяем подключение…'
  }finally{if(epoch===epoch11)refresh11=setTimeout(tick,studio?2500:5000)}
 }
 refresh11=setTimeout(tick,studio?1200:2500)
}
