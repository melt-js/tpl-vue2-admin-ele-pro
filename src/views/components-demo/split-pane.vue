<template>
  <div class="app-container">
    <div class="example-heading"><h2>可调分栏</h2></div>
    <p class="example-description">拖动中间分隔条，或聚焦后用方向键调整宽度。</p>
    <div ref="panes" class="panes">
      <section :style="{ width: split + '%' }"><h3>左侧面板</h3><p>当前宽度 {{ split }}%</p></section>
      <div
        class="split-handle"
        role="separator"
        aria-label="调整分栏宽度"
        aria-orientation="vertical"
        aria-valuemin="20"
        aria-valuemax="80"
        :aria-valuenow="split"
        tabindex="0"
        @pointerdown="start"
        @pointermove="move"
        @keydown.left.prevent="resize(split - 2)"
        @keydown.right.prevent="resize(split + 2)"
      />
      <section><h3>右侧面板</h3><p>剩余宽度随分隔条变化。</p></section>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SplitPaneDemo',
  data: () => ({ split: 50 }),
  methods: {
    resize(value) {
      this.split = Math.min(80, Math.max(20, value))
    },
    start(event) {
      if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId)
    },
    move(event) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
      const rect = this.$refs.panes.getBoundingClientRect()
      if (rect.width) this.resize(Math.round((event.clientX - rect.left) / rect.width * 100))
    }
  }
}
</script>

<style scoped>
.panes { display: flex; min-height: 260px; border: 1px solid #dcdfe6; }
.panes section { min-width: 0; padding: 16px; overflow-wrap: anywhere; }
.panes section:last-child { flex: 1; background: #f5f7fa; }
.split-handle { width: 12px; flex: 0 0 12px; background: #dcdfe6; cursor: col-resize; touch-action: none; }
.split-handle:hover, .split-handle:focus { background: #409eff; }
</style>
