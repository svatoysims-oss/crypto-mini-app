// CONTINENTAL MANUAL BALANCE 4
function balanceProof4(proof){
 const bytes=Buffer.from(proof.slice('data:image/jpeg;base64,'.length),'base64')
 check(bytes.length>100&&bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217,'Загрузи скриншот перевода ещё раз')
 return proof
}
function balanceHistory4(uid){
 return all("SELECT id,created,reviewed,status,reason,txid,payload FROM ct_orbit WHERE owner=? AND target='deposit' ORDER BY created DESC LIMIT 100",uid).map(({payload,...row})=>{
  const p=JSON.parse(payload)
  return {...row,cents:p.cents,credited:p.credited}
 })
}
