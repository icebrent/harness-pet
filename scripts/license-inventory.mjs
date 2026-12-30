// Run from the repository root after a clean, frozen pnpm install.
// pnpm licenses list without --prod cannot currently read node@runtime.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const prod = JSON.parse(readFileSync(0, 'utf8'))
if (prod.error) throw Error(prod.error.code)
const production = new Set(Object.values(prod).flat().flatMap(pkg =>
  pkg.versions.map(version => pkg.name + '@' + version)))
const entries = new Map()
const dirs = root => readdirSync(root, { withFileTypes: true })
  .filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name)
for (const folder of dirs('node_modules/.pnpm')) {
  if (folder === 'node_modules') continue
  const root = join('node_modules/.pnpm', folder, 'node_modules')
  for (const scope of dirs(root)) {
    const parent = join(root, scope)
    const packages = scope.startsWith('@') ? dirs(parent).map(name => join(parent, name)) : [parent]
    for (const path of packages) {
      const pkg = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'))
      const key = pkg.name + '@' + pkg.version
      const files = readdirSync(path, { withFileTypes: true })
        .filter(f => f.isFile() && /^(license|licence|copying|notice|copyright)/i.test(f.name))
        .map(f => f.name).sort().join(' | ')
      const row = [pkg.name, pkg.version, pkg.license || 'UNKNOWN',
        production.has(key) ? 'production' : 'other', files || 'review']
      if (entries.has(key) && JSON.stringify(entries.get(key)) !== JSON.stringify(row)) {
        throw Error('Conflicting license metadata for ' + key)
      }
      entries.set(key, row)
    }
  }
}
for (const key of production) if (!entries.has(key)) throw Error('Missing production package ' + key)
if (!production.has('@deepseek-ai/dsh-sdk-client@' + JSON.parse(readFileSync('package.json', 'utf8')).dependencies['@deepseek-ai/dsh-sdk-client'])) throw Error('SDK missing from inventory')
const rows = [['name', 'version', 'declaredLicense', 'dependencyTree', 'topLevelNoticeFiles'],
  ...Array.from(entries.keys()).sort().map(key => entries.get(key))]
const csv = rows.map(row => row.map(field => '"' + field.replaceAll('"', '""') + '"').join(',')).join('\n') + '\n'
writeFileSync('third-party-packages.csv', csv)
console.log(entries.size, 'installed versions,', production.size, 'in production tree')
