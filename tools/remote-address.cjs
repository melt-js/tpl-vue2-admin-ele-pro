// Shared by browser loading and Node env generation; no project-specific defaults.
const HEL_BASES = Object.freeze({ unpkg: 'https://unpkg.com' })

function packageRef(ref) {
  const match = /^(?:(@[a-z\d._-]+)\/)?([a-z\d][a-z\d._-]*)(?:@([a-z\d][a-z\d.+_-]*))?$/i.exec(ref)
  if (!match) throw new Error('无效的远程包名称或版本：' + ref)
  const [, scope, name, version] = match
  return { scope: scope || '', name, packageName: (scope ? scope + '/' : '') + name, version: version || '' }
}

/** Returns the package directory; callers select the output directory and entry. */
function packageUrl(parsed, { type = 'unpkg', base, projectName, versioned = true } = {}) {
  const root = base || HEL_BASES[type]
    || (type === 'github' && parsed.scope ? 'https://' + parsed.scope.slice(1) + '.github.io' : '')
  if (!root) throw new Error(type === 'github' ? 'github 无 scope 的包引用需要 base（无法推导组织）' : 'custom 加载需要 base')
  let url
  try { url = new URL(root) } catch { throw new Error('需要绝对 HTTP(S) 地址：' + root) }
  if (!/^https?:$/.test(url.protocol)) throw new Error('不支持的地址协议：' + root)
  if (url.search || url.hash) throw new Error('base 不能包含查询参数或 hash：' + root)
  const name = projectName || (type === 'github' ? parsed.name : parsed.packageName)
  // An explicit deployment project directory takes precedence over npm namespaces.
  if (!projectName && type !== 'github' && parsed.scope) {
    url.pathname = url.pathname.replace(/\/@[a-z\d._-]+\/*$/i, '')
  }
  const version = versioned && parsed.version && parsed.version.toLowerCase() !== 'latest' ? '@' + parsed.version : ''
  url.pathname = url.pathname.replace(/\/+$/, '') + '/' + name + version
  return url
}

module.exports = { HEL_BASES, packageRef, packageUrl }
