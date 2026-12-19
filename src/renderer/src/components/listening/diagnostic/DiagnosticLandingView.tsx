import {
  Activity,
  History,
  Loader2,
  Play,
  Sparkles,
  TrendingDown,
  TrendingUp
} from 'lucide-react'
import { useState } from 'react'
import type {
  AppLanguage,
  ListeningDiagnosticLevel,
  ListeningDiagnosticRecord,
  ListeningDiagnosticSet
} from '../../../../../shared/ipc-contracts'
import { getTranslations } from '../../../i18n/translations'
import { formatShortDate, scoreBarColor } from './DiagnosticAudioPlayer'

const DIAGNOSTIC_LEVELS: readonly ListeningDiagnosticLevel[] = ['A2-B1', 'B1-B2']

interface DiagnosticLandingViewProps {
  language: AppLanguage
  batteries: readonly ListeningDiagnosticSet[]
  history: ListeningDiagnosticRecord[]
  isGenerating: boolean
  generateError: string | null
  onStartBattery: (battery: ListeningDiagnosticSet) => void
  onGenerateBattery: (topic: string, level: ListeningDiagnosticLevel) => Promise<void>
}

export function DiagnosticLandingView({
  language,
  batteries,
  history,
  isGenerating,
  generateError,
  onStartBattery,
  onGenerateBattery
}: DiagnosticLandingViewProps) {
  const t = getTranslations(language).listening.diagnostic
  const isPt = language === 'pt-BR'
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState<ListeningDiagnosticLevel>('A2-B1')

  const latest = history[0] ?? null
  const previous = history[1] ?? null

  const handleGenerate = (): void => {
    if (isGenerating) return
    void onGenerateBattery(topic.trim(), level).then(() => {
      setTopic('')
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
      {/* AI Battery Generator */}
      <section className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-low p-3.5 shadow-sm">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold text-on-surface">{t.aiGeneratorTitle}</h2>
        </div>
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isGenerating) {
                e.preventDefault()
                handleGenerate()
              }
            }}
            maxLength={140}
            placeholder={t.aiGeneratorPlaceholder}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-7"
          />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as ListeningDiagnosticLevel)}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface focus:border-primary focus:outline-none lg:col-span-2"
          >
            {DIAGNOSTIC_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl} className="bg-surface-container text-on-surface">
                {lvl}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 lg:col-span-3"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{isGenerating ? t.aiGeneratingBtn : t.aiGenerateBtn}</span>
          </button>
        </div>
        {generateError && (
          <p className="rounded-lg bg-error-container/25 px-2.5 py-1.5 text-[11px] text-error">
            {generateError}
          </p>
        )}
      </section>

      {/* Curated + Generated Batteries */}
      <section className="rounded-xl border border-surface-container-high bg-surface-container-low p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold text-on-surface">{t.introTitle}</h2>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">
          {t.introSubtitle}
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {batteries.map((battery) => {
            const isAi = battery.id.startsWith('ai-diag-')
            return (
              <article
                key={battery.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5 transition-colors hover:border-primary/45"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface">
                      {isPt ? battery.titlePt : battery.titleEn}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      {isAi && (
                        <span className="rounded bg-secondary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-secondary">
                          {t.aiBadge}
                        </span>
                      )}
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                        {battery.level}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-on-surface-variant">
                    {isPt ? battery.descriptionPt : battery.descriptionEn}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {(
                      ['recognition', 'segmentation', 'comprehension', 'speed'] as const
                    ).map((dim) => (
                      <span
                        key={dim}
                        className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[9px] text-outline"
                      >
                        {t.dimensionNames[dim]}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartBattery(battery)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t.startBatteryBtn}</span>
                </button>
              </article>
            )
          })}
        </div>
      </section>

      {/* Diagnostic History Panel */}
      <section className="flex flex-col gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-secondary" />
            <h3 className="text-xs font-semibold text-on-surface">{t.historyTitle}</h3>
          </div>
          {latest && previous && (
            <span className="flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-on-surface-variant">
              {latest.overallScore >= previous.overallScore ? (
                <TrendingUp className="h-3 w-3 text-secondary" />
              ) : (
                <TrendingDown className="h-3 w-3 text-error" />
              )}
              <span>
                {latest.overallScore - previous.overallScore >= 0 ? '+' : ''}
                {latest.overallScore - previous.overallScore}% {t.previousDeltaLabel}
              </span>
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <p className="rounded-lg bg-surface-container-lowest p-3 text-[11px] text-outline">
            {t.historyEmpty}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {history.slice(0, 8).map((entry) => {
              const bottleneckMeta = t.bottlenecks[entry.primaryBottleneck]
              return (
                <div
                  key={entry.id}
                  className="grid grid-cols-1 items-center gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3 md:grid-cols-12"
                >
                  <div className="flex items-center gap-2.5 md:col-span-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 font-mono text-xs font-bold text-primary">
                      {entry.overallScore}%
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-on-surface">
                        {bottleneckMeta.title}
                      </p>
                      <p className="font-mono text-[10px] text-outline">
                        {entry.level} • {formatShortDate(entry.createdAt, language)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 md:col-span-8">
                    {(
                      [
                        ['recognition', entry.recognitionScore],
                        ['segmentation', entry.segmentationScore],
                        ['comprehension', entry.comprehensionScore],
                        ['speed', entry.speedScore]
                      ] as const
                    ).map(([dim, score]) => (
                      <div key={dim} className="flex flex-col gap-0.5">
                        <div className="flex items-center justify-between font-mono text-[9px] text-outline">
                          <span className="truncate">
                            {t.dimensionNames[dim].split(' ')[0]}
                          </span>
                          <span className="font-semibold text-on-surface">{score}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                          <div
                            className={`h-full rounded-full ${scoreBarColor(score)}`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
