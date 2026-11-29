import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

type Row = Record<string, string>

function parseTable(text: string): Row[] {
  const [header = '', ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const keys = header.split('\t')
  return lines.filter((line) => line.length > 0).map((line) => {
    const values = line.split('\t')
    return Object.fromEntries(keys.map((key, index) => [key, values[index] ?? '']))
  })
}

function cString(data: Buffer, offset: number): string {
  if (offset < 0 || offset >= data.length) return ''
  const end = data.indexOf(0, offset)
  return new TextDecoder('windows-1252').decode(data.subarray(offset, end < 0 ? data.length : end))
}

async function readTbl(filePath: string): Promise<Map<string, string>> {
  const data = await readFile(filePath)
  const idCount = data.readUInt16LE(2)
  const entryCount = data.readUInt16LE(4)
  const entriesOffset = 21 + idCount * 2
  const result = new Map<string, string>()
  for (let index = 0; index < entryCount; index++) {
    const entryOffset = entriesOffset + index * 17
    if (entryOffset + 17 > data.length) throw new Error(`Truncated TBL entry in ${filePath}`)
    const keyOffset = data.readUInt32LE(entryOffset + 7)
    const valueOffset = data.readUInt32LE(entryOffset + 11)
    const key = cString(data, keyOffset)
    if (key) result.set(key, cString(data, valueOffset))
  }
  return result
}

const dataDir = process.argv[2]
if (!dataDir) throw new Error('Usage: bun scripts/extract-classic-skill-descriptions.ts <classic-game-data-dir>')

const strings = new Map<string, string>()
for (const file of ['string.tbl', 'expansionstring.tbl', 'patchstring.tbl']) {
  for (const [key, value] of await readTbl(path.join(dataDir, file))) strings.set(key, value)
}

const [skillsText, descriptionsText, catalogText] = await Promise.all([
  readFile(path.join(dataDir, 'Skills.txt'), 'utf8'),
  readFile(path.join(dataDir, 'SkillDesc.txt'), 'utf8'),
  readFile('src-ts/data/classic-skills-v96.json', 'utf8'),
])
const stringKeyById = new Map(parseTable(skillsText).map((row) => [Number(row.Id), row.skilldesc]))
const catalog = JSON.parse(catalogText) as Record<string, { skills: { id: number }[] }>
const output: Record<string, { short: string; description: string }> = {}
const mechanics: Record<string, {
  skillName: string
  parameters: (number | null)[]
  mana: { minimum: number | null; base: number | null; perLevel: number | null; shift: number | null }
  effects: { line: number; textA: string; textB: string; formulaA: string; formulaB: string }[]
}> = {}
const skillRows = parseTable(skillsText)
const skillDescRows = parseTable(descriptionsText)
const descriptionByKey = new Map(skillDescRows.map((row) => [row.skilldesc, row]))

for (const { skills } of Object.values(catalog)) {
  for (const skill of skills) {
    const skillRow = skillRows.find((row) => Number(row.Id) === skill.id)
    const skillDescKey = stringKeyById.get(skill.id)
    const row = skillDescKey ? descriptionByKey.get(skillDescKey) : undefined
    if (!skillRow || !row) continue
    const resolve = (key: string) => strings.get(key)?.replace(/\r/g, '').trim() ?? ''
    const short = resolve(row['str short'])
    const longText = resolve(row['str long'])
    // The legacy skill-description strings store visual lines bottom-up.
    const description = longText.split('\n').filter(Boolean).reverse().join(' ') || short
    if (short || description) output[String(skill.id)] = { short, description }
    const effects = []
    for (let line = 1; line <= 7; line++) {
      const type = Number(row[`descline${line}`])
      if (!Number.isInteger(type) || type <= 0) continue
      effects.push({
        line: type,
        textA: resolve(row[`desctexta${line}`]),
        textB: resolve(row[`desctextb${line}`]),
        formulaA: row[`desccalca${line}`] ?? '',
        formulaB: row[`desccalcb${line}`] ?? '',
      })
    }
    mechanics[String(skill.id)] = {
      skillName: skillRow.skill,
      parameters: Array.from({ length: 8 }, (_, index) => Number.isFinite(Number(skillRow[`Param${index + 1}`])) && skillRow[`Param${index + 1}`].trim() ? Number(skillRow[`Param${index + 1}`]) : null),
      mana: {
        minimum: Number.isFinite(Number(skillRow.minmana)) && skillRow.minmana.trim() ? Number(skillRow.minmana) : null,
        base: Number.isFinite(Number(skillRow.mana)) && skillRow.mana.trim() ? Number(skillRow.mana) : null,
        perLevel: Number.isFinite(Number(skillRow.lvlmana)) && skillRow.lvlmana.trim() ? Number(skillRow.lvlmana) : null,
        shift: Number.isFinite(Number(skillRow.manashift)) && skillRow.manashift.trim() ? Number(skillRow.manashift) : null,
      },
      effects,
    }
  }
}

if (Object.keys(output).length < 200) throw new Error(`Only found ${Object.keys(output).length} skill descriptions; expected at least 200`)
await mkdir('src-ts/data', { recursive: true })
await writeFile('src-ts/data/classic-skill-descriptions-v96.json', `${JSON.stringify(output, null, 2)}\n`)
await writeFile('src-ts/data/classic-skill-mechanics-v96.json', `${JSON.stringify(mechanics, null, 2)}\n`)
console.log(`Wrote ${Object.keys(output).length} bundled descriptions and ${Object.keys(mechanics).length} skill mechanics records.`)
