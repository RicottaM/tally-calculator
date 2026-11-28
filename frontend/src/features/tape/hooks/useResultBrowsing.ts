import { useEffect, useEffectEvent, useState } from 'react'

import type { CalculatorController } from '@/features/calculator'

import { isPrinted, type TapeLine } from '../utils/tapeSchema'

interface Browsing {
  index: number
  draft: string
  state: CalculatorController['state']
}

const STEPS = new Map([
  ['ArrowUp', 'older'],
  ['ArrowDown', 'newer'],
] as const)

export function useResultBrowsing(lines: TapeLine[], calculator: CalculatorController) {
  const [browsing, setBrowsing] = useState<Browsing | null>(null)
  const current = browsing?.state === calculator.state ? browsing : null

  function show(index: number, draft: string) {
    const line = lines[index]
    if (line && isPrinted(line)) {
      const state = calculator.press({ type: 'reuse', value: line.result })
      setBrowsing({ index, draft, state })
    }
  }

  function step(direction: 'older' | 'newer') {
    const printed = lines.flatMap((line, index) => (isPrinted(line) ? [index] : []))
    if (!current) {
      const newest = printed.at(-1)
      if (direction === 'older' && newest !== undefined) {
        show(newest, calculator.state.value)
      }
      return
    }
    const position = printed.indexOf(current.index)
    const target = printed[direction === 'older' ? position - 1 : position + 1]
    if (target !== undefined) {
      show(target, current.draft)
    } else if (direction === 'newer') {
      calculator.press({ type: 'reuse', value: current.draft })
      setBrowsing(null)
    }
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const direction = STEPS.get(event.key as 'ArrowUp')
    if (direction && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      step(direction)
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return current?.index
}
