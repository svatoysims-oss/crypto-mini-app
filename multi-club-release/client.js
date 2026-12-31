// CONTINENTAL MULTI CLUBS 1
function ctMultiSelected(){return mine()||data?.ownerClub||null}
function ctMultiStatus(s){return ({pending:'На модерации',returned:'Требуются исправления',approved:'Одобрено'})[s]||s}
function ctMultiMount(){
 if(page!=='author'||!data?.multiClubs)return;
 const state=data.multiClubs;
 if(!state.additional)return;
 const box=document.createElement('section');box.className='card';box.id='ctMultiClubs';
 box.innerHTML='<h2>Мои клубы автора</h2><p>Выбери клуб для управления. Каждый новый клуб проходит отдельную модерацию.</p>';
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='action';b.textContent=label;b.onclick=fn;return b};
 for(const x of state.owned){
  const item=document.createElement('div');item.className='card';
  const title=document.createElement('b');title.textContent=x.name;item.append(title);
  const can=clubs.some(c=>c.id===x.id&&owner(c));
  const h=document.createElement('small');h.textContent=x.blocked?'Ограничен администрацией':can?'Доступ открыт':'Приостановлен';item.append(h);
  if(can)item.append(button(mine()?.id===x.id?'✓ Выбран для управления':'Управлять клубом',()=>{
   ctSelectedClub=x.id;render();
  }));
  box.append(item);
 }
 box.append(button('＋ Создать ещё клуб',()=>ctMultiForm()));
 if(state.applications.length){
  const h=document.createElement('h3');h.textContent='Заявки на новые клубы';box.append(h);
  for(const x of state.applications){
   const card=document.createElement('div');card.className='card';
   const title=document.createElement('b');title.textContent=x.name;card.append(title);
   const st=document.createElement('small');st.textContent=ctMultiStatus(x.status);card.append(st);
   if(x.note){const note=document.createElement('p');note.textContent=x.note;card.append(note)}
   if(x.status!=='approved')card.append(button('Редактировать заявку',()=>ctMultiForm(x)));
   box.append(card);
  }
 }
 app.querySelector('.stack')?.prepend(box);
}
function ctMultiDialog(title){
 const d=document.createElement('dialog');d.className='desk5';
 d.style.cssText='width:min(94vw,520px);max-height:90dvh;overflow:auto;background:#111923;color:#fff;border:1px solid #344252;border-radius:14px;padding:16px';
 const h=document.createElement('h2');h.textContent=title;
 const close=document.createElement('button');close.type='button';close.textContent='Закрыть';close.onclick=()=>d.close();
 const body=document.createElement('section');const err=document.createElement('p');err.setAttribute('role','alert');
 d.append(h,close,body,err);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 return {d,body,err};
}
function ctMultiForm(item){
 const {d,body,err}=ctMultiDialog(item?'Редактирование заявки':'Новый клуб');
 body.innerHTML='<p>Тариф автора общий. Дополнительная оплата за эту заявку не нужна. Публикация после одобрения и при активном тарифе.</p>'+
 '<form><label>Название<input name="name" required minlength="2" maxlength="48"></label><label>Описание<textarea name="about" required minlength="20" maxlength="800"></textarea></label><label>Цена подписки (USDT)<input name="price" type="number" required min="0.01" max="1000000" step="0.01"></label><label>Telegram поддержки<input name="support" maxlength="33"></label><label>Пример контента<textarea name="sample" required minlength="30" maxlength="3000"></textarea></label><label>План первого эфира<textarea name="plan" required minlength="20" maxlength="1500"></textarea></label><button class="action primary" type="submit">Отправить на модерацию</button></form>';
 const f=body.querySelector('form'),b=f.querySelector('button'),nonce=crypto.randomUUID();
 if(item)for(const k of ['name','about','price','support','sample','plan'])f.elements[k].value=k==='price'?item.price/100:item[k]||'';
 f.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();b.disabled=true;err.textContent='';
  try{
   const a=Object.fromEntries(new FormData(f));a.price=Math.round(Number(a.price)*100);
   await request({...a,op:item?'multiEdit':'multiSubmit',id:item?.id,version:item?.version,nonce});
   await api();d.close();render();notify('Заявка отправлена');
  }catch(x){err.textContent=x.message}finally{b.disabled=false}
 };
}
async function ctMultiAdmin(){
 const {d,body,err}=ctMultiDialog('Модерация дополнительных клубов');d.dataset.desk5='1';
 async function reload(){
  body.replaceChildren();err.textContent='';
  try{
   const {rows}=await request({op:'multiQueue'});
   if(!rows.length){body.textContent='Нет заявок на проверку';return}
   for(const q of rows){
    const card=document.createElement('article');card.className='card';
    const h=document.createElement('h3');h.textContent=q.name;card.append(h);
    for(const [name,value] of [['Автор',q.owner],['Описание',q.about],['Цена',q.price/100+' USDT'],['Поддержка',q.support],['Пример',q.sample],['План',q.plan]]){
     const p=document.createElement('p');p.textContent=name+': '+value;card.append(p);
    }
    const f=document.createElement('form');
    f.innerHTML='<label><input type="checkbox" name="a"> Описание проверено</label><label><input type="checkbox" name="b"> Контент проверен</label><label><input type="checkbox" name="c"> План проверен</label><label>Комментарий<textarea name="note" maxlength="1000"></textarea></label><button type="submit" value="approved" class="action primary">Одобрить клуб</button><button type="submit" value="returned" class="action">Вернуть на доработку</button>';
    card.append(f);body.append(card);
    f.onsubmit=async ev=>{
     ev.preventDefault();ev.stopPropagation();const b=ev.submitter;if(!b)return;
     const buttons=f.querySelectorAll('button');buttons.forEach(x=>x.disabled=true);err.textContent='';
     try{await request({op:'multiReview',id:q.id,version:q.version,status:b.value,checks:['a','b','c'].map(k=>f.elements[k].checked),note:f.elements.note.value});await reload()}
     catch(x){err.textContent=x.message}finally{buttons.forEach(x=>x.disabled=false)}
    }
   }
  }catch(x){err.textContent=x.message+' — открой панель администратора и войди по паролю.'}
 }
 await reload();
}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-ct-multi-admin]'))ctMultiAdmin()});
