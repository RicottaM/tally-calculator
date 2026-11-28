import { Toast as ToastPrimitive } from 'radix-ui'

interface ToastProps {
  message: string
  onDismiss: () => void
}

export function Toast({ message, onDismiss }: ToastProps) {
  return (
    <ToastPrimitive.Root
      role="status"
      type="background"
      className="pointer-events-auto w-full max-w-[400px] rounded-xl bg-toast-bg px-4 py-3 font-sans text-toast-text motion-safe:animate-[toast-in_150ms_ease-out]"
      onOpenChange={(open) => {
        if (!open) onDismiss()
      }}
    >
      <ToastPrimitive.Description className="text-sm leading-[1.4] font-medium">
        {message}
      </ToastPrimitive.Description>
    </ToastPrimitive.Root>
  )
}
