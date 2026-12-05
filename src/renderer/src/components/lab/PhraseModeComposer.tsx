import { BookmarkPlus, CheckCircle2, Loader2, RotateCcw, Sparkles } from 'lucide-react'
import type { AppLanguage, PracticeItem } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

interface PhraseModeComposerProps {
  language: AppLanguage
  phraseInput: string
  contextInput: string
  onChangePhraseInput: (value: string) => void
  onChangeContextInput: (value: string) => void
  onPreparePhrase: () => void
  isPreparing: boolean
  hasPreparedPhrase: boolean
  savedItem: PracticeItem | null
  saveNotice: 'saved' | 'exists' | null
  isSavingToDeck: boolean
  onSaveToDeck: () => void
  onClear: () => void
}

export function PhraseModeComposer({
  language,
  phraseInput,
  contextInput,
  onChangePhraseInput,
  onChangeContextInput,
  onPreparePhrase,
  isPreparing,
  hasPreparedPhrase,
  savedItem,
  saveNotice,
  isSavingToDeck,
  onSaveToDeck,
  onClear
}: PhraseModeComposerProps) {
  const t = getTranslations(language).lab
  const canPrepare = phraseInput.trim().length >= 2 && !isPreparing

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && canPrepare) {
      event.preventDefault()
      onPreparePhrase()
    }
  }

  return (
    <section className="relative z-10 flex w-full flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-low/95 p-3 shadow-md">
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
        <input
          type="text"
          value={phraseInput}
          onChange={(e) => onChangePhraseInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={280}
          placeholder={t.phraseInputPlaceholder}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-7"
        />
        <input
          type="text"
          value={contextInput}
          onChange={(e) => onChangeContextInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={240}
          placeholder={t.contextInputPlaceholder}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-5"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-on-surface-variant">{t.phraseReadyHint}</span>

        <div className="flex flex-wrap items-center gap-2">
          {(phraseInput.trim().length > 0 || hasPreparedPhrase) && (
            <button
              type="button"
              onClick={onClear}
              disabled={isPreparing || isSavingToDeck}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.newPhraseBtn}</span>
            </button>
          )}

          {hasPreparedPhrase && !savedItem && (
            <button
              type="button"
              onClick={onSaveToDeck}
              disabled={isSavingToDeck || isPreparing}
              className="flex items-center gap-1.5 rounded-lg border border-secondary/40 bg-secondary/10 px-3 py-1.5 text-[11px] font-semibold text-secondary transition-colors hover:bg-secondary/20 disabled:opacity-50"
            >
              {isSavingToDeck ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              <span>{isSavingToDeck ? t.savingToDeck : t.saveToDeck}</span>
            </button>
          )}

          {savedItem && (
            <span className="flex items-center gap-1.5 rounded-lg border border-secondary/35 bg-secondary/10 px-2.5 py-1 text-[11px] font-medium text-secondary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {saveNotice === 'exists' ? t.alreadyInDeckNotice : t.savedToDeckSuccess}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={onPreparePhrase}
            disabled={!canPrepare}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPreparing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{isPreparing ? t.preparingPhrase : t.prepareWithAi}</span>
          </button>
        </div>
      </div>
    </section>
  )
}
