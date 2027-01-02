let camera10=null,hls10=null
const layout10={cam:{x:98,y:97,s:26},screen:{x:50,y:50,s:100},front:true,layer:'cam',mode:'camera'}
function draw10(ctx,w,h,video,key){
 if(!video?.videoWidth||video.readyState<2)return
 const box=layout10[key],ratio=Math.min(w/video.videoWidth,h/video.videoHeight)*box.s/100
 const width=video.videoWidth*ratio,height=video.videoHeight*ratio
 const x=(w-width)*box.x/100,y=(h-height)*box.y/100
 if(key==='cam'){ctx.fillStyle='#13bbff';ctx.fillRect(x-2,y-2,width+4,height+4)}
 ctx.drawImage(video,x,y,width,height)
}
async function flip10(){
 layout10.front=!layout10.front
 const face=layout10.front?'user':'environment',sel=$('#studio-cameras')
 if(sel)sel.value=''
 if(camera10){
  const prev=camera10.srcObject,track=prev?.getVideoTracks()[0]
  let src
  const capture=()=>navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:face}},audio:false})
  try{src=await capture()}catch(err){
   if(err.name!=='NotReadableError')throw err
   track?.stop()
   try{src=await capture()}catch{
    src=await navigator.mediaDevices.getUserMedia({video:true})
    notify('Не удалось переключить камеру. Восстановлена доступная камера.')
   }
  }
  if(!camera10){src.getTracks().forEach(t=>t.stop());return}
  studioSources.push(src);camera10.srcObject=src;await camera10.play();track?.stop()
 }
}
function studio10(){
 const preview=$('#camera')
 if(!preview)return
 const room=mine().id
 const form=$('form[data-op=start]')
 preview.insertAdjacentHTML('afterend','<div class="stage10"><label>Слой<select id="layer10"><option value="cam">Камера</option><option value="screen">Экран</option></select></label>'+click10('flip','Сменить камеру')+'<small>Выберите слой и перетащите его на видео.</small>'+['s','x','y'].map((k,i)=>'<label>'+['Размер','По горизонтали','По вертикали'][i]+'<input type="range" min="'+(i?0:10)+'" max="100" data-slide="'+k+'"></label>').join('')+click10('swap','Поменять слои местами')+'</div>')
 const stage=$('.stage10'),layer=$('#layer10')
 const sync=()=>{for(const r of stage.querySelectorAll('input'))r.value=layout10[layer.value][r.dataset.slide]}
 function mode(){
  layout10.mode=form?.elements.mode.value||layout10.mode
  const mode=layout10.mode
  layer.value=mode==='screen'?'screen':'cam'
  layer.disabled=mode!=='combined'
  stage.hidden=mode==='external'
  stage.querySelector('[data-do10=flip]').hidden=mode==='screen'
  stage.querySelector('[data-do10=swap]').hidden=mode!=='combined'
  if(mode==='camera'){layout10.cam.s=100;layout10.cam.x=50;layout10.cam.y=50}
  if(mode==='combined'&&layout10.cam.s===100){layout10.cam.s=26;layout10.cam.x=98;layout10.cam.y=97}
  sync()
 }
 if(form){
  form.elements.mode.onchange=mode;mode()
  form.insertAdjacentHTML('beforebegin','<div class="card">'+file10('poster10','Превью для ленты стримов')+'<img id="poster10" alt="Превью" '+(mine().preview10?'src="'+e(mine().preview10)+'"':'hidden')+'>'+click10('poster','Сохранить превью')+click10('clearPoster','Убрать превью')+'</div>'+click10('obs','Внешняя программа · OBS'))
  $('input[name=poster10]').onchange=async ev=>{try{const file=ev.target.files[0];if(file){$('#poster10').src=await ctBrandImage(file);$('#poster10').hidden=false}}catch(ex){notify(ex.message)}}
 }else{
  if(!stream){stage.hidden=true;preview.hidden=true}
  else{layer.value=layout10.mode==='screen'?'screen':'cam';sync()}
  preview.insertAdjacentHTML('beforebegin',click10('obs','Ссылки для OBS'))
 }
 layer.onchange=sync
 stage.oninput=ev=>{if(ev.target.dataset.slide)layout10[layer.value][ev.target.dataset.slide]=+ev.target.value}
 stage.querySelector('[data-do10=swap]').onclick=()=>{const tmp=layout10.cam;layout10.cam=layout10.screen;layout10.screen=tmp;layout10.layer=layout10.layer==='cam'?'screen':'cam';sync()}
 let drag
 preview.onpointerdown=ev=>{preview.setPointerCapture(ev.pointerId);drag={x:ev.clientX,y:ev.clientY,...{a:layout10[layer.value].x,b:layout10[layer.value].y}}}
 preview.onlostpointercapture=()=>drag=null
 preview.onpointermove=ev=>{
  if(!drag)return
  const bounds=preview.getBoundingClientRect(),box=layout10[layer.value],clamp=v=>Math.max(0,Math.min(100,v))
  box.x=clamp(drag.a+(ev.clientX-drag.x)*100/bounds.width)
  box.y=clamp(drag.b+(ev.clientY-drag.y)*100/bounds.height);sync()
 }
}
function attach10(room,target){
 clearInterval(chatTimer)
 target.innerHTML='<div class="bar10"><b>Чат эфира</b><small data-view10></small></div><div class="thread" data-msg10></div><form class="row"><input maxlength="600" placeholder="Ваше сообщение" required><button>Отправить</button></form><small role="alert"></small>'
 const f=target.querySelector('form'),thread=target.querySelector('.thread'),error=target.querySelector('[role=alert]')
 async function tick(op='tenRoom',extra={}){
  if(!target.isConnected)return
  try{
   const d=await request({op,club:room,...extra})
   target.querySelector('[data-view10]').textContent=d.viewers+' зрителей'
   const end=thread.scrollHeight-thread.scrollTop-thread.clientHeight<60
   thread.innerHTML=d.messages.map(m=>'<p><b>'+e(m.name)+'</b> '+e(m.body)+(d.owner?click10('hide','×','data-seq="'+m.seq+'"'):'')+'</p>').join('')
   if(end)thread.scrollTop=thread.scrollHeight
   if(op==='tenSay')f.reset()
   error.textContent=''
  }catch(ex){error.textContent=ex.message}
 }
 thread.onclick=ev=>{const b=ev.target.closest('[data-seq]');if(b)tick('tenHide',{seq:+b.dataset.seq})}
 f.onsubmit=ev=>{ev.preventDefault();ev.stopPropagation();tick('tenSay',{body:f.querySelector('input').value})}
 tick();chatTimer=setInterval(()=>tick(),4000)
}
async function obs10(){
 const club=mine().id,{d,body,err}=ctMultiDialog('OBS Studio')
 const field=(label,v,secret=false)=>'<label>'+label+'<input readonly type="'+(secret?'password':'text')+'" value="'+e(v)+'"></label>'+click10('copy','Скопировать')
 const title=$('form[data-op=start] [name=title]')?.value||mine().name
 async function show(reset=false){
  const r=await request({op:'tenOverlay',club,reset})
  body.innerHTML='<h3>Внешняя программа</h3>'+(r.rtmp?input9('title','Название эфира',title)+click10('key','Получить ключ трансляции')+'<div id="key10"></div>':'<p>Сервер RTMPS не подключён. Запустите виртуальную камеру в OBS, затем выберите её в списке камер студии.</p>')+
  '<h3>Источники «Браузер»</h3><p>Добавьте каждый адрес отдельным источником. Не публикуйте ссылки. Содержимое чата будет видно зрителям эфира.</p>'+field('Чат',location.origin+'/ct10-overlay#'+r.chat)+field('Уведомления о донатах и подписках',location.origin+'/ct10-overlay#'+r.alerts)+click10('rotate','Заменить ссылки')
 }
 body.onclick=async ev=>{
  const b=ev.target.closest('[data-do10]');if(!b)return
  ev.stopPropagation();b.disabled=true
  try{
   if(b.dataset.do10==='copy'){const input=b.previousElementSibling.querySelector('input');try{await navigator.clipboard.writeText(input.value);b.textContent='Скопировано'}catch{input.type='text';input.select()}}
   if(b.dataset.do10==='rotate'&&confirm('Прежние ссылки перестанут работать. Продолжить?'))await show(true)
   if(b.dataset.do10==='key'){
    const r=await request({op:'tenOBS',club,title:body.querySelector('[name=title]').value})
    body.querySelector('#key10').innerHTML='<p>OBS → Настройки → Трансляция → Настраиваемый сервис. Скопируйте сервер и ключ. Начните эфир в течение 15 минут. Видео H.264, звук AAC, ключевые кадры каждые 2 секунды.</p>'+field('Сервер','rtmps://continental-app.duckdns.org:1936/live')+field('Одноразовый ключ',r.key,true)+click10('refresh','Проверить подключение')
   }
   if(b.dataset.do10==='refresh'){await api();if(data.directory.find(x=>x.id===club)?.live?.obs){d.close();render()}else err.textContent='Ожидаем сигнал из OBS'}
  }catch(ex){err.textContent=ex.message}finally{b.disabled=false}
 }
 await show()
}
let player10
async function playObs10(root,x,result,session,finish){
 root.innerHTML='<h2>'+e(x.live.title)+'</h2><video controls autoplay muted playsinline></video><small>Включите звук в плеере</small>'+(x.sub?orbitButton('tip','Поддержать автора',x.id):testPaymentButton(x))+'<div data-chat10></div>'
 const video=root.querySelector('video')
 attach10(x.id,root.querySelector('[data-chat10]'))
 if(result.remain!=null)stopTimer=setTimeout(()=>{if(session===watching){player10?.destroy();finish()}},result.remain)
 if(video.canPlayType('application/vnd.apple.mpegurl'))video.src=result.playlist
 else{
  if(!window.Hls)await new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/ct10-hls.js';s.onload=ok;s.onerror=()=>fail(Error('Не удалось загрузить плеер'));document.head.append(s)})
  if(session!==watching)return
  check(window.Hls.isSupported(),'Этот браузер не поддерживает HLS')
  player10=new window.Hls({liveSyncDurationCount:2})
  player10.attachMedia(video);player10.loadSource(result.playlist)
  player10.on(window.Hls.Events.ERROR,(_,v)=>{if(v.fatal&&session===watching){player10.destroy();root.textContent='Эфир прерван. Обновите список стримов.'}})
 }
}
