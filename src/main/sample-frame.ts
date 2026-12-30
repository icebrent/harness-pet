import type { CharacterId } from '../shared/characters.js'
import { KANBAN_CHARACTER_ID } from '../shared/display-mode.js'

const accents = {
  'deepseek-blue': '#2574bc', 'claude-orange': '#bb5424',
  'gpt-white': '#766eb4', 'qwen-purple': '#8744a6',
}

// Original geometric companion. Only internal state names and palette values enter SVG.
export function sampleFrame(id: CharacterId, name: string) {
  const tall = id === KANBAN_CHARACTER_ID
  const color = accents[id]
  const closed = ['rest', 'sleep', 'happy'].includes(name)
  const back = name.startsWith('back')
  const step = name.endsWith('1') ? 9 : name.endsWith('2') ? -9 : 0
  const face = closed ? 'M74 93h14m24 0h14' : 'M81 87v9m38-9v9'
  const mouth = name === 'error' ? 'M91 115q9-12 18 0' : 'M91 108q9 10 18 0'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tall ? 210 : 320}" height="200" viewBox="${tall ? -5 : -60} 0 ${tall ? 210 : 320} 200">
    <g stroke="${color}" stroke-width="7" stroke-linecap="round" fill="#fafcff">
      <path d="M${74 + step} 166v13m${52 - 2 * step} -13v13" stroke-width="19"/>
      <rect x="34" y="${tall ? 34 : 54}" width="132" height="${tall ? 134 : 114}" rx="49"/>
      <path d="M100 ${tall ? 34 : 54}l12 -19"/><circle cx="112" cy="${tall ? 15 : 35}" r="9" fill="#ffca63"/>
      ${back ? '' : `<path d="${face}"/>${name === 'talk' ? '<circle cx="100" cy="114" r="7"/>' : '<path d="' + mouth + '"/>'}`}
      <path d="M34 120l-14 14M166 120l15 ${name === 'greet' ? -26 : 14}"/>
      <text x="141" y="45" stroke="none" fill="${color}" font-size="30">${({ think: '?', sleep: 'zz', rest: 'z', happy: '♡', error: '!' } as Record<string,string>)[name] ?? ''}</text>
    </g></svg>`
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
}
