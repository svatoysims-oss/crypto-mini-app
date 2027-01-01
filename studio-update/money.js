// CONTINENTAL STUDIO 2
function studioCents(n){
 check(Number.isSafeInteger(n)&&n>0&&n<=100000000,'Проверь сумму в USDT')
 return n
}
function studioEntry(u,actor,ref,delta,reason){
 const previous=adj5(u,'client'),result=previous+delta
 check(Number.isSafeInteger(result)&&result>=0,'Недостаточно средств')
 run('INSERT INTO ct_staff_money5(ref,uid,actor,kind,delta,previous,result,reason,at) VALUES(?,?,?,?,?,?,?,?,?)',ref,u,actor,'client',delta,previous,result,reason,now())
 return result
}
function studioOps(u,a,admin,web){
 if(a.op==='orbitLedger')return {balance:adj5(u,'client'),rows:all("SELECT delta,reason,at,result FROM ct_staff_money5 WHERE uid=? AND kind='client' ORDER BY at DESC,rowid DESC LIMIT 100",u)}
 if(a.op==='orbitStats'){
  check(admin)
  return {queue:one("SELECT count(*) n FROM ct_orbit WHERE status='pending'").n,people:one('SELECT count(*) n FROM people').n,clubs:allClubs().filter(x=>x.visible).length,
   topups:one("SELECT coalesce(sum(delta),0) n FROM ct_staff_money5 WHERE kind='client' AND ref LIKE 'deposit:%'").n,
   sales:one('SELECT coalesce(sum(gross),0) gross,coalesce(sum(net),0) net FROM sales WHERE paid=1'),
   payouts:one("SELECT count(*) n,coalesce(sum(amount),0) total FROM withdrawals WHERE status='pending'")}
 }
 check(web,'Расчёты в USDT доступны в веб-версии')
 check(['sub','tip'].includes(a.kind)&&typeof a.ref==='string'&&/^[a-f0-9-]{36}$/.test(a.ref),'Неверная операция')
 const ref='order:'+u+':'+a.ref
 check(!one('SELECT 1 FROM ct_staff_money5 WHERE ref=?',ref),'Платёж уже проведён')
 const x=allClubs().find(v=>v.id===a.club)
 check(x?.visible&&x.owner!==u&&!blocked5('club',x.id)&&!blocked5('account',x.owner),'Клуб недоступен')
 const n=studioCents(a.cents)
 if(a.kind==='sub'){
  check(n===x.price,'Цена изменилась. Обнови страницу')
  check(!(x.members[u]>now()),'Подписка уже активна')
  x.members[u]=now()+2592000000
  saveClub(x)
 }else{
  const live=onAir.get(x.id)
  check(live&&live.until>now(),'Эфир завершён')
 }
 const net=Math.round(n*84/100)
 const balance=studioEntry(u,u,ref,-n,(a.kind==='sub'?'Подписка · ':'Донат · ')+x.name)
 run('INSERT INTO sales(ref,author,uid,gross,net,paid,created) VALUES(?,?,?,?,?,1,?)',ref,x.owner,u,n,net,now())
 return {balance,net}
}
