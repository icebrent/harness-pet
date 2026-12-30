export const SPRITE_NAMES = [
  'idle', 'happy', 'greet',
  'think', 'walk-1', 'walk-2',
  'back-1', 'back-2', 'sleep',
] as const

export type SpriteName = typeof SPRITE_NAMES[number]

export const KANBAN_EXPRESSION_NAMES = [
  'idle', 'happy', 'think', 'talk', 'error', 'rest',
] as const

export type KanbanExpressionName = typeof KANBAN_EXPRESSION_NAMES[number]
