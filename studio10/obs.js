// Isolated OBS input. nginx-rtmp accepts local traffic only.
const spool10='/var/lib/continental-obs/',pending10=new Map()
function segment10(file,format){
 try{return read10(spool10+file,format)}catch{throw Error('Сегмент недоступен')}
}
const ready10=()=>exists10(spool10+'ready')&&exists10(spool10+'hls.js')
function prepare10(c,a){
 check(ready10(),'RTMPS ещё не запущен. Используйте виртуальную камеру OBS или ссылку на эфир.')
 check(!onAir.get(c.id)||onAir.get(c.id).until<=now(),'Уже идёт эфир')
 for(const [k,v] of pending10)if(v.until<now()||c.id===v.club)pending10.delete(k)
 const key=token10()
 pending10.set(key,{club:c.id,title:str9(a.title,140),until:now()+900000})
 return {key}
}
function publish10(path,key){
 const p=pending10.get(key)
 if(path==='/publish'){
  check(p&&p.until>now())
  const c=allClubs().find(x=>x.id===p.club)
  check(c?.visible&&!blocked5('account',c.owner)&&!blocked5('club',c.id)&&!(onAir.get(c.id)?.until>now()))
  pending10.delete(key)
  onAir.set(c.id,{obs:key,title:p.title,id:crypto.randomUUID(),viewers:new Map(),seq:0,parts:[],url:'',until:now()+35000})
  return
 }
 const pair=[...onAir].find(([,v])=>v.obs===key)
 check(pair&&pair[1].until>now())
 if(path==='/end')onAir.delete(pair[0])
 else {check(path==='/update');pair[1].until=now()+35000}
}
if(exists10(spool10+'hls.js')){
 const obsHook10=gateway10(async(req,res)=>{
  try{
   check(req.method==='POST')
   let raw=''
   for await(const part of req){raw+=part;check(raw.length<8192)}
   const key=new URLSearchParams(raw).get('name')
   check(/^[a-f0-9]{48}$/.test(key));publish10(req.url,key)
   res.writeHead(200);res.end('OK')
  }catch{res.writeHead(403);res.end()}
 })
 obsHook10.on('error',ex=>console.error('OBS hook',ex.code))
 obsHook10.listen(19351,'127.0.0.1')
}
function watchObs10(u,c){
 const live=onAir.get(c.id)
 check(c.visible&&live?.obs&&live.until>now())
 if(!exists10(spool10+live.obs+'.m3u8'))return {waiting:true}
 if(!active(u,c))run('INSERT OR IGNORE INTO previews(uid,author,expires) VALUES(?,?,?)',u,c.owner,now()+300000)
 if(!canWatch10(u,c))return {locked:true}
 return {playlist:'/file/ct10/'+live.id+'/stream.m3u8',remain:active(u,c)?null:one('SELECT expires FROM previews WHERE uid=? AND author=?',u,c.owner).expires-now()}
}
function route10(req,res,path){
 if(path==='/ct10-overlay'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end(overlayHtml10);return true
 }
 if(path==='/ct10-widget'){
  const key=req.headers['x-overlay']||''
  check(/^[a-f0-9]{48}$/.test(key))
  const row=one('SELECT * FROM ct_overlay10 WHERE chat=? OR alerts=?',key,key)
  check(row)
  const l=onAir.get(row.club),chat=row.chat===key
  const rows=!(l?.until>now())?[]:chat?room10(l).slice(-8):all('SELECT seq,body FROM ct_notice10 WHERE club=? AND at>? ORDER BY seq DESC LIMIT 3',row.club,now()-9000)
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(rows));return true
 }
 if(path==='/ct10-hls.js'&&ready10()){
  res.setHeader('Content-Type','application/javascript');res.end(read10(spool10+'hls.js'));return true
 }
 if(!path.startsWith('/file/ct10/'))return false
 const m=/^\/file\/ct10\/([a-f0-9-]{36})\/(stream\.m3u8|\d+\.ts)$/.exec(path)
 const s=sessions.get(req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]+)/)?.[1])
 check(m&&s&&s.until>now()&&!blocked5('account',s.id))
 const pair=[...onAir].find(([,v])=>v.id===m[1]&&v.obs&&v.until>now())
 check(pair)
 const [cid,l]=pair,c=allClubs().find(x=>x.id===cid)
 check(c?.visible&&!blocked5('club',cid)&&canWatch10(s.id,c)&&!blocked5('account',c.owner))
 if(m[2]==='stream.m3u8'){
  const text=segment10(l.obs+'.m3u8','utf8').replaceAll(l.obs+'-','')
  check(!text.includes(l.obs))
  res.setHeader('Content-Type','application/vnd.apple.mpegurl');res.end(text)
 }else{
  const buf=segment10(l.obs+'-'+m[2])
  res.setHeader('Content-Type','video/mp2t');res.end(buf)
 }
 return true
}
