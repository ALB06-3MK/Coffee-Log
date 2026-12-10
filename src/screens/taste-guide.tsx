import type { CSSProperties } from 'react'
import { GlassIcon, PageHeading, Section } from '../components'
import { tasteEmoji, tasteResults } from '../config'
import type { Message, Translate } from '../i18n'
import { EspressoArt, V60Art } from '../illustrations'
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
            <div className="guide-methods">
              <section>
                <h3><V60Art />{t('v60')}</h3>
                <p>{t(key('v60', taste))}</p>
              </section>
              <section>
                <h3><EspressoArt />{t('espresso')}</h3>
                <p>{t(key('esp', taste))}</p>
              </section>
            </div>
          </li>
        ))}
      </ul>
      <Section title={t('espressoClinic')} icon={<span aria-hidden="true">⏱️</span>} tone="roast">
        <p className="section-intro">{t('espressoClinicHint')}</p>
        <ul className="shot-times">
          {([['fast', 'shotFast', 'shotFastText'], ['good', 'shotGood', 'shotGoodText'], ['slow', 'shotSlow', 'shotSlowText']] as const)
            .map(([kind, title, text]) => (
              <li key={kind} data-shot={kind}><h3>{t(title)}</h3><p>{t(text)}</p></li>
            ))}
        </ul>
        <div className="guide-block"><h3>🫳 {t('tampTitle')}</h3><p>{t('tampText')}</p></div>
        <div className="guide-block"><h3>🕳️ {t('channelTitle')}</h3><p>{t('channelText')}</p></div>
        <div className="guide-block">
          <h3>🪡 {t('channelFixTitle')}</h3>
          <ol>
            {(['channelStep1', 'channelStep2', 'channelStep3', 'channelStep4'] as const).map((step) => <li key={step}>{t(step)}</li>)}
          </ol>
        </div>
      </Section>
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
