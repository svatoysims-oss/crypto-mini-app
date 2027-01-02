import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Не совпала версия Studio 10 · '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL STUDIO 10' not in s or 'CONTINENTAL LIVE 11' in s:raise ValueError('Нужна версия Studio 10 без Live 11')
    s=once(s,'function extras10(data){',SERVER+'\nfunction extras10(data){\n if(data.user)data.liveRev11=revision11()')
    s=once(s,"if(op==='tenSkin'){","if(op==='tenSignal')return {rev:revision11()}\n if(op==='tenSkin'){")
    return once(s,'if(c.live&&onAir.get(c.id)?.obs)c.live.obs=true',"""if(c.live&&onAir.get(c.id)?.obs){
   if(playable11(onAir.get(c.id)))c.live={...c.live,obs:true}
   else c.live=null
  }""")
def client(s):
    s=once(s,'mountSocial10();installRules10();floating10()', 'mountSocial10();installRules10();floating10();follow11()')
    s=once(s,' <section class="ct26-intro ct26-live-intro">',' ${launch11()}\n <section class="ct26-intro ct26-live-intro">')
    s=once(s,"return '<div id=\"player\" class=\"stack\"></div>'+ (x?.live?", "return launch11(c)+'<div id=\"player\" class=\"stack\"></div>'+ (x?.live?")
    s=once(s,'async function watch(club){','async function watch(club){\n watchClub11=club')
    s=once(s,'<h2>CONTINENTAL STUDIO</h2>','<h2>${e(mine().name)}</h2>')
    s=once(s,'  <video id="camera"',"""  ${l?.obs?'<div id="monitor11">Загрузка эфира…</div>':`<video id="camera" """)
    s=once(s,"  ></video>\n\n  ${l?nav('stop'", "  ></video>`}\n\n  ${l?nav('stop'")
    s=once(s,"function playObs10(root,x,result,session,finish){","function playObs10(root,x,result,session,finish,monitor=false){")
    s=once(s,"+(x.sub?orbitButton('tip'", "+(monitor?'':x.sub?orbitButton('tip'")
    s=once(s," attach10(x.id,root.querySelector('[data-chat10]'))"," if(!monitor)attach10(x.id,root.querySelector('[data-chat10]'))")
    s=once(s,"const title=$('form[data-op=start] [name=title]')?.value||mine().name","dialog11=d\n const title=$('form[data-op=start] [name=title]')?.value||mine().name")
    s=once(s,"+click10('refresh','Проверить подключение')", """+'<p role="status">Ожидаем видео из OBS. Эфир появится автоматически после получения первых кадров.</p>'
    b.hidden=true""")
    s=once(s,"   if(b.dataset.do10==='refresh'){await api();if(data.directory.find(x=>x.id===club)?.live?.obs){d.close();render()}else err.textContent='Ожидаем сигнал из OBS'}","")
    s=once(s,"page==='studio'?'author':'clubs'","page==='studio'?(origin11||'author'):'clubs'")
    s=once(s," if(k==='stop'){await endStream();return go('author')}"," if(k==='stop'){await endStream();return go(origin11||'author')}")
    s=once(s," if(k==='watch'){if(!$('#player'))"," if(k==='studio'&&page!=='studio')origin11=page\n if(k==='watch'){if(!$('#player'))")
    return s+'\n'+UI+'\n'
