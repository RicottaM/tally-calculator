import type { ReactNode } from 'react'

interface RowButtonProps {
  name: string
  className: string
  onPress: () => void
  children: ReactNode
}

export function RowButton({ name, className, onPress, children }: RowButtonProps) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onPress}
      className={`w-full cursor-pointer bg-transparent text-left ${className}`}
    >
      {children}
    </button>
  )
}
