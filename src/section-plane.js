// 把总图的平面图印在同一台透视相机的底面。每个齐次分量都在地面坐标上呈线性。
export function footprint(project,w,h,size=1024,level=-.066){
  const vector=(x,z)=>{
    const p=project(x,z,level)
    const d=1-.17*p.depth
    return [p.x*d*w,p.y*d*h,0,d]
  }
  const origin=vector(-1,-1)
  const axis=point=>point.map((v,i)=>(v-origin[i])/size)
  return [...axis(vector(1,-1)),...axis(vector(-1,1)),0,0,1,0,...origin]
}

// 首页小剖面和制图台保留同一行，切换栏目时不重置。只在当前会话内使用。
export const positions=[77,93,79]
