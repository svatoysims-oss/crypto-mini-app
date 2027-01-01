// CONTINENTAL REVIEW 7
function creditAudit7(q){
 const entry=one("SELECT uid,delta,result FROM ct_staff_money5 WHERE ref=? AND kind='client'",'deposit:'+q.id)
 const amount=JSON.parse(q.payload).credited
 return {posted:!!entry&&entry.uid===q.owner&&entry.delta===amount,balance:adj5(q.owner,'client'),amount}
}
function applyDeposit7(q,adminId,amount){
 const prior=adj5(q.owner,'client')
 check(!one('SELECT 1 FROM ct_staff_money5 WHERE ref=?','deposit:'+q.id),'В журнале уже есть эта операция. Повторное зачисление заблокировано.')
 try{
  studioEntry(q.owner,adminId,'deposit:'+q.id,amount,'Пополнение TRC20 · '+q.txid)
  const result=adj5(q.owner,'client')
  check(result===prior+amount,'Остаток не совпадает')
  return result
 }catch(err){
  console.error('CONTINENTAL deposit failed',q.id,err.code||err.name,err.message)
  throw Error('Зачисление не выполнено. Заявка остаётся на проверке. Код заявки '+q.id)
 }
}
