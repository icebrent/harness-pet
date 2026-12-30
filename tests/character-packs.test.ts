import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync, linkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { installPack, loadFrames, readPack } from '../src/main/character-packs.js'
import { SPRITE_NAMES } from '../src/shared/frames.js'

const id = 'deepseek-blue'
const decode = () => true
let root: string
let folder: string
let dir: string
let manifest: ReturnType<typeof fixture>
function fixture() {
  return {
    version: 1, characterId: id, displayMode: 'chibi',
    canvas: { width: 8, height: 8 }, anchor: { x: 4, y: 7 },
    states: Object.fromEntries(SPRITE_NAMES.map(name => [name, { file: name + '.png' }])),
  }
}
function save() {
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'pet-pack-'))
  folder = join(root, id)
  dir = join(folder, 'sprites')
  mkdirSync(dir, { recursive: true })
  manifest = fixture()
  save()
  const png = await sharp({ create: { width: 8, height: 8, channels: 4, background: 'red' } }).png().toBuffer()
  for (const name of SPRITE_NAMES) writeFileSync(join(dir, name + '.png'), png)
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('installs only verified frames, preserves the previous pack and rejects a broken update', () => {
  const target = join(root, 'installed')
  writeFileSync(join(folder, 'secret.txt'), 'ignored')
  Object.assign(manifest, { persona: 'ignored', source: 'ignored' })
  save()
  installPack(folder, target, id, decode)
  expect(readFileSync(join(target, id, 'sprites', 'manifest.json'), 'utf8')).not.toContain('ignored')
  installPack(folder, target, id, decode)
  expect(readdirSync(target).some(name => name.endsWith('-previous'))).toBe(true)
  expect(readdirSync(join(target, id))).toEqual(['sprites'])
  const original = readFileSync(join(dir, 'idle.png'))
  writeFileSync(join(dir, 'idle.png'), 'invalid')
  expect(() => installPack(folder, target, id, decode)).toThrow()
  const frames = loadFrames('chibi', [root, target], decode)
  expect(frames[id + '/idle']).toBe('data:image/png;base64,' + original.toString('base64'))
  expect(Object.values(frames).filter(url => url.includes('image/png'))).toHaveLength(9)
})

it.each([
  () => { manifest.characterId = 'unknown' },
  () => { manifest.version = 2 },
  () => { manifest.displayMode = 'kanban' },
  () => { manifest.anchor.x = 8 },
  () => { manifest.canvas.width = 9 },
  () => { manifest.canvas = { width: 2048, height: 2048 } },
  () => { delete manifest.states.idle },
  () => { manifest.states.idle!.file = '../idle.png' },
  () => { manifest.states.idle!.file = 'https://example.org/idle.png' },
  () => { writeFileSync(join(dir, 'script.js'), '') },
  () => { linkSync(join(dir, 'idle.png'), join(root, 'alias.png')) },
])('rejects an invalid pack as a unit %#', mutate => {
  mutate()
  save()
  expect(() => readPack(folder, id, decode)).toThrow()
})

it('rejects failed image decoding and falls back for both modes without assets', () => {
  expect(() => readPack(folder, id, () => false)).toThrow()
  for (const mode of ['chibi', 'kanban'] as const) {
    const urls = Object.values(loadFrames(mode, [], decode))
    expect(urls).toHaveLength(mode === 'chibi' ? 27 : 6)
    expect(urls.every(url => url.startsWith('data:image/svg+xml;base64,'))).toBe(true)
  }
})
