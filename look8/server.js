// CONTINENTAL SKY 8
db.exec(`CREATE TABLE IF NOT EXISTS ct_avatar8(uid TEXT PRIMARY KEY,actor TEXT,reason TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS ct_consent8(seq INTEGER PRIMARY KEY,uid TEXT,action TEXT,terms INTEGER,ads INTEGER,wording TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS ct_consent8_uid ON ct_consent8(uid,seq)`)
function consent8(uid,a){
 const reg=a.op==='register'
 check(!reg||a.terms===true&&a.confirm8===true,'Подтверди регистрацию и обработку данных')
 check(typeof a.ads==='boolean','Проверь согласие на рассылку')
 const terms='Подтверждаю регистрацию в CONTINENTAL и обработку данных для работы сервиса.'
 const ads='Хочу получать рекламу и новости CONTINENTAL в Telegram'
 run('INSERT INTO ct_consent8(uid,action,terms,ads,wording,at) VALUES(?,?,?,?,?,?)',String(uid),a.op,reg?1:null,+a.ads,(reg?terms+' ':'')+ads,now())
}
function cleanPhotos8(data){
 const cache=new Map()
 function visit(obj){
  if(!obj||typeof obj!=='object')return
  if(obj===data.user||Object.hasOwn(obj,'photo')){
   const uid=String(obj.uid??obj.userId??obj.id??'')
   if(uid){
    if(!cache.has(uid))cache.set(uid,!!one('SELECT 1 FROM ct_avatar8 WHERE uid=?',uid))
    if(cache.get(uid)){obj.photo='';obj.avatarHidden=true}
   }
  }
  for(const v of Object.values(obj))if(typeof v==='object')visit(v)
 }
 visit(data)
}
