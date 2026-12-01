<template>
  <main class="print-page">
    <nav class="print-controls" aria-label="打印操作">
      <router-link :to="{ name: 'ExportPdf' }">返回 PDF 示例</router-link>
      <el-button type="primary" icon="el-icon-printer" @click="print">打印 / 保存为 PDF</el-button>
    </nav>
    <article class="print-document">
      <h1>订单明细</h1>
      <p>订单编号：DEMO-001 · 演示数据</p>
      <table>
        <thead><tr><th scope="col">商品</th><th scope="col">数量</th><th scope="col">金额（元）</th></tr></thead>
        <tbody>
          <tr><td>无线键盘</td><td>2</td><td>398.00</td></tr>
          <tr><td>人体工学鼠标</td><td>1</td><td>129.00</td></tr>
          <tr><td>桌面支架</td><td>1</td><td>89.00</td></tr>
        </tbody>
        <tfoot><tr><th scope="row" colspan="2">合计</th><td>616.00</td></tr></tfoot>
      </table>
    </article>
  </main>
</template>

<script>
export default {
  name: 'PdfPrint',
  methods: {
    print() {
      window.print()
    }
  }
}
</script>

<style scoped>
.print-page { max-width: 840px; margin: 0 auto; padding: 24px; color: #222; }
.print-controls { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 24px; }
.print-document { border: 1px solid #dcdfe6; padding: 32px; }
.print-document table { width: 100%; margin-top: 24px; border-collapse: collapse; }
.print-document th, .print-document td { border: 1px solid #999; padding: 8px 12px; text-align: left; }

@media print {
  .print-page { max-width: none; margin: 0; padding: 0; }
  .print-controls { display: none; }
  .print-document { border: 0; padding: 0; }
  .print-document tr { break-inside: avoid; }
}
</style>
