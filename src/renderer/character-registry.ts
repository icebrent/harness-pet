import {
  characterDefinitions,
  DEFAULT_CHARACTER_ID,
  getCharacterDefinition,
  type CharacterId,
} from '../shared/characters.js'
import { KANBAN_CHARACTER_ID } from '../shared/display-mode.js'
import type { PetState } from '../shared/contracts.js'
import { SPRITE_NAMES, KANBAN_EXPRESSION_NAMES, type SpriteName, type KanbanExpressionName } from '../shared/frames.js'
export * from '../shared/frames.js'
export type ChibiCharacterId = Exclude<CharacterId, typeof KANBAN_CHARACTER_ID>

export const KANBAN_STATE_EXPRESSIONS: Readonly<Record<PetState, KanbanExpressionName>> = {
  idle: 'idle',
  thinking: 'think',
  answer: 'talk',
  error: 'error',
}

export interface CharacterDefinition {
  id: ChibiCharacterId
  displayName: string
  persona: string
  sprites: Record<SpriteName, string>
}

export interface KanbanCharacterDefinition {
  id: typeof KANBAN_CHARACTER_ID
  displayName: string
  persona: string
  expressions: Record<KanbanExpressionName, string>
}

export { DEFAULT_CHARACTER_ID }

const chibiDefinitions = characterDefinitions.filter(
  (character): character is typeof character & { id: ChibiCharacterId } => character.id !== KANBAN_CHARACTER_ID,
)

export const characterRegistry: readonly CharacterDefinition[] = chibiDefinitions.map(character => ({
  ...character,
  sprites: Object.fromEntries(SPRITE_NAMES.map(name => [name, character.id + '/' + name])) as Record<SpriteName, string>,
}))

const kanbanMetadata = characterDefinitions.find(character => character.id === KANBAN_CHARACTER_ID)!

export const kanbanCharacter: KanbanCharacterDefinition = {
  ...kanbanMetadata,
  expressions: Object.fromEntries(KANBAN_EXPRESSION_NAMES.map(name => [name, KANBAN_CHARACTER_ID + '/' + name])) as Record<KanbanExpressionName, string>,
}

export function getCharacter(characterId: string): CharacterDefinition {
  const resolved = getCharacterDefinition(characterId).id
  const safeId = resolved === KANBAN_CHARACTER_ID ? DEFAULT_CHARACTER_ID : resolved
  return characterRegistry.find(character => character.id === safeId)!
}
