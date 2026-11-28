import { useEffect } from 'react'
import { z } from 'zod'

import { THEME_STORAGE_KEY } from '@/consts/storage'
import { usePersistedState } from '@/hooks/usePersistedState'

const themeSchema = z.enum(['light', 'dark'])

export type Theme = z.infer<typeof themeSchema>

export function useTheme() {
  const [chosen, setChosen] = usePersistedState(THEME_STORAGE_KEY, themeSchema.nullable(), null)
  const theme = chosen ?? systemTheme()

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return {
    theme,
    toggle: () => {
      setChosen(theme === 'dark' ? 'light' : 'dark')
    },
  }
}

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
