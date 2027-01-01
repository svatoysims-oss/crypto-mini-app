window.CONTINENTAL_WEB=true
window.continentalWebLogin=async()=>{
 const root=document.querySelector('#app')
 root.innerHTML='<header>CONTINENTAL</header><h1>Вход на сайт</h1><section class="card"><h3>Подтверди свой Telegram</h3><p>Используй тот же аккаунт, чтобы сохранить подписки, клубы и историю.</p><div id="web-widget"></div><small id="web-login-status" role="status">Подключаем вход…</small></section>'
 document.querySelector('nav').hidden=true
 const status=document.querySelector('#web-login-status')
 try{
  const r=await fetch('/web/config'),d=await r.json()
  if(!d.username){status.textContent='Вход ещё не настроен. Обратись к администратору.';return}
  const script=document.createElement('script')
  script.src='https://telegram.org/js/telegram-widget.js?22'
  script.async=true;script.setAttribute('data-telegram-login',d.username)
  script.setAttribute('data-size','large');script.setAttribute('data-onauth','onContinentalWebAuth(user)')
  window.onContinentalWebAuth=async user=>{
   try{
    status.textContent='Проверяем аккаунт…'
    const r=await fetch('/web/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(user)})
    const d=await r.json();if(!r.ok)throw Error(d.error||'Вход не выполнен')
    location.reload()
   }catch(e){status.textContent=e.message}
  }
  script.onload=()=>{status.textContent='Если Telegram сообщает об ошибке домена, администратор должен настроить /setdomain.'}
  script.onerror=()=>{status.textContent='Не удалось загрузить вход Telegram.'}
  document.querySelector('#web-widget').append(script)
 }catch{status.textContent='Вход временно недоступен.'}
}
