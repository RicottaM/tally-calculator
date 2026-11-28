import { BackspaceIcon } from '@/icons'

import type { KeyDefinition } from '../consts/keys'
import { POWER_BASE, POWER_EXPONENT } from '../consts/symbols'

export function KeyFace({ label, face }: Pick<KeyDefinition, 'label' | 'face'>) {
  if (face === 'backspace') {
    return <BackspaceIcon />
  }
  if (face === 'power') {
    return (
      <span>
        {POWER_BASE}
        <sup className="text-[11px]">{POWER_EXPONENT}</sup>
      </span>
    )
  }
  return label
}
