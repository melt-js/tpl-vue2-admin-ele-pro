<template>
  <div class="remote-page">
    <div class="remote-page__header">
      <h2 class="remote-page__title">远程组件演示</h2>
      <p class="remote-page__desc">
        本页渲染 <code>comps-vue2</code> 暴露的 <code>Butterflies3d</code>：
        天空盒、蝴蝶与动画都由远端产物下发，模板只负责挂载和传入 <code>paused</code>。
      </p>
    </div>

    <div class="remote-page__stage">
      <butterflies3d :paused="paused" />
    </div>

    <div class="remote-page__toolbar">
      <el-button type="primary" @click="paused = !paused">{{ paused ? '继续动画' : '暂停动画' }}</el-button>
      <span class="remote-page__host">远端地址：{{ remoteHost }}</span>
    </div>
  </div>
</template>

<script>
import { Butterflies3d } from '@melt-js/comps-vue2'

export default {
  name: 'RemoteDemo',
  components: {
    Butterflies3d
  },
  data() {
    return {
      paused: false,
      remoteHost: process.env.VUE_APP_COMPS_VUE2_HOST
    }
  }
}
</script>

<style lang="scss" scoped>
.remote-page {
  padding: 20px;

  &__header {
    margin-bottom: 16px;
  }

  &__title {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 600;
    color: #303133;
  }

  &__desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.7;
    color: #909399;
  }

  &__stage {
    height: 560px;
    overflow: hidden;
    border: 1px solid #dcdfe6;
    border-radius: 12px;
    background: #0b1220;
  }

  &__toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
  }

  &__host {
    color: #909399;
    font-size: 12px;
    word-break: break-all;
  }
}
</style>
