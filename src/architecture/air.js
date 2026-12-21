import * as T from 'three'
import {grains} from './stratum.js'

// 还原实际采样点。晨雾沿视线在山谷里积累，锁定世界坐标，站台和崖壁会截住后方的雾。
export const aerialUniforms=()=>({
  filmToField:{value:new T.Matrix4()},eyepiece:{value:new T.Vector3()},vaporField:{value:grains()}
})
export function sight(uniforms,eye){
  eye.updateMatrixWorld(true)
  uniforms.eyepiece.value.copy(eye.position)
  uniforms.filmToField.value.multiplyMatrices(eye.matrixWorld,eye.projectionMatrixInverse)
}

export const air=/* glsl */`
uniform mat4 filmToField;
uniform vec3 eyepiece;
uniform sampler2D vaporField;

float milky(vec3 p,float time){
  // 山谷里的雾沿横风对流，用相邻高度的噪声切片做体积插值。
  vec3 q=p*vec3(.136,.236,.128);
  q.x-=time*.046;
  vec2 corner=floor(q.z)*vec2(17.,29.);
  vec2 uv=(q.xy+corner)*.00390625;
  float level=fract(q.z);
  float wide=mix(textureLod(vaporField,uv,0.).r,textureLod(vaporField,uv+vec2(17.,29.)*.00390625,0.).r,level);
  vec2 sheet=vec2(p.x+.523*p.z-time*.421,p.y-.41*p.x+.647*p.z+time*.062);
  float billow=textureLod(vaporField,sheet*.00217,0.).g;
  float lace=textureLod(vaporField,sheet*.00674,0.).b;
  float vapor=wide*.63+billow*.253+lace*.117;
  return smoothstep(.374,.713,vapor+.04-p.y*.061);
}

vec3 skyLight(vec3 rgb,float eyeRange,float km,float site,vec3 p,float time){
  bool polar=site<.5,sea=site<1.5&&!polar;
  float farBand=smoothstep(46.,153.,km);
  float a=1.-exp(-km*(polar?.0134:sea?.0158:.01372));
  float airDepth=1.-smoothstep(-3.,12.,p.y);
  vec3 distanceBlue=vec3(.512,.559,.618);
  vec3 airColor=mix(distanceBlue,vec3(.886,.909,.921),farBand*.838);
  a=clamp(a+(1.-a)*smoothstep(3.7,68.,km)*airDepth*.271,0.,1.);
  rgb=mix(rgb,airColor,a);
  if(polar&&eyeRange>34.1){
    vec3 along=(p-eyepiece)/eyeRange;
    float density=0.;
    for(int j=0;j<7;j++){
      float u=35.2+float(j)*4.37;
      vec3 pos=eyepiece+along*u;
      float opacity=smoothstep(-6.3,-1.84,pos.y)*(1.-smoothstep(2.63,6.344,pos.y));
      opacity*=smoothstep(-1.1,3.147,eyeRange-u);
      density+=opacity*milky(pos,time);
    }
    vec3 frost=mix(vec3(.629,.71,.762),vec3(.958,.949,.92),smoothstep(-.44,.79,along.x*-.719));
    rgb=mix(rgb,frost,(1.-exp(-density*.692))*.88);
  }
  return rgb;
}`

// 同一种白色材料因三站的主光角度、反光板方位产生不同的明暗关系。
const skyKits=[
  [0xeff4ff,0x79818f,1.198,0xfff7e9,3.194,[-16.1,11.012,5.35],0xe7efff,.405],
  [0xeaf2ff,0x788393,1.229,0xfff9ef,3.369,[-2.926,12.47,16.46],0xf0f4ff,.512],
  [0xedf2ff,0x868896,1.287,0xfff5e6,3.215,[15.2,10.6,-4.961],0xe4edff,.584],
  [0xeaf4ff,0x929da8,1.335,0xfff2df,2.366,[-12.7,13.4,6.2],0xdcecff,.581]
]
export function sunPath(sky,light,bounce,site,cut){
  const [top,ground,fill,key,power,axis,rim,edge]=skyKits[cut?3:site]
  sky.color.setHex(top);sky.groundColor.setHex(ground);sky.intensity=fill
  light.color.setHex(key);light.intensity=power;light.position.set(...axis)
  bounce.color.setHex(rim);bounce.intensity=edge
  bounce.position.set(...(site===2&&!cut?[-8.23,7.87,8.12]:[9,8,-8]))
  const r=cut?site===1?26.6:13:site===0?14.64:site===1?24.22:19.62
  Object.assign(light.shadow.camera,{top:r,bottom:-r,left:-r,right:r,near:.5,far:r+31.3})
  light.shadow.camera.updateProjectionMatrix()
}
