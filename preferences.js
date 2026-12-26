// Run before first paint on both the planner and the plain results page.
;(() => {
  const root = document.documentElement
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const listeners = new Set()
  const keys = { language: 'kiezfix.language', theme: 'kiezfix.theme' }
  const choices = { language: ['de', 'en'], theme: ['light', 'dark'] }
  function read(key) {
    try {
      const value = localStorage.getItem(keys[key])
      if (choices[key].includes(value)) return value
    } catch {
      /* Private browsing may block storage. */
    }
    return 'auto'
  }
  const preferences = { language: read('language'), theme: read('theme') }
  let snapshot
  const table = root.hasAttribute('data-results')
  const title = table ? 'StadtQuelle Berlin · Alle Ergebnisse' : document.title
  const description = document.querySelector('meta[name="description"]')
  const originalDescription = description?.content
  function sync() {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
    const device =
      languages
        .map((code) => code?.toLowerCase().split('-')[0])
        .find((code) => choices.language.includes(code)) || 'en'
    const lang = preferences.language === 'auto' ? device : preferences.language
    const dark = preferences.theme === 'auto' ? media.matches : preferences.theme === 'dark'
    if (
      snapshot &&
      snapshot.lang === lang &&
      snapshot.dark === dark &&
      snapshot.language === preferences.language &&
      snapshot.theme === preferences.theme
    )
      return
    snapshot = { ...preferences, lang, dark }
    root.lang = lang
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
    const color = document.querySelector('meta[name="theme-color"]')
    if (color) color.content = dark ? '#101520' : '#ffffff'
    document.title =
      lang === 'de'
        ? title
        : table
          ? 'StadtQuelle Berlin · All results'
          : 'StadtQuelle Berlin – Where would five new drinking fountains help most?'
    if (description)
      description.content =
        lang === 'de'
          ? originalDescription
          : 'Choose five drinking fountain sites in Berlin and compare how many play areas and residents would be within a 300 m walk.'
    for (const notify of listeners) notify()
  }
  function choose(key, value) {
    if (!Object.hasOwn(keys, key) || (value !== 'auto' && !choices[key].includes(value))) return
    preferences[key] = value
    try {
      if (value === 'auto') localStorage.removeItem(keys[key])
      else localStorage.setItem(keys[key], value)
    } catch {
      /* The preference still works for the current page. */
    }
    sync()
  }
  window.kiezSettings = {
    choose,
    read: () => snapshot,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
  window.addEventListener('languagechange', sync)
  media.addEventListener('change', sync)
  window.addEventListener('storage', (e) => {
    for (const key of Object.keys(keys))
      if (e.key === null || e.key === keys[key]) preferences[key] = read(key)
    sync()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      for (const key of Object.keys(keys)) preferences[key] = read(key)
      sync()
    }
  })
  sync()
})()
