<template>
  <pro-admin-layout
    class="app-wrapper"
    :routes="routes"
    :active-path="$route.path"
    :collapsed="!sidebar.opened"
    :device="device"
    :fixed-header="settings.fixedHeader"
    :show-logo="settings.sidebarLogo"
    :logo-url="logoUrl"
    :logo-title="settings.title"
    :user="{ name, avatar }"
    :breadcrumbs="breadcrumbs"
    :menus="userMenus"
    @toggle-sidebar="toggleSideBar"
    @close-sidebar="closeSideBar"
    @select-menu="selectMenu"
    @command="handleCommand"
    @breadcrumb-select="handleBreadcrumb"
    @device-change="handleDeviceChange"
  >
    <template #navbar-right>
      <pro-screenfull class="navbar-screenfull" :target="resolveContentEl" />
    </template>

    <template #tabs>
      <tags-view />
    </template>

    <keep-alive :include="cachedViews">
      <router-view :key="$route.path" />
    </keep-alive>
  </pro-admin-layout>
</template>

<script>
import { mapGetters } from 'vuex'
import pathToRegexp from 'path-to-regexp'
import settings from '@/settings'
import { localImage } from '@/utils/local-image'
import TagsView from './components/TagsView'

const EXTERNAL_PATTERN = /^(https?:|mailto:|tel:)/

/**
 * 布局适配层：唯一职责是把 store / router 映射成远端布局组件的 props，
 * 再把布局组件抛出来的事件翻译回 store action / 路由跳转。
 * 布局本身（侧边栏、顶栏、面包屑、内容区）全部来自 @melt-js/comps-vue2-ele-pro。
 */
export default {
  name: 'Layout',
  components: { TagsView },
  computed: {
    ...mapGetters(['sidebar', 'device', 'name', 'avatar']),
    settings() {
      return settings
    },
    routes() {
      return this.$router.options.routes
    },
    cachedViews() {
      return this.$store.state.tagsView.cachedViews
    },
    logoUrl() {
      return localImage('69a1c46c-eb1c-4b46-8bd4-e9e686ef5251-a54195d3.png')
    },
    userMenus() {
      return [
        { label: '首页', action: 'home' },
        { label: '退出登录', action: 'logout', divided: true }
      ]
    },
    breadcrumbs() {
      // 与 vue-element-admin 的 Breadcrumb 保持一致：只取带 meta.title 的匹配链，
      // 非工作台页面在最前面补一条“工作台”。
      let matched = this.$route.matched.filter(item => item.meta && item.meta.title)
      matched = matched.map(item => ({
        path: item.path,
        title: item.meta.title,
        redirect: item.redirect,
        clickable: item.meta.breadcrumb !== false
      }))
      const first = matched[0]
      const isDashboard = first && first.title === '工作台'
      if (!isDashboard) matched = [{ path: '/dashboard', title: '工作台' }].concat(matched)
      return matched
    }
  },
  methods: {
    toggleSideBar() {
      this.$store.dispatch('app/toggleSideBar')
    },
    closeSideBar(payload) {
      this.$store.dispatch('app/closeSideBar', payload || { withoutAnimation: false })
    },
    handleDeviceChange(device) {
      if (device && device !== this.device) this.$store.dispatch('app/toggleDevice', device)
    },
    selectMenu(path) {
      if (!path) return
      if (EXTERNAL_PATTERN.test(path)) {
        window.open(path, '_blank', 'noopener')
        return
      }
      if (this.$route.path !== path) this.$router.push(path)
    },
    handleBreadcrumb(item) {
      if (!item) return
      this.$router.push(item.redirect || this.compilePath(item.path))
    },
    compilePath(path) {
      try {
        return pathToRegexp.compile(path)(this.$route.params)
      } catch (error) {
        return path
      }
    },
    async handleCommand(command) {
      if (command === 'logout') {
        await this.$store.dispatch('user/logout')
        this.$router.push(`/login?redirect=${this.$route.fullPath}`)
        return
      }
      if (command === 'home') {
        this.$router.push('/')
      }
    },
    resolveContentEl() {
      return this.$el && this.$el.querySelector('.pro-admin-layout__content')
    }
  }
}
</script>

<style scoped>
.navbar-screenfull {
  width: 34px;
  height: 34px;
  margin-right: 8px;
  color: #606266;
}
</style>
