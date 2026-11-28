import { Dialog } from 'radix-ui'
import { useRef, useState, type ReactNode, type RefObject } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { TextButton } from '@/components/ui/TextButton'
import { useTranslation } from '@/i18n/i18n'
import { ChevronUpIcon, CloseIcon } from '@/icons'

interface TapeSheetProps {
  total: number
  focusWithoutTrigger: RefObject<HTMLElement | null>
  children: (close: () => void) => ReactNode
}

export function TapeSheet({ total, focusWithoutTrigger, children }: TapeSheetProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <TextButton ref={trigger}>
          {t('tape.all', { count: total })}
          <ChevronUpIcon />
        </TextButton>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-slot/50" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!trigger.current) {
              event.preventDefault()
              focusWithoutTrigger.current?.focus()
            }
          }}
          className="fixed inset-x-0 bottom-0 z-20 flex max-h-[85dvh] flex-col gap-3 rounded-t-2xl bg-bg px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] font-sans text-text outline-none"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-mono text-lg font-semibold">
              {t('tape.label')}
            </Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label={t('tape.close')}>
                <CloseIcon />
              </IconButton>
            </Dialog.Close>
          </div>
          {children(() => {
            setOpen(false)
          })}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
