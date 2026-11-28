import { Popover } from 'radix-ui'
import { useRef } from 'react'

import { useTranslation } from '@/i18n/i18n'
import { KeyboardIcon } from '@/icons'

import { SHORTCUTS } from '../consts/shortcuts'
import { FooterButton } from './FooterButton'

export function Shortcuts() {
  const { t } = useTranslation()
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <Popover.Root>
      <Popover.Anchor className="hidden fine-pointer:flex">
        <Popover.Trigger asChild>
          <FooterButton ref={trigger}>
            <KeyboardIcon />
            {t('shortcuts.title')}
          </FooterButton>
        </Popover.Trigger>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={8}
          aria-label={t('shortcuts.title')}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            trigger.current?.focus()
          }}
          className="z-5 w-(--radix-popper-anchor-width) rounded-[14px] border border-border bg-key-digit-bg p-[18px] font-sans text-[13px] text-text-muted outline-none shadow-[0_12px_32px_rgba(21,24,26,0.18)] motion-safe:animate-[popover-in_150ms_ease-out]"
        >
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
            {SHORTCUTS.map(({ keys, labelKey }) => (
              <li key={labelKey} className="flex items-center gap-1.5">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="rounded-[5px] border border-rule px-1.5 py-0.5 font-mono text-xs font-medium text-text"
                  >
                    {key}
                  </kbd>
                ))}
                {t(labelKey)}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
