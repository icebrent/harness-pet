import type { CharacterId } from './characters.js'
import type { DisplayMode } from './display-mode.js'

export type PetState = 'idle' | 'thinking' | 'answer' | 'error'

export interface HarnessAnswer {
  sessionId: string
  finalResponse: string
}

export type RequestResult = { finalResponse: string } | { error: import('./request-error.js').RequestFailure }

export interface HarnessStatus {
  state: PetState
  sessionId: string
  characterId: CharacterId
  sessionBootstrapped: boolean
}

export interface DragStart {
  windowX: number
  windowY: number
}

export interface HarnessPetApi {
  getFrames(): Promise<Record<string, string>>
  getDisplayMode(): Promise<DisplayMode>
  ask(prompt: string): Promise<RequestResult>
  newConversation(): Promise<HarnessStatus>
  selectCharacter(characterId: string): Promise<HarnessStatus>
  setMousePassthrough(passthrough: boolean): void
  setMotionPaused(paused: boolean): void
  getWindowPosition(): Promise<DragStart>
  moveWindow(x: number, y: number): void
  quit(): void
  onShowComposer(listener: () => void): () => void
  onMovement(listener: (moving: boolean) => void): () => void
  onCharacterChanged(listener: (status: HarnessStatus) => void): () => void
  onNewConversation(listener: (status: HarnessStatus) => void): () => void
}
