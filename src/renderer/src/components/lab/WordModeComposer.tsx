import {
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2
} from 'lucide-react'
import type {
  AppLanguage,
  PracticeItem,
  PrepareWordResponse
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

export type WordPracticeTarget = 'word' | 'example'

interface WordModeComposerProps {
  language: AppLanguage
  wordInput: string
  contextInput: string
  onChangeWordInput: (value: string) => void
  onChangeContextInput: (value: string) => void
  onPrepareWord: () => void
  isPreparing: boolean
  preparedWord: PrepareWordResponse | null
  practiceTarget: WordPracticeTarget
  onChangePracticeTarget: (target: WordPracticeTarget) => void
  onSpeakText: (text: string) => void
  isSpeakingDisabled: boolean
  savedItem: PracticeItem | null
  saveNotice: 'saved' | 'exists' | null
  isSavingToDeck: boolean
  onSaveToDeck: () => void
  onClear: () => void
}

export function WordModeComposer({
  language,
  wordInput,
  contextInput,
  onChangeWordInput,
  onChangeContextInput,
  onPrepareWord,
  isPreparing,
  preparedWord,
  practiceTarget,
  onChangePracticeTarget,
  onSpeakText,
  isSpeakingDisabled,
  savedItem,
  saveNotice,
  isSavingToDeck,
  onSaveToDeck,
  onClear
}: WordModeComposerProps) {
  const t = getTranslations(language).lab
  const canPrepare = wordInput.trim().length >= 1 && !isPreparing

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && canPrepare) {
      event.preventDefault()
      onPrepareWord()
    }
  }

  return (
    <section className="relative z-10 flex w-full flex-col gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low/95 p-3 shadow-md">
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
        <input
          type="text"
          value={wordInput}
          onChange={(e) => onChangeWordInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={60}
          placeholder={t.wordInputPlaceholder}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-6"
        />
        <input
          type="text"
          value={contextInput}
          onChange={(e) => onChangeContextInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={180}
          placeholder={t.wordContextPlaceholder}
          className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-6"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-on-surface-variant">{t.wordReadyHint}</span>

        <div className="flex flex-wrap items-center gap-2">
          {(wordInput.trim().length > 0 || preparedWord) && (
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

          {preparedWord && (
            <button
              type="button"
              onClick={onSaveToDeck}
              disabled={isSavingToDeck || Boolean(savedItem)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all disabled:cursor-default ${
                savedItem
                  ? 'bg-secondary-container/25 text-secondary'
                  : 'bg-surface-container-high text-secondary hover:bg-secondary/20'
              }`}
            >
              {isSavingToDeck ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : savedItem ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <BookmarkPlus className="h-3 w-3" />
              )}
              <span>
                {saveNotice === 'exists'
                  ? t.alreadyInDeckNotice
                  : savedItem
                    ? t.savedToDeckSuccess
                    : t.saveToDeck}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onPrepareWord}
            disabled={!canPrepare}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPreparing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{isPreparing ? t.preparingWord : t.prepareWord}</span>
          </button>
        </div>
      </div>

      {preparedWord && (
        <div className="grid grid-cols-1 gap-2.5 border-t border-surface-container-high/60 pt-2.5 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-2 rounded-lg border border-surface-container-high/80 bg-surface-container-lowest p-2.5 lg:col-span-5">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-on-surface">
                    {preparedWord.word}
                  </span>
                  <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[10px] text-outline">
                    {preparedWord.partOfSpeech}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isSpeakingDisabled}
                  onClick={() => onSpeakText(preparedWord.word)}
                  className="flex items-center gap-1 rounded-md bg-primary/15 px-2 py-1 text-[10px] font-semibold text-primary transition-colors hover:bg-primary/25 disabled:opacity-40"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>{t.listenWordOnly}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="text-primary">{preparedWord.ipa}</span>
                <span className="rounded bg-secondary/15 px-1.5 py-0.5 text-[10px] font-semibold text-secondary">
                  {preparedWord.syllables}
                </span>
              </div>

              <p className="text-[11px] text-on-surface-variant">
                {preparedWord.meaningPt}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-lg border border-surface-container-high/80 bg-surface-container-lowest p-2.5 lg:col-span-7">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[9px] font-semibold tracking-wider text-outline uppercase">
                  {t.wordExampleLabel}
                </span>
                <p className="text-xs font-medium text-on-surface">
                  {preparedWord.exampleSentence}
                </p>
                <p className="text-[11px] text-on-surface-variant">
                  {preparedWord.exampleTranslationPt}
                </p>
              </div>

              <button
                type="button"
                disabled={isSpeakingDisabled}
                onClick={() => onSpeakText(preparedWord.exampleSentence)}
                className="flex shrink-0 items-center gap-1 rounded-md bg-surface-container px-2 py-1 text-[10px] font-semibold text-primary transition-colors hover:bg-surface-container-high disabled:opacity-40"
              >
                <Volume2 className="h-3 w-3" />
                <span>{t.listenExample}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high/50 pt-2">
              <span className="text-[10px] text-outline">{t.practiceTargetLabel}:</span>
              <div className="flex items-center rounded-lg bg-surface-container p-0.5">
                {(['word', 'example'] as const).map((target) => {
                  const active = practiceTarget === target
                  return (
                    <button
                      key={target}
                      type="button"
                      onClick={() => onChangePracticeTarget(target)}
                      className={
                        active
                          ? 'rounded-md bg-primary px-2 py-0.5 text-[10px] font-semibold text-on-primary shadow-sm'
                          : 'rounded-md px-2 py-0.5 text-[10px] font-medium text-on-surface-variant hover:text-on-surface'
                      }
                    >
                      {target === 'word' ? t.practiceTargetWord : t.practiceTargetExample}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
