const fs = require('node:fs')
const path = require('node:path')
const dotenv = require('dotenv')
const { expand } = require('dotenv-expand')
const { packageRef, packageUrl } = require('./remote-address.cjs')

const PUBLIC_ENV_KEYS = ['SFTP_PUBLIC_URL', 'GITHUB_PUBLIC_URL', 'UNPKG_PUBLIC_URL']
// One relative-path switch per hosting family: npm/unpkg, custom SFTP and GitHub Pages.
const RELATIVE_PATH_KEYS = {
  unpkg: 'HEL_RELATIVE_PATH_UNPKG',
  sftp: 'HEL_RELATIVE_PATH_SFTP',
  github: 'HEL_RELATIVE_PATH_GITHUB',
}
const WORKSPACE_ENV_KEYS = [...PUBLIC_ENV_KEYS, 'HEL_GZIP', 'HEL_VMP', 'HEL_VMP_PRESET', ...Object.values(RELATIVE_PATH_KEYS)]
const TARGETS = ['local', 'sftp', 'github', 'unpkg']
// Sources the dev playground may pull remote components from. Independent of where
// this package itself is deployed: unpkg is the neutral default, an sftp build
// keeps pointing at the sftp copies so debugging sees freshly published code.
const REMOTE_SOURCES = TARGETS
// Build-time keys the bundler configs read to define client constants.
const REMOTE_SOURCE_KEYS = ['HEL_REMOTE_SOURCE', 'HEL_REMOTE_BASES']
const TARGET_ALIASES = { npm: 'unpkg', custom: 'sftp', local: 'local' }

function hostingFamily(target) {
  const name = String(target || '').toLowerCase()
  return TARGET_ALIASES[name] || name
}

// Default 0. A target-specific key wins; the legacy HEL_RELATIVE_PATH stays as a fallback.
function resolveRelativePath(env = {}, target) {
  const key = RELATIVE_PATH_KEYS[hostingFamily(target)]
  if (key && env[key] !== undefined && env[key] !== '') return env[key] === '1' ? '1' : '0'
  if (env.HEL_RELATIVE_PATH !== undefined && env.HEL_RELATIVE_PATH !== '') return env.HEL_RELATIVE_PATH === '1' ? '1' : '0'
  return '0'
}

function readEnvFile(file) {
  return fs.existsSync(file) ? dotenv.parse(fs.readFileSync(file)) : {}
}

function readPackageFiles(cwd, mode, deployed = Boolean(process.env.HEL_DEPLOY_TARGET)) {
  // The root orchestrator copies only public bases here. Never read a parent directory.
  // .env.local / .env.<mode>.local 是开发者本地覆盖（多半是 localhost 调试入口），
  // 部署构建时读进来会被 validateRemoteEntries 判成“部署入口指向 localhost”，
  // 所以只在非部署场景参与合并。
  const localNames = ['.env.local', `.env.${mode}.local`]
  const names = ['.env.defaults', '.env.workspace.local', '.env', `.env.${mode}`, ...(deployed ? [] : localNames)]
  return Object.assign({}, ...names.filter(Boolean).map(name => readEnvFile(path.join(cwd, name))))
}

// Validate/stamp the actual keys declared in env files; never derive other keys or URLs.
function remoteEntries(env) {
  return Object.entries(env).filter(([key, value]) =>
    /^(?:VITE_|VUE_APP_|REACT_APP_|HEL_).+_(?:HOST|ENTRY)$/.test(key) && typeof value === 'string' && value !== '')
}

function resolveRemoteSource(env = {}, selected) {
  const explicit = String(env.HEL_REMOTE_SOURCE || '').trim()
  if (explicit) {
    const value = hostingFamily(explicit)
    if (!REMOTE_SOURCES.includes(value)) throw new Error(`[hel-env] Unknown HEL_REMOTE_SOURCE: ${explicit}`)
    return value
  }
  if (selected === 'local') return 'local'
  // 每个渠道都用它自己：早先只有 local/sftp/unpkg 时，非 sftp 一律落 unpkg；
  // github 渠道接入后仍走这条规则，就会让 github 构建注入 source=unpkg，
  // 而 bases 里 unpkg 已被裁成空串，于是抛「unpkg 需要配置公共基址」——
  // 明明发的是 github，报错却说 unpkg。按 selected 原样返回，别改名。
  const family = hostingFamily(selected)
  return REMOTE_SOURCES.includes(family) ? family : 'unpkg'
}

