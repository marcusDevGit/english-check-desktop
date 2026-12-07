import { useCallback, useEffect, useRef, useState } from 'react'
import {
  MAX_AUDIO_PAYLOAD_BYTES,
  type AppLanguage
} from '../../../shared/ipc-contracts'
import { getTranslations } from '../i18n/translations'
import {
  MAX_CAPTURE_DURATION_MS,
  MAX_RECORDED_PEAKS,
  assessCapturedAudio,
  computeScaledTimeDomainPeak,
  type AudioCaptureQuality
} from '../utils/audio-input-quality'

export interface AudioInputDevice {
  deviceId: string
  label: string
}

export interface PlayRecordingOptions {
  onEnded?: () => void
  onError?: () => void
}

interface UseAudioRecorderResult {
  devices: AudioInputDevice[]
  selectedDeviceId: string
  setSelectedDeviceId: (deviceId: string) => void
  refreshDevices: () => Promise<void>
  isRecording: boolean
  isMonitoringMic: boolean
  isPlayingRecording: boolean
  inputLevel: number
  liveSamples: number[]
  recordedPeaks: number[]
  durationMs: number
  audioBytes: Uint8Array | null
  mimeType: string | null
  captureQuality: AudioCaptureQuality | null
  error: string | null
  startMicMonitor: () => Promise<void>
  stopMicMonitor: () => void
  toggleMicMonitor: () => Promise<void>
  startRecording: () => Promise<void>
  stopRecording: () => void
  toggleRecording: () => Promise<void>
  playRecording: (options?: PlayRecordingOptions) => void
  stopPlayback: () => void
  clearRecording: () => void
}

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus'
]

function pickSupportedMimeType(): string {
  for (const candidate of PREFERRED_MIME_TYPES) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(candidate)) {
      return candidate
    }
  }
  return ''
}

