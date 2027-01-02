'use strict'
const tls=require('node:tls'),net=require('node:net'),fs=require('node:fs')
const dir=process.env.CREDENTIALS_DIRECTORY
const server=tls.createServer({key:fs.readFileSync(dir+'/key'),cert:fs.readFileSync(dir+'/cert'),minVersion:'TLSv1.2',handshakeTimeout:8000},s=>{
 const peer=net.connect(19350,'127.0.0.1')
 const close=()=>{s.destroy();peer.destroy()}
 for(const stream of [s,peer]){
  stream.on('error',close).on('close',close).setTimeout(45000,close)
 }
 s.pipe(peer).pipe(s)
})
server.maxConnections=100
const p=require('node:child_process').spawn('./nginx',['-p',process.cwd()+'/','-c','nginx.conf','-e','stderr','-g','daemon off;'],{stdio:'inherit'})
p.on('exit',()=>process.exit(1))
process.on('SIGTERM',()=>{p.kill();process.exit()})
setTimeout(()=>server.listen(1936,()=>fs.writeFileSync('/var/lib/continental-obs/ready','1')),600)
