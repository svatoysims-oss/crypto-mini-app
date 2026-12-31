import {randomBytes,scryptSync} from 'node:crypto'
import {readFileSync} from 'node:fs'
if(process.stdin.isTTY)throw Error('Передай пароль через stdin без отображения на экране')
const password=readFileSync(0,'utf8').trim()
if(password.length<14||password.length>200)throw Error('Длина пароля от 14 до 200 символов')
const salt=randomBytes(24).toString('hex')
console.log(salt+':'+scryptSync(password,salt,32).toString('hex'))
