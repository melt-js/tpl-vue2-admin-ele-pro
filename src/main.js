import { preloadHelLibs } from './hel-browser.mjs'
import { bindVueRuntime } from 'hel-micro'
import Vue from 'vue'

async function main() {
  bindVueRuntime({ Vue })

  const remotes = [
    {
      name: 'comps-vue2',
      host: process.env.VUE_APP_COMPS_VUE2_HOST,
      requiredExports: ['HelloWorld', 'Butterflies3d']
    },
    {
      // think-vuele 组件库（Tc*）
      name: 'comps-vue2-ele',
      host: process.env.VUE_APP_COMPS_VUE2_ELE_HOST,
      requiredExports: []
    },
    {
      // vue-element-admin 来源的页面级组件与 Excel 导出工具
      name: 'comps-vue2-ele-pro',
      host: process.env.VUE_APP_COMPS_VUE2_ELE_PRO_HOST,
      requiredExports: ['ProAdminLayout', 'ProSidebar', 'ProNavbar', 'ProBreadcrumb', 'ProHamburger', 'ProScreenfull', 'ProRouteTabs', 'ProPagination', 'ProAdminChart', 'ProUploadExcel', 'ProSticky', 'ProBackToTop', 'ProDndList', 'ProKanban', 'ProDragSelect', 'exportJsonToExcel']
    }
  ]

  await preloadHelLibs({
    deps: remotes,
    // comps 入口留了 install(Vue) 钩子：预加载完自动全局注册，业务代码可直接用 <ProPagination> 等
    needCompsAutoInstall: true,
    vue: Vue,
    loading: { color: '#409eff' },
    loadApp: () => import('./loadApp').then(app => app.ready)
  })
}

main().catch(error => {
  console.error('[tpl-vue2-admin-ele-pro] 启动失败:', error)
  const root = document.getElementById('app')
  if (root) root.textContent = '远程依赖加载失败，请刷新重试。' + String(error)
})
