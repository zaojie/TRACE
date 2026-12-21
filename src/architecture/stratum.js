import * as T from 'three'
import {intervals,base} from './landmarks.js'

// 同一张小纹理的四个通道是独立的矿物颗粒。只生成一次，透视缩小时用 mipmap
// 平滑掉小于屏幕一像素的岩屑。更长的节理和雪色用山体坡度及世界坐标决定。
let sand
export function grains(){
  if(sand)return sand
  const n=256,img=new Uint8Array(n*n*4)
  let seed=5631
  for(let i=0;i<img.length;i++){
    seed=(Math.imul(seed,1103515245)+12345)>>>0
    img[i]=seed>>>24
  }
  sand=new T.DataTexture(img,n,n)
  sand.minFilter=T.LinearMipmapLinearFilter;sand.magFilter=T.LinearFilter
  sand.generateMipmaps=true
  sand.wrapS=sand.wrapT=T.RepeatWrapping
  sand.anisotropy=4
  sand.needsUpdate=true
  return sand
}

const surface=/* glsl */`
uniform sampler2D aggregateField;
uniform float surveyTime,climate,interval,contourKey;
varying vec3 outcrop;
varying vec3 slopeNormal;

vec4 sampleSlab(vec2 p){
  return texture2D(aggregateField,(p+.5)/256.)-.5;
}
float iso(float q,float weight){
  float width=max(.00001,fwidth(q));
  float d=abs(fract(q+.5)-.5)/width;
  return (1.-smoothstep(max(0.,weight-.4),weight+.51,d))*(1.-smoothstep(.231,.637,width));
}
`

const stone=/* glsl */`
    vec3 rock=outcrop;
    vec3 slope=normalize(slopeNormal);
    vec3 flatN=normalize(cross(dFdx(rock),dFdy(rock)));
    // 不用平铺的顶视纹理。采样平面略斜，立面上也能读出成组的断层。
    vec2 grid=vec2(.934*rock.x-.373*rock.z,.311*rock.x+.926*rock.z)+vec2(.118,-.93)*rock.y;
    vec2 seam=vec2(rock.x+.403*rock.y-.253*rock.z,rock.y-.438*rock.x+.367*rock.z);
    vec4 vein=sampleSlab(grid*.763);
    vec4 lobe=sampleSlab(grid*2.98+vein.rg*1.633);
    vec2 slate=mat2(.761,-.648,.648,.761)*grid;
    slate.y+=.427*vein.g+.206*lobe.r;
    vec4 grit=sampleSlab(grid*13.44+vein.rg*3.3);
    vec4 shale=sampleSlab(slate*vec2(7.134,44.1));
    vec4 coarseStone=sampleSlab(grid*54.13+grit.rg*1.33);
    vec4 dust=sampleSlab(grid*149.2);
    float broken=.41*vein.g+.26*lobe.r+.16*grit.r+.1*shale.g+.11*dust.r;
    float ledges=abs(vein.r+.64*lobe.b+.47*grit.g+.147*shale.g);
    float crack=1.-smoothstep(.009,.047+fwidth(ledges)*.081,ledges);
    float steep=clamp(1.-slope.y*.74-.26*flatN.y,.0,1.);
    float detail=1.-smoothstep(10.,43.,length(rock.xz));
    float hatch=shale.b+.81*coarseStone.g+.37*dust.g;
    float local=1.-smoothstep(42.,128.,length(rock.xz));
    float textureStrength=dot(vec4(lobe.r,grit.g,coarseStone.r,dust.r),vec4(.164,.197,.232,.306));
    float strata=seam.y-.139*lobe.b+.16*vein.a-.044*shale.r;
    vec4 quartz=sampleSlab(vec2(seam.x*3.173,strata*19.884));
    float chipped=abs(quartz.b+.786*shale.r+.171*coarseStone.g);
    float beds=1.-smoothstep(.044,.263,chipped);
    // 面层统一为素白，差异来自材料颗粒、遮蔽与粗糙度。雪托住阳光，岩壁吸光，
    // 平原按风向留下细微起伏。保留矿脉的结构，不把固有色直接涂在模型上。
    float powder=1.-smoothstep(.28,.861,steep);
    float colorValue=.786;
    float relief=.352;
    if(climate<.5){
      float frost=smoothstep(.32,.79,.422*slope.y+.537*flatN.y+.51*broken+.168*quartz.b-.08);
      float layer=smoothstep(-.53,.83,quartz.r-.359*crack);
      colorValue=.608+.091*powder+.183*frost+.043*broken+.052*layer;
      colorValue*=1.+detail*((.127*hatch+.18*textureStrength-.114*crack-.068*beds)*(1.-.59*frost));
      relief=.52-.321*frost;
    }else if(climate<1.5){
      float stipple=.307*broken+.132*grit.b+.13*coarseStone.b+.082*dust.b;
      colorValue=.675+.072*powder+.143*stipple-.103*crack+.061*grit.x;
      float tide=1.-smoothstep(-.668,-.234,rock.y+.104*broken);
      colorValue*=1.-.48*tide;
      colorValue+=.087*(1.-smoothstep(.011,.086,abs(rock.y+.514+.051*grit.b)));
    }else{
      float channel=smoothstep(.016,.613,rock.y+.169*broken+.134*grit.b);
      float stripe=sin((rock.y-.037*rock.x+.016*rock.z+.077*vein.x+.034*lobe.r)*44.);
      colorValue=.598+.146*channel+.079*powder+detail*(.086*textureStrength+.046*hatch+(.019*stripe-.053*crack)*steep);
      relief=.207;
    }
    diffuseColor.rgb=vec3(.99,.998,1.)*clamp(colorValue,.231,.946);
    float surfaceRelief=relief*((textureStrength+.28*shale.x-.184*crack)*.00301*detail+.014*broken+(.0136*quartz.b-.00464*beds)*(.256+.863*steep));
`

