import { z } from 'zod'

export const DEFAULT_GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts'

export const NEURAL_TTS_PROFILES: Record<
  'US' | 'UK',
  { voiceName: string; label: string; promptPrefix: string }
> = {
  US: {
    voiceName: 'Kore',
    label: 'Gemini Neural US (Kore)',
    promptPrefix: ''
  },
  UK: {
    voiceName: 'Aoede',
    label: 'Gemini Neural UK (Aoede)',
    promptPrefix: '[British English accent] '
  }
}

export function normalizeSeedAudioText(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

export const SeedAudioManifestEntrySchema = z.object({
  key: z.string().min(1),
  accent: z.enum(['US', 'UK']),
  text: z.string().min(1),
  fileName: z.string().regex(/^[a-zA-Z0-9._-]+$/),
  mimeType: z.string().min(1),
  voiceLabel: z.string().min(1),
  bytes: z.number().int().positive()
})
export type SeedAudioManifestEntry = z.infer<typeof SeedAudioManifestEntrySchema>

export const SeedAudioManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string().min(1),
  entries: z.record(z.string(), SeedAudioManifestEntrySchema)
})
export type SeedAudioManifest = z.infer<typeof SeedAudioManifestSchema>
