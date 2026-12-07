export interface AnkiCsvEntry {
  phrase: string
  ipa: string | null
  meaningPt: string | null
  tag: string
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n')
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`
  }
  return normalized
}

function normalizeAnkiTag(tag: string): string {
  const clean = tag
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  return clean ? `english-checks ${clean}` : 'english-checks'
}

/**
 * Formats Phrasebook entries as an Anki-compatible UTF-8 (BOM) CSV with
 * Front, Back (meaning + IPA), and Tags columns.
 */
export function formatAnkiCsv(entries: readonly AnkiCsvEntry[]): string {
  const lines: string[] = ['Front,Back,Tags']

  for (const entry of entries) {
    const front = entry.phrase.trim()
    const backParts: string[] = []
    if (entry.meaningPt?.trim()) {
      backParts.push(entry.meaningPt.trim())
    }
    if (entry.ipa?.trim()) {
      backParts.push(entry.ipa.trim())
    }
    const back = backParts.join(' — ')
    const tags = normalizeAnkiTag(entry.tag)

    lines.push(
      `${escapeCsvCell(front)},${escapeCsvCell(back)},${escapeCsvCell(tags)}`
    )
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`
}
