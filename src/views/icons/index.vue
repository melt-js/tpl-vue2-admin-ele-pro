<template>
  <div class="app-container">
    <div class="example-heading"><h2>图标库</h2></div>
    <p class="example-description">搜索模板内置的 SVG 图标，点击复制组件用法。</p>
    <el-input v-model.trim="query" placeholder="搜索图标名称" clearable aria-label="搜索图标名称" />
    <p v-if="!visibleIcons.length" role="status">没有匹配的图标。</p>
    <div class="icon-grid">
      <button v-for="name in visibleIcons" :key="name" type="button" @click="copy(name)">
        <svg-icon :icon-class="name" /><span>{{ name }}</span>
      </button>
    </div>
  </div>
</template>

<script>
const icons = require.context('@/icons/svg', false, /\.svg$/).keys().map(path => path.slice(2, -4)).sort()
export default {
  name: 'IconExamples',
  data: () => ({ query: '' }),
  computed: {
    visibleIcons() {
      const query = (this.query || '').toLowerCase()
      return icons.filter(name => name.toLowerCase().includes(query))
    }
  },
  methods: {
    async copy(name) {
      const snippet = `<svg-icon icon-class="${name}" />`
      try {
        await navigator.clipboard.writeText(snippet)
        this.$message.success('已复制图标用法')
      } catch (error) {
        this.$prompt('选中后手动复制', '图标用法', { inputValue: snippet, showCancelButton: false }).catch(() => {})
      }
    }
  }
}
</script>

<style scoped>
.icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); gap: 12px; margin-top: 16px; }
.icon-grid button { display: grid; justify-items: center; gap: 8px; padding: 16px 4px; border: 1px solid #dcdfe6; border-radius: 4px; background: white; color: #303133; cursor: pointer; overflow-wrap: anywhere; }
.icon-grid button:hover, .icon-grid button:focus-visible { border-color: #409eff; color: #176ab4; }
.icon-grid .svg-icon { font-size: 24px; }
</style>
