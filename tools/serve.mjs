import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../',import.meta.url))
const mime={'.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'}
export function start(port=0) {
  const server=createServer(async (req,res)=>{
    try {
      const resource=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      const url=resource==='/'?'/index.html':resource
      const file=resolve(root,'.'+url)
      if(!file.startsWith(root) || url.includes('\\') || !/^\/(?:index\.html$|site\.config\.json$|(?:media|src|dist)\/)/.test(url) || !mime[extname(file)] || file.substring(root.length).split(sep).some(s=>s.startsWith('.'))) throw new Error()
      const data=await readFile(file)
      res.writeHead(200,{'Content-Type':mime[extname(file)],'Cache-Control':'no-store'})
      res.end(data)
    }catch{res.writeHead(404);res.end('Not found')}
  })
  return new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/'
    console.log(url);ok({server,url})
  })})
}
// 给作品集单独的本机来源，避开通用预览端口已有的离线应用。
if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) await start(Number(process.env.PORT || 4173))
