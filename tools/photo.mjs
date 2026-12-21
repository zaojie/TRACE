import sharp from 'sharp'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

// Only explicitly selected pixels enter the project. Decode to sRGB, auto-rotate
// and resize before encoding new WebP files without the input EXIF, GPS or XMP.
const [stop,photo,backdrop,...extra]=process.argv.slice(2)
const idx=['snow','coast','array'].indexOf(stop)
if(idx<0||!photo||extra.length)throw Error('npm run photo -- <snow|coast|array> <photo> [background]')
async function encode(path){
  const input=sharp(await readFile(path),{failOn:'error',limitInputPixels:120_000_000})
  const meta=await input.metadata()
  if(!['jpeg','png','webp','avif','heif'].includes(meta.format)||meta.pages>1)
    throw Error('请选择单张 JPEG、PNG、WebP 或 AVIF 静态图像')
  return input.rotate().flatten({background:'#f5f5f3'}).toColourspace('srgb')
    .resize(1672,941,{fit:'cover',position:'centre'}).png().toBuffer()
}
const front=await encode(photo)
const back=backdrop?await encode(backdrop):front
const prepared=await Promise.all([
  sharp(front).webp({quality:93,smartSubsample:true}).toBuffer(),
  sharp(back).webp({quality:88,smartSubsample:true}).toBuffer(),
  sharp(front).resize(368,207).webp({quality:89,smartSubsample:true}).toBuffer()
])
for(const data of prepared){
  const info=await sharp(data).metadata()
  if(info.exif||info.xmp||info.iptc||info.icc)throw Error('请先清除图片元数据')
}
for(const [i,key] of ['scene','distance','thumb'].entries()){
  const path='media/visual/'+key+'-0'+(idx+1)+'.webp'
  await writeFile(fileURLToPath(new URL('../'+path,import.meta.url)),prepared[i])
  console.log(path)
}
console.log('已替换公开版图像。请同步更新 site.config.json 中的 gallery['+idx+'] 并检查画面再提交。')
