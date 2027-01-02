// Menerima foto dari halaman uji: POST http://localhost:5163/<nama>.jpg, hanya dari komputer ini. Berhenti sendiri sesudah 50 menit.
import http from 'node:http'; import fs from 'node:fs'
fs.mkdirSync('dist/foto-sinematik',{recursive:true})
http.createServer((q,r)=>{r.setHeader('Access-Control-Allow-Origin','http://localhost:5181');r.setHeader('Access-Control-Allow-Headers','*');const n=/^\/([\w-]+\.jpg)$/.exec(q.url)?.[1];if(q.method!=='POST'||!n){r.end();return}const b=[];q.on('data',d=>b.push(d)).on('end',()=>{fs.writeFileSync('dist/foto-sinematik/'+n,Buffer.concat(b));r.end('ok')})}).listen(5163,'127.0.0.1')
setTimeout(()=>process.exit(0),50*60e3)
