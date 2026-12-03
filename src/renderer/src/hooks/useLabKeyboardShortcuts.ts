import { useEffect } from 'react'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

interface LabKeyboardShortcutsOptions {
  onToggleRecording: () => void | Promise<void>
  onShuffle: () => void
  onRetry: () => void
  onNext: () => void
}

/**
 * Binds Pronunciation Lab global shortcuts (Space, R, Ctrl+R, Enter) when focus is not on an input.
 */
export function useLabKeyboardShortcuts({
  onToggleRecording,
  onShuffle,
  onRetry,
  onNext
}: LabKeyboardShortcutsOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isEditableTarget(event.target)) return

      if (event.code === 'Space') {
        event.preventDefault()
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur()
        }
        void onToggleRecording()
        return
      }

      if (event.ctrlKey && event.key.toLowerCase() === 'r') {
        event.preventDefault()
        onShuffle()
        return
      }

      if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'r') {
        event.preventDefault()
        onRetry()
        return
      }

      if (event.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) {
        event.preventDefault()
        onNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onNext, onRetry, onShuffle, onToggleRecording])
}
