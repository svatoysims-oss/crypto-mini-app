// CONTINENTAL LIVE 11
function playable11(l){
 return !l.obs||exists10(spool10+l.obs+'.m3u8')
}
function revision11(){
 const live=[]
 for(const [id,l] of onAir)if(l.until>now()&&playable11(l))live.push([id,l.id])
 return hash11('sha256').update(JSON.stringify(live)).digest('hex')
}
import {createHash as hash11} from 'node:crypto'
