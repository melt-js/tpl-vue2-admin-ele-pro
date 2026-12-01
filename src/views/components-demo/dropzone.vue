<template>
  <div class="app-container">
    <div class="example-heading"><h2>拖拽文件</h2></div>
    <p class="example-description">拖入文件或点击选择，可查看文件名并移除。文件只在浏览器中列出。</p>
    <el-upload action="#" drag multiple :auto-upload="false">
      <i class="el-icon-upload" />
      <div class="el-upload__text">将文件拖到这里，或 <em>点击选择</em></div>
    </el-upload>
  </div>
</template>

<script>
export default {
  name: 'DropzoneDemo'
}
</script>
