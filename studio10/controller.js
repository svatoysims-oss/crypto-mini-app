function mount10(){
 player10?.destroy();player10=null
 paint10(theme10())
 if(page==='clubs'){
  $('#find10').oninput=ev=>{query=ev.target.value;redraw10()}
  redraw10()
 }
 if(page==='staff'&&panel?.creator9&&ticket)app.querySelector('.controls9')?.insertAdjacentHTML('afterbegin',click10('design','Оформление'))
 if(page==='staff'&&panel&&ticket)admin10()
 if(page==='studio')studio10()
 if(page==='club')app.querySelector('#channel-composer-details')?.remove()
 if(page==='channelsettings'){
  const f=$('#channel-settings-form')
  if(f)f.insertAdjacentHTML('beforebegin',ctBrandSection('club','Баннер клуба',data.directory.find(v=>v.id===mine()?.id)?.cover||''))
 }
 if(page==='streams'){
  const lives=data.directory.filter(x=>x.live)
  app.querySelectorAll('.ct26-stream-cover').forEach((box,i)=>{
   const x=lives[i]
   if(x)box.insertAdjacentHTML('afterbegin',art8(x.preview10||x.cover,3))
  })
 }
 mountSocial10();installRules10();floating10()
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-do10]');if(!b||b.disabled)return
 const k=b.dataset.dest||b.dataset.do10,box=b.closest('[data-social10]')
 if(['swap','hide'].includes(k))return
 b.disabled=true
 try{
  if(k==='design')return designPanel10()
  if(k==='guide')return guide10()
  if(k==='wallet')return await wallet3()
  if(['all','mine','author'].includes(k))b.closest('dialog')?.close()
  if(k==='all'||k==='mine'){
   tab10=k
   if(page!=='clubs')return await go('clubs')
   redraw10();return
  }
  if(k==='openPost'){
   const p=clubs.find(v=>v.id===b.dataset.room)?.posts.find(v=>v.id===b.dataset.p)
   await go('club/'+b.dataset.room)
   if(p)await go(typePage(p.type))
   ;[...app.querySelectorAll('[data-social10]')].find(v=>v.dataset.social10===b.dataset.p)?.closest('article')?.scrollIntoView()
   return
  }
  if(k==='comments')return await comments10(box)
  if(k==='vote')return await social10(box,'tenVote',{choice:+b.dataset.i})
  if(k==='option'){
   const list=b.previousElementSibling
   if(list.children.length<20)list.insertAdjacentHTML('beforeend','<input name="pollOption" maxlength="150" placeholder="Ещё вариант">')
   return
  }
  if(k==='flip'){
   const before=layout10.front
   try{await flip10()}catch(ex){layout10.front=before;throw ex}
   notify(layout10.front?'Передняя камера':'Задняя камера');return
  }
  if(k==='poster'||k==='clearPoster'){
   const img=$('#poster10')
   check(k!=='poster'||!img.hidden,'Выберите превью')
   const image=k==='poster'?img.src:''
   await request({op:'tenPreview',club:mine().id,image})
   mine().preview10=image;img.hidden=!image;notify('Превью обновлено');return
  }
  if(k==='obs')return await obs10()
  await go(k)
 }catch(x){notify(x.message)}
 finally{b.disabled=false}
})
