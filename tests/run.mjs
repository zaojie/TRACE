import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const suites={
  logic:['kinetics','altitude','railway','section-plane','atlas-plate','ridge-print','signal','aperture','suspension','transport','structures','siting','survey','orbital-geometry'],
  ui:['interaction','navigation','bookmarks','journey','flight','rolling-light','orbit-pass','journal','journal-integrity','recorder','lighting','pen-area','atlas','magnifier','transect','rotor','inlay','chapters','instruments','mechanics','mission-link','optic-link','playback','album','assembly','printworks','paper-touch','profile','gallery','gallery-wheel','instant','negatives','manual','audio','tuning','touch'],
  layout:['layout','trays','journal-layout','atlas-layout','chart-layout','transect-layout','assembly-layout','press-layout','pass-layout','camera-layout','negative-layout','contrast','film-contrast']
}
const requested=process.argv.slice(2)
const tests=(requested.length?requested:Object.keys(suites)).flatMap(key=>{
  if(!Object.hasOwn(suites,key))throw Error('未知测试组 '+key)
  return suites[key]
})
const failures=[]
const start=Date.now()
for(const [index,name] of tests.entries()){
  console.log('\n['+(index+1)+'/'+tests.length+']',name)
  const file=fileURLToPath(new URL(name+'.mjs',import.meta.url))
  const run=spawnSync(process.execPath,[file],{stdio:'inherit'})
  if(run.error||run.status!==0)failures.push(name)
}
console.log('完成',tests.length,'个脚本，用时',Math.round((Date.now()-start)/1000),'秒')
if(failures.length){console.error('未通过',failures);process.exitCode=1}
