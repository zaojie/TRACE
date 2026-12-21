import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {rectangle} from './drawing.js'
import {platforms} from './plinth.js'
import {harbor} from './landmarks.js'

// 实体、投影和倒影都是同一份桥。反射通道只画水线以上的场景。
// 波纹跟着水面坐标走，转向时不能跟着屏幕走。
const water={
  name:'Tide',
  uniforms:T.UniformsUtils.merge([T.UniformsLib.lights,{
    tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
    time:{value:0},feet:{value:new T.Vector3(...harbor.main,harbor.line)}
  }]),
  vertexShader:`
    #include <common>
    #include <shadowmap_pars_vertex>
    uniform mat4 textureMatrix;
    varying vec4 glass;
    varying vec3 bank;
    varying vec2 tide;
    void main(){
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vec4 mvPosition=viewMatrix*worldPosition;
      vec3 transformedNormal=normalMatrix*normal;
      #include <shadowmap_vertex>
      gl_Position=projectionMatrix*mvPosition;
      glass=textureMatrix*vec4(position,1.);
      bank=worldPosition.xyz;
      tide=vec2(position.x,-position.y);
    }
  `,
  fragmentShader:`
    #include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform vec3 feet;
    varying vec4 glass;
    varying vec3 bank;
    varying vec2 tide;
    float waterSeed(vec2 p){
      vec3 v=fract(p.xyx*vec3(.11369,.13787,.15991));
      v+=dot(v,v.yzx+19.19);
      return fract((v.x+v.y)*v.z);
    }
    float ripple(vec2 p){
      vec2 q=floor(p),t=fract(p);
      t=t*t*(3.-2.*t);
      return mix(mix(waterSeed(q),waterSeed(q+vec2(1.,0.)),t.x),
        mix(waterSeed(q+vec2(0.,1.)),waterSeed(q+1.),t.x),t.y);
    }
    void main(){
      vec3 view=normalize(cameraPosition-bank);
      float near=1.-smoothstep(31.,55.,length(cameraPosition-bank));
      vec2 p=mat2(.817,.575,-.575,.817)*tide;
      float swell=ripple(p*vec2(.463,.76)+vec2(0.,time*.25));
      float a=ripple(p*vec2(2.66,11.64)+vec2(time*.36,-time*.59)+swell);
      float b=ripple(p*vec2(6.66,22.6)+vec2(time*.61,time*.88)-swell*.21);
      float peak=a*.626+b*.374;
      float fresnel=pow(1.-clamp(abs(view.y),0.,1.),2.);
      float atmosphere=smoothstep(.24,.83,swell)*.471+peak*.414;
      vec3 ink=mix(vec3(.392,.443,.487),vec3(.664,.702,.719),atmosphere);
      ink+=vec3(.189,.19,.198)*smoothstep(.235,.816,fresnel);
      vec2 q=glass.xy/glass.w+(vec2(a,b)-.5)*vec2(.007,.012)*(.55+.45*near);
      vec4 reflection=texture2D(tDiffuse,q);
      float mirrored=reflection.a;
      vec3 tint=reflection.rgb/max(.02,mirrored);
      ink=mix(ink,tint*vec3(.749,.79,.832),mirrored*(.499+.264*fresnel));
      float sheen=smoothstep(.694,.926,peak)*(.14+.286*swell);
      // 流水遇到八角承台分开。边缘一圈湿痕，外面只有波峰接近时才出现断线。
      vec2 offset=vec2(min(abs(tide.x-feet.x),abs(tide.x-feet.y)),tide.y-feet.z);
      vec2 qf=abs(offset)-vec2(.777,1.7885);
      float d=max(max(qf.x,qf.y),.7071*(qf.x+qf.y+.222));
      float foam=sin(54.*d+5.*b+1.6*a-time*2.4);
      float approach=1.-smoothstep(.076,.407+peak*.26,d);
      float trail=approach*smoothstep(.53,.915,foam)*smoothstep(.34,.79,peak);
      ink*=.694+.306*smoothstep(.01,.146,d);
      ink+=vec3(.474,.51,.532)*(trail*.758+.61*(1.-smoothstep(.0,.048,d))*(.467+peak));
      float shadow=getShadowMask();
      ink=(ink+vec3(.46,.576,.671)*sheen)*(.636+.364*shadow);
      gl_FragColor=vec4(ink,1.);
      #include <colorspace_fragment>
    }
  `
}
export function tide(cut){
  const b=platforms[1]
  const pts=rectangle(b.x,0,b.z,b.w-.266,b.d-.286,b.c)
  const geo=cut?new T.ShapeGeometry(new T.Shape(pts.map(([x,,z])=>new T.Vector2(x,-z)))):new T.PlaneGeometry(374,374)
  const model=new Reflector(geo,{
    color:0x69858a,textureWidth:cut?512:880,textureHeight:cut?416:516,
    clipBias:.00016,multisample:0,shader:water
  })
  model.getRenderTarget().texture.type=T.UnsignedByteType
  model.rotation.x=-Math.PI/2
  model.position.y=harbor.water
  model.material.lights=true
  model.receiveShadow=true
  model.name='bay'
  return {
    model,
    move:time=>{model.material.uniforms.time.value=time}
  }
}
