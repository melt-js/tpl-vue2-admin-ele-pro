// Package-local bootstrap; no repository root or sibling directory is read.
const { applyPackageEnv } = require('./tools/package-env.cjs')
module.exports = applyPackageEnv({ cwd: __dirname })
