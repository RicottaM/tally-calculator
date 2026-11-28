import { useEffect, useEffectEvent, type RefObject } from 'react'

import type { CalculatorAction } from '../types/calculator'
import { actionForKey } from '../utils/keyboardMap'

export function useKeyboardInput(
  press: (action: CalculatorAction) => void,
  keypad: RefObject<HTMLElement | null>,
) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const action = actionForKey(event)
    if (!action || event.defaultPrevented || activatesAnotherControl(event, keypad.current)) {
      return
    }
    event.preventDefault()
    press(action)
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
