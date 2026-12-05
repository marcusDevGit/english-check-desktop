import { AlertTriangle } from 'lucide-react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { AudioCaptureQuality } from '../../utils/audio-input-quality'

interface MicInputWarningBannerProps {
  language: AppLanguage
  captureQuality: AudioCaptureQuality | null
  compact?: boolean
}

export function MicInputWarningBanner({
  language,
  captureQuality,
  compact = false
}: MicInputWarningBannerProps) {
  if (!captureQuality || captureQuality.status === 'ok') return null

  const t = getTranslations(language).hooks
  const message =
    captureQuality.status === 'too_short'
      ? t.audioTooShortWarning
      : captureQuality.status === 'silent'
        ? t.audioSilentWarning
        : t.audioTooQuietWarning

  return (
    <div
      role="status"
      className={`flex items-center gap-2 rounded-xl border border-tertiary/40 bg-tertiary/10 text-tertiary ${
        compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-3 py-2 text-[11px]'
      }`}
    >
      <AlertTriangle className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span>{message}</span>
    </div>
  )
}
