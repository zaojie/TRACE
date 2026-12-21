import {prepare} from './site.mjs'
import {build} from 'esbuild'
import './paper.mjs'
import {copyFile,mkdir,writeFile} from 'node:fs/promises'
import {packageFrame} from './pack.mjs'
await mkdir('dist',{recursive:true})
await prepare()
const common={bundle:true,minify:true,target:['es2021'],format:'iife',legalComments:'inline'}
const workers=Object.fromEntries(await Promise.all(['relief','etch','press','earth'].map(async name=>{
  const result=await build({...common,entryPoints:['src/'+name+'-worker.js'],write:false})
  return ['virtual:'+name+'-worker',result.outputFiles[0].text]
})))
const client=reader=>build({...common,entryPoints:['src/app.js'],write:!reader,outdir:'dist',
  define:{__VISITOR__:String(reader)},loader:{'.svg':'text','.html':'text'},logLevel:'info',plugins:[{
  name:'workers',
  setup(build){
    build.onResolve({filter:/^virtual:(relief|etch|press|earth)-worker$/},args=>({path:args.path,namespace:'workers'}))
    build.onLoad({filter:/.*/,namespace:'workers'},args=>({contents:workers[args.path],loader:'text'}))
  }
}]})
const [,reader]=await Promise.all([client(false),client(true)])
await build({...common,entryPoints:['src/reflections.js'],loader:{'.bake':'binary'},outdir:'dist',logLevel:'info'})
const renderer=await build({...common,entryPoints:['src/engines.js'],write:false,globalName:'Rendering'})
const factory='export function rendererFactory(){'+renderer.outputFiles[0].text+'\nreturn Rendering}'
await build({...common,entryPoints:['src/studio.js'],outdir:'dist',logLevel:'info',plugins:[{
  name:'renderer',
  setup(build){
    build.onResolve({filter:/^virtual:renderer$/},()=>({path:'studio',namespace:'renderer'}))
    build.onLoad({filter:/.*/,namespace:'renderer'},()=>({contents:factory,loader:'js'}))
  }
}]})
await copyFile('node_modules/three/LICENSE','dist/three-LICENSE.txt')
await copyFile('node_modules/fflate/LICENSE','dist/fflate-LICENSE.txt')
const {frame}=await packageFrame(reader.outputFiles[0].text)
if(frame.code.includes('indexedDB')||frame.code.includes('yh-mx-field-journal'))throw new Error('公开包错误地载入了本机数据模块')
await writeFile('dist/visitor.txt',JSON.stringify(frame))
