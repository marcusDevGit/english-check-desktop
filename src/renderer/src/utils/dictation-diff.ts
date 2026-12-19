export type DictationDiffToken =
  | { kind: 'correct'; expected: string }
  | { kind: 'missing'; expected: string }
  | { kind: 'extra'; actual: string }
  | { kind: 'substituted'; expected: string; actual: string }

export interface DictationEvaluationResult {
  score: number
  isExact: boolean
  correctCount: number
  expectedCount: number
  actualCount: number
  tokens: DictationDiffToken[]
  missingWords: string[]
  wrongWords: string[]
}

interface ParsedToken {
  raw: string
  normalized: string
}

export function normalizeDictationToken(raw: string): string {
  return raw
    .replace(/[’‘`]/g, "'")
    .trim()
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
    .replace(/^'+|'+$/g, '')
    .toLowerCase()
}

function tokenizeDictation(text: string): ParsedToken[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({ raw, normalized: normalizeDictationToken(raw) }))
    .filter((token) => token.normalized.length > 0)
}

/**
 * Compares a user's dictation transcript against the expected English sentence
 * using Longest Common Subsequence (LCS) alignment over normalized word tokens.
 */
export function evaluateDictation(
  expectedText: string,
  userText: string
): DictationEvaluationResult {
  const expected = tokenizeDictation(expectedText)
  const actual = tokenizeDictation(userText)

  const n = expected.length
  const m = actual.length

  if (n === 0) {
    return {
      score: 0,
      isExact: false,
      correctCount: 0,
      expectedCount: 0,
      actualCount: m,
      tokens: [],
      missingWords: [],
      wrongWords: actual.map((t) => t.raw)
    }
  }

  // Build LCS DP table
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array<number>(m + 1).fill(0)
  )
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (expected[i]!.normalized === actual[j]!.normalized) {
        dp[i]![j] = dp[i + 1]![j + 1]! + 1
      } else {
        dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
      }
    }
  }

  // Backtrack into raw operations
  const rawOps: Array<
    | { kind: 'correct'; expected: string }
    | { kind: 'missing'; expected: string }
    | { kind: 'extra'; actual: string }
  > = []

  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (expected[i]!.normalized === actual[j]!.normalized) {
      rawOps.push({ kind: 'correct', expected: expected[i]!.raw })
      i += 1
      j += 1
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      rawOps.push({ kind: 'missing', expected: expected[i]!.raw })
      i += 1
    } else {
      rawOps.push({ kind: 'extra', actual: actual[j]!.raw })
      j += 1
    }
  }
  while (i < n) {
    rawOps.push({ kind: 'missing', expected: expected[i]!.raw })
    i += 1
  }
  while (j < m) {
    rawOps.push({ kind: 'extra', actual: actual[j]!.raw })
    j += 1
  }

  // Collapse adjacent missing+extra runs into substituted tokens
  const tokens: DictationDiffToken[] = []
  let idx = 0
  while (idx < rawOps.length) {
    const current = rawOps[idx]!
    if (current.kind === 'correct') {
      tokens.push(current)
      idx += 1
      continue
    }

    const missingRun: string[] = []
    const extraRun: string[] = []
    while (idx < rawOps.length && rawOps[idx]!.kind !== 'correct') {
      const op = rawOps[idx]!
      if (op.kind === 'missing') missingRun.push(op.expected)
      else if (op.kind === 'extra') extraRun.push(op.actual)
      idx += 1
    }

    const pairCount = Math.min(missingRun.length, extraRun.length)
    for (let k = 0; k < pairCount; k += 1) {
      tokens.push({
        kind: 'substituted',
        expected: missingRun[k]!,
        actual: extraRun[k]!
      })
    }
    for (let k = pairCount; k < missingRun.length; k += 1) {
      tokens.push({ kind: 'missing', expected: missingRun[k]! })
    }
    for (let k = pairCount; k < extraRun.length; k += 1) {
      tokens.push({ kind: 'extra', actual: extraRun[k]! })
    }
  }

  let correctCount = 0
  const missingWords: string[] = []
  const wrongWords: string[] = []

  for (const token of tokens) {
    if (token.kind === 'correct') {
      correctCount += 1
    } else if (token.kind === 'missing') {
      missingWords.push(token.expected)
    } else if (token.kind === 'extra') {
      wrongWords.push(token.actual)
    } else {
      missingWords.push(token.expected)
      wrongWords.push(token.actual)
    }
  }

  const denominator = Math.max(n, m)
  const score = Math.max(0, Math.min(100, Math.round((correctCount / denominator) * 100)))
  const isExact = missingWords.length === 0 && wrongWords.length === 0 && n > 0

  return {
    score,
    isExact,
    correctCount,
    expectedCount: n,
    actualCount: m,
    tokens,
    missingWords,
    wrongWords
  }
}

/**
 * Extracts clean, case-insensitively deduplicated missed/substituted words
 * from a dictation result for quick one-click saving to the Phrasebook.
 */
export function extractSaveableMissedWords(
  result: Pick<DictationEvaluationResult, 'missingWords'>
): string[] {
  const seen = new Set<string>()
  const output: string[] = []

  for (const raw of result.missingWords) {
    const cleaned = raw
      .replace(/[’‘`]/g, "'")
      .trim()
      .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
    const key = cleaned.toLowerCase()
    if (!cleaned || key.length < 2 || seen.has(key)) continue
    seen.add(key)
    output.push(cleaned)
  }

  return output
}
