import {
  ArrowUpRight,
  Bookmark,
  Download,
  Headphones,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Volume2,
  X
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AppLanguage, SavedPhrase } from '../../../shared/ipc-contracts'
import { AudioFlashcardsPlayer } from '../components/phrasebook/AudioFlashcardsPlayer'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'
import { countDueAudioFlashcards } from '../utils/phrasebook-audio-queue'

const PRESET_TAGS = [
  'general',
  'listening',
  'work_tech',
  'meetings',
  'phrasal_verbs',
  'travel',
  'vocabulary'
] as const

const TAG_LABELS_PT: Record<string, string> = {
  general: 'Geral',
  listening: 'Escuta',
  work_tech: 'Trabalho & Tech',
  meetings: 'Reuniões',
  phrasal_verbs: 'Phrasal Verbs',
  travel: 'Viagens',
  vocabulary: 'Vocabulário',
  email: 'E-mail',
  conversation: 'Conversação',
  academic: 'Acadêmico'
}

const TAG_LABELS_EN: Record<string, string> = {
  general: 'General',
  listening: 'Listening',
  work_tech: 'Work & Tech',
  meetings: 'Meetings',
  phrasal_verbs: 'Phrasal Verbs',
  travel: 'Travel',
  vocabulary: 'Vocabulary',
  email: 'Email',
  conversation: 'Conversation',
  academic: 'Academic'
}

function formatTagLabel(tag: string, language: AppLanguage): string {
  const map = language === 'pt-BR' ? TAG_LABELS_PT : TAG_LABELS_EN
  return map[tag] ?? tag.replace(/[_-]+/g, ' ')
}

interface PhrasebookViewProps {
  language: AppLanguage
  onPracticePhrase: (phrase: string) => void
  onSessionRecorded?: () => void
}

type PhrasebookMode = 'list' | 'audio_flashcards'

function formatSavedDate(iso: string, language: AppLanguage): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(language === 'pt-BR' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: 'short'
  })
}

