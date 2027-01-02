from pathlib import Path
p=Path('/tmp/v11')
src=(p/'ten.mjs').read_text().replace("const allClubs=()=>[c]","export const other={...c,id:'second',name:'Second',members:{'4':9999999999999}};const allClubs=()=>[c,other]")
(p/'ten.mjs').write_text(src)
s=(p/'mobile.cjs').read_text().split(" const a=await open('1')")[0]
s=s.replace('event,student9','other,onAir,sessions,route10,watchObs10,event,student9').replace("try{\n const errors", """const {spawn}=require('node:child_process')
 const nginx=spawn('node',['bridge.cjs'],{stdio:'inherit',cwd:'/tmp/ng10'})
 let f
 try{
 const errors""")
s=s.replace("if(path!=='api')", """if(path==='ct10-hls.js')return r.fulfill({path:'/tmp/ng10/hls.js',contentType:'application/javascript'})
   if(r.request().url().includes('/file/ct10/')){
    sessions.set('aa',{id,until:Date.now()+99999})
    let contentType,body
    try{route10({headers:{cookie:'sid=aa'}},{setHeader:(k,v)=>contentType=v,end:v=>body=v},new URL(r.request().url()).pathname)}catch{return r.fulfill({status:410,body:''})}
    return r.fulfill({contentType,body})
   }
   if(path!=='api')""").replace("if(op.startsWith('ten')","if(op==='watch')return r.fulfill({json:watchObs10(id,other)})\n    if(op.startsWith('ten')")
s=s.replace("    extras10(result)","""    result.clubs.push(other)
    const l=onAir.get(other.id)
    result.directory.push({...other,sub:true,live:l?{title:l.title}:null})
    extras10(result)""")
s+="""
 const p=await open('2'),q=await open('4')
 for(const tab of [q,p])await tab.click('nav [data-go=streams]')
 assert.equal(await q.locator('#choose11').count(),0)
 await p.selectOption('#choose11','second')
 await p.screenshot({path:'/tmp/streams11.png'})
 await p.click('[data-start11=obs]')
 await p.click('[data-do10=key]')
 const key=await p.locator('#key10 [type=password]').inputValue()
 assert.match(key,/^[a-f0-9]{48}$/)
 f=spawn('ffmpeg',('-loglevel error -re -f lavfi -i testsrc2=size=320x180:rate=12 -c:v libx264 -preset ultrafast -g 24 -pix_fmt yuv420p -t 24 -f flv rtmps://127.0.0.1:1936/live/'+key).split(' '),{stdio:'inherit'})
 await p.waitForSelector('#monitor11',{timeout:14000})
 assert(onAir.has('second')&&!onAir.has('club'))
 await q.waitForSelector('[data-go="watch/second"]',{timeout:9000})
 await q.click('[data-go="watch/second"]')
 await q.waitForFunction(()=>document.querySelector('#player video')?.videoWidth>0,null,{timeout:14000})
 assert.deepEqual(errors,[])
 console.log('OK multi-club select, OBS key, automatic studio and viewer listing, video decoded')
 f.kill()
 await p.waitForSelector('#studio-preview',{timeout:8000})
 await q.waitForSelector('.ct26-empty',{timeout:8500})
 console.log('OK OBS stop')
 }finally{f?.kill();nginx.kill();await browser.close()}
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})
"""
(p/'auto.cjs').write_text(s)
