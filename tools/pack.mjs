import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {assets,publicPaths} from '../src/public-assets.js'
export {assets}
const root=new URL('../',import.meta.url)
export const data=path=>readFile(new URL(path,root))
const licenseNames=['NOTICE.txt','LICENSE','LICENSES/CC-BY-NC-4.0.txt','dist/three-LICENSE.txt','dist/fflate-LICENSE.txt',...['anybody','martian-mono','noto-sans-sc'].map(k=>'media/fonts/'+k+'-LICENSE.txt')]
const mimetypes={'.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.js':'text/javascript'}
export function uriTable(files){
  return Object.fromEntries(assets.map(n=>['./'+n,'data:'+mimetypes[extname(n)]+';base64,'+files[n].toString('base64')]))
}

// 发布范围固定，只打包页面声明的样式、三维脚本、公共素材及许可。
export async function packageFrame(code){
  const input=await data('index.html'),shell=input.toString('utf8')
  const css=[...shell.matchAll(/<link rel="stylesheet" href="\.\/((?:src|dist)\/[\w./-]+\.css)">/g)].map(m=>m[1])
  const files=Object.fromEntries(await Promise.all([...css,...licenseNames].map(async n=>[n,await data(n)])))
  files['index.html']=input
  const notice=licenseNames.map(name=>name+'\n'+files[name].toString('utf8')).join('\n\n')
  const mark=file=>{
    const key=file.replace(/^\.\.?\//,'')
    if(!assets.includes(key))throw new Error('未收录的资源 '+file)
    return '@@asset:./'+key+'@@'
  }
  const body=shell.replace(/\s*<link rel="preload"[^>]+>/g,'')
    .replace(/\s*<script defer src="\.\/dist\/app.js"><\/script>/,'')
    .replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g,(_,key)=>{
      const style=files[key].toString('utf8').replace(/url\((\.\.\/media\/[^)]+)\)/g,(_,path)=>'url('+mark(path)+')')
      return '<style>'+style+'</style>'
    })
    .replace(/(src|href|content)="(\.\/media\/[^"]+)"/g,(_,k,file)=>k+'="'+mark(file)+'"')
    .replace('</body>',()=>'<script type="text/plain" id="licenses">'+notice+'</script>\n</body>')
    .replace(/[ \t\r]+$/gm,'').trimEnd()+'\n'
  return {files,frame:{body,code,resources:publicPaths}}
}
