import { FileAudio, Loader2, Upload } from 'lucide-react'
import type { AppLanguage, GuidedListeningLevel } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

const LEVELS: readonly GuidedListeningLevel[] = ['A1', 'A2', 'B1', 'B2']

interface ImportAudioPanelProps {
  language: AppLanguage
  topicHint: string
  selectedLevel: GuidedListeningLevel
  isImporting: boolean
  onChangeTopicHint: (value: string) => void
  onChangeLevel: (level: GuidedListeningLevel) => void
  onImportAudio: () => void
}

export function ImportAudioPanel({
  language,
  topicHint,
  selectedLevel,
  isImporting,
  onChangeTopicHint,
  onChangeLevel,
  onImportAudio
}: ImportAudioPanelProps) {
  const t = getTranslations(language).listening.importAudio

  const steps = [t.step1, t.step2, t.step3]

  return (
    <section className="flex flex-col gap-2.5 rounded-xl border border-secondary/30 bg-surface-container-low p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileAudio className="h-4 w-4 text-secondary" />
          <h2 className="text-xs font-semibold text-on-surface">{t.title}</h2>
        </div>
        <span className="rounded-full bg-secondary/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-secondary">
          {t.formatsBadge}
        </span>
      </div>

      {/* Step-by-step usage guide */}
      <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
        {steps.map((stepText, idx) => (
          <div
            key={idx}
            className="flex items-start gap-2 rounded-lg bg-surface-container-lowest/90 px-2.5 py-2"
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-secondary/20 font-mono text-[10px] font-bold text-secondary">
              {idx + 1}
            </span>
            <p className="text-[11px] leading-snug text-on-surface-variant">{stepText}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
        <input
          type="text"
          value={topicHint}
          onChange={(e) => onChangeTopicHint(e.target.value)}
          maxLength={120}
          placeholder={t.hintPlaceholder}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none lg:col-span-7"
        />

        <select
          aria-label={t.levelAria}
          value={selectedLevel}
          onChange={(e) => onChangeLevel(e.target.value as GuidedListeningLevel)}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface focus:border-secondary focus:outline-none lg:col-span-2"
        >
          {LEVELS.map((lvl) => (
            <option key={lvl} value={lvl} className="bg-surface-container text-on-surface">
              CEFR {lvl}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={isImporting}
          onClick={onImportAudio}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-secondary-container px-3 py-2 text-xs font-semibold text-on-secondary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 lg:col-span-3"
        >
          {isImporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          <span>{isImporting ? t.importingBtn : t.chooseFileBtn}</span>
        </button>
      </div>
    </section>
  )
}
