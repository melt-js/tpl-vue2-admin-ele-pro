# tpl-vue2-admin-ele-pro

Vue 2 + Element UI 的后台模板。页面级公共组件通过 [hel-micro](https://github.com/tnfe/hel) 远程加载，仓库本体不含组件源码，只保留运行所需的预构建产物。

来源是 PanJiaChen 的 vue-element-admin 4.4.0（固定提交 `6858a9ad67483025f6a9432a926beb9327037be3`），保留 MIT 许可。

## 快速开始

```bash
npm install --legacy-peer-deps
npm run dev        # http://localhost:50010
```

演示账户 `admin`，密码用页面默认值。

默认从仓库自己的 `public/@melt-js` 同源加载三个组件包，不需要另起组件服务，也不需要联网。

环境要求 Node 20。`@vue/cli-service@4.5.19` 在 Node 17+ 上需要 `NODE_OPTIONS=--openssl-legacy-provider`，脚本里已经内置，不要去掉。

## 组件来源

三个包走 HEL 远程加载，`package.json` 里没有任何 `@melt-js` 依赖：

| 包 | 内容 |
| --- | --- |
| `comps-vue2` | think-vuele 的 Tc* 基础组件 |
| `comps-vue2-ele` | Element UI 封装 |
| `comps-vue2-ele-pro` | 页面级组件：布局、多页签、分页、图表、Excel 导入导出 |

`public/@melt-js/<包>@2026.12.1/hel_dist/` 是已构建产物，按版本目录固定。

切换来源只改 `.env`，不动代码：

```dotenv
REMOTE_TARGET=local   # 默认，站点自己的 public
REMOTE_TARGET=sftp    # 部署形态，走服务器地址
REMOTE_TARGET=github  # jsDelivr 拉 melt-releases
REMOTE_TARGET=unpkg   # npm
```

每个包的候选地址各自写成 `COMPS_*_LOCAL_ENTRY` / `_SFTP_ENTRY` / `_GITHUB_ENTRY` / `_UNPKG_ENTRY`，换 CDN 或私有部署改这里即可。

## 构建

```bash
npm run build                    # 输出 dist/
node build/index.js --preview    # http://localhost:50020
```

`public/@melt-js` 会一起打进产物，部署后同源可用。要脱离本机，把 `.env.production` 的条目换成实际服务器或 CDN 地址。

## 功能

多页签（固定、缓存、右键刷新与关闭）、动态列与拖拽排序表格、综合表单（校验、草稿、发布）、折线/柱状/环形图表、Excel 与 CSV 导入导出、Zip 导出、看板、拖拽选文件、PDF 打印导出。

## 目录

```
public/@melt-js/    远程组件产物（三个包）
src/                业务代码、布局适配、store、路由
src/vendor/         HEL 运行时与组件代理壳
tools/              独立包环境解析（取代 monorepo 根脚本）
mock/               演示 API
```

## 许可

本模板 MIT，见 `LICENSE`。来自 vue-element-admin 的组件现独立为 `@melt-js/comps-vue2-ele-pro`，其 MIT 许可随该包发布。上游 README 保留在 `README-zh.md`。