export function useAudioRecorder(language: AppLanguage = 'pt-BR'): UseAudioRecorderResult {
  const t = getTranslations(language).hooks

  const [devices, setDevices] = useState<AudioInputDevice[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('')
  const [isRecording, setIsRecording] = useState(false)
  const [isMonitoringMic, setIsMonitoringMic] = useState(false)
  const [isPlayingRecording, setIsPlayingRecording] = useState(false)
  const [inputLevel, setInputLevel] = useState(0)
  const [liveSamples, setLiveSamples] = useState<number[]>([])
  const [recordedPeaks, setRecordedPeaks] = useState<number[]>([])
  const [durationMs, setDurationMs] = useState(0)
  const [audioBytes, setAudioBytes] = useState<Uint8Array | null>(null)
  const [mimeType, setMimeType] = useState<string | null>(null)
  const [captureQuality, setCaptureQuality] = useState<AudioCaptureQuality | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const maxDurationTimerRef = useRef<number | null>(null)
  const isMonitoringRef = useRef(false)
  const chunksRef = useRef<Blob[]>([])
  const peaksBufferRef = useRef<number[]>([])
  const startTimeRef = useRef<number>(0)
  const objectUrlRef = useRef<string | null>(null)
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null)
  const playbackOnEndedRef = useRef<(() => void) | undefined>(undefined)
  const playbackOnErrorRef = useRef<(() => void) | undefined>(undefined)

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices()
      const inputs = allDevices
        .filter((device) => device.kind === 'audioinput')
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Audio Input #${index + 1}`
        }))
      setDevices(inputs)
      setSelectedDeviceId((current) => {
        if (current && inputs.some((item) => item.deviceId === current)) {
          return current
        }
        return inputs[0]?.deviceId ?? ''
      })
    } catch {
      setError(t.micListError)
    }
  }, [t.micListError])

  useEffect(() => {
    void refreshDevices()
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices?.addEventListener) return

    const handleChange = (): void => {
      void refreshDevices()
    }
    mediaDevices.addEventListener('devicechange', handleChange)
    return () => {
      mediaDevices.removeEventListener('devicechange', handleChange)
    }
  }, [refreshDevices])

  const cleanupAudioGraph = useCallback(() => {
    if (maxDurationTimerRef.current !== null) {
      window.clearTimeout(maxDurationTimerRef.current)
      maxDurationTimerRef.current = null
    }
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close()
      audioContextRef.current = null
    }
    setInputLevel(0)
  }, [])

  const stopPlayback = useCallback(() => {
    playbackOnEndedRef.current = undefined
    playbackOnErrorRef.current = undefined
    if (playbackAudioRef.current) {
      playbackAudioRef.current.onended = null
      playbackAudioRef.current.onerror = null
      playbackAudioRef.current.pause()
      playbackAudioRef.current.currentTime = 0
      playbackAudioRef.current = null
    }
    setIsPlayingRecording(false)
  }, [])

  const clearRecording = useCallback(() => {
    stopPlayback()
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setAudioBytes(null)
    setMimeType(null)
    setRecordedPeaks([])
    setLiveSamples([])
    setDurationMs(0)
    setCaptureQuality(null)
    setError(null)
  }, [stopPlayback])

  const formatMicAccessError = useCallback(
    (err: unknown): string => {
      if (err instanceof Error && err.name === 'NotAllowedError') {
        return t.micDenied
      }
      return t.micAccessError
    },
    [t.micAccessError, t.micDenied]
  )

  const openAnalyserSession = useCallback(async () => {
    const audioConstraint: MediaTrackConstraints = selectedDeviceId
      ? {
          deviceId: { exact: selectedDeviceId },
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      : {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint })
    streamRef.current = stream
    void refreshDevices()

    const audioContext = new AudioContext()
    audioContextRef.current = audioContext
    const source = audioContext.createMediaStreamSource(stream)
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 256
    source.connect(analyser)

    const timeData = new Uint8Array(analyser.fftSize)
    return { stream, analyser, timeData }
  }, [refreshDevices, selectedDeviceId])

  const stopMicMonitor = useCallback(() => {
    isMonitoringRef.current = false
    setIsMonitoringMic(false)
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      cleanupAudioGraph()
    }
  }, [cleanupAudioGraph])

  const startMicMonitor = useCallback(async () => {
    if (isRecording || isMonitoringRef.current) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t.micUnavailable)
      return
    }

    setError(null)
    try {
      const { analyser, timeData } = await openAnalyserSession()
      isMonitoringRef.current = true
      setIsMonitoringMic(true)

      let lastUiUpdate = 0
      const sampleMonitor = (): void => {
        if (!isMonitoringRef.current) return
        analyser.getByteTimeDomainData(timeData)
        const scaled = computeScaledTimeDomainPeak(timeData)

        const now = performance.now()
        if (now - lastUiUpdate >= 50) {
          lastUiUpdate = now
          setInputLevel(scaled)
        }
        rafIdRef.current = requestAnimationFrame(sampleMonitor)
      }

      rafIdRef.current = requestAnimationFrame(sampleMonitor)
    } catch (err) {
      cleanupAudioGraph()
      isMonitoringRef.current = false
      setIsMonitoringMic(false)
      setError(formatMicAccessError(err))
    }
  }, [cleanupAudioGraph, formatMicAccessError, isRecording, openAnalyserSession, t.micUnavailable])

  const toggleMicMonitor = useCallback(async () => {
    if (isMonitoringRef.current) {
      stopMicMonitor()
      return
    }
    await startMicMonitor()
  }, [startMicMonitor, stopMicMonitor])

  useEffect(() => {
    if (!isMonitoringRef.current || isRecording) return
    stopMicMonitor()
    void startMicMonitor()
  }, [selectedDeviceId, isRecording, startMicMonitor, stopMicMonitor])

  const startRecording = useCallback(async () => {
    if (isRecording) return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(t.micUnavailable)
      return
    }

    stopMicMonitor()
    clearRecording()

    try {
      const { stream, analyser, timeData } = await openAnalyserSession()
      peaksBufferRef.current = []

      const chosenMimeType = pickSupportedMimeType()
      const recorder = chosenMimeType
        ? new MediaRecorder(stream, { mimeType: chosenMimeType })
        : new MediaRecorder(stream)

      chunksRef.current = []
      startTimeRef.current = performance.now()

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        const finalDuration = Math.max(0, Math.round(performance.now() - startTimeRef.current))
        const resolvedMime = recorder.mimeType || chosenMimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: resolvedMime })
        chunksRef.current = []
        const buffer = await blob.arrayBuffer()

        if (buffer.byteLength > MAX_AUDIO_PAYLOAD_BYTES) {
          setAudioBytes(null)
          setMimeType(null)
          setRecordedPeaks([])
          setDurationMs(0)
          setCaptureQuality(null)
          setError(t.audioTooLargeError)
          cleanupAudioGraph()
          setIsRecording(false)
          return
        }

        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current)
        }
        objectUrlRef.current = URL.createObjectURL(blob)

        const collectedPeaks = [...peaksBufferRef.current]
        setAudioBytes(new Uint8Array(buffer))
        setMimeType(resolvedMime)
        setDurationMs(finalDuration)
        setRecordedPeaks(collectedPeaks)
        setCaptureQuality(assessCapturedAudio(collectedPeaks, finalDuration))
        cleanupAudioGraph()
        setIsRecording(false)
      }

      recorder.onerror = () => {
        chunksRef.current = []
        setError(t.recordError)
        cleanupAudioGraph()
        setIsRecording(false)
      }

      mediaRecorderRef.current = recorder
      recorder.start(100)
      setIsRecording(true)

      maxDurationTimerRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          setError(t.maxDurationReached)
          mediaRecorderRef.current.stop()
        }
      }, MAX_CAPTURE_DURATION_MS)

      let lastUiUpdate = 0
      const sampleFrame = (): void => {
        analyser.getByteTimeDomainData(timeData)
        const scaled = computeScaledTimeDomainPeak(timeData)

        const now = performance.now()
        if (now - lastUiUpdate >= 50) {
          lastUiUpdate = now
          if (peaksBufferRef.current.length < MAX_RECORDED_PEAKS) {
            peaksBufferRef.current.push(scaled)
          }
          setInputLevel(scaled)
          setDurationMs(Math.round(now - startTimeRef.current))
          setLiveSamples((prev) => {
            const next = [...prev, scaled]
            return next.length > 72 ? next.slice(next.length - 72) : next
          })
        }

        rafIdRef.current = requestAnimationFrame(sampleFrame)
      }

      rafIdRef.current = requestAnimationFrame(sampleFrame)
    } catch (err) {
      cleanupAudioGraph()
      setIsRecording(false)
      setError(formatMicAccessError(err))
    }
  }, [
    clearRecording,
    cleanupAudioGraph,
    formatMicAccessError,
    isRecording,
    openAnalyserSession,
    stopMicMonitor,
    t.audioTooLargeError,
    t.maxDurationReached,
    t.micUnavailable,
    t.recordError
  ])

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }
  }, [])

  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      stopRecording()
      return
    }
    await startRecording()
  }, [isRecording, startRecording, stopRecording])

  const playRecording = useCallback(
    (options?: PlayRecordingOptions) => {
      if (!objectUrlRef.current) {
        options?.onError?.()
        return
      }
      stopPlayback()
      setError(null)
      playbackOnEndedRef.current = options?.onEnded
      playbackOnErrorRef.current = options?.onError

      const audio = new Audio(objectUrlRef.current)
      playbackAudioRef.current = audio
      audio.onended = () => {
        const callback = playbackOnEndedRef.current
        playbackOnEndedRef.current = undefined
        playbackOnErrorRef.current = undefined
        setIsPlayingRecording(false)
        playbackAudioRef.current = null
        callback?.()
      }
      audio.onerror = () => {
        const onErr = playbackOnErrorRef.current
        playbackOnEndedRef.current = undefined
        playbackOnErrorRef.current = undefined
        setIsPlayingRecording(false)
        playbackAudioRef.current = null
        setError(t.playbackError)
        onErr?.()
      }
      setIsPlayingRecording(true)
      void audio.play().catch(() => {
        const onErr = playbackOnErrorRef.current
        playbackOnEndedRef.current = undefined
        playbackOnErrorRef.current = undefined
        setIsPlayingRecording(false)
        playbackAudioRef.current = null
        setError(t.playbackError)
        onErr?.()
      })
    },
    [stopPlayback, t.playbackError]
  )

  useEffect(() => {
    return () => {
      isMonitoringRef.current = false
      const recorder = mediaRecorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop()
      }
      cleanupAudioGraph()
      stopPlayback()
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
    }
  }, [cleanupAudioGraph, stopPlayback])

  return {
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    refreshDevices,
    isRecording,
    isMonitoringMic,
    isPlayingRecording,
    inputLevel,
    liveSamples,
    recordedPeaks,
    durationMs,
    audioBytes,
    mimeType,
    captureQuality,
    error,
    startMicMonitor,
    stopMicMonitor,
    toggleMicMonitor,
    startRecording,
    stopRecording,
    toggleRecording,
    playRecording,
    stopPlayback,
    clearRecording
  }
}
