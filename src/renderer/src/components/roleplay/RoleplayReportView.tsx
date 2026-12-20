import {
  Award,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  Headphones,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Volume2,
  Waves
} from 'lucide-react'
import {
  ROLEPLAY_SKILL_KEYS,
  computeCheckpointAccuracyPct,
  computeListeningIndependencePct,
  identifyFocusSkill,
  type AppLanguage,
  type RoleplayActiveListeningMetrics,
  type RoleplaySkillKey,
  type SummarizeRoleplayResponse
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

interface RoleplayReportViewProps {
  language: AppLanguage
  report: SummarizeRoleplayResponse
  activeListeningMetrics: RoleplayActiveListeningMetrics | null
  savedExpressions: Record<string, boolean>
  onSpeakUs: (text: string) => void
  onSaveExpression: (phrase: string, notePt: string) => void
  onRepeatScenario: () => void
  onNewScenario: () => void
}

function getScoreTone(score: number): {
  text: string
  bar: string
  badgeBg: string
} {
  if (score >= 80) {
    return {
      text: 'text-secondary',
      bar: 'bg-secondary',
      badgeBg: 'bg-secondary/15 text-secondary'
    }
  }
  if (score >= 60) {
    return {
      text: 'text-primary',
      bar: 'bg-primary',
      badgeBg: 'bg-primary/15 text-primary'
    }
  }
  return {
    text: 'text-tertiary',
    bar: 'bg-tertiary',
    badgeBg: 'bg-tertiary-container/25 text-tertiary'
  }
}

function renderSkillIcon(skill: RoleplaySkillKey) {
  switch (skill) {
    case 'listening':
      return <Headphones className="h-3.5 w-3.5" />
    case 'speaking':
      return <MessageSquare className="h-3.5 w-3.5" />
    case 'grammar':
      return <CheckCircle2 className="h-3.5 w-3.5" />
    case 'vocabulary':
      return <BookOpen className="h-3.5 w-3.5" />
    case 'fluency':
      return <Waves className="h-3.5 w-3.5" />
  }
}

export function RoleplayReportView({
  language,
  report,
  activeListeningMetrics,
  savedExpressions,
  onSpeakUs,
  onSaveExpression,
  onRepeatScenario,
  onNewScenario
}: RoleplayReportViewProps) {
  const t = getTranslations(language).roleplay
  const tPhrasebook = getTranslations(language).phrasebook
  const focusSkill = identifyFocusSkill(report.skills)

  const independencePct = activeListeningMetrics?.enabled
    ? computeListeningIndependencePct(activeListeningMetrics)
    : null
  const checkpointPct = activeListeningMetrics?.enabled
    ? computeCheckpointAccuracyPct(activeListeningMetrics)
    : null

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
      {/* Header Summary */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-surface-container-low p-4 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary/15 font-mono text-lg font-bold text-secondary">
            {Math.round(report.overallScore)}%
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-secondary" />
              <h2 className="text-sm font-semibold text-on-surface">{t.reportTitle}</h2>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-on-surface-variant">
              {report.summaryPt}
            </p>
            <p className="text-[10px] text-outline">{t.pedagogicalEstimateNote}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRepeatScenario}
            className="flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.repeatScenario}</span>
          </button>
          <button
            type="button"
            onClick={onNewScenario}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <span>{t.newScenario}</span>
          </button>
        </div>
      </section>

      {/* 5 Independent Skill Indicators */}
      <section className="flex flex-col gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <h3 className="text-xs font-semibold text-on-surface">
              {t.skillsSectionTitle}
            </h3>
          </div>

          {activeListeningMetrics?.enabled && (
            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <span className="rounded-md bg-primary/15 px-2 py-0.5 font-medium text-primary">
                {t.audioIndependenceLabel}: {independencePct}%
              </span>
              {activeListeningMetrics.checkpointsTotal > 0 && (
                <span className="rounded-md bg-secondary/15 px-2 py-0.5 font-medium text-secondary">
                  {t.checkpointsAccuracyLabel}: {activeListeningMetrics.checkpointsCorrect}/
                  {activeListeningMetrics.checkpointsTotal} ({checkpointPct}%)
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-5">
          {ROLEPLAY_SKILL_KEYS.map((skillKey) => {
            const indicator = report.skills[skillKey]
            const rounded = Math.round(indicator.score)
            const tone = getScoreTone(rounded)
            const isFocus = focusSkill.key === skillKey && rounded < 85

            return (
              <article
                key={skillKey}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
                  isFocus
                    ? 'border-tertiary/50 bg-tertiary-container/10'
                    : 'border-surface-container-high/70 bg-surface-container-lowest'
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`flex items-center gap-1.5 text-[11px] font-semibold ${tone.text}`}>
                      {renderSkillIcon(skillKey)}
                      <span>{t.skillLabels[skillKey]}</span>
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${tone.badgeBg}`}
                    >
                      {rounded}%
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className={`h-full rounded-full transition-all ${tone.bar}`}
                      style={{ width: `${Math.min(100, Math.max(0, rounded))}%` }}
                    />
                  </div>

                  {isFocus && (
                    <span className="w-fit rounded bg-tertiary-container/25 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-tertiary">
                      {t.priorityFocusBadge}
                    </span>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-on-surface-variant">
                  {indicator.notePt}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      {/* Expressions, Grammar & Phonemes */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5">
          <h3 className="text-xs font-semibold text-on-surface">
            {t.naturalExpressionsTitle}
          </h3>
          <div className="flex flex-col gap-2">
            {report.naturalExpressions.map((expr) => {
              const isSaved = Boolean(savedExpressions[expr.phrase])
              return (
                <div
                  key={expr.phrase}
                  className="flex items-start justify-between gap-2 rounded-lg bg-surface-container-lowest p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-primary">“{expr.phrase}”</p>
                    <p className="mt-0.5 text-[11px] text-on-surface-variant">
                      {expr.notePt}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSpeakUs(expr.phrase)}
                      className="rounded-md bg-surface-container p-1.5 text-outline hover:text-primary"
                      title={t.listenUs}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveExpression(expr.phrase, expr.notePt)}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium ${
                        isSaved
                          ? 'bg-secondary-container/25 text-secondary'
                          : 'bg-surface-container text-on-surface-variant hover:text-primary'
                      }`}
                    >
                      {isSaved ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <BookmarkPlus className="h-3 w-3" />
                      )}
                      <span>{isSaved ? tPhrasebook.savedShort : tPhrasebook.saveShort}</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5">
          <div>
            <h3 className="text-xs font-semibold text-on-surface">
              {t.grammarHighlightsTitle}
            </h3>
            {report.grammarHighlights.length === 0 ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-secondary">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t.noGrammarIssues}</span>
              </p>
            ) : (
              <div className="mt-2 flex flex-col gap-2">
                {report.grammarHighlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-surface-container-lowest p-2.5 text-[11px]"
                  >
                    <p className="text-error line-through">{item.original}</p>
                    <p className="mt-0.5 font-semibold text-secondary">→ {item.improved}</p>
                    <p className="mt-1 text-on-surface-variant">{item.tipPt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {report.flaggedPhonemes.length > 0 && (
            <div className="border-t border-surface-container-high/50 pt-2.5">
              <h3 className="text-xs font-semibold text-on-surface">
                {t.flaggedPhonemesTitle}
              </h3>
              <p className="mt-0.5 text-[10px] text-outline">{t.flaggedPhonemesHint}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {report.flaggedPhonemes.map((ph, idx) => (
                  <button
                    key={`${ph.word}-${idx}`}
                    type="button"
                    onClick={() => onSpeakUs(ph.word)}
                    title={ph.userIssue}
                    className="flex items-center gap-1 rounded-md bg-tertiary-container/20 px-2 py-1 text-[11px] text-tertiary hover:bg-tertiary-container/30"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span className="font-semibold text-on-surface">{ph.word}</span>
                    <span className="font-mono text-[10px]">{ph.expectedSound}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
