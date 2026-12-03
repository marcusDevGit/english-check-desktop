import { AlertTriangle, Sparkles } from 'lucide-react'

interface LabAlertBannersProps {
  recorderError: string | null
  voiceWarning: string | null
  analysisNotice: string | null
}

export function LabAlertBanners({
  recorderError,
  voiceWarning,
  analysisNotice
}: LabAlertBannersProps) {
  if (!recorderError && !voiceWarning && !analysisNotice) {
    return null
  }

  return (
    <div className="relative z-10 flex flex-col gap-1.5">
      {recorderError && (
        <div className="flex items-center gap-2 rounded-xl border border-error/30 bg-error-container/25 px-3 py-2 text-[11px] text-error">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{recorderError}</span>
        </div>
      )}
      {voiceWarning && (
        <div className="flex items-center gap-2 rounded-xl border border-tertiary/30 bg-tertiary-container/20 px-3 py-2 text-[11px] text-tertiary">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{voiceWarning}</span>
        </div>
      )}
      {analysisNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-error/30 bg-error-container/20 px-3 py-2 text-[11px] text-error">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>{analysisNotice}</span>
        </div>
      )}
    </div>
  )
}
