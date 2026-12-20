import { ArrowRight, CheckCircle2, Target } from 'lucide-react'
import type {
  AppLanguage,
  DiagnosticBottleneck,
  DiagnosticSpeedOutcome,
  ListeningDiagnosticRecord,
  ListeningDiagnosticSet
} from '../../../../../shared/ipc-contracts'
import { getTranslations } from '../../../i18n/translations'
import { scoreBarColor } from './DiagnosticAudioPlayer'

interface DiagnosticReportViewProps {
  language: AppLanguage
  battery: ListeningDiagnosticSet
  recognition: {
    score: number
    truePositives: number
    falsePositives: number
    totalTargets: number
  }
  segmentation: { score: number; correctPositions: number; totalChunks: number }
  comprehension: { score: number; correct: number; total: number }
  speed: { score: number; outcome: DiagnosticSpeedOutcome }
  summary: { overallScore: number; primaryBottleneck: DiagnosticBottleneck }
  previousRun: ListeningDiagnosticRecord | null
  savedRecord: ListeningDiagnosticRecord | null
  saveError: string | null
  onBottleneckAction: (bottleneck: DiagnosticBottleneck) => void
  onRunAnother: () => void
}

export function DiagnosticReportView({
  language,
  battery,
  recognition,
  segmentation,
  comprehension,
  speed,
  summary,
  previousRun,
  savedRecord,
  saveError,
  onBottleneckAction,
  onRunAnother
}: DiagnosticReportViewProps) {
  const t = getTranslations(language).listening.diagnostic
  const isPt = language === 'pt-BR'
  const bottleneckMeta = t.bottlenecks[summary.primaryBottleneck]

  const dimensionCards = [
    {
      key: 'recognition' as const,
      score: recognition.score,
      prev: previousRun?.recognitionScore ?? null,
      detail: `${recognition.truePositives}/${recognition.totalTargets} ${t.correctBadge.toLowerCase()} • ${recognition.falsePositives} ${t.wrongBadge.toLowerCase()}`
    },
    {
      key: 'segmentation' as const,
      score: segmentation.score,
      prev: previousRun?.segmentationScore ?? null,
      detail: `${segmentation.correctPositions}/${segmentation.totalChunks} chunks`
    },
    {
      key: 'comprehension' as const,
      score: comprehension.score,
      prev: previousRun?.comprehensionScore ?? null,
      detail: `${comprehension.correct}/${comprehension.total}`
    },
    {
      key: 'speed' as const,
      score: speed.score,
      prev: previousRun?.speedScore ?? null,
      detail: t.speedOutcomes[speed.outcome]
    }
  ]

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-3.5 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-container-high/50 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 font-mono text-lg font-bold text-primary">
            {summary.overallScore}%
          </div>
          <div>
            <h3 className="text-sm font-semibold text-on-surface">{t.reportTitle}</h3>
            <p className="text-[11px] text-outline">
              {isPt ? battery.titlePt : battery.titleEn} • {battery.level}
            </p>
            {previousRun && (
              <p className="mt-0.5 font-mono text-[10px] text-secondary">
                {summary.overallScore - previousRun.overallScore >= 0 ? '+' : ''}
                {summary.overallScore - previousRun.overallScore}% {t.previousDeltaLabel}
              </p>
            )}
          </div>
        </div>

        {savedRecord && (
          <span className="flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-[10px] font-semibold text-secondary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{t.savedNotice}</span>
          </span>
        )}
        {saveError && (
          <span className="rounded-lg bg-error-container/25 px-2.5 py-1 text-[10px] text-error">
            {saveError}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-primary/35 bg-primary/10 p-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <span className="font-mono text-[10px] font-semibold text-primary uppercase">
            {t.bottleneckTitle}
          </span>
        </div>
        <p className="text-sm font-bold text-on-surface">{bottleneckMeta.title}</p>
        <p className="text-xs leading-relaxed text-on-surface-variant">
          {bottleneckMeta.summary}
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onBottleneckAction(summary.primaryBottleneck)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110"
          >
            <span>{bottleneckMeta.actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {dimensionCards.map((item) => {
          const isBottleneck = summary.primaryBottleneck === item.key
          const delta = item.prev !== null ? item.score - item.prev : null
          return (
            <div
              key={item.key}
              className={`flex flex-col gap-1.5 rounded-xl border p-3.5 ${
                isBottleneck
                  ? 'border-error/50 bg-error-container/10'
                  : 'border-surface-container-high bg-surface-container-lowest'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-on-surface">
                  {t.dimensionNames[item.key]}
                </span>
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
                  <span className="text-on-surface">{item.score}%</span>
                  {delta !== null && (
                    <span
                      className={`text-[10px] ${
                        delta >= 0 ? 'text-secondary' : 'text-error'
                      }`}
                    >
                      ({delta >= 0 ? `+${delta}` : delta})
                    </span>
                  )}
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
                <div
                  className={`h-full rounded-full transition-all ${scoreBarColor(item.score)}`}
                  style={{ width: `${item.score}%` }}
                />
              </div>
              <p className="text-[11px] text-on-surface-variant">{item.detail}</p>
            </div>
          )
        })}
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onRunAnother}
          className="rounded-xl bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
        >
          {t.runAnotherBtn}
        </button>
      </div>
    </section>
  )
}
