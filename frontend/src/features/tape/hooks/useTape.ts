import { TAPE_STORAGE_KEY } from '@/consts/storage'
import { usePersistedState } from '@/hooks/usePersistedState'

import { EMPTY_TAPE, tapeSchema, type TapeLine } from '../utils/tapeSchema'

export function useTape() {
  const [stored, setStored] = usePersistedState(TAPE_STORAGE_KEY, tapeSchema, EMPTY_TAPE)

  function print(line: TapeLine) {
    setStored((current) => ({ ...current, lines: [...current.lines, line] }))
  }

  function clear() {
    setStored(EMPTY_TAPE)
  }

  return { lines: stored.lines, print, clear }
}
