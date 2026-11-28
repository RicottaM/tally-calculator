import type { ComponentProps } from 'react'

export function Button(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="h-11 shrink-0 cursor-pointer rounded-lg border border-current/40 bg-transparent px-3.5 font-sans text-sm font-medium"
      {...props}
    />
  )
}
