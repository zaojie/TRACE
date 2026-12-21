// 在线挑选、离线作者版和构建工具共用。清单之外的本机文件不参与导出。
const names=['01','02','03']
const fonts=['anybody','martian-mono','field-sc']
const models=['frame','tape','node','rover','orbit','proof-04','proof-05',...names.flatMap(id=>['proof-'+id,'recorder-'+id,'site-'+id,'ink-'+id,'slice-'+id,'scan-'+id])]
const visual=[...names.flatMap(id=>['distance-'+id,'scene-'+id,'thumb-'+id]),'coast-art','coast-art-back']
const graphics=['icons/mark','icons/wordmark']
export const assets=[
  'dist/studio.js','dist/reflections.js',
  ...fonts.map(n=>'media/fonts/'+n+'.woff2'),
  ...graphics.map(n=>'media/'+n+'.svg'),
  ...models.map(n=>'media/models/'+n+'.webp'),
  ...visual.map(n=>'media/visual/'+n+'.webp')
]

export const publicPaths=assets.map(name=>'./'+name)

export function checkResources(resources){
  if(!Array.isArray(resources)||resources.length!==publicPaths.length||
    publicPaths.some((file,i)=>resources[i]!==file))
    throw new Error('发布资源与页面版本不符，请刷新后重试。')
}
