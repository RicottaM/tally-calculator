import { Toast as ToastPrimitive } from 'radix-ui'

import { Button } from './Button'

interface ToastProps {
  message: string
  actionLabel: string
  onAction: () => void
  onDismiss: () => void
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
