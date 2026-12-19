import type { AppLanguage } from '../../shared/ipc-contracts'

const HEAVY_JSON_SCHEMA_KEYS = new Set([
  '$schema',
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'pattern',
  'format'
])

/**
 * Strips FSM-heavy JSON Schema constraints (length/array/numeric bounds, regex/format)
 * before sending a Zod-derived schema to Gemini Structured Outputs, preventing
 * 400 "too many states for serving" errors while preserving object structure,
 * required fields, types, and enums. Full value bounds remain enforced locally via Zod.
 */
export function sanitizeGeminiResponseSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => sanitizeGeminiResponseSchema(item))
  }
  if (!node || typeof node !== 'object') {
    return node
  }

  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (
      key === 'properties' &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      const sanitizedProps: Record<string, unknown> = {}
      for (const [propName, propSchema] of Object.entries(
        value as Record<string, unknown>
      )) {
        sanitizedProps[propName] = sanitizeGeminiResponseSchema(propSchema)
      }
      out.properties = sanitizedProps
      continue
    }
    if (HEAVY_JSON_SCHEMA_KEYS.has(key)) {
      continue
    }
    out[key] = sanitizeGeminiResponseSchema(value)
  }
  return out
}

export function normalizeAudioMimeType(rawMimeType: string): string {
  const base = rawMimeType.split(';')[0]?.trim().toLowerCase()
  return base && base.startsWith('audio/') ? base : 'audio/webm'
}

export function parseJsonResponse(rawText: string | undefined): unknown {
  if (!rawText || !rawText.trim()) {
    throw new Error('Gemini returned an empty response.')
  }
  try {
    return JSON.parse(rawText)
  } catch {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim()
    return JSON.parse(cleaned)
  }
}

export function extractErrorDetails(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  const cause = (error as Error & { cause?: unknown }).cause
  if (cause instanceof Error) {
    return `${error.message} ${cause.message}`
  }
  if (cause && typeof cause === 'object' && 'code' in cause) {
    return `${error.message} ${String((cause as { code?: unknown }).code)}`
  }
  return error.message
}

export function isTransientNetworkError(error: unknown): boolean {
  const details = extractErrorDetails(error).toLowerCase()
  return (
    details.includes('fetch failed') ||
    details.includes('econnreset') ||
    details.includes('etimedout') ||
    details.includes('eai_again') ||
    details.includes('und_err_connect_timeout') ||
    details.includes('socket hang up')
  )
}

export function isQuotaOrModelUnavailableError(error: unknown): boolean {
  const details = extractErrorDetails(error).toLowerCase()
  const isBillingDepleted =
    details.includes('402') || details.includes('depleted') || details.includes('billing')
  if (isBillingDepleted) {
    return false
  }

  return (
    details.includes('429') ||
    details.includes('rate_limit') ||
    details.includes('resource_exhausted') ||
    details.includes('quota') ||
    details.includes('404') ||
    details.includes('not_found')
  )
}

export async function withTransientRetry<T>(
  fn: () => Promise<T>,
  delayMs = 600
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (!isTransientNetworkError(error)) {
      throw error
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    return fn()
  }
}

export async function withModelFallback<T>(options: {
  primaryModel: string
  fallbackModel: string | null
  execute: (model: string) => Promise<T>
  retryDelayMs?: number
}): Promise<{ value: T; usedModel: string; usedFallback: boolean }> {
  const delayMs = options.retryDelayMs ?? 600
  try {
    const value = await withTransientRetry(
      () => options.execute(options.primaryModel),
      delayMs
    )
    return { value, usedModel: options.primaryModel, usedFallback: false }
  } catch (primaryError) {
    const fallback = options.fallbackModel?.trim() || null
    const canFallback =
      Boolean(fallback) &&
      fallback !== options.primaryModel &&
      isQuotaOrModelUnavailableError(primaryError)

    if (!canFallback || !fallback) {
      throw primaryError
    }

    const value = await withTransientRetry(() => options.execute(fallback), delayMs)
    return { value, usedModel: fallback, usedFallback: true }
  }
}

export function formatGeminiError(
  error: unknown,
  language: AppLanguage,
  modelName?: string
): Error {
  const raw = extractErrorDetails(error)
  const lower = raw.toLowerCase()
  const isPt = language === 'pt-BR'

  if (isTransientNetworkError(error)) {
    return new Error(
      isPt
        ? 'Falha de conexão com a Gemini API (rede ou timeout). Verifique sua internet e tente novamente.'
        : 'Connection failed while reaching Gemini API (network or timeout). Check your internet and try again.'
    )
  }
  if (raw.includes('402') || lower.includes('depleted') || lower.includes('billing')) {
    return new Error(
      isPt
        ? 'Créditos da Gemini API esgotados (402). Verifique seu projeto/faturamento no Google AI Studio ou troque a chave em Configurações.'
        : 'Gemini API credits depleted (402). Check billing in Google AI Studio or update your key in Settings.'
    )
  }
  if (
    raw.includes('429') ||
    raw.includes('RATE_LIMIT') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota')
  ) {
    return new Error(
      isPt
        ? 'Limite de requisições/cota da Gemini API atingido (429). Configure um modelo de fallback ou tente outro modelo em Configurações.'
        : 'Gemini API rate limit or quota reached (429). Configure a fallback model or switch models in Settings.'
    )
  }
  if (
    raw.includes('401') ||
    raw.includes('403') ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED')
  ) {
    return new Error(
      isPt
        ? 'Gemini API Key inválida ou sem permissão (401/403). Atualize sua chave em Configurações.'
        : 'Invalid or unauthorized Gemini API Key (401/403). Update your key in Settings.'
    )
  }
  if (raw.includes('404') || raw.includes('NOT_FOUND')) {
    const modelSuffix = modelName ? ` (${modelName})` : ''
    return new Error(
      isPt
        ? `Modelo Gemini${modelSuffix} não encontrado (404). Selecione outro modelo disponível nas Configurações.`
        : `Gemini model${modelSuffix} not found (404). Select another available model in Settings.`
    )
  }

  return error instanceof Error ? error : new Error(raw)
}
