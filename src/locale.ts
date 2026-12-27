import { useSyncExternalStore } from 'react'
import {
  names as germanNames,
  changeNames as germanChanges,
  type Goal,
  type Site,
  hot,
} from './model'
import { layerNames as germanLayers } from './links'

type Settings = {
  language: 'auto' | 'de' | 'en'
  theme: 'auto' | 'light' | 'dark'
  lang: 'de' | 'en'
  dark: boolean
}
declare global {
  interface Window {
    kiezSettings: {
      read: () => Settings
      subscribe: (callback: () => void) => () => void
      choose: <K extends 'language' | 'theme'>(key: K, value: Settings[K]) => void
    }
  }
}

function copy(en: boolean) {
  const t = (de: string, english: string) => (en ? english : de)
  const locale = t('de-DE', 'en-GB')
  const format = new Intl.NumberFormat(locale)
  const number = (n: number) => format.format(n)
  const approx = (n: number) => number(n < 100 ? n : Math.round(n / 100) * 100)
  const fraction = new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const percent = (n: number, total: number) => fraction.format(total ? n / total : 0)
  const names: typeof germanNames = en
    ? {
        reach: 'Reach',
        balance: 'Balance',
        heat: 'Heat',
        homes: 'Residents',
        equity: 'Equity',
        robust: 'Margin',
        own: 'My plan',
      }
    : germanNames
  const changeNames: typeof germanChanges = en
    ? { same: 'Kept', lost: 'Lost', added: 'Added' }
    : germanChanges
  const layerNames: typeof germanLayers = en
    ? {
        water: 'Existing fountains',
        play: 'Play areas',
        heat: 'Hot play areas',
        border: 'District boundaries',
        cells: 'Newly served census cells',
      }
    : germanLayers
  const areaName = (scope: string) => (scope === 'Berlin' ? t('Ganz Berlin', 'All Berlin') : scope)
  const unit = (g: Goal) =>
    g === 'homes'
      ? t('Menschen', 'Residents')
      : g === 'heat'
        ? t('Warme Flächen', 'Hot areas')
        : t('Flächen', 'Play areas')
  const climate = (s: Site) =>
    s.pet === null
      ? t('PET unbekannt', 'PET unavailable')
      : number(s.pet) + ' °C PET' + (hot(s) ? t(' · warm', ' · hot') : '')
  return {
    en,
    t,
    locale,
    number,
    approx,
    percent,
    names,
    changeNames,
    layerNames,
    areaName,
    unit,
    climate,
  }
}
const dictionaries = { de: copy(false), en: copy(true) }
export function usePreferences() {
  const { subscribe, read, choose } = window.kiezSettings
  const prefs = useSyncExternalStore(subscribe, read)
  return { ...prefs, ...dictionaries[prefs.lang], choose }
}
