import type { CSSProperties } from 'react'
import { GlassIcon, PageHeading, Section } from '../components'
import { tasteEmoji, tasteResults } from '../config'
import type { Message, Translate } from '../i18n'
import { paths } from '../routes'

const tones = { sour: 'honey', bitter: 'roast', weak: 'leaf', balanced: 'plum', heavy: 'roast', sweetCup: 'cherry' } as const

/** General guidance on reading a cup; the brew form links here from the taste picker. */
export function TasteGuide({ t }: { t: Translate }) {
  const key = (part: string, taste: string) => (part + taste[0]!.toUpperCase() + taste.slice(1)) as Message
  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t('tasteGuide')} subtitle={t('tasteGuideIntro')} />
      <ul className="taste-guide">
        {tasteResults.map((taste, index) => (
          <li key={taste} className="panel" data-taste={taste} style={{ '--i': index } as CSSProperties}>
            <header>
              <GlassIcon tone={tones[taste]} size="lg" emoji={tasteEmoji[taste]} />
              <div>
                <h2>{t(taste)}</h2>
                <p>{t(key('feel', taste))}</p>
              </div>
            </header>
            <dl>
              <div><dt>{t('guideWhy')}</dt><dd>{t(key('why', taste))}</dd></div>
              <div><dt>{t('guideFix')}</dt><dd>{t(key('fix', taste))}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
      <Section title={t('notesVsTaste')} icon={<span aria-hidden="true">🏷️</span>} tone="plum">
        <p className="section-intro">{t('notesVsTasteHint')}</p>
        <ul className="guide-list">
          {([['🍋', 'notesBright'], ['🍫', 'notesClassic'], ['🍯', 'notesSweet'], ['🌸', 'notesFloral']] as const).map(([emoji, text]) => (
            <li key={text}><GlassIcon tone="plum" emoji={emoji} /><p>{t(text)}</p></li>
          ))}
        </ul>
      </Section>
      <a className="button button-primary" href={paths.newBrew}>{t('newBrew')}</a>
    </div>
  )
}
