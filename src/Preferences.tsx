import { Check, ChevronDown, Monitor, Sun, Moon, Globe2 } from 'lucide-react'
import { Popover } from 'radix-ui'
import { usePreferences } from './locale'

export function Preferences() {
  const { en, dark, t, language, theme, choose } = usePreferences()
  const device = t('Wie auf dem Gerät', 'Use device setting')
  const appearance = t('Darstellung', 'Appearance')
  const languages = t('Sprache', 'Language')
  return (
    <div className="preferences">
      <div role="group" aria-label="Deutsch / English" className="langGroup">
        <button
          lang="de"
          title="Deutsch"
          aria-label="DE – Deutsch"
          aria-pressed={!en}
          onClick={() => choose('language', 'de')}
        >
          DE
        </button>
        <button
          lang="en"
          title="English"
          aria-label="EN – English"
          aria-pressed={en}
          onClick={() => choose('language', 'en')}
        >
          EN
        </button>
        <Popover.Root>
          <Popover.Trigger aria-label={languages} title={languages}>
            <ChevronDown />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              className="prefMenu"
              aria-label={languages}
              align="end"
              sideOffset={8}
              collisionPadding={8}
            >
              <strong>{languages}</strong>
              {(['auto', 'de', 'en'] as const).map((key) => (
                <Popover.Close
                  key={key}
                  aria-pressed={key === language}
                  onClick={() => choose('language', key)}
                >
                  {key === 'auto' ? (
                    <>
                      <Globe2 />
                      {device}
                    </>
                  ) : (
                    <span lang={key}>{key === 'de' ? 'Deutsch' : 'English'}</span>
                  )}
                  {key === language && <Check className="tick" />}
                </Popover.Close>
              ))}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <Popover.Root>
        <Popover.Trigger className="appearance" aria-label={appearance} title={appearance}>
          {dark ? <Moon /> : <Sun />}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            aria-label={appearance}
            align="end"
            sideOffset={8}
            collisionPadding={8}
            className="prefMenu"
          >
            <strong>{appearance}</strong>
            {(['auto', 'light', 'dark'] as const).map((key) => (
              <Popover.Close
                key={key}
                aria-pressed={key === theme}
                onClick={() => choose('theme', key)}
              >
                {key === 'auto' ? (
                  <>
                    <Monitor />
                    {device}
                  </>
                ) : key === 'dark' ? (
                  <>
                    <Moon />
                    {t('Dunkel', 'Dark')}
                  </>
                ) : (
                  <>
                    <Sun />
                    {t('Hell', 'Light')}
                  </>
                )}
                {key === theme && <Check className="tick" />}
              </Popover.Close>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
