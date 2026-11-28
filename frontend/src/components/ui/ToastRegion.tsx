import { Toast as ToastPrimitive } from 'radix-ui'
import type { ReactNode } from 'react'

const VISIBLE_FOR_MS = 6000

interface ToastRegionProps {
  toastLabel: string
  regionLabel: string
  children: ReactNode
}

export function ToastRegion({ toastLabel, regionLabel, children }: ToastRegionProps) {
  return (
    <ToastPrimitive.Provider duration={VISIBLE_FOR_MS} label={toastLabel}>
      {children}
      <ToastPrimitive.Viewport
        label={regionLabel}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-10 m-0 flex list-none flex-col items-center gap-2 px-4 pb-[max(20px,env(safe-area-inset-bottom))] outline-none md:items-end md:px-10 md:pb-12"
      />
    </ToastPrimitive.Provider>
  )
}
