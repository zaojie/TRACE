import {verifyPublic,publish} from './pages.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import {zipSync} from 'fflate'
import {assets,data,packageFrame,uriTable} from './pack.mjs'
import {typeset} from '../src/journal/edition.js'
import {validate} from './site.mjs'
import site from '../site.config.json' with {type:'json'}

const dir=new URL('../release/',import.meta.url)
const pages=process.argv.includes('--pages')
const app=(await data('dist/app.js')).toString('utf8')
const {files,frame}=await packageFrame(app)
const reader=JSON.parse(await data('dist/visitor.txt'))
if(frame.body!==reader.body)throw new Error('页面已变动，请先执行 npm run build。')
await Promise.all(assets.map(async n=>{files[n]=await data(n)}))
files['dist/app.js']=Buffer.from(reader.code)
verifyPublic(files)
if(pages){
  await publish(files,'public')
}else{
  validate(site)
  await mkdir(dir,{recursive:true})
  const uris=uriTable(files)
  const author=typeset(frame,uris,[],reader)
  const publicSite=typeset(reader,uris)
  const bundle=zipSync(files,{level:7})
  await Promise.all([
    writeFile(new URL(site.name+'-site.zip',dir),bundle),
    writeFile(new URL(site.name+'.html',dir),author),
    writeFile(new URL(site.name+'-public.html',dir),publicSite)
  ])
  console.log(Object.keys(files).length+' files in '+bundle.length+' byte public ZIP, '+Buffer.byteLength(author)+' byte local HTML, '+Buffer.byteLength(publicSite)+' byte public HTML')
}
