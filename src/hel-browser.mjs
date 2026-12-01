// hel-lib-proxy 薄壳：实现来自 index.html 里先行加载的 @melt-js/libs-core UMD 产物。
// 保留同名导出，业务代码与 comps 代理壳都不用改。
const proxy = globalThis.HelLibProxy || {}

if (!proxy.exposeLib) {
  throw new Error('[hel-browser] 缺少 @melt-js/libs-core UMD：请确认 index.html 里已按顺序加载 vendor.umd.cjs、index.umd.cjs')
}

export const exposeLib = proxy.exposeLib
export const getLib = proxy.getLib
export const preloadHelLibs = proxy.preloadHelLibs
export const bindVueRuntime = proxy.bindVueRuntime
