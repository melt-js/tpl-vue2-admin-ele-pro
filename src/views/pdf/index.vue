<template>
  <div class="app-container">
    <div class="example-heading"><h2>导出 PDF</h2></div>
    <p class="example-description">打开订单明细的打印预览，点击「打印 / 保存为 PDF」，然后在浏览器打印对话框选择「另存为 PDF」。</p>
    <el-link type="primary" :underline="false" :href="previewHref" target="_blank" rel="noopener">
      打开打印预览（新标签页）
    </el-link>
  </div>
</template>

<script>
export default {
  name: 'ExportPdf',
  computed: {
    previewHref() {
      return this.$router.resolve({ name: 'PdfPrint' }).href
    }
  }
}
</script>
