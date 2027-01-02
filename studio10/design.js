let design10=false
const pages10={clubs:'Клубы',profile:'Профиль',streams:'Стримы',club:'Страница клуба',info:'Информация',market:'Мнение',trade:'Торговля',analysis:'Разбор',learning:'Уроки клуба',events:'Эфиры',author:'Кабинет автора',academy:'Academy',studio:'Студия',staff:'Админка',rules:'Правила',steps:'Первые шаги',schedule:'Расписание',support:'Поддержка клуба',clubchat:'Чат клуба',channelsettings:'Управление клубом',edit:'Редактор'}
const links10={clubs:'Клубы',streams:'Стримы',profile:'Профиль',academy:'Academy',author:'Кабинет автора',help:'Поддержка',discover:'Лента',wallet:'Баланс',guide:'Инструкция',mine:'Мои клубы',all:'Все клубы'}
const local10={info:'Информация',trade:'Торговля',market:'Мнение',learning:'Уроки',analysis:'Разбор',clubchat:'Чат клуба',events:'Эфиры',support:'Поддержка клуба'}
const theme10=()=>({name:'CONTINENTAL',ink:'#f6fbff',surface:'#101d2a',width:640,gap:12,shade:75,wall:'',logo:'',rules:[],rev:0,...data.skin10})
function paint10(x){
 const root=document.documentElement
 if(!root.style.getPropertyValue('--art')){
  const t=document.createElement('div');t.className='sky8';document.body.append(t)
  root.style.setProperty('--art',getComputedStyle(t).getPropertyValue('--art'));t.remove()
 }
 root.style.setProperty('--shade10',x.wall?x.shade/100:0)
 for(const k of ['ink','surface','width','gap'])root.style.setProperty('--'+k+'10',k==='shade'?x[k]/100:x[k]+(['width','gap'].includes(k)?'px':''))
 root.style.setProperty('--wall10',x.wall?'url("'+x.wall+'")':'none')
 root.classList.add('v10')
}
function pageButtons10(){
 const result=new Map()
 const seen=new Map()
 for(const b of app.querySelectorAll('button[data-go],button[data-nine],button[data-ob],button[data-do10],button[data-ct-settings],button[data-ct-subscriptions],button[data-open5],button[data-ct-social-own],button[data-ct-social-create]')){
  if(b.closest('form,article,header,#list,.sline,.admin10,.poll10,.om,.card,[data-social10]')||b.type==='submit'&&b.form)continue
  if(b.closest('.extra10'))continue
  if(b.dataset.orig10){result.set(b.dataset.orig10,b);continue}
  const key=b.dataset.go||b.dataset.ob||b.dataset.do10||b.dataset.nine||b.dataset.open5||Object.keys(b.dataset)[0]
  if(!key||key.includes('/')||['staff','logout','config','stop','design','settings','wallet','start','edit','pending','inbox','pay','approve','correct','reject','delete','remove','renew','discard','new'].includes(key))continue
  const n=(seen.get(key)||0)+1;seen.set(key,n)
  result.set(key+'-'+n,b)
 }
 return result
}
function installRules10(){
 const buttons=pageButtons10()
 let extra=app.querySelector('.extra10')
 if(!extra){extra=document.createElement('div');extra.className='extra10';app.querySelector('header')?.after(extra)}
 for(const r of theme10().rules.filter(r=>r.page===page)){
  let b=buttons.get(r.id)
  if(r.add){
   b=document.createElement('button');b.type='button';b.className='b10'
   extra.append(b)
  }
  if(!b)continue
  if(r.hidden){b.style.setProperty('display','none','important');continue}
  if(r.to){
   const clone=b.cloneNode(true)
   for(const key of Object.keys(clone.dataset))delete clone.dataset[key]
   clone.dataset.orig10=r.id;clone.dataset.do10='route';clone.dataset.dest=r.to;b.replaceWith(clone);b=clone
  }
  if(r.label)b.textContent=r.label
  for(const [k,v] of Object.entries({'background':r.bg,color:r.fg,'min-height':r.size&&r.size+'px','font-size':r.font&&r.font+'px','border-radius':r.radius+'px',order:String(r.position)}))if(v)b.style.setProperty(k,v,'important')
 }
 if(!extra.children.length)extra.remove()
}
async function image10(file,logo){
 if(!logo)return ctBrandImage(file)
 check(file.size<8e6&&/^image\/(jpeg|png|webp)$/.test(file.type),'Выберите PNG, JPG или WebP до 8 МБ')
 const img=await createImageBitmap(file),canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const s=256/Math.max(img.width,img.height)
 canvas.getContext('2d').drawImage(img,(256-img.width*s)/2,(256-img.height*s)/2,img.width*s,img.height*s)
 img.close();return canvas.toDataURL('image/png')
}
function designPanel10(){
 const {body,d,err}=ctMultiDialog('Оформление · '+(pages10[page]||page))
 d.classList.add('desk9')
 const x=theme10(),ui={...defaults9(),...data.config9?.ui}
 const number=(k,label,v,lo,hi)=>input9(k,label,v,'number','min="'+lo+'" max="'+hi+'"')
 const color=(k,label,v)=>input9(k,label,v,'color')
 const fields=(k,label)=>file10(k,label)+'<label><input name="clear'+k+'" type="checkbox"> Убрать изображение</label>'
 const routes={...links10,...(c&&['club',...Object.keys(local10)].includes(page)?local10:{})}
 const selectPage=pages10[page]
 const buttons=pageButtons10()
 const rows=x.rules.filter(r=>r.page===page)
 const html=(r,title)=>'<details class="r10" data-id="'+e(r.id)+'" data-add="'+(r.add?'1':'0')+'"><summary>'+e(title)+'</summary>'+input9('label','Надпись',r.label||'')+'Переход'+select9('to',r.add?routes:{'':'По умолчанию',...routes},r.to||'')+color('bg','Цвет кнопки',r.bg||ui.button)+color('fg','Текст',r.fg||x.ink)+number('size','Высота',r.size||ui.height,32,90)+number('font','Шрифт',r.font||ui.font,10,24)+number('radius','Скругление',r.radius??ui.radius,0,40)+number('position','Порядок в группе · меньшие выше',r.position||0,-100,100)+'<label><input name="hidden" type="checkbox" '+(r.hidden?'checked':'')+'> Скрыть</label>'+click10('resetRule',r.add?'Удалить кнопку':'Сбросить изменения')+'</details>'
 body.innerHTML='<details open><summary>Логотип, фон и цвета</summary>'+input9('name','Название в шапке',x.name)+fields('logo','Эмблема · лучше прозрачный PNG')+color('background','Цвет фона программы',ui.bg)+color('accent','Акцент',ui.accent)+color('button','Общий цвет кнопок',ui.button)+fields('wall','Изображение фона')+number('shade','Затемнение фона, %',x.shade,0,95)+color('ink','Текст',x.ink)+color('surface','Карточки',x.surface)+number('width','Максимальная ширина',x.width,360,1080)+number('gap','Интервалы',x.gap,4,26)+'<small>Цвет фона, акцент и общие размеры кнопок доступны также в «Настройки программы».</small></details>'+
 (selectPage?'<details><summary>Кнопки на этом экране</summary><div id="rules10">'+[...buttons].map(([id,b])=>html(rows.find(r=>r.id===id)||{id},b.textContent.trim().slice(0,60)||id)).join('')+rows.filter(r=>r.add||!buttons.has(r.id)).map(r=>html(r,r.label||r.id)).join('')+'</div>'+click10('addRule','＋ Добавить кнопку')+'</details>':'')+
 click10('mode',design10?'Выйти из режима правок':'Включить правки на экранах')+click10('save','Применить для всех')
 const value=(el,name)=>el.querySelector('[name="'+name+'"]').value
 body.oninput=ev=>{const r=ev.target.closest('.r10');if(r)r.dataset.changed='1'}
 body.onclick=async ev=>{
  const b=ev.target.closest('[data-do10]');if(!b)return
  ev.stopPropagation()
  const k=b.dataset.do10
  if(k==='mode'){design10=!design10;d.close();floating10();return}
  if(k==='addRule'){
   body.querySelector('#rules10').insertAdjacentHTML('beforeend',html({id:crypto.randomUUID(),add:true,label:'Новая кнопка',to:'profile'},'Новая кнопка'))
   const r=body.querySelector('#rules10').lastElementChild;r.open=true;r.scrollIntoView();return
  }
  if(k==='resetRule'){b.closest('.r10').remove();return}
  b.disabled=true
  try{
   for(const key of ['name','ink','surface','gap','width','shade'])x[key]=typeof x[key]==='number'?+value(body,key):value(body,key)
   for(const key of ['logo','wall']){
    const file=body.querySelector('[name="'+key+'"]').files[0]
    if(file)x[key]=await image10(file,key==='logo')
    else if(body.querySelector('[name="clear'+key+'"]').checked)x[key]=''
   }
   x.rules=x.rules.filter(r=>r.page!==page)
   for(const el of body.querySelectorAll('.r10')){
    const id=el.dataset.id,add=el.dataset.add==='1'
    if(!add&&!el.dataset.changed&&!rows.some(r=>r.id===id))continue
    const r={id,add,page,hidden:el.querySelector('[name=hidden]').checked}
    for(const name of ['label','to','fg','bg','size','font','radius','position'])r[name]=['size','font','radius','position'].includes(name)?+value(el,name):value(el,name)
    if(add&&!r.label.trim())throw Error('Укажите название кнопки')
    x.rules.push(r)
   }
   const background=value(body,'background'),accent=value(body,'accent'),button=value(body,'button'),configRev=data.config9?.rev??0
   data.skin10=await request({...x,background,button,accent,configRev,op:'tenSkin'})
   data.config9={rev:configRev+1,ui:{...data.config9?.ui,bg:background,accent,button}}
   d.close();render();notify('Оформление сохранено')
  }catch(ex){err.textContent=ex.message;err.scrollIntoView()}finally{b.disabled=false}
 }
}
function floating10(){
 document.querySelector('#designer10')?.remove()
 if(!ticket)design10=false
 if(!design10)return
 const btn=document.createElement('button')
 btn.id='designer10';btn.textContent='✎ Правки';btn.onclick=designPanel10
 document.body.append(btn)
}
