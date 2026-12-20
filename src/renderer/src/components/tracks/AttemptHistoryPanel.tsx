import { ChevronDown, ChevronUp, History } from 'lucide-react'
import { useState } from 'react'
import type { ActivityAttemptRecord, AppLanguage } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

interface AttemptHistoryPanelProps {
  language: AppLanguage
  attempts: ActivityAttemptRecord[]
}

function formatAttemptDate(isoDate: string, language: AppLanguage): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleString(language === 'pt-BR' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function summarizeAttempt(
  attempt: ActivityAttemptRecord,
  language: AppLanguage
): { primary: string; secondary?: string } {
  const isPt = language === 'pt-BR'
  const { data } = attempt

  switch (data.type) {
    case 'micro_writing':
      return {
        primary: data.draft,
        secondary: `${isPt ? 'Correção' : 'Corrected'}: ${data.result.correctedText}`
      }
    case 'open_qa':
      return {
        primary: `“${data.result.transcript}”`,
        secondary: data.result.feedback
      }
    case 'roleplay': {
      const userMessages = data.history.filter((msg) => msg.role === 'user')
      const lastUserMsg = userMessages[userMessages.length - 1]?.content ?? ''
      return {
        primary: lastUserMsg
          ? `“${lastUserMsg}”`
          : isPt
            ? 'Diálogo salvo'
            : 'Saved dialogue',
        secondary: isPt
          ? `${userMessages.length} turno(s) • ${data.achievedObjectives.length} objetivo(s) atingido(s)`
          : `${userMessages.length} turn(s) • ${data.achievedObjectives.length} objective(s) achieved`
      }
    }
    case 'listening_comprehension':
      return {
        primary: isPt
          ? `Compreensão auditiva: ${data.correctCount}/${data.totalQuestions} questões corretas`
          : `Listening comprehension: ${data.correctCount}/${data.totalQuestions} questions correct`
      }
    case 'shadowing':
    case 'listening_repeat':
      return {
        primary: data.result.fluencyNote,
        secondary: data.result.articulatoryTip
      }
  }
}

export function AttemptHistoryPanel({
  language,
  attempts
}: AttemptHistoryPanelProps) {
  const t = getTranslations(language).tracks
  const [isOpen, setIsOpen] = useState(false)

  if (attempts.length === 0) {
    return null
  }

  return (
    <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-on-surface-variant hover:text-on-surface"
      >
        <span className="flex items-center gap-2">
          <History className="h-3.5 w-3.5 text-primary" />
          <span>
            {t.savedHistoryLabel} ({attempts.length})
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>

      {isOpen && (
        <ul className="divide-y divide-surface-container-high border-t border-surface-container-high px-3.5">
          {attempts.map((attempt, index) => {
            const summary = summarizeAttempt(attempt, language)
            const attemptNumber = attempts.length - index
            return (
              <li key={attempt.id} className="space-y-1 py-2.5 text-[11px]">
                <div className="flex items-center justify-between font-mono text-[10px] text-outline">
                  <span>
                    {t.attemptLabel} #{attemptNumber} •{' '}
                    {formatAttemptDate(attempt.createdAt, language)}
                  </span>
                  <span className="font-semibold text-secondary">{attempt.score}%</span>
                </div>
                <p className="text-on-surface">{summary.primary}</p>
                {summary.secondary && (
                  <p className="text-on-surface-variant">{summary.secondary}</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
