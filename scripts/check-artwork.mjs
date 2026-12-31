// Check the Git index, including forced additions. Never read private working files.
import { execFileSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 })
const index = git('ls-files', '--stage', '-z').toString('utf8').split('\0').filter(Boolean)
const privatePath = /^(?:assets\/(?:characters|reference|source|sprites|tray-icon\.png)|output)(?:\/|$)/i
const fileType = /\.(?:png|apng|webp|jpe?g|gif|bmp|ico|svgz?|avif|heic|tiff?|psd|kra|aseprite|zip|7z|rar|tar|gz|tgz|webm|mp4|mov)$/i
const signatures = ['89504e470d0a1a0a', 'ffd8ff', '47494638', '00000100', '38425053', '504b0304', '377abcaf271c']

function blocked(entry) {
  const tab = entry.indexOf('\t')
  const [mode, oid, stage] = entry.slice(0, tab).split(' ')
  const path = entry.slice(tab + 1)
  if (tab < 0 || stage !== '0' || privatePath.test(path) || fileType.test(path)) return true
  if (mode === '160000') return false
  const blob = git('cat-file', 'blob', oid)
  const header = blob.subarray(0, 12).toString('hex')
  return signatures.some(prefix => header.startsWith(prefix)) ||
    (header.startsWith('52494646') && header.endsWith('57454250'))
}

if (index.some(blocked)) {
  console.error('Commit blocked. Check staged paths for private artwork, images, archives or unresolved entries.')
  process.exitCode = 1
} else {
  console.log('Artwork check passed.')
}
