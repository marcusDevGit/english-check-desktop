import {
  Activity,
  BookOpen,
  Headphones,
  MessageSquarePlus,
  Mic,
  RefreshCw,
  Shuffle
} from 'lucide-react'
import type {
  Accent,
  AppLanguage,
  LearningTrackProgress
} from '../../../../shared/ipc-contracts'
import type { AudioInputDevice } from '../../hooks/useAudioRecorder'
import { getTranslations } from '../../i18n/translations'

export type LabMode = 'drill' | 'phrase' | 'word' | 'dictation'

const VU_THRESHOLDS = [0.05, 0.16, 0.3, 0.5, 0.72] as const

interface LabToolbarProps {
  language: AppLanguage
  labMode: LabMode
  onChangeLabMode: (mode: LabMode) => void
  devices: AudioInputDevice[]
  selectedDeviceId: string
  onSelectDevice: (deviceId: string) => void
  onRefreshDevices: () => void
  isRecording: boolean
  isMonitoringMic: boolean
  onToggleMicMonitor: () => void
  inputLevel: number
  accent: Accent
  showUkToggle: boolean
  onSelectAccent: (accent: Accent) => void
  tracks: LearningTrackProgress[]
  selectedTrackId: number | null
  onSelectTrack: (trackId: number | null) => void
  categories: string[]
  selectedCategory: string
  onSelectCategory: (category: string) => void
  onShuffle: () => void
  onNext: () => void
}

