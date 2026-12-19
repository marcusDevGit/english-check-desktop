import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { z } from 'zod'
import {
  formatGeminiError,
  isQuotaOrModelUnavailableError,
  isTransientNetworkError,
  normalizeAudioMimeType,
  parseJsonResponse,
  sanitizeGeminiResponseSchema,
  withModelFallback,
  withTransientRetry
} from '../src/main/services/ai-utils.ts'
import { GuidedListeningSessionSchema } from '../src/shared/guided-listening-contracts.ts'

describe('AI Evaluator Utilities', () => {
  it('normalizes audio MIME types and falls back to audio/webm for unknown formats', () => {
    assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm')
    assert.equal(normalizeAudioMimeType('AUDIO/OGG;codecs=opus'), 'audio/ogg')
    assert.equal(normalizeAudioMimeType('application/octet-stream'), 'audio/webm')
  })

  it('parses raw JSON and markdown-fenced JSON, rejecting empty strings', () => {
    assert.deepEqual(parseJsonResponse('{"score": 92}'), { score: 92 })
    assert.deepEqual(parseJsonResponse('```json\n{"score": 88}\n```'), { score: 88 })
    assert.throws(() => parseJsonResponse('   '), /empty response/i)
  })

  it('detects transient network errors and retries once before succeeding', async () => {
    assert.equal(isTransientNetworkError(new Error('fetch failed ECONNRESET')), true)
    assert.equal(isTransientNetworkError(new Error('401 API_KEY_INVALID')), false)

    let attempts = 0
    const result = await withTransientRetry(async () => {
      attempts += 1
      if (attempts === 1) {
        throw new Error('fetch failed ETIMEDOUT')
      }
      return 'ok'
    }, 1)

    assert.equal(result, 'ok')
    assert.equal(attempts, 2)
  })

  it('formats Gemini status errors in both PT-BR and EN', async () => {
    const errPt = formatGeminiError(new Error('401 API_KEY_INVALID'), 'pt-BR')
    assert.match(errPt.message, /API Key inválida/i)

    const errEn = formatGeminiError(new Error('429 RESOURCE_EXHAUSTED'), 'en')
    assert.match(errEn.message, /credits depleted|rate limit/i)

    const err404Pt = formatGeminiError(new Error('404 NOT_FOUND'), 'pt-BR', 'gemini-2.5-flash')
    assert.match(err404Pt.message, /gemini-2\.5-flash/)
    assert.match(err404Pt.message, /404/)

    let nonTransientCalls = 0
    await assert.rejects(
      () =>
        withTransientRetry(async () => {
          nonTransientCalls += 1
          throw new Error('403 PERMISSION_DENIED')
        }, 1),
      /PERMISSION_DENIED/
    )
    assert.equal(nonTransientCalls, 1)
  })

  it('switches to fallback model on 429/404 errors and skips fallback on auth/billing errors', async () => {
    assert.equal(isQuotaOrModelUnavailableError(new Error('429 RESOURCE_EXHAUSTED')), true)
    assert.equal(isQuotaOrModelUnavailableError(new Error('404 NOT_FOUND')), true)
    assert.equal(isQuotaOrModelUnavailableError(new Error('401 API_KEY_INVALID')), false)
    assert.equal(isQuotaOrModelUnavailableError(new Error('402 billing depleted')), false)

    const calledModels: string[] = []
    const fallbackResult = await withModelFallback({
      primaryModel: 'gemini-3.8-flash',
      fallbackModel: 'gemini-2.5-flash',
      retryDelayMs: 1,
      execute: async (model) => {
        calledModels.push(model)
        if (model === 'gemini-3.8-flash') {
          throw new Error('429 RESOURCE_EXHAUSTED')
        }
        return 'fallback-ok'
      }
    })
    assert.equal(fallbackResult.value, 'fallback-ok')
    assert.equal(fallbackResult.usedFallback, true)
    assert.equal(fallbackResult.usedModel, 'gemini-2.5-flash')
    assert.deepEqual(calledModels, ['gemini-3.8-flash', 'gemini-2.5-flash'])

    const authCalls: string[] = []
    await assert.rejects(
      () =>
        withModelFallback({
          primaryModel: 'gemini-3.8-flash',
          fallbackModel: 'gemini-2.5-flash',
          retryDelayMs: 1,
          execute: async (model) => {
            authCalls.push(model)
            throw new Error('401 API_KEY_INVALID')
          }
        }),
      /API_KEY_INVALID/
    )
    assert.deepEqual(authCalls, ['gemini-3.8-flash'])
  })

  it('strips FSM-heavy JSON Schema constraints while preserving structure and enums', () => {
    const raw = z.toJSONSchema(GuidedListeningSessionSchema)
    const sanitized = sanitizeGeminiResponseSchema(raw)
    const serialized = JSON.stringify(sanitized)

    for (const forbidden of [
      '"minLength"',
      '"maxLength"',
      '"minItems"',
      '"maxItems"',
      '"minimum"',
      '"maximum"',
      '"$schema"'
    ]) {
      assert.equal(
        serialized.includes(forbidden),
        false,
        `Sanitized schema still contains ${forbidden}`
      )
    }

    assert.equal(serialized.includes('"turns"'), true)
    assert.equal(serialized.includes('"chunks"'), true)
    assert.equal(serialized.includes('"voiceVariant"'), true)
    assert.equal(serialized.includes('"default"'), true)
    assert.equal(serialized.includes('"alt"'), true)

    // Preserves a user-defined property named "format" inside properties
    const withFormatField = sanitizeGeminiResponseSchema({
      type: 'object',
      properties: {
        format: { type: 'string', minLength: 1, format: 'date-time' }
      }
    }) as { properties: { format: Record<string, unknown> } }
    assert.deepEqual(withFormatField.properties.format, { type: 'string' })
  })
})
