import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'

import { en } from './translations/en'

type KeysOf<Resources> = {
  [Name in keyof Resources & string]: Resources[Name] extends string
    ? Name
    : `${Name}.${KeysOf<Resources[Name]>}`
}[keyof Resources & string]

export type TranslationKey = KeysOf<typeof en>

void i18n.use(initReactI18next).init({
  lng: 'en',
  resources: { en: { translation: en } },
  interpolation: { escapeValue: false },
  initAsync: false,
})

export { i18n, useTranslation }
