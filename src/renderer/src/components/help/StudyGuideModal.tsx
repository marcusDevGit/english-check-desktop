import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  Keyboard,
  Lightbulb,
  Sparkles,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'
import { getStudyGuideCopy } from '../../data/study-guide-content'
import type { StudioView } from '../layout/SidebarRail'

interface StudyGuideModalProps {
  isOpen: boolean
  language: AppLanguage
  activeView: StudioView
  onNavigateView: (view: StudioView) => void
  onClose: () => void
}

type GuideTab = 'modules' | 'routine' | 'shortcuts'

export function StudyGuideModal({
  isOpen,
  language,
  activeView,
  onNavigateView,
  onClose
}: StudyGuideModalProps) {
  const copy = getStudyGuideCopy(language)
  const [activeTab, setActiveTab] = useState<GuideTab>('modules')
  const [selectedView, setSelectedView] = useState<StudioView>(activeView)

  useEffect(() => {
    if (isOpen) {
      setSelectedView(activeView)
      setActiveTab('modules')
    }
  }, [activeView, isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const activeModule =
    copy.modules.find((item) => item.view === selectedView) ?? copy.modules[0]!

  const handleJump = (view: StudioView): void => {
    onNavigateView(view)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-low shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-surface-container-high px-5 py-3.5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-on-surface">{copy.modalTitle}</h2>
              <p className="mt-0.5 text-[11px] leading-relaxed text-on-surface-variant">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="rounded-lg p-1.5 text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-surface-container-high/60 bg-surface-container-lowest/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('modules')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'modules'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{copy.tabCurrent}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('routine')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'routine'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{copy.tabRoutine}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shortcuts')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'shortcuts'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>{copy.tabShortcuts}</span>
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {activeTab === 'modules' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="flex flex-col gap-1 md:col-span-4">
                {copy.modules.map((mod) => {
                  const isSelected = mod.view === selectedView
                  const isCurrent = mod.view === activeView
                  return (
                    <button
                      key={mod.view}
                      type="button"
                      onClick={() => setSelectedView(mod.view)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px] transition-colors ${
                        isSelected
                          ? 'border-primary/60 bg-primary/15 font-semibold text-primary'
                          : 'border-surface-container-high/60 bg-surface-container-lowest text-on-surface-variant hover:border-primary/30 hover:text-on-surface'
                      }`}
                    >
                      <span className="truncate">{mod.title}</span>
                      {isCurrent && (
                        <span className="shrink-0 rounded bg-secondary/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-secondary">
                          {copy.currentBadge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-4 md:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-on-surface">
                      {activeModule.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-on-surface-variant">
                      {activeModule.subtitle}
                    </p>
                  </div>

                  {activeModule.view !== activeView && (
                    <button
                      type="button"
                      onClick={() => handleJump(activeModule.view)}
                      className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary hover:brightness-110"
                    >
                      <span>{copy.openViewBtn}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-surface-container p-2.5">
                    <p className="font-mono text-[9px] font-semibold uppercase tracking-wide text-primary">
                      {copy.trainsLabel}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-on-surface">
                      {activeModule.trains}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-container p-2.5">
                    <p className="font-mono text-[9px] font-semibold uppercase tracking-wide text-secondary">
                      {copy.whenToUseLabel}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-on-surface">
                      {activeModule.whenToUse}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-outline">
                    {copy.howToUseLabel}
                  </p>
                  <ol className="mt-2 space-y-2">
                    {activeModule.steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-on-surface"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[10px] font-bold text-primary">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-secondary/30 bg-secondary-container/15 p-3">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                  <div className="text-[11px] leading-relaxed text-on-surface">
                    <strong className="text-secondary">{copy.proTipLabel}: </strong>
                    {activeModule.proTip}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'routine' && (
            <div className="flex flex-col gap-3">
              <p className="text-xs leading-relaxed text-on-surface-variant">
                {copy.routineIntro}
              </p>

              <div className="flex flex-col gap-2.5">
                {copy.dailyRoutine.map((step) => (
                  <article
                    key={step.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-on-surface">
                          {step.title}
                        </span>
                        <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                          {step.duration}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">
                        {step.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleJump(step.targetView)}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container hover:brightness-110"
                    >
                      <span>{copy.openViewBtn}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="flex flex-col gap-3">
              <p className="text-xs leading-relaxed text-on-surface-variant">
                {copy.shortcutsIntro}
              </p>

              <div className="overflow-hidden rounded-xl border border-surface-container-high bg-surface-container-lowest">
                <table className="w-full border-collapse text-left text-xs">
                  <tbody className="divide-y divide-surface-container-high/60">
                    {copy.shortcuts.map((item) => (
                      <tr key={item.keys} className="hover:bg-surface-container/40">
                        <td className="w-40 px-3.5 py-2.5">
                          <kbd className="rounded-md border border-surface-container-high bg-surface-container px-2 py-1 font-mono text-[11px] font-semibold text-primary">
                            {item.keys}
                          </kbd>
                        </td>
                        <td className="w-48 px-3 py-2.5 text-[11px] font-medium text-secondary">
                          {item.scope}
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-on-surface">
                          {item.action}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
