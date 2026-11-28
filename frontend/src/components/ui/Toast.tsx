import { Toast as ToastPrimitive } from 'radix-ui'
import type { ReactNode } from 'react'

import { Button } from './Button'

interface ToastRegionProps {
  toastLabel: string
  regionLabel: string
  children: ReactNode
}

interface ToastProps {
  message: string
  actionLabel: string
  onAction: () => void
  onDismiss: () => void
}

export function ToastRegion({ toastLabel, regionLabel, children }: ToastRegionProps) {
  return (
    <ToastPrimitive.Provider duration={Infinity} label={toastLabel}>
      {children}
      <ToastPrimitive.Viewport
        label={regionLabel}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-10 m-0 flex list-none flex-col items-center gap-2 px-4 pb-[max(20px,env(safe-area-inset-bottom))] outline-none md:items-end md:px-10 md:pb-12"
      />
    </ToastPrimitive.Provider>
  )
}

export function Toast({ message, actionLabel, onAction, onDismiss }: ToastProps) {
  return (
    <ToastPrimitive.Root
      role="status"
      type="background"
      className="pointer-events-auto flex w-full max-w-[400px] items-center gap-3 rounded-xl bg-toast-bg py-2 pr-2 pl-4 font-sans text-toast-text motion-safe:animate-[toast-in_150ms_ease-out] [&_:focus-visible]:outline-toast-text"
      onOpenChange={(open) => {
        if (!open) onDismiss()
      }}
    >
      <ToastPrimitive.Description className="flex-1 text-sm leading-[1.4]">
        {message}
      </ToastPrimitive.Description>
      <Button onClick={onAction}>{actionLabel}</Button>
    </ToastPrimitive.Root>
  )
}
