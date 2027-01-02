import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {event,onAir,c,sessions,watchObs10,route10} from './ten.mjs'
const nginx=spawn('/tmp/ng10/usr/sbin/nginx',['-p','/tmp/ng10/','-c','test.conf','-e','stderr','-g','daemon off;'],{stdio:'inherit'})
let f,code=1
try{
 await wait(450)
 const key=event('2',{op:'tenOBS',title:'test',club:'club'},'').key
 f=spawn('ffmpeg',('-loglevel error -re -f lavfi -i testsrc2=size=320x180:rate=12 -c:v libx264 -preset ultrafast -g 24 -pix_fmt yuv420p -t 18 -f flv rtmp://127.0.0.1:19350/live/'+key).split(' '),{stdio:'inherit'})
 await wait(11500)
 assert(onAir.get('club'))
 sessions.set('abcd',{id:'4',until:Date.now()+100000})
 const {playlist}=watchObs10('4',c)
 let result
 const read=(p,sid='abcd')=>route10({headers:{cookie:'sid='+sid}},{setHeader(){},end:v=>result=v},p)
 assert.throws(()=>read(playlist,'abcd2'))
 read(playlist)
 assert(result.includes('.ts')&&!result.includes(key))
 read(playlist.replace('stream.m3u8',result.match(/\d+\.ts/)[0]))
 assert(result.length>1000)
 console.log('OK HLS, private access, key stripped, bytes',result.length)
 code=0
}catch(e){console.error(e)}finally{f?.kill();await wait(500);nginx.kill();await wait(400);process.exit(code)}
