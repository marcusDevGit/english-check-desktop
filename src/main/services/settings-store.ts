import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import {
  AppLanguageSchema,
  DEFAULT_GEMINI_FALLBACK_MODEL,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_POMODORO_CONFIG,
  GeminiModelIdSchema,
  PomodoroConfigSchema,
  type AppLanguage,
  type PomodoroConfig,
  type SaveAiSettingsRequest,
  type SettingsStatus
} from '../../shared/ipc-contracts'

const DEFAULT_LANGUAGE: AppLanguage = 'pt-BR'
const KEY_FILENAME = 'gemini-key.enc'
const PREFERENCES_FILENAME = 'preferences.json'

const UserPreferencesSchema = z.object({
  language: AppLanguageSchema.optional(),
  model: GeminiModelIdSchema.optional(),
  fallbackModel: GeminiModelIdSchema.nullable().optional(),
  pomodoro: PomodoroConfigSchema.optional()
})
type UserPreferences = z.infer<typeof UserPreferencesSchema>

let devEnvLoaded = false

function loadDevEnvOnce(): void {
  if (devEnvLoaded || app.isPackaged) return
  devEnvLoaded = true

  const envPath = join(app.getAppPath(), '.env')
  if (!existsSync(envPath)) return

  try {
    process.loadEnvFile(envPath)
  } catch {
    // Ignore malformed or unreadable .env in dev
  }
}

function getUserDataFilePath(filename: string): string {
  const userDataDir = app.getPath('userData')
  mkdirSync(userDataDir, { recursive: true })
  return join(userDataDir, filename)
}

function readUserPreferences(): UserPreferences {
  const prefsPath = getUserDataFilePath(PREFERENCES_FILENAME)
  if (!existsSync(prefsPath)) return {}

  try {
    const raw = JSON.parse(readFileSync(prefsPath, 'utf-8')) as unknown
    const parsed = UserPreferencesSchema.safeParse(raw)
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

function writeUserPreferences(nextPrefs: UserPreferences): void {
  const prefsPath = getUserDataFilePath(PREFERENCES_FILENAME)
  writeFileSync(prefsPath, JSON.stringify(nextPrefs, null, 2), 'utf-8')
}

async function readEncryptedApiKey(safeStorageAvailable?: boolean): Promise<string | null> {
  const isAvailable =
    safeStorageAvailable ?? (await safeStorage.isAsyncEncryptionAvailable())
  if (!isAvailable) return null

  const keyPath = getUserDataFilePath(KEY_FILENAME)
  if (!existsSync(keyPath)) return null

  try {
    const encryptedBuffer = await readFile(keyPath)
    const { result, shouldReEncrypt } =
      await safeStorage.decryptStringAsync(encryptedBuffer)
    const decrypted = result.trim()
    if (!decrypted) return null

    if (shouldReEncrypt) {
      try {
        const refreshedBuffer = await safeStorage.encryptStringAsync(decrypted)
        await writeFile(keyPath, refreshedBuffer)
      } catch {
        // Keep decrypted key available even if best-effort key rotation write fails
      }
    }

    return decrypted
  } catch {
    return null
  }
}

export function getAppLanguage(): AppLanguage {
  return readUserPreferences().language ?? DEFAULT_LANGUAGE
}

export async function saveAppLanguage(language: AppLanguage): Promise<SettingsStatus> {
  const current = readUserPreferences()
  writeUserPreferences({ ...current, language })
  return getSettingsStatus()
}

export function getPomodoroConfig(): PomodoroConfig {
  return readUserPreferences().pomodoro ?? { ...DEFAULT_POMODORO_CONFIG }
}

export function savePomodoroConfig(pomodoro: PomodoroConfig): void {
  const current = readUserPreferences()
  writeUserPreferences({ ...current, pomodoro })
}

export function getGeminiModelConfig(): {
  model: string
  fallbackModel: string | null
  modelSource: 'preferences' | 'env' | 'default'
} {
  const prefs = readUserPreferences()
  let model = DEFAULT_GEMINI_MODEL
  let modelSource: 'preferences' | 'env' | 'default' = 'default'

  if (prefs.model) {
    model = prefs.model
    modelSource = 'preferences'
  } else {
    loadDevEnvOnce()
    const envModel = process.env['GEMINI_MODEL']?.trim()
    if (envModel) {
      model = envModel
      modelSource = 'env'
    }
  }

  let fallbackModel: string | null
  if (prefs.fallbackModel !== undefined) {
    fallbackModel = prefs.fallbackModel === model ? null : prefs.fallbackModel
  } else {
    fallbackModel =
      DEFAULT_GEMINI_FALLBACK_MODEL && DEFAULT_GEMINI_FALLBACK_MODEL !== model
        ? DEFAULT_GEMINI_FALLBACK_MODEL
        : null
  }

  return { model, fallbackModel, modelSource }
}

export function getGeminiModel(): string {
  return getGeminiModelConfig().model
}

export async function saveAiSettings(
  input: SaveAiSettingsRequest
): Promise<SettingsStatus> {
  const current = readUserPreferences()
  const normalizedFallback =
    input.fallbackModel && input.fallbackModel !== input.model
      ? input.fallbackModel
      : null

  writeUserPreferences({
    ...current,
    model: input.model,
    fallbackModel: normalizedFallback
  })
  return getSettingsStatus()
}

export async function getGeminiApiKey(): Promise<string | null> {
  const storedKey = await readEncryptedApiKey()
  if (storedKey) return storedKey

  if (!app.isPackaged) {
    loadDevEnvOnce()
    const envKey = process.env['GEMINI_API_KEY']?.trim()
    if (envKey) return envKey
  }

  return null
}

export async function getSettingsStatus(): Promise<SettingsStatus> {
  const safeStorageAvailable = await safeStorage.isAsyncEncryptionAvailable()
  const language = getAppLanguage()
  const { model, fallbackModel, modelSource } = getGeminiModelConfig()
  const pomodoroConfig = getPomodoroConfig()
  const storedKey = await readEncryptedApiKey(safeStorageAvailable)

  if (storedKey) {
    return {
      hasApiKey: true,
      source: 'safeStorage',
      model,
      fallbackModel,
      modelSource,
      safeStorageAvailable,
      language,
      pomodoroConfig
    }
  }

  if (!app.isPackaged) {
    loadDevEnvOnce()
    if (process.env['GEMINI_API_KEY']?.trim()) {
      return {
        hasApiKey: true,
        source: 'env',
        model,
        fallbackModel,
        modelSource,
        safeStorageAvailable,
        language,
        pomodoroConfig
      }
    }
  }

  return {
    hasApiKey: false,
    source: 'none',
    model,
    fallbackModel,
    modelSource,
    safeStorageAvailable,
    language,
    pomodoroConfig
  }
}

export async function saveGeminiApiKey(apiKey: string): Promise<SettingsStatus> {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    throw new Error(
      'OS credential encryption (safeStorage) is unavailable on this system.'
    )
  }

  const trimmed = apiKey.trim()
  const encrypted = await safeStorage.encryptStringAsync(trimmed)
  await writeFile(getUserDataFilePath(KEY_FILENAME), encrypted)
  return getSettingsStatus()
}

export async function clearGeminiApiKey(): Promise<SettingsStatus> {
  const keyPath = getUserDataFilePath(KEY_FILENAME)
  if (existsSync(keyPath)) {
    await rm(keyPath, { force: true })
  }
  return getSettingsStatus()
}
