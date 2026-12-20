import { Headphones, Play, Sparkles } from 'lucide-react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'
import {
  ROLEPLAY_SCENARIO_PRESETS,
  type RoleplayScenarioPreset
} from '../../data/roleplay-scenarios'
import { getTranslations } from '../../i18n/translations'

interface RoleplaySetupPanelProps {
  language: AppLanguage
  activeListeningMode: boolean
  onToggleActiveListening: () => void
  customPersona: string
  customScenario: string
  customObjectivesText: string
  onChangeCustomPersona: (value: string) => void
  onChangeCustomScenario: (value: string) => void
  onChangeCustomObjectives: (value: string) => void
  onStartPreset: (preset: RoleplayScenarioPreset) => void
  onStartCustom: () => void
}

export function RoleplaySetupPanel({
  language,
  activeListeningMode,
  onToggleActiveListening,
  customPersona,
  customScenario,
  customObjectivesText,
  onChangeCustomPersona,
  onChangeCustomScenario,
  onChangeCustomObjectives,
  onStartPreset,
  onStartCustom
}: RoleplaySetupPanelProps) {
  const t = getTranslations(language).roleplay
  const isPt = language === 'pt-BR'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
      {/* Active Listening Mode Banner */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-surface-container-low px-3.5 py-2.5 shadow-sm">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Headphones className="h-4 w-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold text-on-surface">
              {t.activeListeningCardTitle}
            </span>
            <p className="text-[11px] leading-relaxed text-on-surface-variant">
              {t.activeListeningCardDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={activeListeningMode}
          onClick={onToggleActiveListening}
          className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all ${
            activeListeningMode
              ? 'bg-primary text-on-primary shadow-sm'
              : 'border border-surface-container-high bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              activeListeningMode ? 'bg-on-primary' : 'bg-outline/60'
            }`}
          />
          <span>
            {t.activeListeningToggle}: {activeListeningMode ? 'ON' : 'OFF'}
          </span>
        </button>
      </section>

      {/* Preset Scenarios Grid */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
        {ROLEPLAY_SCENARIO_PRESETS.map((preset) => (
          <article
            key={preset.id}
            className="flex flex-col justify-between gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-sm transition-colors hover:border-primary/40"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-on-surface">
                  {isPt ? preset.titlePt : preset.titleEn}
                </span>
                <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {preset.level}
                </span>
              </div>
              <span className="text-[10px] font-medium text-secondary">
                {preset.persona}
              </span>
              <p className="text-[11px] leading-relaxed text-on-surface-variant">
                {preset.scenario}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onStartPreset(preset)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>{t.startScenario}</span>
            </button>
          </article>
        ))}
      </div>

      {/* Custom Scenario Builder */}
      <section className="flex flex-col gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-sm">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold text-on-surface">{t.customTitle}</h2>
        </div>
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
          <input
            type="text"
            value={customPersona}
            onChange={(e) => onChangeCustomPersona(e.target.value)}
            maxLength={120}
            placeholder={t.customPersonaPlaceholder}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-4"
          />
          <input
            type="text"
            value={customScenario}
            onChange={(e) => onChangeCustomScenario(e.target.value)}
            maxLength={400}
            placeholder={t.customScenarioPlaceholder}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-4"
          />
          <input
            type="text"
            value={customObjectivesText}
            onChange={(e) => onChangeCustomObjectives(e.target.value)}
            maxLength={300}
            placeholder={t.customObjectivesPlaceholder}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-3"
          />
          <button
            type="button"
            disabled={!customPersona.trim() || !customScenario.trim()}
            onClick={onStartCustom}
            className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 lg:col-span-1"
          >
            {t.startCustom}
          </button>
        </div>
      </section>
    </div>
  )
}
