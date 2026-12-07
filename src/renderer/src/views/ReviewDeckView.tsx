import { Layers, RefreshCw, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  AppLanguage,
  PhonemeError,
  PracticeItem
} from '../../../shared/ipc-contracts'
import { PhonemeHotspotsPanel } from '../components/review/PhonemeHotspotsPanel'
import { PracticeQueuePanel } from '../components/review/PracticeQueuePanel'
import { sortPracticeQueue } from '../components/review/review-utils'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'

interface ReviewDeckViewProps {
  language: AppLanguage
  onPracticeItem: (itemId: number) => void
  onPracticeWord: (word: string) => void
}

export function ReviewDeckView({
  language,
  onPracticeItem,
  onPracticeWord
}: ReviewDeckViewProps) {
  const t = getTranslations(language).review
  const tts = useSpeechSynthesis('US', language)
  const [errors, setErrors] = useState<PhonemeError[]>([])
  const [items, setItems] = useState<PracticeItem[]>([])
  const [recentGeneratedIds, setRecentGeneratedIds] = useState<number[]>([])
  const [onlyAiFilter, setOnlyAiFilter] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [speakingWord, setSpeakingWord] = useState<string | null>(null)
  const [resolvingErrorId, setResolvingErrorId] = useState<number | null>(null)
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const queueSectionRef = useRef<HTMLElement | null>(null)

  const loadDeck = useCallback(async () => {
    setIsLoading(true)
    const [errorsRes, itemsRes] = await Promise.all([
      window.englishChecks.getPhonemeErrors(),
      window.englishChecks.getPracticeItems()
    ])
    if (errorsRes.ok) setErrors(errorsRes.data)
    if (itemsRes.ok) setItems(itemsRes.data)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    void loadDeck()
  }, [loadDeck])

  useEffect(() => {
    if (!tts.isSpeaking) {
      setSpeakingWord(null)
    }
  }, [tts.isSpeaking])

  const handleSpeakHotspotWord = (word: string): void => {
    if (tts.isSpeaking && speakingWord === word) {
      tts.stopSpeaking()
      setSpeakingWord(null)
      return
    }
    setSpeakingWord(word)
    tts.speak(word, 'US', 1.0)
  }

  const handlePracticeHotspotWord = (word: string): void => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i')
    const matched = items.find((item) => wordRegex.test(item.sentence))
    if (matched) {
      onPracticeItem(matched.id)
      return
    }
    onPracticeWord(word)
  }

  const handleResolveError = async (id: number): Promise<void> => {
    if (resolvingErrorId !== null) return
    setResolvingErrorId(id)
    const res = await window.englishChecks.resolvePhonemeError({ id })
    setResolvingErrorId(null)

    if (res.ok) {
      setErrors((prev) => prev.filter((err) => err.id !== id))
    } else {
      setStatusNotice({ type: 'error', text: res.error })
    }
  }

  const handleGenerateDrills = async (): Promise<void> => {
    if (isGenerating) return
    setIsGenerating(true)
    setStatusNotice(null)

    const res = await window.englishChecks.generateCustomDrills({ count: 3 })
    setIsGenerating(false)

    if (res.ok) {
      const createdIds = res.data.map((item) => item.id)
      setRecentGeneratedIds(createdIds)
      setStatusNotice({
        type: 'success',
        text: `${res.data.length} ${t.drillsGeneratedMsg}`
      })
      await loadDeck()
      queueSectionRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      setStatusNotice({ type: 'error', text: res.error })
    }
  }

  const aiCount = useMemo(
    () => items.filter((item) => item.trackId === null).length,
    [items]
  )

  const displayedItems = useMemo(
    () => sortPracticeQueue(items, recentGeneratedIds, onlyAiFilter),
    [items, onlyAiFilter, recentGeneratedIds]
  )

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-3">
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-md">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-on-surface">{t.title}</span>
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
            {errors.length} {t.hotspotsSuffix} • {items.length} {t.drillsSuffix}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerateDrills()}
            className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles className="h-3 w-3" />
            <span>{isGenerating ? t.generatingDrills : t.generateDrills}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadDeck()}
            className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{t.refresh}</span>
          </button>
        </div>
      </section>

      {statusNotice && (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] ${
            statusNotice.type === 'success'
              ? 'border-secondary/30 bg-secondary-container/20 text-secondary'
              : 'border-error/30 bg-error-container/25 text-error'
          }`}
        >
          {statusNotice.text}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        <PhonemeHotspotsPanel
          language={language}
          errors={errors}
          speakingWord={speakingWord}
          resolvingErrorId={resolvingErrorId}
          onSpeakWord={handleSpeakHotspotWord}
          onPracticeWord={handlePracticeHotspotWord}
          onResolveError={(id) => void handleResolveError(id)}
          t={t}
        />
        <PracticeQueuePanel
          queueSectionRef={queueSectionRef}
          displayedItems={displayedItems}
          aiCount={aiCount}
          onlyAiFilter={onlyAiFilter}
          onToggleOnlyAiFilter={() => setOnlyAiFilter((prev) => !prev)}
          recentGeneratedIds={recentGeneratedIds}
          onPracticeItem={onPracticeItem}
          t={t}
        />
      </div>
    </div>
  )
}
