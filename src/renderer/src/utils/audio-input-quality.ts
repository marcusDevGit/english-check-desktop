export type AudioCaptureStatus = 'ok' | 'too_short' | 'silent' | 'too_quiet'

export interface AudioCaptureQuality {
  status: AudioCaptureStatus
  durationMs: number
  maxPeak: number
  averagePeak: number
  activeRatio: number
}

export const MIN_CAPTURE_DURATION_MS = 450
export const MAX_CAPTURE_DURATION_MS = 60_000
export const MAX_RECORDED_PEAKS = 1_200
export const SILENT_MAX_PEAK_THRESHOLD = 0.035
export const QUIET_MAX_PEAK_THRESHOLD = 0.14
export const ACTIVE_SAMPLE_THRESHOLD = 0.06
export const MIN_ACTIVE_RATIO = 0.08

export function computeScaledTimeDomainPeak(timeData: Uint8Array): number {
  let peak = 0
  for (let i = 0; i < timeData.length; i += 1) {
    const normalized = Math.abs((timeData[i] - 128) / 128)
    if (normalized > peak) peak = normalized
  }
  return Math.min(1, peak * 1.8)
}

export function assessCapturedAudio(
  peaks: readonly number[],
  durationMs: number
): AudioCaptureQuality {
  let maxPeak = 0
  let sum = 0
  let activeCount = 0

  for (const rawPeak of peaks) {
    const clamped = Math.max(0, Math.min(1, rawPeak))
    if (clamped > maxPeak) maxPeak = clamped
    if (clamped >= ACTIVE_SAMPLE_THRESHOLD) activeCount += 1
    sum += clamped
  }

  const sampleCount = peaks.length
  const averagePeak = sampleCount > 0 ? sum / sampleCount : 0
  const activeRatio = sampleCount > 0 ? activeCount / sampleCount : 0

  let status: AudioCaptureStatus = 'ok'
  if (durationMs < MIN_CAPTURE_DURATION_MS) {
    status = 'too_short'
  } else if (sampleCount === 0 || maxPeak < SILENT_MAX_PEAK_THRESHOLD) {
    status = 'silent'
  } else if (maxPeak < QUIET_MAX_PEAK_THRESHOLD && activeRatio < MIN_ACTIVE_RATIO) {
    status = 'too_quiet'
  }

  return {
    status,
    durationMs,
    maxPeak,
    averagePeak,
    activeRatio
  }
}
