import type { ReactNode } from 'react'

interface ListRowProps {
  name?: string
  onPress?: () => void
  children: ReactNode
}

const LAYOUT =
  'flex min-h-[inherit] w-full flex-wrap content-center items-baseline gap-x-2.5 px-[18px] py-[9px] text-left md:px-5 md:py-2.5'

export function ListRow({ name, onPress, children }: ListRowProps) {
  if (!onPress) {
    return <div className={LAYOUT}>{children}</div>
  }
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onPress}
      className={`${LAYOUT} cursor-pointer bg-transparent hover:bg-paper-hover focus-visible:-outline-offset-3`}
    >
      {children}
    </button>
  )
}
