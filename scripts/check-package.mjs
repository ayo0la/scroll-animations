// Publish smoke test: packs the package, installs the tarball into a throwaway
// project alongside gsap, then loads it the way a consumer would.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const NAME = '@ayo0la/scroll-animations'
const FUNCTIONS = ['charStagger', 'wordStagger', 'lineStagger', 'scrollFade', 'staggerCards']

const tmp = mkdtempSync(join(tmpdir(), 'scroll-animations-check-'))
let failed = false

function fail(message) {
  failed = true
  console.error(`FAIL: ${message}`)
}

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function leaves(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (value && typeof value === 'object') Object.values(value).forEach(v => leaves(v, out))
  return out
}

try {
  const packDir = join(tmp, 'pack')
  const projectDir = join(tmp, 'project')
  mkdirSync(packDir)
  mkdirSync(projectDir)

  // 1. npm pack
  const packOut = run(npm, ['pack', '--pack-destination', packDir, '--json'], root)
  const tarball = join(packDir, JSON.parse(packOut)[0].filename)
  console.log(`packed ${tarball}`)

  // 2. throwaway project with the tarball and gsap (same version as our dev copy)
  const gsapVersion = JSON.parse(readFileSync(join(root, 'node_modules/gsap/package.json'), 'utf8')).version
  writeFileSync(join(projectDir, 'package.json'), JSON.stringify({ name: 'check-project', version: '1.0.0', private: true }))
  run(npm, ['install', '--no-audit', '--no-fund', '--loglevel=error', tarball, `gsap@${gsapVersion}`], projectDir)

  // 3. every file named in the packed package.json exists
  const installed = join(projectDir, 'node_modules', ...NAME.split('/'))
  const pkg = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  const paths = [pkg.main, pkg.module, pkg.types, ...leaves(pkg.exports)].filter(Boolean)
  for (const p of new Set(paths)) {
    if (!existsSync(join(installed, p))) fail(`package.json names "${p}" but it is not in the installed package`)
    else console.log(`ok  file exists: ${p}`)
  }

  // 4. load it in plain Node (no window), CJS and ESM
  const verify = `
    const names = ${JSON.stringify(FUNCTIONS)}
    const check = (m, how) => {
      if (typeof window !== 'undefined') throw new Error('window is defined, not a plain Node check')
      for (const n of names) if (typeof m[n] !== 'function') throw new Error(how + ': ' + n + ' is not a function')
      console.log(how + ' ok')
    }
  `
  for (const [how, file, source] of [
    ['require', 'check.cjs', `${verify}\ncheck(require('${NAME}'), 'require')`],
    ['import', 'check.mjs', `${verify}\ncheck(await import('${NAME}'), 'import')`],
  ]) {
    writeFileSync(join(projectDir, file), source)
    try {
      console.log(`ok  ${run(process.execPath, [file], projectDir).trim()}`)
    } catch (err) {
      fail(`${how} of ${NAME} failed:\n${err.stderr || err.message}`)
    }
  }
} catch (err) {
  fail(`${err.stderr || err.message}`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}

if (failed) {
  console.error('\nPackage check FAILED')
  process.exit(1)
}
console.log('\nPackage check passed')
