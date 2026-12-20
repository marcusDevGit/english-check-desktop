import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Flame,
  Headphones,
  History,
  RefreshCw,
  Target,
  TrendingUp
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_POMODORO_CONFIG,
  type AppLanguage,
  type DailyStudyPoint,
  type ListeningDiagnosticRecord,
  type SavedPhrase,
  type StudyStats
} from '../../../shared/ipc-contracts'
import { ListeningAnalyticsTab } from '../components/stats/ListeningAnalyticsTab'
import { getTranslations, type Translations } from '../i18n/translations'

interface ProgressStatsViewProps {
  language: AppLanguage
  onOpenListening?: () => void
  onOpenPhrasebook?: () => void
}

type HistoryWindow = 14 | 30
type StatsTab = 'evolution' | 'listening' | 'categories' | 'sessions'

function formatShortDay(isoDay: string, language: AppLanguage): string {
  const [year, month, day] = isoDay.split('-').map(Number)
  if (!year || !month || !day) return isoDay
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(language === 'pt-BR' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: '2-digit'
  })
}

interface LongitudinalChartProps {
  points: DailyStudyPoint[]
  language: AppLanguage
  t: Translations['stats']
}

function LongitudinalChart({ points, language, t }: LongitudinalChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const summary = useMemo(() => {
    let totalMinutes = 0
    let activeDays = 0
    let scoredDaysSum = 0
    let scoredDaysCount = 0

    for (const point of points) {
      totalMinutes += point.focusMinutes
      if (point.sessionsCount > 0 || point.focusMinutes > 0) {
        activeDays += 1
      }
      if (point.averageScore !== null) {
        scoredDaysSum += point.averageScore
        scoredDaysCount += 1
      }
    }

    return {
      totalMinutes: Math.round(totalMinutes * 10) / 10,
      activeDays,
      averageScore:
        scoredDaysCount > 0 ? Math.round(scoredDaysSum / scoredDaysCount) : null
    }
  }, [points])

  if (summary.activeDays === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/50 p-4 text-center text-xs text-outline">
        {t.noLongitudinalData}
      </div>
    )
  }

  const maxMinutes = Math.max(
    20,
    ...points.map((point) => Math.ceil(point.focusMinutes / 5) * 5)
  )
  const totalPoints = Math.max(1, points.length)

  const scorePoints = points
    .map((point, index) => {
      if (point.averageScore === null) return null
      const leftPct = ((index + 0.5) / totalPoints) * 100
      return {
        index,
        score: point.averageScore,
        leftPct,
        svgX: leftPct * 10,
        svgY: 100 - point.averageScore
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  const polylinePoints = scorePoints
    .map((pt) => `${pt.svgX.toFixed(1)},${pt.svgY.toFixed(1)}`)
    .join(' ')

  const activePoint =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < points.length
      ? points[hoveredIndex]
      : null
  const firstLabel = points[0] ? formatShortDay(points[0].date, language) : ''
  const midPoint = points[Math.floor(points.length / 2)]
  const midLabel = midPoint ? formatShortDay(midPoint.date, language) : ''
  const lastPoint = points[points.length - 1]
  const lastLabel = lastPoint ? formatShortDay(lastPoint.date, language) : ''

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-4 text-outline">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-primary/75" />
            {t.minutesLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-secondary" />
            {t.scoreTrendLabel}
          </span>
        </div>

        <div className="min-h-4 font-mono text-[11px] text-on-surface-variant">
          {activePoint ? (
            <span>
              {formatShortDay(activePoint.date, language)} • {activePoint.focusMinutes} {t.min} •{' '}
              {activePoint.sessionsCount} {t.sessionsShort}
              {activePoint.averageScore !== null ? ` • ${activePoint.averageScore}%` : ''}
            </span>
          ) : (
            <span className="text-outline">
              0–{maxMinutes} {t.min}
            </span>
          )}
        </div>
      </div>

      <div
        className="rounded-xl border border-surface-container-high bg-surface-container-lowest/70 px-3 pt-3 pb-2"
        role="img"
        aria-label={t.longitudinalTitle}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <div className="flex items-stretch gap-2">
          <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[10px] text-outline">
            <span>{maxMinutes}m</span>
            <span>{Math.round(maxMinutes / 2)}m</span>
            <span>0</span>
          </div>

          <div className="relative h-44 flex-1 border-b border-surface-container-high">
            {[25, 50, 75, 100].map((pct) => (
              <div
                key={pct}
                className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-outline/15"
                style={{ bottom: `${pct}%` }}
              />
            ))}

            <div
              className="grid h-full w-full items-end gap-1"
              style={{
                gridTemplateColumns: `repeat(${totalPoints}, minmax(0, 1fr))`
              }}
            >
              {points.map((point, index) => {
                const heightPct =
                  point.focusMinutes > 0
                    ? Math.max(4, Math.min(100, (point.focusMinutes / maxMinutes) * 100))
                    : 0
                const isHovered = hoveredIndex === index
                return (
                  <div
                    key={point.date}
                    onMouseEnter={() => setHoveredIndex(index)}
                    className="flex h-full cursor-pointer items-end justify-center px-0.5"
                  >
                    {heightPct > 0 && (
                      <div
                        className={`w-full max-w-6 rounded-t transition-all ${
                          isHovered ? 'bg-primary' : 'bg-primary/65'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    )}
                  </div>
                )
              })}
            </div>

            {scorePoints.length >= 2 && (
              <svg
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  points={polylinePoints}
                  className="text-secondary"
                />
              </svg>
            )}

            {scorePoints.map((pt) => (
              <span
                key={pt.index}
                className={`pointer-events-none absolute -translate-x-1/2 translate-y-1/2 rounded-full border border-surface-container-lowest bg-secondary transition-transform ${
                  hoveredIndex === pt.index ? 'h-2.5 w-2.5 scale-110' : 'h-2 w-2'
                }`}
                style={{ left: `${pt.leftPct}%`, bottom: `${pt.score}%` }}
              />
            ))}
          </div>

          <div className="flex flex-col justify-between py-0.5 text-left font-mono text-[10px] text-secondary">
            <span>100%</span>
            <span>50%</span>
            <span className="text-outline">0%</span>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between px-7 font-mono text-[10px] text-outline">
          <span>{firstLabel}</span>
          <span>{midLabel}</span>
          <span>{lastLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2">
          <p className="text-[10px] text-outline">{t.periodMinutesLabel}</p>
          <p className="font-mono text-sm font-semibold text-on-surface">
            {summary.totalMinutes} {t.min}
          </p>
        </div>
        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2">
          <p className="text-[10px] text-outline">{t.activeDaysLabel}</p>
          <p className="font-mono text-sm font-semibold text-primary">
            {summary.activeDays}/{points.length}
          </p>
        </div>
        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2">
          <p className="text-[10px] text-outline">{t.periodAvgLabel}</p>
          <p className="font-mono text-sm font-semibold text-secondary">
            {summary.averageScore !== null ? `${summary.averageScore}%` : '—'}
          </p>
        </div>
      </div>
    </div>
  )
}

export function ProgressStatsView({
  language,
  onOpenListening,
  onOpenPhrasebook
}: ProgressStatsViewProps) {
  const t = getTranslations(language).stats
  const [stats, setStats] = useState<StudyStats | null>(null)
  const [listeningDiagnostics, setListeningDiagnostics] = useState<
    ListeningDiagnosticRecord[]
  >([])
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>([])
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    DEFAULT_POMODORO_CONFIG.dailyGoalMinutes
  )
  const [activeTab, setActiveTab] = useState<StatsTab>('evolution')
  const [historyWindow, setHistoryWindow] = useState<HistoryWindow>(14)
  const [onlyPracticedCategories, setOnlyPracticedCategories] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const loadStats = useCallback(async () => {
    setIsLoading(true)
    const [statsRes, settingsRes, diagnosticsRes, phrasesRes] = await Promise.all([
      window.englishChecks.getStats(),
      window.englishChecks.getSettingsStatus(),
      window.englishChecks.getListeningDiagnostics(),
      window.englishChecks.getSavedPhrases()
    ])
    if (statsRes.ok) setStats(statsRes.data)
    if (settingsRes.ok) {
      setDailyGoalMinutes(settingsRes.data.pomodoroConfig.dailyGoalMinutes)
    }
    if (diagnosticsRes.ok) setListeningDiagnostics(diagnosticsRes.data)
    if (phrasesRes.ok) setSavedPhrases(phrasesRes.data)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    void loadStats()
    const unsubscribe = window.englishChecks.onSettingsUpdated((status) => {
      setDailyGoalMinutes(status.pomodoroConfig.dailyGoalMinutes)
    })
    return unsubscribe
  }, [loadStats])

  const todayMinutes = stats?.todayFocusMinutes ?? 0
  const goalProgressPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100)
  )

  const windowedHistory = useMemo(
    () => (stats?.dailyHistory ?? []).slice(-historyWindow),
    [stats, historyWindow]
  )

  const allCategories = stats?.categoryProgress ?? []
  const practicedCategoriesCount = useMemo(
    () => allCategories.filter((cat) => cat.practicedItems > 0).length,
    [allCategories]
  )
  const visibleCategories = useMemo(
    () =>
      onlyPracticedCategories
        ? allCategories.filter((cat) => cat.practicedItems > 0)
        : allCategories,
    [allCategories, onlyPracticedCategories]
  )

  return (
    <div className="flex w-full flex-col gap-2.5 p-3">
      <section className="flex items-center justify-between rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-md">
        <div>
          <h1 className="text-xs font-semibold text-on-surface">{t.title}</h1>
          <p className="text-[10px] text-outline">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-container-high bg-surface-container-low p-2.5 shadow-lg">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.streak}</span>
            <Flame className="h-3.5 w-3.5 text-tertiary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-on-surface">
            {stats?.currentStreakDays ?? 0}{' '}
            <span className="text-xs font-normal text-outline">{t.days}</span>
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-low p-2.5 shadow-lg">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.totalTime}</span>
            <Clock className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-on-surface">
            {stats?.totalFocusMinutes ?? 0}{' '}
            <span className="text-xs font-normal text-outline">{t.min}</span>
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-low p-2.5 shadow-lg">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.averageScore}</span>
            <Award className="h-3.5 w-3.5 text-secondary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-secondary">
            {stats?.averageScore ?? 0}
            <span className="text-sm font-normal">%</span>
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-low p-2.5 shadow-lg">
          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>{t.totalSessions}</span>
            <Activity className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-on-surface">
            {stats?.totalSessions ?? 0}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-secondary" />
            <span className="text-xs font-semibold text-on-surface">{t.dailyGoalTitle}</span>
            {goalProgressPct >= 100 && (
              <span className="rounded-full bg-secondary-container/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-secondary">
                {t.dailyGoalCompleted}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span className="text-outline">
              {t.todayPomodorosLabel}:{' '}
              <strong className="text-on-surface">{stats?.todayPomodoroCount ?? 0}</strong>
            </span>
            <span className="font-semibold text-on-surface">
              {todayMinutes} / {dailyGoalMinutes} {t.min} ({goalProgressPct}%)
            </span>
          </div>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
          <div
            className="h-full rounded-full bg-secondary transition-all duration-300"
            style={{ width: `${goalProgressPct}%` }}
          />
        </div>
      </section>

      <div
        role="tablist"
        aria-label={t.title}
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-surface-container-high bg-surface-container-low p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'evolution'}
          onClick={() => setActiveTab('evolution')}
          className={
            activeTab === 'evolution'
              ? 'flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container'
              : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>{t.tabEvolution}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'listening'}
          onClick={() => setActiveTab('listening')}
          className={
            activeTab === 'listening'
              ? 'flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container'
              : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }
        >
          <Headphones className="h-3.5 w-3.5" />
          <span>
            {t.tabListening} ({listeningDiagnostics.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className={
            activeTab === 'categories'
              ? 'flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container'
              : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>
            {t.tabCategories} ({allCategories.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sessions'}
          onClick={() => setActiveTab('sessions')}
          className={
            activeTab === 'sessions'
              ? 'flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container'
              : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }
        >
          <History className="h-3.5 w-3.5" />
          <span>
            {t.tabSessions} ({stats?.recentSessions.length ?? 0})
          </span>
        </button>
      </div>

      {activeTab === 'evolution' && (
        <section className="flex flex-col gap-2.5 rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h2 className="text-xs font-semibold text-on-surface">{t.longitudinalTitle}</h2>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-surface-container p-0.5">
              {([14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  aria-pressed={historyWindow === days}
                  onClick={() => setHistoryWindow(days)}
                  className={
                    historyWindow === days
                      ? 'rounded-md bg-primary-container px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-primary-container'
                      : 'rounded-md px-2.5 py-0.5 font-mono text-[10px] text-on-surface-variant hover:text-on-surface'
                  }
                >
                  {days === 14 ? t.window14d : t.window30d}
                </button>
              ))}
            </div>
          </div>

          <LongitudinalChart points={windowedHistory} language={language} t={t} />
        </section>
      )}

      {activeTab === 'listening' && (
        <ListeningAnalyticsTab
          language={language}
          diagnostics={listeningDiagnostics}
          savedPhrases={savedPhrases}
          onOpenListening={onOpenListening}
          onOpenPhrasebook={onOpenPhrasebook}
        />
      )}

      {activeTab === 'categories' && (
        <section className="flex flex-col gap-2.5 rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-secondary" />
              <h2 className="text-xs font-semibold text-on-surface">
                {t.categoryProgressTitle}
              </h2>
              <span className="font-mono text-[10px] text-outline">
                • {t.categorySubtitle}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-surface-container p-0.5">
              <button
                type="button"
                aria-pressed={!onlyPracticedCategories}
                onClick={() => setOnlyPracticedCategories(false)}
                className={
                  !onlyPracticedCategories
                    ? 'rounded-md bg-primary-container px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-primary-container'
                    : 'rounded-md px-2.5 py-0.5 font-mono text-[10px] text-on-surface-variant hover:text-on-surface'
                }
              >
                {t.allCategoriesFilter} ({allCategories.length})
              </button>
              <button
                type="button"
                aria-pressed={onlyPracticedCategories}
                onClick={() => setOnlyPracticedCategories(true)}
                className={
                  onlyPracticedCategories
                    ? 'rounded-md bg-primary-container px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-primary-container'
                    : 'rounded-md px-2.5 py-0.5 font-mono text-[10px] text-on-surface-variant hover:text-on-surface'
                }
              >
                {t.practicedOnlyFilter} ({practicedCategoriesCount})
              </button>
            </div>
          </div>

          {visibleCategories.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/50 p-4 text-center text-xs text-outline">
              {t.noPracticedCategories}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {visibleCategories.map((cat) => {
                const scorePct = cat.averageScore ?? 0
                return (
                  <div
                    key={cat.category}
                    className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] font-semibold text-on-surface">
                        {cat.category}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-secondary">
                        {cat.averageScore !== null ? `${cat.averageScore}%` : '—'}
                      </span>
                    </div>

                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-container">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${scorePct}%` }}
                      />
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-1 font-mono text-[9px] text-outline">
                      <span>
                        {cat.masteredItems}/{cat.totalItems} {t.masteredLabel}
                      </span>
                      <span>
                        {cat.averageStabilityDays}d • {cat.dueItems} {t.dueShort}
                        {cat.totalLapses > 0 ? ` • ${cat.totalLapses} ${t.lapsesShort}` : ''}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'sessions' && (
        <section className="flex flex-col gap-2.5 rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-on-surface">{t.recentSessions}</h2>
            <span className="font-mono text-[10px] text-outline">{t.last10}</span>
          </div>

          {!stats || stats.recentSessions.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/50 p-6 text-center text-xs text-outline">
              {t.emptyHint}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-surface-container-high bg-surface-container-lowest">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-surface-container font-mono text-[10px] text-outline uppercase">
                  <tr>
                    <th className="px-3 py-2">{t.colType}</th>
                    <th className="px-3 py-2">{t.colDuration}</th>
                    <th className="px-3 py-2">{t.colScore}</th>
                    <th className="px-3 py-2">{t.colTimestamp}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-high/60">
                  {stats.recentSessions.map((session) => (
                    <tr key={session.id} className="hover:bg-surface-container/40">
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            session.type === 'pronunciation'
                              ? 'bg-primary/15 text-primary'
                              : session.type === 'writing'
                                ? 'bg-secondary-container/25 text-secondary'
                                : 'bg-tertiary-container/25 text-tertiary'
                          }`}
                        >
                          {t.sessionTypes[session.type]}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-on-surface-variant">
                        {session.durationSeconds}s
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] font-semibold text-on-surface">
                        {session.score !== null ? `${session.score}%` : '—'}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-outline">
                        {new Date(session.createdAt).toLocaleString(
                          language === 'pt-BR' ? 'pt-BR' : 'en-US'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
