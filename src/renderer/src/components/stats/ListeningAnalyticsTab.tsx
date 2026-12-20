import {
  Activity,
  ArrowRight,
  Bookmark,
  Gauge,
  Headphones,
  Info,
  Target
} from 'lucide-react'
import { useMemo } from 'react'
import {
  computeListeningAnalyticsSummary,
  type AppLanguage,
  type ListeningDiagnosticRecord,
  type SavedPhrase
} from '../../../../shared/ipc-contracts'
import { LISTENING_DIAGNOSTIC_SETS } from '../../data/listening-diagnostic-seed'
import { getTranslations } from '../../i18n/translations'

interface ListeningAnalyticsTabProps {
  language: AppLanguage
  diagnostics: ListeningDiagnosticRecord[]
  savedPhrases: SavedPhrase[]
  onOpenListening?: () => void
  onOpenPhrasebook?: () => void
}

function getToneBar(score: number): string {
  if (score >= 80) return 'bg-secondary'
  if (score >= 60) return 'bg-primary'
  return 'bg-tertiary'
}

export function ListeningAnalyticsTab({
  language,
  diagnostics,
  savedPhrases,
  onOpenListening,
  onOpenPhrasebook
}: ListeningAnalyticsTabProps) {
  const translations = getTranslations(language)
  const t = translations.stats.listeningAnalytics
  const tDiag = translations.listening.diagnostic

  const summary = useMemo(
    () => computeListeningAnalyticsSummary(diagnostics, savedPhrases),
    [diagnostics, savedPhrases]
  )

  const dimensionRows = [
    {
      key: 'recognition' as const,
      label: tDiag.dimensionNames.recognition,
      avg: summary.dimensionAverages.recognition,
      latest: summary.latestDiagnostic?.recognitionScore ?? null
    },
    {
      key: 'segmentation' as const,
      label: tDiag.dimensionNames.segmentation,
      avg: summary.dimensionAverages.segmentation,
      latest: summary.latestDiagnostic?.segmentationScore ?? null
    },
    {
      key: 'comprehension' as const,
      label: tDiag.dimensionNames.comprehension,
      avg: summary.dimensionAverages.comprehension,
      latest: summary.latestDiagnostic?.comprehensionScore ?? null
    },
    {
      key: 'speed' as const,
      label: tDiag.dimensionNames.speed,
      avg: summary.dimensionAverages.speed,
      latest: summary.latestDiagnostic?.speedScore ?? null
    }
  ]

  const dominantInfo = summary.dominantBottleneck
    ? tDiag.bottlenecks[summary.dominantBottleneck]
    : null

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl">
      {/* Intuitive Reading Guide */}
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold text-on-surface">{t.guideTitle}</span>
            <p className="text-[11px] leading-relaxed text-on-surface-variant">
              {t.guideBody}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {onOpenListening && (
            <button
              type="button"
              onClick={onOpenListening}
              className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary hover:brightness-110"
            >
              <Headphones className="h-3 w-3" />
              <span>{t.openListeningBtn}</span>
            </button>
          )}
          {onOpenPhrasebook && (
            <button
              type="button"
              onClick={onOpenPhrasebook}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              <Bookmark className="h-3 w-3" />
              <span>{t.openAudioFlashcardsBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.diagnosticAvgLabel}</span>
            <Activity className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-xl font-bold text-on-surface">
              {summary.overallAverage !== null ? `${summary.overallAverage}%` : '—'}
            </span>
            {summary.overallDelta !== null && (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  summary.overallDelta >= 0
                    ? 'bg-secondary/15 text-secondary'
                    : 'bg-tertiary-container/25 text-tertiary'
                }`}
              >
                {summary.overallDelta >= 0 ? '+' : ''}
                {summary.overallDelta} pts
              </span>
            )}
          </div>
          <p className="mt-1 text-[10px] text-outline">
            {summary.totalDiagnostics} {t.diagnosticsCountSuffix}
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.naturalSpeedLabel}</span>
            <Gauge className="h-3.5 w-3.5 text-secondary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-secondary">
            {summary.speedBreakdown.naturalSuccessRatePct !== null
              ? `${summary.speedBreakdown.naturalSuccessRatePct}%`
              : '—'}
          </p>
          <p className="mt-1 text-[10px] text-outline">
            {summary.speedBreakdown.naturalOkCount} {t.speedOkShort} •{' '}
            {summary.speedBreakdown.speedBottleneckCount} {t.speedSlowShort}
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.fsrsAudioAccuracyLabel}</span>
            <Headphones className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-primary">
            {summary.flashcards.recognitionAccuracyPct !== null
              ? `${summary.flashcards.recognitionAccuracyPct}%`
              : '—'}
          </p>
          <p className="mt-1 text-[10px] text-outline">
            {summary.flashcards.totalCorrect}/{summary.flashcards.totalAttempts}{' '}
            {t.recognizedShort} • {summary.flashcards.dueCount} {t.dueCardsShort}
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.dominantBottleneckLabel}</span>
            <Target className="h-3.5 w-3.5 text-tertiary" />
          </div>
          <p className="mt-1 text-xs font-semibold text-on-surface">
            {dominantInfo ? dominantInfo.title : t.noBottleneckYet}
          </p>
          <p className="mt-1 text-[10px] leading-snug text-on-surface-variant">
            {dominantInfo ? dominantInfo.actionLabel : t.runFirstDiagnosticHint}
          </p>
        </div>
      </div>

      {/* Dimension Averages & History */}
      {summary.totalDiagnostics === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/60 p-6 text-center">
          <p className="text-xs font-semibold text-on-surface">{t.emptyTitle}</p>
          <p className="max-w-lg text-[11px] leading-relaxed text-on-surface-variant">
            {t.emptyBody}
          </p>
          {onOpenListening && (
            <button
              type="button"
              onClick={onOpenListening}
              className="mt-1 flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:brightness-110"
            >
              <span>{t.startDiagnosticCta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3 lg:col-span-5">
            <h3 className="text-xs font-semibold text-on-surface">{t.dimensionsTitle}</h3>
            <div className="flex flex-col gap-2.5">
              {dimensionRows.map((row) => {
                const avg = row.avg ?? 0
                return (
                  <div key={row.key} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-on-surface">{row.label}</span>
                      <span className="font-mono text-[10px] text-on-surface-variant">
                        {t.avgPrefix} <strong className="text-on-surface">{avg}%</strong>
                        {row.latest !== null ? ` • ${t.latestPrefix} ${row.latest}%` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className={`h-full rounded-full transition-all ${getToneBar(avg)}`}
                        style={{ width: `${Math.min(100, Math.max(0, avg))}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3 lg:col-span-7">
            <h3 className="text-xs font-semibold text-on-surface">{t.historyTitle}</h3>
            <div className="max-h-56 overflow-y-auto">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead className="sticky top-0 bg-surface-container font-mono text-[10px] uppercase text-outline">
                  <tr>
                    <th className="px-2.5 py-1.5">{t.colBattery}</th>
                    <th className="px-2.5 py-1.5">{t.colOverall}</th>
                    <th className="px-2.5 py-1.5">{t.colSpeed}</th>
                    <th className="px-2.5 py-1.5">{t.colDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-high/50">
                  {diagnostics.slice(0, 10).map((diag) => {
                    const matchedSet = LISTENING_DIAGNOSTIC_SETS.find(
                      (item) => item.id === diag.setId
                    )
                    const displayTitle = matchedSet
                      ? language === 'pt-BR'
                        ? matchedSet.titlePt
                        : matchedSet.titleEn
                      : diag.setId.startsWith('ai-diag-')
                        ? language === 'pt-BR'
                          ? 'Bateria IA'
                          : 'AI Battery'
                        : diag.setId

                    return (
                      <tr key={diag.id} className="hover:bg-surface-container/40">
                        <td className="px-2.5 py-1.5 font-medium text-on-surface">
                          {displayTitle}{' '}
                          <span className="font-mono text-[10px] text-primary">
                            ({diag.level})
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 font-mono font-semibold text-secondary">
                          {diag.overallScore}%
                        </td>
                        <td className="px-2.5 py-1.5 text-[10px] text-on-surface-variant">
                          {diag.speedOutcome === 'natural_ok'
                            ? t.speedTagNatural
                            : diag.speedOutcome === 'speed_bottleneck'
                              ? t.speedTagSlow
                              : t.speedTagBoth}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[10px] text-outline">
                          {new Date(diag.createdAt).toLocaleDateString(
                            language === 'pt-BR' ? 'pt-BR' : 'en-US'
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
