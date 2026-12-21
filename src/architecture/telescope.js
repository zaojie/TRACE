import * as T from 'three'
import {Drawing,C,TAU} from './drawing.js'

const shaft=.421,curve=.338,front=.967,clear=.132,capY=front-curve

// 镜片外缘收进遮光筒。把视线沿球面法线反射，再与圆顶求交。
// 只有从两块弧盖之间出去的方向能映出天空。内壁和镜圈保留一条暗边。
function objective(){
  const cap=new T.SphereGeometry(curve,40,8,0,TAU,0,Math.asin(clear/curve))
  const gap={value:0},slope={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{gap,slope},
    vertexShader:`
      varying vec3 sight,local,surface;
      void main(){
        local=position;
        surface=normal;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 view=isOrthographic?vec3(0.,0.,1.):normalize(-eye.xyz);
        sight=(vec4(view,0.)*modelViewMatrix).xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 sight,local,surface;
      uniform float gap,slope;
      void main(){
        vec3 n=normalize(surface);
        vec3 ray=reflect(-normalize(sight),n);
        vec3 offset=local+vec3(0.,${capY},0.);
        vec3 dome=offset+vec3(0.,cos(slope),-sin(slope))*${shaft};
        float crossTerm=dot(ray,dome);
        float reach=sqrt(max(0.,crossTerm*crossTerm+1.438*1.438-dot(dome,dome)))-crossTerm;
        vec3 opening=dome+ray*reach;
        float dy=opening.y*cos(slope)-opening.z*sin(slope);
        float dz=opening.y*sin(slope)+opening.z*cos(slope);
        float frame=1.-smoothstep(gap-.014,gap+.008,abs(opening.x));
        frame*=smoothstep(.46,.54,dy)*smoothstep(-.38,-.32,dz);
        float edge=length(local.xz)/${clear};
        vec3 inside=refract(-normalize(sight),n,1./1.51);
        float r=length(offset.xz+inside.xz*(offset.y-.864)/max(.1,-inside.y))/.13;
        float sheen=smoothstep(.85,1.,edge);
        float inner=1.-smoothstep(.64,.69,r);
        float incidence=clamp(dot(n,normalize(sight)),0.,1.);
        vec3 coat=mix(vec3(.097,.05,.151),vec3(.02,.154,.172),.5+.5*cos(incidence*53.));
        vec3 glass=mix(vec3(.009,.012,.021),vec3(.002,.003,.008),inner);
        glass+=.54*coat*exp(-32.*abs(r-.71))+.2*coat*exp(-50.*abs(r-.86));
        float sky=smoothstep(.69,1.1,dy);
        glass+=coat*(.025+frame*(.054+sky*.36));
        float rim=exp(-64.*abs(abs(opening.x)-gap))*smoothstep(.51,.78,dy);
        glass+=vec3(.25,.31,.40)*rim;
        float gleam=length((vec2(opening.x,dy)-vec2(-.109,1.148))*vec2(25.,15.));
        glass+=vec3(.66,.785,.845)*exp(-gleam*gleam)*frame;
        gl_FragColor=vec4(glass*(1.-.81*sheen),1.);
        #include <colorspace_fragment>
      }`
  })
  const lens=new T.Mesh(cap,material)
  lens.position.y=capY
  return {lens,gap,slope}
}

export function telescope(){
  const mount=new Drawing(),tube=new Drawing()
  mount.column(0,.109,0,.349,.049,C.ink,48)
  for(const side of [-1,1]){
    mount.box(side*.214,.264,0,.076,.319,.254,C.graphite)
    mount.column(side*.214,shaft,0,.127,.078,C.steel,32,1,0,0,Math.PI/2)
  }
  // 横轴与镜筒固定在一起。把装配面留在支架内侧。
  tube.column(0,0,0,.062,.392,C.silver,24,1,0,0,Math.PI/2)
  tube.column(0,.341,0,.145,1.084,C.ink,40)
  tube.column(0,-.158,0,.154,.084,C.steel,40)
  tube.column(0,.308,0,.149,.423,C.graphite,40)
  tube.column(0,.581,0,.153,.059,C.zinc,40)
  tube.column(0,.759,0,.158,.216,C.graphite,40)
  tube.column(0,.867,0,.166,.053,C.zinc,40)
  // 中空遮光筒和两道压圈都围在物镜外侧。
  const point=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)]
  const profile=[[.14,.884,C.ink],[.163,.884,C.steel],[.163,.975,C.silver],
    [.158,.982,C.fog],[.148,.982,C.steel],[.142,.974,C.ink],[.14,.884,C.ink]]
  for(let i=0;i<40;i++){
    const a=TAU*i/40,b=TAU*(i+1)/40
    for(let j=1;j<profile.length;j++){
      const [r,y,c]=profile[j-1],[s,h]=profile[j]
      tube.face([point(r,y,a),point(r,y,b),point(s,h,b),point(s,h,a)],c)
    }
  }
  for(const y of [.917,.939])tube.ring(0,y,0,.136,.005,C.coal,Math.PI/2,0,0,TAU,40)
  const {lens,gap,slope}=objective()
  const barrel=tube.finish()
  barrel.position.y=shaft
  barrel.add(lens)
  return {mount:mount.finish(),barrel,lens,aim(time,width){
    gap.value=Math.min(.229,Math.max(0,width-.014))
    barrel.rotation.x=slope.value=.94+.095*Math.sin(.195*time+.64)
  }}
}
