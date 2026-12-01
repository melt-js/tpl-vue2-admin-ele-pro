<template>
  <div class="app-container">
    <div class="example-heading"><h2>拖拽弹窗</h2></div>
    <p class="example-description">打开后拖动标题区域。每次重新打开都会恢复初始位置。</p>
    <el-button type="primary" @click="open">打开弹窗</el-button>
    <el-dialog title="可拖拽弹窗" :visible.sync="visible" width="min(460px, 90vw)">
      <div
        slot="title"
        class="drag-handle"
        @pointerdown="start"
        @pointermove="move"
        @lostpointercapture="drag = null"
      >可拖拽弹窗</div>
      <p>移动位置后仍可正常点击确认，关闭后可重新打开。</p>
      <el-button slot="footer" type="primary" @click="visible = false">确认</el-button>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'DragDialogDemo',
  data: () => ({ visible: false, drag: null, x: 0, y: 0 }),
  methods: {
    open() {
      this.drag = null
      this.x = 0
      this.y = 0
      if (this.dialog) this.dialog.style.transform = ''
      this.visible = true
    },
    start(event) {
      if (event.button !== 0) return
      const dialog = event.currentTarget.closest('.el-dialog')
      const rect = dialog.getBoundingClientRect()
      this.dialog = dialog
      this.drag = { pointerX: event.clientX, pointerY: event.clientY, x: this.x, y: this.y, rect }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    move(event) {
      if (!this.drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return
      const { pointerX, pointerY, x, y, rect } = this.drag
      const dx = Math.min(window.innerWidth - rect.right, Math.max(-rect.left, event.clientX - pointerX))
      const dy = Math.min(window.innerHeight - rect.top - 64, Math.max(-rect.top, event.clientY - pointerY))
      this.x = x + dx
      this.y = y + dy
      this.dialog.style.transform = `translate(${this.x}px, ${this.y}px)`
    }
  }
}
</script>

<style scoped>
.drag-handle { padding-right: 32px; color: #303133; font-size: 18px; cursor: move; user-select: none; touch-action: none; }
</style>
