import { useEffect, useEffectEvent, type RefObject } from 'react'

import type { BrowseDirection, CalculatorAction } from '../types/calculator'
import { actionForKey, directionForKey } from '../utils/keyboardMap'

interface KeyboardHandlers {
  onAction: (action: CalculatorAction) => void
  onBrowse: (direction: BrowseDirection) => void
}

export function useKeyboardInput(
  { onAction, onBrowse }: KeyboardHandlers,
  keypad: RefObject<HTMLElement | null>,
) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const action = actionForKey(event)
    const direction = directionForKey(event)
    if (event.defaultPrevented || activatesAnotherControl(event, keypad.current)) {
      return
    }
    if (action) {
      event.preventDefault()
      onAction(action)
    } else if (direction) {
      event.preventDefault()
      onBrowse(direction)
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])
}

function activatesAnotherControl(event: KeyboardEvent, keypad: HTMLElement | null) {
  return (
    event.key === 'Enter' &&
    event.target instanceof HTMLButtonElement &&
    !keypad?.contains(event.target)
  )
}