export function LabToolbar({
  language,
  labMode,
  onChangeLabMode,
  devices,
  selectedDeviceId,
  onSelectDevice,
  onRefreshDevices,
  isRecording,
  isMonitoringMic,
  onToggleMicMonitor,
  inputLevel,
  accent,
  showUkToggle,
  onSelectAccent,
  tracks,
  selectedTrackId,
  onSelectTrack,
  categories,
  selectedCategory,
  onSelectCategory,
  onShuffle,
  onNext
}: LabToolbarProps) {
  const translations = getTranslations(language)
  const t = translations.lab
  const tHooks = translations.hooks
  const tTracks = translations.tracks
  const isMicActive = isRecording || isMonitoringMic
  const accentOptions: readonly Accent[] =
    labMode === 'drill' && showUkToggle ? ['US', 'UK'] : ['US']
  const showDrillFilters = labMode === 'drill' || labMode === 'dictation'
  const useCategorySelect = categories.length > 6

  return (
    <section className="relative z-10 flex w-full flex-col gap-1.5 rounded-xl border border-surface-container-high bg-surface-container-low/95 px-2.5 py-1.5 text-xs shadow-md backdrop-blur-md">
      {/* Row 1: Studio modes & audio controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center rounded-lg bg-surface-container-lowest p-0.5">
          {(['drill', 'phrase', 'word', 'dictation'] as const).map((mode) => {
            const active = labMode === mode
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeLabMode(mode)}
                className={
                  active
                    ? 'flex items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary shadow-sm transition-all'
                    : 'flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-all hover:text-on-surface'
                }
              >
                {mode === 'phrase' && <MessageSquarePlus className="h-3 w-3" />}
                {mode === 'word' && <BookOpen className="h-3 w-3" />}
                {mode === 'dictation' && <Headphones className="h-3 w-3" />}
                <span>
                  {mode === 'drill'
                    ? t.modeDrill
                    : mode === 'phrase'
                      ? t.modePhrase
                      : mode === 'word'
                        ? t.modeWord
                        : t.modeDictation}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 shadow-sm">
            <Mic className="h-3.5 w-3.5 shrink-0 text-primary" />
            <select
              aria-label="Audio Input Device"
              value={selectedDeviceId}
              onChange={(e) => onSelectDevice(e.target.value)}
              className="max-w-[185px] cursor-pointer bg-transparent text-[11px] font-medium tracking-tight text-on-surface outline-none"
            >
              {devices.length === 0 ? (
                <option value="" className="bg-surface-container text-on-surface">
                  {t.defaultMic}
                </option>
              ) : (
                devices.map((device) => (
                  <option
                    key={device.deviceId}
                    value={device.deviceId}
                    className="bg-surface-container text-on-surface"
                  >
                    {device.label}
                  </option>
                ))
              )}
            </select>

            <div className="ml-0.5 flex items-end gap-0.5" aria-label="Microphone VU meter">
              {VU_THRESHOLDS.map((threshold, idx) => {
                const lit = isMicActive && inputLevel >= threshold
                const barColor =
                  idx >= 4
                    ? 'bg-error'
                    : idx === 3
                      ? 'bg-tertiary'
                      : 'bg-secondary'
                return (
                  <span
                    key={threshold}
                    className={`w-1 rounded-full transition-colors ${
                      idx === 0 || idx === 4
                        ? 'h-2'
                        : idx === 1 || idx === 3
                          ? 'h-2.5'
                          : 'h-3'
                    } ${lit ? barColor : 'bg-surface-variant/70'}`}
                  />
                )
              })}
            </div>

            <button
              type="button"
              disabled={isRecording}
              onClick={onToggleMicMonitor}
              title={isMonitoringMic ? tHooks.stopMicTest : tHooks.testMic}
              aria-pressed={isMonitoringMic}
              className={
                isMonitoringMic
                  ? 'ml-0.5 flex items-center gap-1 rounded bg-secondary/20 px-1.5 py-0.5 text-[10px] font-semibold text-secondary transition-colors'
                  : 'ml-0.5 flex items-center gap-1 rounded bg-surface-container-high/80 px-1.5 py-0.5 text-[10px] font-medium text-outline transition-colors hover:text-on-surface disabled:opacity-40'
              }
            >
              <Activity className="h-2.5 w-2.5" />
              <span>{isMonitoringMic ? tHooks.stopMicTest : tHooks.testMic}</span>
            </button>

            <button
              type="button"
              onClick={onRefreshDevices}
              title={t.refreshDevices}
              className="text-outline transition-colors hover:text-on-surface"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center rounded-lg bg-surface-container-lowest p-0.5">
            {accentOptions.map((option) => {
              const active = accent === option || accentOptions.length === 1
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onSelectAccent(option)}
                  className={
                    active
                      ? 'flex items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary shadow-sm transition-all'
                      : 'flex items-center gap-1 rounded px-2.5 py-1 text-[11px] text-on-surface-variant transition-all hover:text-on-surface'
                  }
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-on-primary" />}
                  <span>{option}</span>
                  <span
                    className={`font-mono text-[9px] ${active ? 'opacity-80' : 'text-outline'}`}
                  >
                    {option === 'US' ? 'General' : 'RP'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Track & category filters + navigation (Drills & Dictation only) */}
      {showDrillFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high/50 pt-1.5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {tracks.length > 0 && (
              <select
                aria-label={tTracks.allTracks}
                value={selectedTrackId ?? ''}
                onChange={(e) =>
                  onSelectTrack(e.target.value ? Number(e.target.value) : null)
                }
                className="max-w-[240px] shrink-0 cursor-pointer rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1 text-[11px] font-medium text-primary outline-none focus:border-primary"
              >
                <option value="" className="bg-surface-container text-on-surface">
                  {tTracks.allTracks}
                </option>
                {tracks.map((track) => (
                  <option
                    key={track.id}
                    value={track.id}
                    className="bg-surface-container text-on-surface"
                  >
                    {language === 'pt-BR' ? track.titlePt : track.titleEn}
                  </option>
                ))}
              </select>
            )}

            {useCategorySelect ? (
              <select
                aria-label={t.allCategories}
                value={selectedCategory}
                onChange={(e) => onSelectCategory(e.target.value)}
                className="max-w-[230px] shrink-0 cursor-pointer rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface outline-none focus:border-primary"
              >
                {categories.map((category) => (
                  <option
                    key={category}
                    value={category}
                    className="bg-surface-container text-on-surface"
                  >
                    {category === 'All'
                      ? `${t.allCategories} (${categories.length - 1})`
                      : category}
                  </option>
                ))}
              </select>
            ) : (
              categories.map((category) => {
                const active = selectedCategory === category
                const label = category === 'All' ? t.allCategories : category
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className={
                      active
                        ? 'flex shrink-0 items-center gap-1 rounded-lg bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm'
                        : 'shrink-0 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface'
                    }
                  >
                    {active && <span className="h-1 w-1 rounded-full bg-primary" />}
                    <span>{label}</span>
                  </button>
                )
              })
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onShuffle}
              title={t.shuffleTitle}
              aria-label={t.shuffleTitle}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant shadow-sm transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={t.nextAria}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary shadow-sm transition-all hover:brightness-110 active:scale-95"
            >
              <span>{t.next}</span>
              <kbd
                aria-hidden="true"
                className="rounded bg-on-primary/20 px-1 py-0.5 font-mono text-[9px] text-on-primary"
              >
                Enter
              </kbd>
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
