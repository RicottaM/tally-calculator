import type { ComponentProps } from 'react'

export function FooterButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="flex h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-transparent pr-3 pl-2 font-sans text-sm font-medium text-text-muted"
      {...props}
    />
  )
}