function resolveTarget(value, mode) {
  const target = hostingFamily(value || 'auto')
  if (target === 'auto') return ['development', 'mock'].includes(mode) ? 'local' : 'sftp'
  if (!TARGETS.includes(target)) throw new Error(`[hel-env] Unknown remote target: ${value}`)
  return target
}

// HEL_LOCAL_SOURCE_HOST 是开发期用的本地 playground 地址，不是对外入口，
// 不该因为部署时带上了它就把整个发布拦下。
const LOCAL_ONLY_ENTRIES = new Set(['HEL_LOCAL_SOURCE_HOST'])

function validateRemoteEntries(env) {
  const portableEntries = JSON.parse(env.HEL_PORTABLE_ENTRIES || '{}')
  for (const [key, value] of remoteEntries(env)) {
    if (LOCAL_ONLY_ENTRIES.has(key)) continue
    if (value.startsWith('./') || value.startsWith('/')) {
      if (env.HEL_DEPLOY_TARGET && !Object.values(portableEntries).includes(value)) throw new Error('[hel-env] ' + key + ': deployment requires an absolute HTTP(S) entry')
      continue
    }
    let url
    try { url = new URL(value) } catch { throw new Error('[hel-env] ' + key + ': configure a complete HTTP(S) entry in the package env file') }
    if (!/^https?:$/.test(url.protocol)) throw new Error('[hel-env] ' + key + ': entry must use HTTP(S)')
    if (env.HEL_DEPLOY_TARGET && /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) {
      throw new Error('[hel-env] ' + key + ': deployment entry cannot point to localhost')
    }
  }
}

