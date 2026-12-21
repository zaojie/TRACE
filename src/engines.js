// 三维总图与展台共用一份 Three.js 构建体，两个场景可在各自的工作线程里休眠。
export {createRenderer} from './renderer.js'
export {createDiorama} from './architecture/diorama.js'
export {createRecorder} from './recorder-render.js'