const normals=/* glsl */`
    vec3 dxs=dFdx(-vViewPosition),dys=dFdy(-vViewPosition);
    vec3 uGrad=cross(dys,normal),vGrad=cross(normal,dxs);
    float detS=dot(dxs,uGrad);
    vec3 grad=sign(detS)*(dFdx(surfaceRelief)*uGrad+dFdy(surfaceRelief)*vGrad);
    vec3 stoneNormal=normalize(max(abs(detS),1e-8)*normal-grad);
    normal=normalize(mix(stoneNormal,mat3(viewMatrix)*flatN,(.212+.195*steep)*local));
`

const enamel=/* glsl */`
    // 细线是同一地面的真实等高线。迎向画面的坡面接收更多刻度，
    // 视线接近平行时合并次线，避免远处山脊变成密实的条纹。
    float q=(rock.y-SAMPLE_BASE)/interval;
    float slopeMask=smoothstep(.022,.241,steep+.039);
    float contour=max(.476*iso(q,.373),iso(q*.2,.588));
    float sl=1.-smoothstep(.149,.882,fwidth(q*.2));
    float march=fract(q/19.-surveyTime*.047);
    float hot=1.-smoothstep(.014,.037,abs(march-.5));
    float mark=1.-smoothstep(.37,.642,abs(q-contourKey)/max(.114,fwidth(q)));
    vec3 lineColor=mix(vec3(.874,.9,.909),vec3(.141,.176,.203),smoothstep(.183,.468,outgoingLight.g));
    float useInk=(.469+.266*hot)*contour*(1.-.286*crack);
    outgoingLight=mix(outgoingLight,lineColor,useInk*detail*(.143+.837*slopeMask));
    outgoingLight=mix(outgoingLight,vec3(1.,.796,.009),.784*sl*mark*detail*slopeMask);
`
export function stratum(id){
  const material=new T.MeshStandardMaterial({side:T.FrontSide,color:0xffffff,roughness:.94,metalness:.003})
  const age={value:0}
  material.customProgramCacheKey=()=>'field-rock'
  material.onBeforeCompile=s=>{
    s.uniforms.aggregateField={value:grains()};s.uniforms.surveyTime=age
    s.uniforms.climate={value:id};s.uniforms.interval={value:intervals[id]}
    s.uniforms.contourKey={value:[14.38,17.74,15.913][id]}
    s.vertexShader='varying vec3 outcrop;varying vec3 slopeNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\noutcrop=position;slopeNormal=normal;')
    s.fragmentShader=surface+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+stone)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normals)
      .replace('#include <opaque_fragment>',enamel.replace('SAMPLE_BASE','('+base+')')+'\n#include <opaque_fragment>')
  }
  return {material,move:time=>{age.value=time}}
}
