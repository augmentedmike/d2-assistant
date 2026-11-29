import mechanicsJson from './data/classic-skill-mechanics-v96.json'

type SkillMechanic = {
  skillName: string
  parameters: (number | null)[]
  effects: { line: number; textA: string; textB: string; formulaA: string; formulaB: string }[]
}

const mechanics = mechanicsJson as Record<string, SkillMechanic>
const skillIdsByName = new Map(Object.entries(mechanics).map(([id, mechanic]) => [mechanic.skillName.toLowerCase(), Number(id)]))

type ExpressionToken = { kind: 'number' | 'operator' | 'left' | 'right' | 'comma' | 'name'; value: string }

function tokenize(expression: string): ExpressionToken[] | null {
  const tokens: ExpressionToken[] = []
  const pattern = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z][A-Za-z0-9]*)|([+\-*/])|(\()|(\))|(,))/gy
  let offset = 0
  while (offset < expression.length) {
    pattern.lastIndex = offset
    const match = pattern.exec(expression)
    if (!match) return null
    offset = pattern.lastIndex
    if (match[1]) tokens.push({ kind: 'number', value: match[1] })
    else if (match[2]) tokens.push({ kind: 'name', value: match[2] })
    else if (match[3]) tokens.push({ kind: 'operator', value: match[3] })
    else if (match[4]) tokens.push({ kind: 'left', value: '(' })
    else if (match[5]) tokens.push({ kind: 'right', value: ')' })
    else if (match[6]) tokens.push({ kind: 'comma', value: ',' })
  }
  return tokens
}

function calculateExpression(expression: string): number | null {
  const tokens = tokenize(expression)
  if (!tokens) return null
  let cursor = 0
  const primary = (): number | null => {
    const token = tokens[cursor++]
    if (!token) return null
    if (token.kind === 'operator' && (token.value === '+' || token.value === '-')) {
      const value = primary()
      return value === null ? null : token.value === '-' ? -value : value
    }
    if (token.kind === 'number') return Number(token.value)
    if (token.kind === 'left') {
      const value = sum()
      if (tokens[cursor++]?.kind !== 'right') return null
      return value
    }
    if (token.kind === 'name' && (token.value === 'min' || token.value === 'max') && tokens[cursor++]?.kind === 'left') {
      const first = sum()
      if (tokens[cursor++]?.kind !== 'comma') return null
      const second = sum()
      if (tokens[cursor++]?.kind !== 'right' || first === null || second === null) return null
      return token.value === 'min' ? Math.min(first, second) : Math.max(first, second)
    }
    return null
  }
  const product = (): number | null => {
    let value = primary()
    while (value !== null && tokens[cursor]?.kind === 'operator' && ['*', '/'].includes(tokens[cursor].value)) {
      const operator = tokens[cursor++].value
      const rhs = primary()
      if (rhs === null || (operator === '/' && rhs === 0)) return null
      value = operator === '*' ? value * rhs : value / rhs
    }
    return value
  }
  const sum = (): number | null => {
    let value = product()
    while (value !== null && tokens[cursor]?.kind === 'operator' && ['+', '-'].includes(tokens[cursor].value)) {
      const operator = tokens[cursor++].value
      const rhs = product()
      if (rhs === null) return null
      value = operator === '+' ? value + rhs : value - rhs
    }
    return value
  }
  const value = sum()
  return cursor === tokens.length && value !== null && Number.isFinite(value) ? value : null
}

function evaluateEffectFormula(
  formula: string,
  rank: number,
  skill: SkillMechanic,
  pointsBySkillId: Map<number, number>,
): number | null {
  let expression = formula.trim().replace(/^"|"$/g, '')
  if (!expression) return null
  expression = expression.replace(/skill\('([^']+)'\.(blvl|lvl)\)/gi, (_match, name: string) => {
    const id = skillIdsByName.get(name.toLowerCase())
    return id === undefined ? 'unsupportedSkill' : String(pointsBySkillId.get(id) ?? 0)
  })
  // The v1.13 table shorthand lnXY means ParamX + (rank - 1) * ParamY.
  expression = expression.replace(/\bln([1-8])([1-8])\b/gi, (_match, first: string, second: string) => {
    const base = skill.parameters[Number(first) - 1]
    const perLevel = skill.parameters[Number(second) - 1]
    return base === null || perLevel === null ? 'unsupportedParam' : `(${base}+(${rank}-1)*${perLevel})`
  })
  expression = expression.replace(/\bpar([1-8])\b/gi, (_match, index: string) => {
    const value = skill.parameters[Number(index) - 1]
    return value === null ? 'unsupportedParam' : String(value)
  })
  expression = expression.replace(/\blvl\b/gi, String(rank))
  return calculateExpression(expression)
}

export type SkillEffectValue = { label: string; value: string }

export function getSkillEffectValues(skillId: number, rank: number, allocated: number[], classSkills: { id: number }[]): SkillEffectValue[] {
  if (rank < 1) return []
  const skill = mechanics[String(skillId)]
  if (!skill) return []
  const pointsBySkillId = new Map(classSkills.map((definition, index) => [definition.id, allocated[index] ?? 0]))
  return skill.effects.flatMap((effect) => {
    const first = evaluateEffectFormula(effect.formulaA, rank, skill, pointsBySkillId)
    const second = evaluateEffectFormula(effect.formulaB, rank, skill, pointsBySkillId)
    if (first === null && second === null) return []
    const values = [first, second].filter((value): value is number => value !== null)
    const formatted = values.length === 2
      ? `${formatValue(values[0])}–${formatValue(values[1])}`
      : formatValue(values[0])
    const label = [effect.textA, effect.textB].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
    return [{ label: label || `Effect from classic skill table`, value: formatted }]
  })
}

function formatValue(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}
