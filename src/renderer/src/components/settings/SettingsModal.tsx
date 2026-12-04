import {
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODEL_PRESETS,
  type AppLanguage,
  type BackupFormat,
  type GeminiModelInfo,
  type SettingsStatus
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import { TtsCacheSection } from './TtsCacheSection'
import { UpdateSection } from './UpdateSection'

interface SettingsModalProps {
  isOpen: boolean
  language: AppLanguage
  onLanguageChanged: (language: AppLanguage) => void
  onDatabaseRestored?: () => void
  onClose: () => void
}

export function SettingsModal({
  isOpen,
  language,
  onLanguageChanged,
  onDatabaseRestored,
  onClose
}: SettingsModalProps) {
  const t = getTranslations(language).settings

  const [status, setStatus] = useState<SettingsStatus | null>(null)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [availableModels, setAvailableModels] = useState<GeminiModelInfo[]>([])
  const [isLoadingModels, setIsLoadingModels] = useState(false)
  const [isCustomModelMode, setIsCustomModelMode] = useState(false)
  const [customModelInput, setCustomModelInput] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const selectableModels = useMemo<GeminiModelInfo[]>(() => {
    const byId = new Map<string, GeminiModelInfo>()
    for (const item of availableModels) {
      byId.set(item.id, item)
    }
    for (const preset of GEMINI_MODEL_PRESETS) {
      if (!byId.has(preset)) {
        byId.set(preset, { id: preset, displayName: preset })
      }
    }
    if (status?.model && !byId.has(status.model)) {
      byId.set(status.model, { id: status.model, displayName: status.model })
    }
    if (status?.fallbackModel && !byId.has(status.fallbackModel)) {
      byId.set(status.fallbackModel, {
        id: status.fallbackModel,
        displayName: status.fallbackModel
      })
    }
    return Array.from(byId.values())
  }, [availableModels, status?.fallbackModel, status?.model])

  const loadAvailableModels = useCallback(async (showErrors = false): Promise<void> => {
    setIsLoadingModels(true)
    const res = await window.englishChecks.listGeminiModels()
    setIsLoadingModels(false)

    if (res.ok) {
      setAvailableModels(res.data)
      if (res.data.length > 0) {
        setIsCustomModelMode(false)
      }
    } else if (showErrors) {
      setFeedback({ type: 'error', text: res.error })
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    setFeedback(null)
    setApiKeyInput('')
    setConfirmRestore(false)
    setIsCustomModelMode(false)
    void window.englishChecks.getSettingsStatus().then((res) => {
      if (res.ok) {
        setStatus(res.data)
        if (res.data.hasApiKey) {
          void loadAvailableModels(false)
        }
      }
    })
  }, [isOpen, loadAvailableModels])

  if (!isOpen) return null

  const handleLanguageChange = async (nextLang: AppLanguage): Promise<void> => {
    if (nextLang === language || isSaving) return
    setIsSaving(true)
    setFeedback(null)
    const res = await window.englishChecks.saveLanguage({ language: nextLang })
    setIsSaving(false)

    if (res.ok) {
      setStatus(res.data)
      onLanguageChanged(res.data.language)
      setFeedback({
        type: 'success',
        text: getTranslations(res.data.language).settings.languageSavedSuccess
      })
    } else {
      setFeedback({ type: 'error', text: res.error })
    }
  }

  const handleSave = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    if (!apiKeyInput.trim()) return

    setIsSaving(true)
    setFeedback(null)
    const res = await window.englishChecks.saveApiKey({ apiKey: apiKeyInput.trim() })
    setIsSaving(false)

    if (res.ok) {
      setStatus(res.data)
      setApiKeyInput('')
      setFeedback({ type: 'success', text: t.keySavedSuccess })
      void loadAvailableModels(false)
    } else {
      setFeedback({ type: 'error', text: res.error })
    }
  }

  const handleSaveAiModelSettings = async (
    nextModel: string,
    nextFallback: string | null
  ): Promise<void> => {
    if (isSaving || isBackingUp) return
    setIsSaving(true)
    setFeedback(null)
    const normalizedFallback = nextFallback && nextFallback !== nextModel ? nextFallback : null
    const res = await window.englishChecks.saveAiSettings({
      model: nextModel,
      fallbackModel: normalizedFallback
    })
    setIsSaving(false)

    if (res.ok) {
      setStatus(res.data)
      setIsCustomModelMode(false)
      setCustomModelInput('')
      setFeedback({ type: 'success', text: t.modelSavedSuccess })
    } else {
      setFeedback({ type: 'error', text: res.error })
    }
  }

  const handleClear = async (): Promise<void> => {
    setIsSaving(true)
    setFeedback(null)
    const res = await window.englishChecks.clearApiKey()
    setIsSaving(false)

    if (res.ok) {
      setStatus(res.data)
      setFeedback({ type: 'success', text: t.keyClearedSuccess })
    } else {
      setFeedback({ type: 'error', text: res.error })
    }
  }

  const handleExportBackup = async (format: BackupFormat): Promise<void> => {
    if (isBackingUp || isSaving) return
    setIsBackingUp(true)
    setConfirmRestore(false)
    setFeedback(null)

    const res = await window.englishChecks.exportDatabaseBackup({ format })
    setIsBackingUp(false)

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error })
      return
    }
    if (!res.data.cancelled) {
      const unitLabel = language === 'pt-BR' ? 'registros' : 'records'
      setFeedback({
        type: 'success',
        text: `${t.backupExportSuccess} (${res.data.recordCount} ${unitLabel} • .${res.data.format}).`
      })
    }
  }

  const handleRestoreBackup = async (): Promise<void> => {
    if (isBackingUp || isSaving) return
    setIsBackingUp(true)
    setConfirmRestore(false)
    setFeedback(null)

    const res = await window.englishChecks.restoreDatabaseBackup()
    setIsBackingUp(false)

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error })
      return
    }
    if (!res.data.cancelled) {
      const unitLabel = language === 'pt-BR' ? 'registros' : 'records'
      onDatabaseRestored?.()
      setFeedback({
        type: 'success',
        text: `${t.backupRestoreSuccess} (${res.data.recordCount} ${unitLabel} • .${res.data.format}).`
      })
    }
  }

  const sourceLabel =
    status?.source === 'safeStorage'
      ? t.statusSafeStorage
      : status?.source === 'env'
        ? t.statusEnv
        : t.statusNone

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-surface-container-high pb-3">
          <div>
            <h2 id="settings-modal-title" className="text-sm font-semibold text-on-surface">
              {t.title}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeDialog}
            className="rounded-lg p-1 text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="mt-4 flex flex-col gap-3.5">
          {/* Language Switcher */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                <Globe className="h-3.5 w-3.5 text-primary" />
                {t.languageTitle}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-outline">{t.languageHelp}</p>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'pt-BR', label: t.ptBrLabel },
                  { id: 'en', label: t.enLabel }
                ] as const
              ).map((option) => {
                const active = language === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleLanguageChange(option.id)}
                    className={
                      active
                        ? 'rounded-lg border border-primary/50 bg-primary-container px-3 py-1.5 text-xs font-semibold text-on-primary-container shadow-sm'
                        : 'rounded-lg border border-surface-container-high bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface'
                    }
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Gemini Key */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                {t.geminiEngine}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] ${
                  status?.hasApiKey
                    ? 'bg-secondary-container/25 text-secondary'
                    : 'bg-tertiary-container/25 text-tertiary'
                }`}
              >
                <ShieldCheck className="h-3 w-3" />
                {sourceLabel}
              </span>
            </div>

            <div className="mt-3">
              <label
                htmlFor="gemini-api-key"
                className="block text-[11px] font-medium text-on-surface-variant"
              >
                {status?.hasApiKey ? t.replaceKey : t.enterKey}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="gemini-api-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-surface-container-high bg-surface-container px-3 py-2 pr-9 font-mono text-xs text-on-surface placeholder:text-outline/60 focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? t.hideApiKey : t.showApiKey}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-outline hover:text-on-surface"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] text-outline">
                  {t.activeModel}:{' '}
                  <span className="text-on-surface">
                    {status?.model ?? DEFAULT_GEMINI_MODEL}
                  </span>
                </p>
                {status?.hasApiKey && (
                  <button
                    type="button"
                    disabled={isLoadingModels || isSaving || isBackingUp}
                    onClick={() => void loadAvailableModels(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-surface-container-high bg-surface-container px-2 py-0.5 text-[10px] font-medium text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isLoadingModels ? 'animate-spin' : ''}`}
                    />
                    <span>{isLoadingModels ? t.detectingModelsBtn : t.detectModelsBtn}</span>
                  </button>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="gemini-primary-model"
                    className="block text-[11px] font-medium text-on-surface-variant"
                  >
                    {t.primaryModelLabel}
                  </label>
                  <select
                    id="gemini-primary-model"
                    disabled={isSaving || isBackingUp}
                    value={
                      isCustomModelMode
                        ? '__custom__'
                        : (status?.model ?? DEFAULT_GEMINI_MODEL)
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      if (val === '__custom__') {
                        setIsCustomModelMode(true)
                        setCustomModelInput(status?.model ?? '')
                        return
                      }
                      setIsCustomModelMode(false)
                      void handleSaveAiModelSettings(val, status?.fallbackModel ?? null)
                    }}
                    className="mt-1 w-full rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
                  >
                    {selectableModels.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.displayName !== entry.id
                          ? `${entry.displayName} (${entry.id})`
                          : entry.id}
                      </option>
                    ))}
                    <option value="__custom__">{t.customModelOption}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="gemini-fallback-model"
                    className="block text-[11px] font-medium text-on-surface-variant"
                  >
                    {t.fallbackModelLabel}
                  </label>
                  <select
                    id="gemini-fallback-model"
                    disabled={isSaving || isBackingUp}
                    value={status?.fallbackModel ?? ''}
                    onChange={(e) => {
                      const nextFallback = e.target.value || null
                      void handleSaveAiModelSettings(
                        status?.model ?? DEFAULT_GEMINI_MODEL,
                        nextFallback
                      )
                    }}
                    className="mt-1 w-full rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="">{t.fallbackDisabledOption}</option>
                    {selectableModels
                      .filter((entry) => entry.id !== status?.model)
                      .map((entry) => (
                        <option key={entry.id} value={entry.id}>
                          {entry.displayName !== entry.id
                            ? `${entry.displayName} (${entry.id})`
                            : entry.id}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {isCustomModelMode && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={t.customModelOption}
                    value={customModelInput}
                    onChange={(e) => setCustomModelInput(e.target.value)}
                    placeholder={t.customModelPlaceholder}
                    className="min-w-0 flex-1 rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 font-mono text-xs text-on-surface placeholder:text-outline/60 focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isSaving || isBackingUp || customModelInput.trim().length < 3}
                    onClick={() =>
                      void handleSaveAiModelSettings(
                        customModelInput.trim(),
                        status?.fallbackModel ?? null
                      )
                    }
                    className="rounded-lg bg-surface-container-high px-3 py-1.5 text-xs font-medium text-on-surface hover:text-primary disabled:opacity-40"
                  >
                    {t.applyCustomModelBtn}
                  </button>
                </div>
              )}

              <p className="mt-2 text-[10px] leading-relaxed text-outline">
                {t.modelFallbackHint}
              </p>
            </div>
          </div>

          {/* Local Database Backup & Restore */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
              <Database className="h-3.5 w-3.5 text-primary" />
              {t.backupTitle}
            </span>
            <p className="mt-1 text-[11px] text-outline">{t.backupHelp}</p>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isBackingUp || isSaving}
                onClick={() => void handleExportBackup('db')}
                className="flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.exportDbBtn}</span>
              </button>

              <button
                type="button"
                disabled={isBackingUp || isSaving}
                onClick={() => void handleExportBackup('json')}
                className="flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.exportJsonBtn}</span>
              </button>

              <button
                type="button"
                disabled={isBackingUp || isSaving}
                onClick={() => setConfirmRestore(true)}
                className="flex items-center gap-1.5 rounded-lg border border-tertiary/40 bg-tertiary-container/20 px-2.5 py-1.5 text-xs font-medium text-tertiary transition-colors hover:bg-tertiary-container/35 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isBackingUp ? t.backupRunning : t.restoreBackupBtn}</span>
              </button>
            </div>

            {confirmRestore && (
              <div className="mt-2.5 rounded-lg border border-tertiary/40 bg-tertiary-container/15 p-2.5 text-[11px]">
                <p className="text-on-surface">{t.confirmRestorePrompt}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBackingUp}
                    onClick={() => void handleRestoreBackup()}
                    className="rounded-md bg-tertiary px-2.5 py-1 font-semibold text-on-tertiary hover:brightness-110 disabled:opacity-50"
                  >
                    {t.confirmRestoreBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isBackingUp}
                    onClick={() => setConfirmRestore(false)}
                    className="rounded-md px-2.5 py-1 text-on-surface-variant hover:bg-surface-container"
                  >
                    {t.cancelRestoreBtn}
                  </button>
                </div>
              </div>
            )}
          </div>

          <TtsCacheSection isOpen={isOpen} t={t} />

          <UpdateSection isOpen={isOpen} t={t} />

          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                feedback.type === 'success'
                  ? 'bg-secondary-container/20 text-secondary'
                  : 'bg-error-container/25 text-error'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            {status?.source === 'safeStorage' ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleClear()}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-error transition-colors hover:bg-error-container/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.removeStoredKey}</span>
              </button>
            ) : (
              <span className="font-mono text-[10px] text-outline">
                {t.neverLeavesMain}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              >
                {t.close}
              </button>
              <button
                type="submit"
                disabled={isSaving || apiKeyInput.trim().length < 10}
                className="rounded-lg bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSaving ? t.saving : t.saveKey}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
