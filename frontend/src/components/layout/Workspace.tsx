import { Calculator, useCalculator } from '@/features/calculator'
import { Tape, useResultBrowsing, useTape } from '@/features/tape'

export function Workspace() {
  const tape = useTape()
  const calculator = useCalculator({ onOutcome: tape.print })
  const selected = useResultBrowsing(tape.lines, calculator)

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-3.5 md:flex-row md:items-start md:justify-center md:gap-[72px]">
      <div className="min-h-0 min-w-0 flex-1 md:max-w-[400px]">
        <Tape
          lines={tape.lines}
          selected={selected}
          onReuse={(value) => {
            calculator.press({ type: 'reuse', value })
          }}
          onClear={tape.clear}
        />
      </div>
      <div className="min-w-0 md:max-w-[400px] md:flex-1">
        <Calculator calculator={calculator} />
      </div>
    </main>
  )
}
