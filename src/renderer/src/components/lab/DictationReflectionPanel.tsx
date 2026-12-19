import { BookmarkPlus, Check, Compass } from 'lucide-react'
import { useMemo, useState } from 'react'
import type {
  AppLanguage,
  DictationErrorCause,
  PracticeItem
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import {
  extractSaveableMissedWords,
  type DictationEvaluationResult
} from '../../utils/dictation-diff'

const ERROR_CAUSES: readonly DictationErrorCause[] = [
  'unknown_word',
  'auditory_recognition',
  'segmentation',
  'meaning_comprehension'
]

interface DictationReflectionPanelProps {
  language: AppLanguage
  item: PracticeItem
  result: DictationEvaluationResult
  selectedCause: DictationErrorCause | null
  onSelectCause: (cause: DictationErrorCause | null) => void
  onSaveToPhrasebook: (payload: {
    phrase: string
    ipa?: string | null
    meaningPt?: string | null
  }) => Promise<'saved' | 'exists' | 'error'>
}

export function DictationReflectionPanel({
  language,
  item,
  result,
  selectedCause,
  onSelectCause,
  onSaveToPhrasebook
}: DictationReflectionPanelProps) {
  const translations = getTranslations(language)
  const t = translations.lab
  const [savedState, setSavedState] = useState<Record<string, 'saved' | 'exists'>>({})
  const [savingKey, setSavingKey] = useState<string | null>(null)

  const missedWords = useMemo(() => extractSaveableMissedWords(result), [result])

  const handleSaveEntry = async (
    key: string,
    payload: { phrase: string; ipa?: string | null; meaningPt?: string | null }
  ): Promise<void> => {
    if (savingKey === key || savedState[key]) return
    setSavingKey(key)
    try {
      const status = await onSaveToPhrasebook(payload)
      if (status === 'saved' || status === 'exists') {
        setSavedState((prev) => ({ ...prev, [key]: status }))
      }
    } finally {
      setSavingKey(null)
    }
  }

  const sentenceKey = `sentence:${item.sentence.toLowerCase()}`
  const sentenceStatus = savedState[sentenceKey]

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-surface-container-high/80 bg-surface-container/45 p-3">
      {/* 4-cause self-diagnosis */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-outline uppercase">
          <Compass className="h-3 w-3 text-primary" />
          <span>{t.dictationCausePrompt}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ERROR_CAUSES.map((cause) => {
            const active = selectedCause === cause
            const label = t.dictationCauses[cause].label
            return (
              <button
                key={cause}
                type="button"
                onClick={() => onSelectCause(active ? null : cause)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? 'border-primary bg-primary/15 text-primary shadow-sm'
                    : 'border-surface-container-high bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>

        {selectedCause && (
          <p className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-primary">
            {t.dictationCauses[selectedCause].tip}
          </p>
        )}
      </div>

      {/* Quick Phrasebook export for missed words + full sentence */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high/50 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {missedWords.length > 0 && (
            <span className="text-[10px] font-medium text-outline">
              {t.dictationSaveWordsLabel}
            </span>
          )}
          {missedWords.slice(0, 6).map((word) => {
            const key = `word:${word.toLowerCase()}`
            const status = savedState[key]
            return (
              <button
                key={key}
                type="button"
                disabled={savingKey === key}
                onClick={() =>
                  void handleSaveEntry(key, {
                    phrase: word,
                    meaningPt: item.promptPt ? `${t.dictationContextPrefix}: ${item.sentence}` : null
                  })
                }
                className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  status
                    ? 'bg-secondary-container/25 text-secondary'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-primary'
                }`}
              >
                {status ? (
                  <Check className="h-2.5 w-2.5" />
                ) : (
                  <BookmarkPlus className="h-2.5 w-2.5" />
                )}
                <span>{word}</span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={savingKey === sentenceKey}
          onClick={() =>
            void handleSaveEntry(sentenceKey, {
              phrase: item.sentence,
              ipa: item.ipa,
              meaningPt: item.promptPt
            })
          }
          className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-colors ${
            sentenceStatus
              ? 'bg-secondary-container/25 text-secondary'
              : 'bg-surface-container-lowest text-primary hover:bg-surface-container-high'
          }`}
        >
          {sentenceStatus ? (
            <Check className="h-3 w-3" />
          ) : (
            <BookmarkPlus className="h-3 w-3" />
          )}
          <span>
            {sentenceStatus === 'exists'
              ? t.dictationAlreadyInPhrasebook
              : sentenceStatus === 'saved'
                ? t.dictationSavedToPhrasebook
                : t.dictationSaveSentencePhrasebook}
          </span>
        </button>
      </div>
    </div>
  )
}
