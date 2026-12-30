// Exercise the published SDK and runtime without sending a turn or reading the user's profile.
import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { delimiter, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const temp = await realpath(tmpdir())
const home = await mkdtemp(join(temp, 'harness-pet-sdk-'))
try {
  // This command runs in its own process. Sanitize before loading the SDK.
  const keep = new Set(['SYSTEMROOT', 'WINDIR', 'COMSPEC', 'PATHEXT', 'OS', 'PROCESSOR_ARCHITECTURE'])
  for (const key of Object.keys(process.env)) {
    if (!keep.has(key.toUpperCase())) delete process.env[key]
  }
  for (const key of ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'TMP', 'TEMP', 'TMPDIR']) {
    process.env[key] = home
  }
  process.env.PATH = [dirname(process.execPath), ...(process.platform === 'win32'
    ? [join(process.env.SystemRoot, 'System32')] : ['/usr/bin', '/bin'])].join(delimiter)
  const require = createRequire(import.meta.url)
  const project = require('../package.json')
  const version = project.dependencies['@deepseek-ai/dsh-sdk-client']
  assert.equal(process.versions.node, project.devEngines.runtime.version, 'Run via pnpm verify:sdk')
  const sdk = require.resolve('@deepseek-ai/dsh-sdk-client/package.json')
  const runtime = createRequire(sdk).resolve('@deepseek-ai/dsh/package.json')
  const modules = await realpath(join(root, 'node_modules'))
  for (const manifest of [sdk, runtime]) {
    const path = relative(modules, await realpath(manifest))
    assert(!isAbsolute(path) && !path.startsWith('..' + sep), 'External dependency link detected')
    assert.equal(require(manifest).version, version)
  }
  const { DeepSeekHarness } = await import('@deepseek-ai/dsh-sdk-client')
  const harness = new DeepSeekHarness({
    profile: 'sdk',
    patches: [join(root, 'config', 'harness-pet.cordis.yml')],
    cwd: home,
    processCwd: home,
    initializeTimeoutMs: 60_000,
  })
  try {
    await harness.start()
  } finally {
    await harness.close()
  }
  console.log(`Node ${process.version}, SDK and runtime ${version}: initialized and closed without a model turn.`)
} finally {
  assert.equal(dirname(home), temp)
  await rm(home, { recursive: true, force: true, maxRetries: 3 })
}
