import type { ReactNode } from 'react'

export type KeySurface = 'digit' | 'function' | 'operator' | 'equals'
export type KeySize = 'function' | 'percent' | 'sign' | 'digit' | 'operator' | 'equals'

interface KeyProps {
  name?: string
  surface: KeySurface
  size: KeySize
  wide?: boolean
  onPress: () => void
  children: ReactNode
}

const surfaces: Record<KeySurface, string> = {
  digit: 'border border-key-digit-border bg-key-digit-bg text-text',
  function: 'border border-border bg-key-fn-bg text-text',
  operator: 'bg-key-op-bg text-key-op-text',
  equals: 'bg-accent text-accent-text',
}

const sizes: Record<KeySize, string> = {
  function: 'text-[17px]',
  percent: 'text-[19px]',
  sign: 'text-xl',
  digit: 'text-[22px]',
  operator: 'text-2xl',
  equals: 'text-[26px]',
}

export function Key({ name, surface, size, wide = false, onPress, children }: KeyProps) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onPress}
      className={`flex h-[clamp(44px,8.5dvh,56px)] cursor-pointer items-center justify-center rounded-[14px] font-mono font-medium transition-transform duration-80 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 md:h-[60px] ${surfaces[surface]} ${sizes[size]} ${wide ? 'col-span-3' : ''}`}
    >
      {children}
    </button>
  )
}
