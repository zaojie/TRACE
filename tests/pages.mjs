// This suite also runs in GitHub Actions. No browser or credentials required.
import assert from 'node:assert/strict'
import {readFile,readdir,mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join,relative} from 'node:path'
import {publicPaths} from '../src/public-assets.js'
import {render,validate} from '../tools/site.mjs'
import {lettering} from '../src/lettering.js'
import {verifyPublic,publish} from '../tools/pages.mjs'

const config=JSON.parse(await readFile('site.config.json','utf8'))
validate(config)
for(const fixture of [{name:'<svg>'},{tagline:'<script>'},{gallery:[]},{notes:[]},{name:'N'},{preferences:{sound:true}}])
  assert.throws(()=>validate({...config,...fixture}),/site.config.json/)
for(const link of ['javascript:alert(1)','https://id:pw@host/','/test','http://example.org','data:text/plain,private']){
  const bad=structuredClone(config)
  bad.projects.tape.link=link
  assert.throws(()=>validate(bad),/tape.link/)
}
const copy={...config,name:'ORBIT',bio:'"ORBIT" & sky'}
const template=await readFile('src/page.html','utf8')
assert.match(render(template,copy),/&quot;ORBIT&quot; &amp; sky/)
assert(!lettering('ABCDEFGHIJKLMNOPQRSTUVWXYZ').includes('undefined'))
const files={}
for(const path of (await readdir('public',{recursive:true,withFileTypes:true})).filter(p=>p.isFile())){
  const name=relative('public',resolve(path.parentPath,path.name)).replaceAll('\\','/')
  files[name]=await readFile(join('public',name))
}
verifyPublic(files)
const index=files['index.html'].toString()
assert(!index.includes('{{'))
assert.equal(index,render(template,config))
assert.match(index,/src="\.\/dist\/app\.js"/)
assert(!index.includes('data-open="edition"'))
assert(!files['dist/app.js'].equals(await readFile('dist/app.js')))
assert.equal(files['dist/app.js'].toString(),JSON.parse(await readFile('dist/visitor.txt','utf8')).code)
const origin=new URL('https://example.org/nested/portfolio/')
const used=new Set()
function visit(link,base){
  if(link.startsWith('#')||link.startsWith('data:'))return
  const u=new URL(link,new URL(base,origin))
  assert(u.href.startsWith(origin.href),'Outside Pages subpath: '+link)
  const path=u.href.slice(origin.href.length)
  assert(files[path]?.length,'Missing asset '+path)
  used.add(path)
}
for(const match of index.matchAll(/(?:src|href|content)="(\.\/[^"]+)"/g))visit(match[1],'index.html')
for(const path of publicPaths)visit(path,'index.html')
for(const [key,data] of Object.entries(files)){
  if(key.endsWith('.css')){
    for(const m of data.toString().matchAll(/url\(\s*["']?([^)'"]+)["']?\s*\)/g))visit(m[1],key)
  }
  if(key!=='dist/app.js')assert.deepEqual(data,await readFile(key))
}
for(const key of Object.keys(files)){
  if(!/LICENSE|NOTICE|^index\.html$/.test(key))assert(used.has(key),'Unused published asset '+key)
}
for(const key of ['notes.json','dist/visitor.txt',config.name+'.html','../file','media/fonts/.secret','journal/author.html'])
  assert.throws(()=>verifyPublic({...files,[key]:Buffer.from('')}))
assert.throws(()=>verifyPublic({...files,'dist/app.js':Buffer.from('indexedDB')}))
assert.throws(()=>verifyPublic({...files,'index.html':Buffer.from(index.replace('>[]</script>','>[{}]</script>'))}))
const test=await mkdtemp(join(tmpdir(),'yhmx-test-'))
try{
  await writeFile(join(test,'private.json'),'[]')
  await assert.rejects(publish(files,test),/private.json/)
  assert.equal(await readFile(join(test,'private.json'),'utf8'),'[]')
}finally{await rm(test,{recursive:true,force:true})}
console.log('PASS',Object.keys(files).length,'published files, nested paths, customization, notices, empty records and private file rejection')
