import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Проверь версию приложения · '+a[:72])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL CONTROL 9' not in s or 'CONTINENTAL STUDIO 10' in s:raise ValueError('Требуется Control 9')
    s=once(s,'function staff5(u,a,access){',SERVER+'\nfunction staff5(u,a,access){')
    s=once(s,'const r5=staff5(u,a,access)',"""if(typeof op==='string'&&op.startsWith('ten'))return ten10(u,a,access)
 if(op==='watch'&&onAir.get(a.club)?.obs){
  const target10=allClubs().find(t=>t.id===a.club)
  check(one("SELECT id FROM people WHERE id=?",String(u))&&!blocked5("account",String(u))&&target10&&!blocked5('club',target10.id)&&!blocked5('account',target10.owner))
  return watchObs10(String(u),target10)
 }
 const r5=staff5(u,a,access)""")
    s=once(s,'const op5=action?.op', 'extras10(data)\n  const op5=action?.op')
    s=once(s,"if(path==='/health')return res.end('ok')","if(route10(req,res,path))return\n  if(path==='/health')return res.end('ok')")
    s=once(s,"const result=operate(u,action,ticket,web,verified)","const result=transaction10(u,action,input=>operate(u,input,ticket,web,verified))")
    return s
def client(s):
    if 'CONTINENTAL CONTROL 9' not in s or 'CONTINENTAL STUDIO 10' in s:raise ValueError('Нужен интерфейс Control 9')
    s=s.replace("${brand8()}CONTINENTAL","${brand10()}").replace("'+brand8()+'CONTINENTAL","'+brand10()+'")
    s=once(s,"if(page==='clubs')return home8()","if(page==='clubs')return home10()")
    s=once(s,"const tabs=['clubs','discover','streams','profile'];","const tabs=['clubs','streams','profile'];")
    s=once(s,"mount9()\n if(page===","mount9();mount10()\n if(page===")
    s=once(s,"if(ev.target.type==='search'&&page==='clubs'", "if(ev.target.id!=='find10'&&ev.target.type==='search'&&page==='clubs'")
    i=s.index(" case 'club':return");j=s.index(" case 'info':",i)
    s=s[:i]+" case 'club':return club10(all)\n"+s[j:]
    s=once(s,'<p>${e(p.body)}</p>${media(p)}','${media(p)}<p>${e(p.body)}</p>')
    s=once(s,'${channelVoteButtons(p)}</article>',"""${channelVoteButtons(p)}<div data-room="${e(c.id)}" data-social10="${e(p.id)}"></div></article>""")
    s=once(s,'${postFields(p)}</form>',"""${postFields(p).replace('<div id="direct-media-preview">',poll10()+'<div id="direct-media-preview">')}</form>""")
    s=once(s,'  check(title||body||url||file?.size||previous?.file||a.symbol,',"""  const options10=[...f.querySelectorAll('[name=pollOption]')].map(el=>el.value.trim()).filter(Boolean)
  const topic10=f.querySelector('[name=pollTitle]')?.value.trim()
  if(options10.length||topic10){
   check(topic10&&options10.length>=2,'Укажите вопрос и минимум два ответа')
   a.poll10={title:topic10,options:options10}
   if(!title&&!body)a.title=topic10
   if(!body)a.body=topic10
  }
  check(topic10||title||body||url||file?.size||previous?.file||a.symbol,""")
    s=once(s,"if(page==='chat')refreshChat()", "if(c&&['rules','steps','support','schedule'].includes(page))refreshChannelVotes(c.id).catch(()=>{})\n if(page==='chat')refreshChat()")
    s=once(s,"if(savingPost)return notify('Дождись сохранения')","if(savingPost)return notify('Дождись сохранения')")
    s=once(s,"  bar.innerHTML=draw('nav')","""  bar.innerHTML=draw('nav')
  if(bar.children.length)bar.children[0].classList.toggle('on',page==='clubs'||page==='discover'||!!c&&['club','info','market','trade','analysis','learning','events'].includes(page))""")
    s=s.replace("clubs:'Мои клубы',discover:'Лента'","clubs:'Клубы',discover:'Лента'").replace("nav:['clubs','discover','streams','profile']","nav:['clubs','streams','profile']")
    s=once(s," const panel=app.querySelector('.sky8:not(.intro8)')",""" x.buttons=x.buttons.filter(b=>!(b.zone==='nav'&&b.to==='discover')).map(b=>b.zone==='nav'&&b.to==='clubs'&&b.title==='Мои клубы'?{...b,title:'Клубы'}:b)
 const panel=app.querySelector('.sky8:not(.intro8)')""")
    s=once(s,"tools.innerHTML=draw('home');if(x.order==='top')panel.querySelector('.find8').before(tools);else panel.append(tools)","tools.innerHTML=draw('home');if(x.order==='top')panel.querySelector('.tabs10').after(tools);else panel.querySelector('#list').after(tools)")
    s=once(s,"orbitButton('wallet','<span>Баланс</span><b>'","orbitButton('wallet','<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"var(--ct-accent)\" stroke-width=\"2\"><path d=\"M20 8V6H5a2 2 0 0 1 0-4h13v4M3 4v15a2 2 0 0 0 2 2h15v-5m1-6h-6a3 3 0 0 0 0 6h6z\"/></svg><b>'")
    s=once(s,"function studioCleanup(){","function studioCleanup(){\n camera10=null")
    i=s.index("  if(a.mode==='camera'){",s.index('async function studioCapture'))
    j=s.index("  const canvas=document.createElement('canvas')",i)
    s=s[:i]+"""  if(!a.cameraId)cam.facingMode={ideal:layout10.front?'user':'environment'}
  let screen,camera
  if(a.mode!=='camera'){
   check(navigator.mediaDevices.getDisplayMedia,'Захват экрана недоступен на этом устройстве')
   screen=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:fps}},audio:true})
   studioSources.push(screen)
  }
  if(a.mode!=='screen'||mic){
   camera=await navigator.mediaDevices.getUserMedia({video:a.mode!=='screen'?cam:false,audio:mic})
   studioSources.push(camera)
  }
"""+s[j:]
    i=s.index('  const main=await player(screen)');j=s.index('   studioFrame=requestAnimationFrame(draw)',i)
    s=s[:i]+"""  const main=screen?await player(screen):null
  const face=camera10=a.mode!=='screen'?await player(camera):null
  function draw(){
   ctx.fillStyle='#060e18'
   ctx.fillRect(0,0,w,h)
   for(const k of layout10.layer==='cam'?['screen','cam']:['cam','screen'])draw10(ctx,w,h,k==='cam'?face:main,k)
"""+s[j:]
    s=once(s,'  screen.getVideoTracks()[0].onended=', '  if(screen)screen.getVideoTracks()[0].onended=')
    s=once(s," if(result.url){root.innerHTML=link(result.url,'Открыть внешний эфир');return}",""" if(result.playlist)return playObs10(root,x,result,current,paywall)
 if(result.url){root.innerHTML=link(result.url,'Открыть внешний эфир')+'<div data-chat10></div>';attach10(club,root.querySelector('[data-chat10]'));return}""")
    s=once(s," if(x.sub){const holder=document.createElement('div');root.append(holder);attachLiveChat(club,holder)}",""" if(!x.sub)root.insertAdjacentHTML('beforeend',testPaymentButton(x))
 const holder=document.createElement('div');root.append(holder);attach10(club,holder)""")
    s=once(s,"if(page==='studio'&&mine()&&$('#live-chat-player')?.querySelector)attachLiveChat(mine().id,$('#live-chat-player'))","if(page==='studio'&&mine()&&data.directory.find(x=>x.id===mine().id)?.live)attach10(mine().id,$('#live-chat-player'))")
    i=s.index(' <div class="card">\n  <h3>Донаты</h3>',s.index('function studio(){'));j=s.index('function studioCleanup()',i)
    s=s[:i]+"`\n}\n"+s[j:]
    return s+'\n'+UI+'\n'
