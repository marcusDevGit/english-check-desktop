import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatAnkiCsv } from '../src/main/services/anki-csv.ts'

describe('Anki CSV Export Formatter', () => {
  it('formats Front, Back (meaning + IPA), and Tags with UTF-8 BOM and RFC 4180 escaping', () => {
    const csv = formatAnkiCsv([
      {
        phrase: 'Let\'s "touch base", okay?',
        ipa: '/lɛts tʌtʃ beɪs oʊˈkeɪ/',
        meaningPt: 'Vamos alinhar rapidamente, tudo bem?',
        tag: 'Work & Tech'
      },
      {
        phrase: 'Wrap up',
        ipa: null,
        meaningPt: 'Encerrar / finalizar',
        tag: 'meetings'
      }
    ])

    assert.ok(csv.startsWith('\uFEFFFront,Back,Tags\r\n'))
    assert.ok(
      csv.includes(
        '"Let\'s ""touch base"", okay?","Vamos alinhar rapidamente, tudo bem? — /lɛts tʌtʃ beɪs oʊˈkeɪ/",english-checks work__tech'
      )
    )
    assert.ok(csv.includes('Wrap up,Encerrar / finalizar,english-checks meetings'))
  })
})
