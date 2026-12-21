import * as T from 'three'

// 录音机盖板需要看清液晶字和细线，磁带外壳可以有更深的烟灰色。
// 在斜视边缘留下窄反射，让遮住的零件与外壳处在不同深度。
export function glazing(screen=false){
  const coat=new T.MeshStandardMaterial({
    color:screen?0x6e93ab:0x7592a5,metalness:.39,roughness:screen?.098:.161,
    transparent:true,opacity:.24,depthWrite:false
  })
  coat.customProgramCacheKey=()=>screen?'meter-window':'reel-window'
  coat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float viewCos=clamp(dot(normal,geometryViewDir),0.,1.);
      float edge=pow(1.-viewCos,2.85);
      vec3 band=reflectedLight.indirectSpecular+reflectedLight.directSpecular*.35;
      float panel=dot(band,vec3(.21,.72,.07));
      outgoingLight=vec3(.024,.041,.067)+band*(.69+.29*edge);
      diffuseColor.a=clamp(${screen?'.036':'.138'}+panel*.34+edge*.53,0.,${screen?'.32':'.55'});
      #include <opaque_fragment>`)
  }
  return coat
}
