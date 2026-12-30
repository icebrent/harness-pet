import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Preserve the original sibling workspace on existing installations.
const previousWorkspace = fileURLToPath(new URL('../../../harness-pet-workspace', import.meta.url))
export const HARNESS_WORKSPACE_PATH = existsSync(previousWorkspace)
  ? previousWorkspace
  : join(homedir(), '.harness-pet', 'workspace')
export const HARNESS_PROFILE_PATCH_PATH = fileURLToPath(
  new URL('../../config/harness-pet.cordis.yml', import.meta.url),
)
