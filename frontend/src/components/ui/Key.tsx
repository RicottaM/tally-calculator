import type { ReactNode } from 'react'

export type KeySurface = 'digit' | 'function' | 'operator' | 'equals'

interface KeyProps {
  name?: string
  surface: KeySurface
  size: string
  onPress: () => void
  children: ReactNode
}

const surfaces: Record<KeySurface, string> = {
  digit: 'border border-key-digit-border bg-key-digit-bg text-text',
  function: 'border border-border bg-key-fn-bg text-text',
  operator: 'bg-key-op-bg text-key-op-text',
  equals: 'col-span-3 bg-accent text-accent-text',
}

export function Key({ name, surface, size, onPress, children }: KeyProps) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onPress}
      className={`flex h-[clamp(44px,8.5dvh,56px)] cursor-pointer items-center justify-center rounded-[14px] font-mono font-medium transition-transform duration-80 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 md:h-[60px] ${surfaces[surface]} ${size}`}
    >
      {children}
    </button>
  )
}
