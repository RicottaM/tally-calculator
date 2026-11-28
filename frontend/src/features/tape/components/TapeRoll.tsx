import { useEffect, useRef } from 'react'

import { isPrinted, type TapeLine } from '../utils/tapeSchema'
import { TapeRow } from './TapeRow'

interface TapeRollProps {
  lines: TapeLine[]
  selected: number | undefined
  className: string
  onReuse: (value: string) => void
}

export function TapeRoll({ lines, selected, className, onReuse }: TapeRollProps) {
  const paper = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const active = selected ?? lines.findLastIndex(isPrinted)
  const length = lines.length

  useEffect(() => {
    if (paper.current) {
      paper.current.scrollTop = paper.current.scrollHeight
    }
  }, [length])

  useEffect(() => {
    if (selected !== undefined) {
      list.current?.children.item(selected)?.scrollIntoView({ block: 'nearest' })
    }
  }, [selected])

  return (
    <div
      className={`flex min-h-0 flex-col justify-end overflow-hidden px-3 drop-shadow-tape ${className}`}
    >
      <div aria-hidden="true" className="torn-edge shrink-0" />
      <div
        ref={paper}
        className="scrollbar-thin min-h-0 overflow-y-auto bg-paper pt-1 pb-3 font-mono text-[15px] text-paper-text"
      >
        <ol ref={list} className="flex min-h-16 flex-col justify-end">
          {lines.map((line, position) => (
            <TapeRow
              key={position}
              line={line}
              position={position}
              active={position === active}
              onReuse={onReuse}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}