// Keep the deployment directory while allowing the same static files on another origin.
function resolveBuildHomePage(env, homePage = env.HEL_APP_HOME_PAGE, target) {
  const selected = target || env.HEL_DEPLOY_TARGET || env.REMOTE_TARGET
  if (resolveRelativePath(env, selected) !== '1') return homePage
  if (/^(?:https?:)?\/\//i.test(homePage || '')) return new URL(homePage, 'https://hel.invalid').pathname
  return homePage || '/'
}

function loadPackageEnv({ cwd = process.cwd(), mode = 'development', env = process.env, target, localBuild = false } = {}) {
  const inherited = { ...env }
  // Recompute our own defaults on reload, but preserve values changed by cross-env.
  const generated = JSON.parse(inherited.HEL_ENV_GENERATED || '{}')
  for (const [key, value] of Object.entries(generated)) {
    if (inherited[key] === value) delete inherited[key]
  }
  delete inherited.HEL_ENV_GENERATED
  delete inherited.HEL_ENV_DERIVED_KEYS
  delete inherited.HEL_ENV_PACKAGE
  const deployed = Boolean(inherited.HEL_DEPLOY_TARGET || process.env.HEL_DEPLOY_TARGET)
  const defaults = { ...readPackageFiles(cwd, mode, deployed), ...inherited }
  const runtimeMode = defaults.NODE_ENV || mode
  const deployTarget = defaults.HEL_DEPLOY_TARGET
  const requestedTarget = deployTarget || target || defaults.REMOTE_TARGET
  const selected = resolveTarget(requestedTarget, runtimeMode)
  localBuild ||= defaults.HEL_LOCAL_BUILD === '1'
  const values = { UNPKG_PUBLIC_URL: 'https://unpkg.com', ...defaults }
  values.HEL_ENV_PACKAGE = path.resolve(cwd)
  // Manifest mappings spell out both the consumer key and each candidate key.
  // No suffix convention is used to invent configuration keys or URL paths.
  const manifest = path.join(cwd, 'package.json')
  const entryMap = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')).config?.remoteEntries || {} : {}
  // 部署时 local 覆盖整体失效：它们会把 remoteEntries 的显式映射挡掉，留下 localhost 入口。
  const localOverrides = deployed ? {} : { ...readEnvFile(path.join(cwd, '.env.local')), ...readEnvFile(path.join(cwd, `.env.${mode}.local`)) }
  const overrides = { ...localOverrides, ...inherited }
  for (const [entryKey, candidates] of Object.entries(entryMap)) {
    if (Object.hasOwn(overrides, entryKey)) continue
    const candidateKey = candidates[selected]
    if (!candidateKey || !values[candidateKey]?.trim()) {
      throw new Error(`[hel-env] ${entryKey}: no explicit ${selected} entry declared in package.json config.remoteEntries and .env`)
    }
    for (const match of values[candidateKey].matchAll(/\$\{([A-Z][A-Z0-9_]*)\}/g)) {
      if (!values[match[1]]) throw new Error(`[hel-env] ${entryKey}: configure ${match[1]} in .env.local or sync the shared workspace roots`)
    }
    values[entryKey] = values[candidateKey]
  }
  expand({ parsed: values, processEnv: { ...values } })
  // Match declared candidates to this batch's exact versions after env expansion.
  if (values.HEL_PORTABLE_ENTRIES) {
    const portable = JSON.parse(values.HEL_PORTABLE_ENTRIES)
    if (selected !== 'github' || resolveRelativePath(values, selected) !== '1') throw new Error('[hel-env] portable entries require relative GitHub mode')
    for (const [name, entry] of Object.entries(portable)) {
      // 归档目录可以是带 npm scope 的 /@melt-js/<包>@<版本>/hel_dist/... ，也兼容旧的 /<包>@<版本>/hel_dist/...
      if (!/^@melt-js\/[\w-]+$/.test(name) || !/^\/(?:@melt-js\/)?[\w-]+@[\w.+-]+\/hel_dist\/hel-meta\.json$/.test(entry)) throw new Error('[hel-env] invalid portable entry')
    }
    for (const key of Object.keys(entryMap)) {
      const candidate = values[key]
      const match = Object.keys(portable).find(name => {
        const bare = name.slice('@melt-js/'.length)
        return candidate === portable[name]
          || candidate?.includes('/@melt-js/' + bare + '@')
          || candidate?.includes('/' + bare + '@')
          || candidate?.includes('/' + bare + '/hel_dist/')
      })
      if (!match) throw new Error('[hel-env] portable batch missing declared dependency: ' + key)
      values[key] = portable[match]
    }
  }
  values.UNPKG_PUBLIC_URL ||= 'https://unpkg.com'
  const derived = new Set()
  const put = (key, value) => {
    if (!value) return
    if (!values[key]) { values[key] = String(value); derived.add(key) }
  }
  const port = inherited.PORT || inherited.DEV_PORT || inherited.VITE_PORT || values.PORT || values.DEV_PORT
  const previewPort = values.PREVIEW_PORT || port
  if (port && (!/^\d+$/.test(String(port)) || +port < 1 || +port > 65535)) throw new Error('[hel-env] DEV_PORT must be between 1 and 65535')
  if (port) values.DEV_PORT = String(port)
  put('PORT', port)
  put('VITE_PORT', port)
  put('VUE_APP_PORT', port)
  put('REACT_APP_PORT', port)
  put('VITE_PREVIEW_PORT', previewPort)
  put('VUE_APP_PREVIEW_PORT', previewPort)
  put('VITE_DEV_ORIGIN', values.DEV_ORIGIN || (port ? `http://localhost:${port}` : ''))
  put('VUE_APP_DEV_ORIGIN', values.VITE_DEV_ORIGIN)
  // Playground remote-component source, exposed to every client bundler.
  const remoteSource = resolveRemoteSource(values, selected)
  // Only the active channel's public root may enter the bundle. Shipping all four
  // bases is what leaked a github/unpkg/sftp host into the wrong channel's artefacts
  // whenever a bundler inlined the whole `process.env` object; `local` keeps the full
  // table because the dev playground is meant to switch channels at runtime.
  const keep = name => selected === 'local' || selected === name
  const remoteBases = JSON.stringify({
    local: values.HEL_LOCAL_SOURCE_HOST || 'http://localhost:20140',
    sftp: keep('sftp') ? values.SFTP_PUBLIC_URL || '' : '',
    github: keep('github') && !values.HEL_PORTABLE_ENTRIES ? values.GITHUB_PUBLIC_URL || '' : '',
    unpkg: keep('unpkg') ? values.UNPKG_PUBLIC_URL || '' : '',
    ...(values.HEL_PORTABLE_ENTRIES ? { portableEntries: JSON.parse(values.HEL_PORTABLE_ENTRIES) } : {}),
  })
  for (const prefix of ['HEL', 'VUE_APP', 'VITE', 'REACT_APP']) {
    put(`${prefix}_REMOTE_SOURCE`, remoteSource)
    put(`${prefix}_REMOTE_BASES`, remoteBases)
  }
  validateRemoteEntries(values)
  if (localBuild && values.VITE_DEV_ORIGIN) put('HEL_APP_HOME_PAGE', values.VITE_DEV_ORIGIN)
  if (runtimeMode === 'production' && !localBuild) {
    let defaultHomePage = values.HEL_APP_HOME_PAGE
    // A native build/publish:stage has no deployment orchestrator to supply the
    // output directory. Keep the package/version prefix when dropping the origin.
    if (!defaultHomePage && resolveRelativePath(values, selected) === '1' && selected === 'unpkg') {
      const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'))
      if (pkg.unpkg && pkg.version) {
        const url = packageUrl(packageRef(`${pkg.name}@${pkg.version}`), { base: values.UNPKG_PUBLIC_URL })
        url.pathname += '/' + path.posix.dirname(pkg.unpkg.replace(/^\.\//, ''))
        defaultHomePage = url.href
      }
    }
    const homePage = resolveBuildHomePage(values, defaultHomePage)
    if (homePage) values.HEL_APP_HOME_PAGE = homePage
  }
  if (deployTarget) put('VUE_APP_PUBLISH_MODE', deployTarget)
  values.HEL_ENV_PACKAGE = path.resolve(cwd)
  const computed = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
    !key.startsWith('HEL_ENV_') && inherited[key] !== value && !(key === 'HEL_APP_HOME_PAGE' && inherited[key])))
  values.HEL_ENV_DERIVED_KEYS = Object.keys(computed).join(',')
  values.HEL_ENV_GENERATED = JSON.stringify(computed)
  return values
}

function inferMode(env = process.env, argv = process.argv) {
  const modeIndex = argv.indexOf('--mode')
  const inline = argv.find(arg => arg.startsWith('--mode='))
  if (modeIndex >= 0 && argv[modeIndex + 1]) return argv[modeIndex + 1]
  if (inline) return inline.slice(7)
  if (env.HEL_ENV_MODE) return env.HEL_ENV_MODE
  if (env.NODE_ENV) return env.NODE_ENV
  return /^(?:build|preview|prepublish)/.test(env.npm_lifecycle_event || '') ? 'production' : 'development'
}

function applyPackageEnv({ cwd = process.cwd(), mode = inferMode() } = {}) {
  const values = loadPackageEnv({ cwd, mode })
  for (const [key, value] of Object.entries(JSON.parse(process.env.HEL_ENV_GENERATED || '{}'))) {
    if (process.env[key] === value && !Object.hasOwn(values, key)) delete process.env[key]
  }
  const preview = /^(?:preview|serve:dist)/.test(process.env.npm_lifecycle_event || '')
  if (preview && !process.env.PORT && values.PREVIEW_PORT) values.PORT = values.PREVIEW_PORT
  Object.assign(process.env, values)
  return values
}

module.exports = {
  RELATIVE_PATH_KEYS,
  RELATIVE_PATH_KEYS, REMOTE_SOURCES, REMOTE_SOURCE_KEYS, resolveRemoteSource,
  resolveRelativePath, applyPackageEnv, inferMode, PUBLIC_ENV_KEYS, WORKSPACE_ENV_KEYS, readEnvFile, readPackageFiles, remoteEntries, resolveTarget, resolveBuildHomePage, loadPackageEnv }
