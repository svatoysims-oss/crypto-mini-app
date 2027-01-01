// CONTINENTAL DEPOSIT ADDRESS 5
import {tronHex as validateDeposit5} from './payments.mjs'
db.exec(`CREATE TABLE IF NOT EXISTS ct_deposit_addresses5(
 revision INTEGER PRIMARY KEY, wallet TEXT NOT NULL, actor TEXT NOT NULL, changed INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_deposit_seen5(
 uid TEXT NOT NULL, revision INTEGER NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(uid,revision));`)
const firstDeposit5='TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'
validateDeposit5(firstDeposit5)
run("INSERT INTO ct_deposit_addresses5(wallet,actor,changed) SELECT ?,'initial',? WHERE NOT EXISTS(SELECT 1 FROM ct_deposit_addresses5)",firstDeposit5,now())
function currentDeposit5(){
 const item=one('SELECT revision,wallet,changed FROM ct_deposit_addresses5 ORDER BY revision DESC LIMIT 1')
 validateDeposit5(item.wallet)
 return item
}
function depositSettings5(u,a,admin){
 const cur=currentDeposit5()
 if(a.op==='orbitDepositAddress'){
  run('INSERT OR IGNORE INTO ct_deposit_seen5(uid,revision,seen) VALUES(?,?,?)',u,cur.revision,now())
  return cur
 }
 check(admin,'Только администратор может менять реквизиты')
 check(a.revision===cur.revision,'Реквизиты уже изменены. Открой настройки заново.')
 const address=typeof a.wallet==='string'?a.wallet.trim():''
 validateDeposit5(address)
 check(address!==cur.wallet,'Этот адрес уже установлен')
 run('INSERT INTO ct_deposit_addresses5(wallet,actor,changed) VALUES(?,?,?)',address,u,now())
 const updated=currentDeposit5()
 orbitMail('deposit-wallet-'+updated.revision,process.env.ADMIN_ID,'Изменён адрес пополнений CONTINENTAL. Администратор '+u+'\nБыло '+cur.wallet+'\nСтало '+address)
 return updated
}
function submittedDeposit5(u,a){
 const seen=Number.isSafeInteger(a.revision)&&one('SELECT w.wallet FROM ct_deposit_addresses5 w JOIN ct_deposit_seen5 s ON s.revision=w.revision WHERE s.uid=? AND w.revision=?',u,a.revision)
 check(seen&&a.wallet===seen.wallet,'Не удалось сверить адрес. Сохрани чек и открой форму заново. Не переводи повторно.')
 return seen.wallet
}
