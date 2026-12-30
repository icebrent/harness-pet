import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, isAbsolute } from 'node:path'
import { characterDefinitions, type CharacterId } from '../shared/characters.js'
import { KANBAN_CHARACTER_ID, type DisplayMode } from '../shared/display-mode.js'
import { SPRITE_NAMES, KANBAN_EXPRESSION_NAMES } from '../shared/frames.js'
import { sampleFrame } from './sample-frame.js'

type Decode = (bytes: Buffer, width: number, height: number) => boolean
const pngHeader = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

function animated(bytes: Buffer) {
  for (let i = 8; i + 12 <= bytes.length; i += 12 + bytes.readUInt32BE(i)) {
    if (bytes.toString('latin1', i + 4, i + 8) === 'acTL') return true
  }
  return false
}

function directory(path: string) {
  const stat = lstatSync(path)
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Invalid directory')
  return path
}

function read(path: string, limit: number) {
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > limit) throw Error('Invalid file')
  return readFileSync(path)
}

export function readPack(folder: string, id: CharacterId, decode: Decode) {
  const dir = directory(join(directory(folder), 'sprites'))
  const raw = read(join(dir, 'manifest.json'), 64 * 1024)
  const manifest = JSON.parse(raw.toString('utf8'))
  const mode = id === KANBAN_CHARACTER_ID ? 'kanban' : 'chibi'
  const names = mode === 'kanban' ? KANBAN_EXPRESSION_NAMES : SPRITE_NAMES
  // The original generator did not version manifests or label Chibi mode.
  if (manifest.characterId !== id || (manifest.version !== undefined && manifest.version !== 1)
    || (manifest.displayMode === undefined ? 'chibi' : manifest.displayMode) !== mode
    || Object.keys(manifest.states).length !== names.length) throw Error('Invalid pack')
  const { width, height } = manifest.canvas
  const { x, y } = manifest.anchor
  if (![width, height, x, y].every(Number.isInteger) || width < 1 || height < 1
    || width > 2048 || height > 2048 || width * height * names.length > 10_000_000
    || x < 0 || x >= width || y < 0 || y >= height) throw Error('Invalid geometry')

  const files = new Map<string, Buffer>()
  let total = 0
  for (const name of names) {
    const file = name + '.png'
    if (manifest.states[name]?.file !== file) throw Error('Invalid frame name')
    const bytes = read(join(dir, file), 4 * 1024 * 1024)
    total += bytes.length
    if (total > 12 * 1024 * 1024 || !bytes.subarray(0, 16).equals(pngHeader)
      || bytes.readUInt32BE(16) !== width || bytes.readUInt32BE(20) !== height
      || animated(bytes) || !decode(bytes, width, height)) throw Error('Invalid PNG')
    files.set(file, bytes)
  }
  if (readdirSync(dir).filter(file => file !== '.gitkeep').length !== files.size + 1) throw Error('Unexpected files')
  // Never copy source paths, extension fields or instructions from imported metadata.
  const clean = {
    version: 1, characterId: id, displayMode: mode, canvas: { width, height }, anchor: { x, y },
    states: Object.fromEntries(names.map(name => [name, { file: name + '.png' }])),
  }
  return { files, raw: Buffer.from(JSON.stringify(clean, null, 2)) }
}

export function installPack(folder: string, root: string, id: CharacterId, decode: Decode) {
  const { files, raw } = readPack(folder, id, decode)
  mkdirSync(root, { recursive: true })
  const stage = mkdtempSync(join(directory(root), '.import-'))
  const dir = join(stage, 'sprites')
  mkdirSync(dir)
  writeFileSync(join(dir, 'manifest.json'), raw)
  for (const [file, bytes] of files) writeFileSync(join(dir, file), bytes)
  readPack(stage, id, decode)
  const target = join(root, id)
  const backup = stage + '-previous'
  const replace = existsSync(target)
  if (replace) renameSync(directory(target), backup)
  try {
    renameSync(stage, target)
  } catch (error) {
    if (replace) renameSync(backup, target)
    throw error
  }
}

export function loadFrames(mode: DisplayMode, roots: string[], decode: Decode) {
  const frames: Record<string, string> = {}
  for (const { id } of characterDefinitions) {
    if ((mode === 'kanban') !== (id === KANBAN_CHARACTER_ID)) continue
    let pack: ReturnType<typeof readPack> | undefined
    for (const root of roots) {
      if (!isAbsolute(root) || !existsSync(join(root, id))) continue
      try {
        pack = readPack(join(directory(root), id), id, decode)
        break
      } catch {
        console.warn('Ignoring invalid character pack:', id)
      }
    }
    for (const name of mode === 'kanban' ? KANBAN_EXPRESSION_NAMES : SPRITE_NAMES) {
      const bytes = pack?.files.get(name + '.png')
      frames[id + '/' + name] = bytes ? 'data:image/png;base64,' + bytes.toString('base64') : sampleFrame(id, name)
    }
  }
  return frames
}
