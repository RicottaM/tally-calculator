import { useState } from 'react'

import { isPrinted, type TapeLine } from '../utils/tapeSchema'

interface ResultBrowsing {
  lines: TapeLine[]
  browsing: boolean
  onShow: (value: string) => void
  onRestore: () => void
}

export function useResultBrowsing({ lines, browsing, onShow, onRestore }: ResultBrowsing) {
  const [shown, setShown] = useState<number>()
  const selected = browsing ? shown : undefined

  function step(direction: 'older' | 'newer') {
    const printed = lines.flatMap((line, position) => (isPrinted(line) ? [position] : []))
    const current = selected === undefined ? printed.length : printed.indexOf(selected)
    const target = printed[direction === 'older' ? current - 1 : current + 1]
    const line = target === undefined ? undefined : lines[target]
    if (line && isPrinted(line)) {
      setShown(target)
      onShow(line.result)
    } else if (direction === 'newer' && selected !== undefined) {
      onRestore()
    }
  }

  return { selected, step }
}
