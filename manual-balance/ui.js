// CONTINENTAL MANUAL BALANCE 4
function balanceRows4(rows){
 return rows.map(q=>`<article class="bill4"><b>${q.status==='approved'?'Зачислено':q.status==='rejected'?'Отклонено':'На проверке'} · ${fee(q.credited??q.cents)}</b><small>${stamp(q.created)}</small>${q.credited!=null&&q.credited!==q.cents?'<small>В заявке '+fee(q.cents)+'</small>':''}<small>TXID · ${e(q.txid)}</small>${q.status==='rejected'?'<p>'+e(q.reason)+'</p>':''}</article>`).join('')
}
