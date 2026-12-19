import { ArrowRight, CheckCircle2, Gauge, XCircle } from 'lucide-react'
import type {
  AppLanguage,
  ComprehensionProbe,
  DiagnosticSpeedOutcome,
  SpeedProbe
} from '../../../../../shared/ipc-contracts'
import { getTranslations } from '../../../i18n/translations'
import { DiagnosticAudioPlayer } from './DiagnosticAudioPlayer'

interface ComprehensionStepProps {
  language: AppLanguage
  probe: ComprehensionProbe
  answers: Record<number, number>
  checked: boolean
  isLoadingAudio: boolean
  isSpeaking: boolean
  replaysCount: number
  onPlayAudio: () => void
  onSelectAnswer: (qIdx: number, optIdx: number) => void
  onCheck: () => void
  onNext: () => void
}

export function ComprehensionStep({
  language,
  probe,
  answers,
  checked,
  isLoadingAudio,
  isSpeaking,
  replaysCount,
  onPlayAudio,
  onSelectAnswer,
  onCheck,
  onNext
}: ComprehensionStepProps) {
  const t = getTranslations(language).listening.diagnostic
  const isPt = language === 'pt-BR'

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-lg">
      <div className="text-center">
        <h3 className="text-sm font-semibold text-on-surface">{t.comprehensionPrompt}</h3>
      </div>

      <DiagnosticAudioPlayer
        isLoadingAudio={isLoadingAudio}
        isSpeaking={isSpeaking}
        replaysCount={replaysCount}
        idleLabel={t.listenAt1x}
        loadingLabel={t.loadingAudio}
        stopLabel={t.stopAudio}
        replaysLabel={t.replaysLabel}
        onTogglePlay={onPlayAudio}
      />

      <div className="flex flex-col gap-3">
        {probe.questions.map((question, qIdx) => {
          const picked = answers[qIdx] ?? null
          return (
            <div
              key={qIdx}
              className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5"
            >
              <div>
                <p className="text-xs font-semibold text-on-surface">
                  {qIdx + 1}. {question.promptEn}
                </p>
                {isPt && <p className="text-[11px] text-outline">{question.promptPt}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                {question.options.map((opt, optIdx) => {
                  const isSelected = picked === optIdx
                  const isCorrect = optIdx === question.correctIndex
                  let style =
                    'border-surface-container-high bg-surface-container/60 text-on-surface-variant hover:border-primary/50 hover:text-on-surface'
                  if (!checked && isSelected) {
                    style = 'border-primary bg-primary/15 text-primary font-medium'
                  } else if (checked) {
                    if (isCorrect) {
                      style =
                        'border-secondary/70 bg-secondary-container/20 text-secondary font-medium'
                    } else if (isSelected) {
                      style = 'border-error/70 bg-error-container/25 text-error'
                    } else {
                      style =
                        'border-surface-container-high/40 bg-surface-container/30 text-outline'
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={checked}
                      onClick={() => onSelectAnswer(qIdx, optIdx)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all ${style}`}
                    >
                      <span>{opt}</span>
                      {checked && isCorrect && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-secondary" />
                      )}
                      {checked && isSelected && !isCorrect && (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-error" />
                      )}
                    </button>
                  )
                })}
              </div>
              {checked && (
                <p className="rounded-lg bg-surface-container px-2.5 py-1.5 text-[11px] text-on-surface-variant">
                  {question.explanationPt}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {checked && (
        <div className="rounded-xl border border-primary/25 bg-surface-container-lowest p-3.5">
          <p className="text-xs font-medium text-on-surface">
            <span className="text-outline">{t.expectedSentenceLabel} </span>“
            {probe.audioText}”
          </p>
          <p className="mt-1 text-[11px] text-on-surface-variant">{probe.translationPt}</p>
        </div>
      )}

      <div className="flex justify-end">
        {!checked ? (
          <button
            type="button"
            disabled={Object.keys(answers).length < probe.questions.length}
            onClick={onCheck}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.checkStepBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <span>{t.nextStepBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}

interface SpeedStepProps {
  language: AppLanguage
  probe: SpeedProbe
  normalSelection: number | null
  normalChecked: boolean
  slowSelection: number | null
  slowChecked: boolean
  result: { score: number; outcome: DiagnosticSpeedOutcome }
  isLoadingAudio: boolean
  isSpeaking: boolean
  replaysCount: number
  onPlayAudio: (rate: number) => void
  onSelectNormal: (optIdx: number) => void
  onSelectSlow: (optIdx: number) => void
  onCheckNormal: () => void
  onCheckSlow: () => void
  onFinish: () => void
}

export function SpeedStep({
  language,
  probe,
  normalSelection,
  normalChecked,
  slowSelection,
  slowChecked,
  result,
  isLoadingAudio,
  isSpeaking,
  replaysCount,
  onPlayAudio,
  onSelectNormal,
  onSelectSlow,
  onCheckNormal,
  onCheckSlow,
  onFinish
}: SpeedStepProps) {
  const t = getTranslations(language).listening.diagnostic
  const isPt = language === 'pt-BR'
  const normalCorrect = normalChecked && normalSelection === probe.correctIndex
  const needsSlowRetry = normalChecked && !normalCorrect
  const stepDone = normalCorrect || slowChecked

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-lg">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 font-mono text-[10px] font-semibold text-primary">
          <Gauge className="h-3.5 w-3.5" />
          <span>{needsSlowRetry ? '0.75x' : '1.0x'}</span>
        </div>
        <h3 className="mt-2 text-sm font-semibold text-on-surface">
          {needsSlowRetry && !slowChecked ? t.speedPromptSlowBanner : t.speedPromptNormal}
        </h3>
      </div>

      <DiagnosticAudioPlayer
        isLoadingAudio={isLoadingAudio}
        isSpeaking={isSpeaking}
        replaysCount={replaysCount}
        idleLabel={needsSlowRetry ? t.listenAtSlow : t.listenAt1x}
        loadingLabel={t.loadingAudio}
        stopLabel={t.stopAudio}
        replaysLabel={t.replaysLabel}
        variant={needsSlowRetry ? 'secondary' : 'primary'}
        onTogglePlay={() => onPlayAudio(needsSlowRetry ? 0.75 : 1.0)}
      />

      <div className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
        <p className="text-xs font-semibold text-on-surface">{probe.promptEn}</p>
        {isPt && <p className="text-[11px] text-outline">{probe.promptPt}</p>}

        <div className="mt-1 flex flex-col gap-1.5">
          {probe.options.map((opt, optIdx) => {
            const activeSelection = needsSlowRetry ? slowSelection : normalSelection
            const isSelected = activeSelection === optIdx
            const isCorrect = optIdx === probe.correctIndex
            let style =
              'border-surface-container-high bg-surface-container/60 text-on-surface-variant hover:border-primary/50 hover:text-on-surface'

            if (!stepDone && isSelected) {
              style = 'border-primary bg-primary/15 text-primary font-medium'
            } else if (stepDone) {
              if (isCorrect) {
                style =
                  'border-secondary/70 bg-secondary-container/20 text-secondary font-medium'
              } else if (isSelected) {
                style = 'border-error/70 bg-error-container/25 text-error'
              } else {
                style =
                  'border-surface-container-high/40 bg-surface-container/30 text-outline'
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={stepDone}
                onClick={() =>
                  needsSlowRetry ? onSelectSlow(optIdx) : onSelectNormal(optIdx)
                }
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all ${style}`}
              >
                <span>{opt}</span>
                {stepDone && isCorrect && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-secondary" />
                )}
                {stepDone && isSelected && !isCorrect && (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-error" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {stepDone && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-lowest p-3.5">
          <span className="font-mono text-xs font-bold text-primary">
            {t.dimensionNames.speed}: {result.score}% — {t.speedOutcomes[result.outcome]}
          </span>
          <p className="text-xs font-medium text-on-surface">
            <span className="text-outline">{t.expectedSentenceLabel} </span>“
            {probe.audioText}”
          </p>
          <p className="text-[11px] text-on-surface-variant">{probe.translationPt}</p>
          <p className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
            {probe.reductionTipPt}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {!normalChecked ? (
          <button
            type="button"
            disabled={normalSelection === null}
            onClick={onCheckNormal}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.checkNormalBtn}
          </button>
        ) : needsSlowRetry && !slowChecked ? (
          <button
            type="button"
            disabled={slowSelection === null}
            onClick={onCheckSlow}
            className="rounded-xl bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.checkSlowBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinish}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <span>{t.seeReportBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}