export function PhrasebookView({
  language,
  onPracticePhrase,
  onSessionRecorded
}: PhrasebookViewProps) {
  const t = getTranslations(language).phrasebook
  const tts = useSpeechSynthesis('US', language)

  const [mode, setMode] = useState<PhrasebookMode>('list')
  const [phrases, setPhrases] = useState<SavedPhrase[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string>('all')
  const [speakingId, setSpeakingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newPhrase, setNewPhrase] = useState('')
  const [newMeaningPt, setNewMeaningPt] = useState('')
  const [newTag, setNewTag] = useState<string>('work_tech')
  const [isSavingManual, setIsSavingManual] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  const loadPhrases = useCallback(async () => {
    setIsLoading(true)
    const res = await window.englishChecks.getSavedPhrases()
    if (res.ok) {
      setPhrases(res.data)
    } else {
      setNotice({ type: 'error', text: res.error })
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    void loadPhrases()
  }, [loadPhrases])

  useEffect(() => {
    if (!tts.isSpeaking) {
      setSpeakingId(null)
    }
  }, [tts.isSpeaking])

  const dueAudioCount = useMemo(() => countDueAudioFlashcards(phrases), [phrases])

  const handleCardReviewed = useCallback((updated: SavedPhrase) => {
    setPhrases((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
  }, [])

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>(phrases.map((item) => item.tag))
    return ['all', ...Array.from(tagSet).sort()]
  }, [phrases])

  const filteredPhrases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return phrases.filter((item) => {
      if (selectedTag !== 'all' && item.tag !== selectedTag) return false
      if (!query) return true
      return (
        item.phrase.toLowerCase().includes(query) ||
        (item.meaningPt?.toLowerCase().includes(query) ?? false) ||
        (item.ipa?.toLowerCase().includes(query) ?? false) ||
        item.tag.toLowerCase().includes(query)
      )
    })
  }, [phrases, searchQuery, selectedTag])

  const handleSpeak = (item: SavedPhrase): void => {
    if (tts.isSpeaking && speakingId === item.id) {
      tts.stopSpeaking()
      setSpeakingId(null)
      return
    }
    setSpeakingId(item.id)
    tts.speak(item.phrase, 'US', 1.0)
  }

  const handleAddManual = async (): Promise<void> => {
    const trimmed = newPhrase.trim()
    if (!trimmed || isSavingManual) return
    setIsSavingManual(true)
    setNotice(null)

    try {
      const res = await window.englishChecks.savePhrasebookItem({
        phrase: trimmed,
        meaningPt: newMeaningPt.trim() || null,
        tag: newTag,
        source: 'manual'
      })

      if (res.ok) {
        setNewPhrase('')
        setNewMeaningPt('')
        setShowAddForm(false)
        setNotice({
          type: 'success',
          text: res.data.alreadyExists ? t.alreadySavedMsg : t.savedMsg
        })
        await loadPhrases()
      } else {
        setNotice({ type: 'error', text: res.error })
      }
    } finally {
      setIsSavingManual(false)
    }
  }

  const handleDelete = async (id: number): Promise<void> => {
    if (deletingId !== null) return
    setDeletingId(id)
    setNotice(null)

    const res = await window.englishChecks.deleteSavedPhrase({ id })
    setDeletingId(null)
    if (res.ok) {
      setPhrases((prev) => prev.filter((item) => item.id !== id))
    } else {
      setNotice({ type: 'error', text: res.error })
    }
  }

  const handleExportAnki = async (): Promise<void> => {
    if (isExporting || filteredPhrases.length === 0) return
    setIsExporting(true)
    setNotice(null)

    try {
      const res = await window.englishChecks.exportPhrasebookAnki({
        tag: selectedTag === 'all' ? undefined : selectedTag
      })
      if (res.ok) {
        if (!res.data.cancelled) {
          setNotice({
            type: 'success',
            text: `${res.data.exportedCount} ${t.exportedAnkiMsg}`
          })
        }
      } else {
        setNotice({ type: 'error', text: res.error })
      }
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-3">
      {/* Top Toolbar */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <Bookmark className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-on-surface">{t.title}</span>
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
            {phrases.length} {t.countSuffix}
          </span>

          <div className="ml-1 flex items-center rounded-lg bg-surface-container p-0.5">
            <button
              type="button"
              onClick={() => {
                tts.stopSpeaking()
                setMode('list')
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                mode === 'list'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t.modeList}
            </button>
            <button
              type="button"
              onClick={() => {
                tts.stopSpeaking()
                setMode('audio_flashcards')
              }}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                mode === 'audio_flashcards'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Headphones className="h-3 w-3" />
              <span>{t.modeAudioFlashcards}</span>
              {dueAudioCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[9px] ${
                    mode === 'audio_flashcards'
                      ? 'bg-on-primary/20 text-on-primary'
                      : 'bg-secondary/20 text-secondary'
                  }`}
                >
                  {dueAudioCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {mode === 'list' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110"
            >
              {showAddForm ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              <span>{showAddForm ? t.cancelAdd : t.addPhraseBtn}</span>
            </button>

            <button
              type="button"
              disabled={isExporting || filteredPhrases.length === 0}
              onClick={() => void handleExportAnki()}
              className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-secondary transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3 w-3" />
              <span>{isExporting ? t.exportingAnki : t.exportAnki}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadPhrases()}
              className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{t.refresh}</span>
            </button>
          </div>
        )}
      </section>

      {mode === 'audio_flashcards' ? (
        <AudioFlashcardsPlayer
          language={language}
          phrases={phrases}
          onCardReviewed={handleCardReviewed}
          onPracticePhrase={onPracticePhrase}
          onSessionRecorded={onSessionRecorded}
          onExitToList={() => setMode('list')}
        />
      ) : (
        <>

      {notice && (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] ${
            notice.type === 'success'
              ? 'border-secondary/30 bg-secondary-container/20 text-secondary'
              : 'border-error/30 bg-error-container/25 text-error'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Manual add form */}
      {showAddForm && (
        <section className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-surface-container-low p-3 shadow-md">
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
            <input
              type="text"
              value={newPhrase}
              onChange={(e) => setNewPhrase(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newPhrase.trim()) {
                  e.preventDefault()
                  void handleAddManual()
                }
              }}
              maxLength={300}
              placeholder={t.newPhrasePlaceholder}
              className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-5"
            />
            <input
              type="text"
              value={newMeaningPt}
              onChange={(e) => setNewMeaningPt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newPhrase.trim()) {
                  e.preventDefault()
                  void handleAddManual()
                }
              }}
              maxLength={300}
              placeholder={t.newMeaningPlaceholder}
              className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-4"
            />
            <select
              aria-label={t.tagLabel}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface focus:border-primary focus:outline-none lg:col-span-2"
            >
              {PRESET_TAGS.map((tag) => (
                <option key={tag} value={tag} className="bg-surface-container text-on-surface">
                  {formatTagLabel(tag, language)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!newPhrase.trim() || isSavingManual}
              onClick={() => void handleAddManual()}
              className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 lg:col-span-1"
            >
              {t.saveBtn}
            </button>
          </div>
        </section>
      )}

      {/* Search & Tag Filters */}
      <section className="flex flex-wrap items-center gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3 py-2">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg bg-surface-container-lowest px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-outline" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-xs text-on-surface placeholder:text-outline/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-outline hover:text-on-surface"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
          {availableTags.map((tag) => {
            const active = selectedTag === tag
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={
                  active
                    ? 'shrink-0 rounded-lg bg-primary px-2.5 py-1 font-mono text-[10px] font-semibold text-on-primary shadow-sm'
                    : 'shrink-0 rounded-lg bg-surface-container px-2.5 py-1 font-mono text-[10px] text-on-surface-variant transition-colors hover:text-on-surface'
                }
              >
                {tag === 'all' ? t.allTags : formatTagLabel(tag, language)}
              </button>
            )
          })}
        </div>
      </section>

      {/* Cards list */}
      <section className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {filteredPhrases.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-surface-container-high bg-surface-container-low/60 p-6 text-center">
            <Bookmark className="h-6 w-6 text-outline" />
            <p className="mt-2 text-xs font-medium text-on-surface-variant">
              {phrases.length === 0 ? t.emptyTitle : t.noMatchesTitle}
            </p>
            <p className="mt-1 max-w-md text-[11px] text-outline">
              {phrases.length === 0 ? t.emptyHint : t.noMatchesHint}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredPhrases.map((item) => {
              const isSpeakingThis = speakingId === item.id
              const formattedDate = formatSavedDate(item.createdAt, language)
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low p-3 shadow-sm"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-snug text-on-surface">
                        {item.phrase}
                      </p>
                      <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                        {formatTagLabel(item.tag, language)}
                      </span>
                    </div>

                    {item.ipa && (
                      <span className="font-mono text-[11px] text-primary/90">
                        {item.ipa}
                      </span>
                    )}

                    {item.meaningPt && (
                      <p className="text-[11px] leading-relaxed text-on-surface-variant">
                        {item.meaningPt}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high/40 pt-2">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] text-outline">
                      <span>{t.sources[item.source]}</span>
                      {formattedDate && <span>• {formattedDate}</span>}
                      {item.audioAttemptsCount > 0 && (
                        <span className="rounded bg-secondary/15 px-1.5 py-0.2 text-[9px] text-secondary">
                          {item.audioCorrectCount}/{item.audioAttemptsCount} 🎧
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSpeak(item)}
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                          isSpeakingThis
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                        }`}
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>{t.listenUs}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPracticePhrase(item.phrase)}
                        className="flex items-center gap-1 rounded-md bg-surface-container px-2 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary/15"
                      >
                        <span>{t.practiceInLab}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        title={t.deleteTitle}
                        aria-label={t.deleteTitle}
                        className="rounded-md bg-surface-container p-1 text-outline transition-colors hover:bg-error-container/25 hover:text-error disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  )
}
