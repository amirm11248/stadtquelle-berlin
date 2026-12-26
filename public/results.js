// The alternate report stays inert until requested. Switching also works when storage is disabled.
;(() => {
  const settings = window.kiezSettings
  const root = document.documentElement
  const report = document.getElementById('report')
  const alternate = document.getElementById('alternate').content
  function sync() {
    const { lang, language, theme } = settings.read()
    if (root.dataset.results !== lang) {
      const focused = document.activeElement.dataset.language
      const themeFocused = document.activeElement.tagName === 'SELECT'
      const previous = document.createDocumentFragment()
      previous.append(...report.childNodes)
      report.append(alternate)
      alternate.append(previous)
      root.dataset.results = lang
      if (focused)
        report.querySelector('[data-language="' + focused + '"]').focus({ preventScroll: true })
      if (themeFocused) report.querySelector('select').focus({ preventScroll: true })
    }
    for (const button of report.querySelectorAll('button[data-language]')) {
      const key = button.dataset.language
      button.setAttribute('aria-pressed', String(key === 'auto' ? language === 'auto' : lang === key))
    }
    report.querySelector('select').value = theme
  }
  report.addEventListener('click', (e) => {
    if (e.target.dataset.language) settings.choose('language', e.target.dataset.language)
  })
  report.addEventListener('change', (e) => {
    if (e.target.matches('select')) settings.choose('theme', e.target.value)
  })
  settings.subscribe(sync)
  sync()
})()
