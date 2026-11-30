import { useEffect, useMemo, useRef, useState } from 'react'
import skillCatalogJson from './data/classic-skills-v96.json'
import skillDescriptionsJson from './data/classic-skill-descriptions-v96.json'
import { getSkillEffectValues } from './skillMechanics'
import { characterBuildData, editCharacterBuild, parseCharacter } from './lib/tauri'
import type { CharacterBuildData, CharacterData, CharacterListing } from './lib/tauri'

type SkillDefinition = {
  id: number
  name: string
  icon: string
  tree: number
  row: number
  column: number
  requiredLevel: number
  maxLevel: number
  prerequisites: number[]
}

type ClassSkillData = { name: string; skillOffset: number; skills: SkillDefinition[] }
const skillCatalog = skillCatalogJson as Record<string, ClassSkillData>
const skillDescriptions = skillDescriptionsJson as Record<string, { short: string; description: string }>
const attributeBase: Record<string, [number, number, number, number]> = {
  Amazon: [20, 25, 20, 15], Sorceress: [10, 25, 10, 35], Necromancer: [15, 25, 15, 25],
  Paladin: [25, 20, 25, 15], Barbarian: [30, 20, 25, 10], Druid: [15, 20, 25, 20], Assassin: [20, 20, 20, 25],
}
const treeNames: Record<string, string[]> = {
  ama: ['Bow and Crossbow', 'Passive and Magic', 'Javelin and Spear'],
  sor: ['Fire', 'Lightning', 'Cold'],
  nec: ['Curses', 'Poison and Bone', 'Summoning'],
  pal: ['Combat', 'Offensive Auras', 'Defensive Auras'],
  bar: ['Combat Skills', 'Combat Masteries', 'Warcries'],
  dru: ['Summoning', 'Shape Shifting', 'Elemental'],
  ass: ['Traps', 'Shadow Disciplines', 'Martial Arts'],
}
const attributeNames = ['Strength', 'Dexterity', 'Vitality', 'Energy'] as const

interface Props {
  selected: CharacterListing
  character: CharacterData
  onSaved: (path: string) => Promise<void>
  readOnly: boolean
}

export default function CharacterBuildEditor({ selected, character, onSaved, readOnly }: Props) {
  const [build, setBuild] = useState<CharacterBuildData | null>(null)
  const [attributes, setAttributes] = useState<[number, number, number, number]>([
    character.strength, character.dexterity, character.vitality, character.energy,
  ])
  const [attributeDrafts, setAttributeDrafts] = useState<[string, string, string, string]>([
    String(character.strength), String(character.dexterity), String(character.vitality), String(character.energy),
  ])
  const [skills, setSkills] = useState<number[]>([])
  const [activeTree, setActiveTree] = useState(0)
  const [busy, setBusy] = useState(false)
  const savingRef = useRef(false)
  const onSavedRef = useRef(onSaved)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])

  useEffect(() => {
    let active = true
    void characterBuildData(selected.path).then((data) => {
      if (active) {
        setBuild(data)
        setSkills([...data.skill_levels])
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => { active = false }
  }, [selected.path])

  const rules = build ? skillCatalog[build.class_code] : null
  const bases = attributeBase[character.class] ?? null
  const statBudget = useMemo(() => bases ? character.stat_points + attributesFromCharacter(character, bases) : 0, [bases, character])
  const skillBudget = useMemo(() => build ? character.skill_points + build.skill_levels.reduce((sum, level) => sum + level, 0) : 0, [build, character.skill_points])
  const unspentStats = bases ? statBudget - attributes.reduce((sum, value, index) => sum + value - bases[index], 0) : 0
  const unspentSkills = skillBudget - skills.reduce((sum, value) => sum + value, 0)
  const dirty = Boolean(build && (skills.some((value, index) => value !== build.skill_levels[index]) || (bases && attributes.some((value, index) => value !== [character.strength, character.dexterity, character.vitality, character.energy][index]))))
  const hasAttributeAllocations = Boolean(bases && attributes.some((value, index) => value > bases[index]))
  const hasSkillAllocations = skills.some((value) => value > 0)
  const hasAllocations = hasAttributeAllocations || hasSkillAllocations
  const activeTreeNames = build ? treeNames[build.class_code] ?? treeNames.ama : treeNames.ama

  const skillErrors = useMemo(() => {
    if (!rules || !build) return []
    const issues: string[] = []
    for (const [index, skill] of rules.skills.entries()) {
      const points = skills[index] ?? 0
      if (points > skill.maxLevel) issues.push(`${skill.name} exceeds its ${skill.maxLevel}-point limit.`)
      if (points > 0 && character.level < skill.requiredLevel) issues.push(`${skill.name} requires character level ${skill.requiredLevel}.`)
      if (points > 0 && skill.prerequisites.some((required) => !skills[required])) {
        issues.push(`${skill.name} is missing a prerequisite skill.`)
      }
    }
    return issues
  }, [build, character.level, rules, skills])

  const updateAttributeDraft = (index: number, value: string) => {
    setAttributeDrafts((current) => {
      const next = [...current] as [string, string, string, string]
      next[index] = value
      return next
    })
  }

  const commitAttributeDraft = (index: number) => {
    if (!bases) return
    const requested = Number(attributeDrafts[index])
    if (!attributeDrafts[index].trim() || !Number.isInteger(requested)) {
      updateAttributeDraft(index, String(attributes[index]))
      return
    }
    const pointsSpentElsewhere = attributes.reduce(
      (sum, value, attributeIndex) => sum + (attributeIndex === index ? 0 : value - bases[attributeIndex]),
      0,
    )
    const maximum = bases[index] + statBudget - pointsSpentElsewhere
    const target = Math.max(bases[index], Math.min(requested, maximum))
    setAttributes((current) => {
      const next = [...current] as [number, number, number, number]
      next[index] = target
      return next
    })
    updateAttributeDraft(index, String(target))
  }

  const changeSkill = (index: number, delta: number) => {
    if (!rules) return
    setSkills((current) => {
      const skill = rules.skills[index]
      const value = current[index] ?? 0
      if (delta > 0) {
        const spent = current.reduce((sum, points) => sum + points, 0)
        const hasPrerequisites = skill.prerequisites.every((required) => current[required] > 0)
        if (character.level < skill.requiredLevel || !hasPrerequisites || value >= skill.maxLevel || skillBudget - spent < 1) return current
      } else {
        if (value === 0 || (value === 1 && hasAllocatedDependents(index, current))) return current
      }
      const next = [...current]
      next[index] = value + delta
      return next
    })
  }

  const hasAllocatedDependents = (skillIndex: number, levels: number[]) => rules?.skills.some((dependent, dependentIndex) =>
    (levels[dependentIndex] ?? 0) > 0 && dependent.prerequisites.includes(skillIndex),
  ) ?? false

  const resetAllocations = () => {
    if (!bases || !rules) return
    setAttributes([...bases])
    setAttributeDrafts(bases.map(String) as [string, string, string, string])
    setSkills(rules.skills.map(() => 0))
  }

  const resetAttributes = () => {
    if (bases) {
      setAttributes([...bases])
      setAttributeDrafts(bases.map(String) as [string, string, string, string])
    }
  }

  const resetSkills = () => {
    if (rules) setSkills(rules.skills.map(() => 0))
  }

  useEffect(() => {
    if (readOnly || !build || !rules || !bases || !dirty || skillErrors.length || unspentStats < 0 || unspentSkills < 0 || busy || savingRef.current) return
    const nextAttributes = [...attributes] as [number, number, number, number]
    const nextSkills = [...skills]
    const timeout = window.setTimeout(() => {
      void (async () => {
        savingRef.current = true
        setBusy(true)
        setError(null)
        setNotice('Saving changes…')
        try {
          const path = await editCharacterBuild(selected.path, nextAttributes, nextSkills)
          await onSavedRef.current(path)
          const [updatedBuild, updatedCharacter] = await Promise.all([
            characterBuildData(path),
            parseCharacter(path),
          ])
          setBuild(updatedBuild)
          setSkills([...updatedBuild.skill_levels])
          const savedAttributes: [number, number, number, number] = [updatedCharacter.strength, updatedCharacter.dexterity, updatedCharacter.vitality, updatedCharacter.energy]
          setAttributes(savedAttributes)
          setAttributeDrafts(savedAttributes.map(String) as [string, string, string, string])
          setNotice('Changes saved with a verified backup.')
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
          setNotice(null)
        } finally {
          savingRef.current = false
          setBusy(false)
        }
      })()
    }, 450)
    return () => window.clearTimeout(timeout)
  }, [attributes, bases, build, busy, character, dirty, readOnly, rules, selected.path, skillErrors, skills, unspentSkills, unspentStats])

  if (character.save_version !== 96 || !character.stats_validated) {
    return <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4"><h2 className="text-sm font-semibold uppercase tracking-wider text-amber-200">Skills & character points</h2><p className="mt-2 text-sm text-gray-400">Editing requires a validated classic LoD version 96 character save.</p></section>
  }
  if (!build || !rules || !bases) {
    return <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4"><h2 className="text-sm font-semibold uppercase tracking-wider text-amber-200">Skills & character points</h2><p className="mt-2 text-sm text-gray-400">{error ?? 'Loading skill tree…'}</p></section>
  }

  return (
    <fieldset disabled={readOnly} className="md:col-span-2 disabled:opacity-70">
    <section className="rounded-lg border border-amber-900/60 bg-neutral-900 p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-200">Skills & character points</h2>
          <p className="mt-1 text-xs text-gray-400">Points already spent can be reclaimed and reassigned. Keep one point in a prerequisite while dependent skills have points. The editor never increases the earned point total.</p>
          {readOnly && <p className="mt-2 text-xs text-amber-300">Read only while Diablo II or D2R is running.</p>}
        </div>
        <button type="button" onClick={resetAllocations} disabled={busy || !hasAllocations} className="rounded border border-neutral-700 px-3 py-1.5 text-xs text-gray-200 hover:border-red-700 disabled:opacity-40">Respec all</button>
      </div>

      <div className="mb-5 grid gap-3 lg:grid-cols-2">
        <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-semibold text-gray-200">Attributes</h3><div className="flex items-center gap-2"><span className="text-xs text-amber-300">{unspentStats} unspent</span><button type="button" onClick={resetAttributes} disabled={busy || !hasAttributeAllocations} className="text-xs text-gray-400 hover:text-white disabled:opacity-30">Reset</button></div></div>
          <div className="grid grid-cols-2 gap-2">
            {attributeNames.map((name, index) => <label key={name} className="flex items-center justify-between gap-2 rounded bg-neutral-900 px-2 py-1.5 text-sm">
              <span className="text-gray-300">{name}</span>
              <input
                type="number"
                inputMode="numeric"
                min={bases[index]}
                max={attributes[index] + unspentStats}
                step={1}
                value={attributeDrafts[index]}
                disabled={busy}
                aria-label={`${name} target points`}
                onChange={(event) => updateAttributeDraft(index, event.target.value)}
                onBlur={() => commitAttributeDraft(index)}
                onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}
                className="w-24 rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-right font-semibold text-white focus:border-amber-600 focus:outline-none disabled:opacity-50"
              />
            </label>)}
          </div>
          <p className="mt-2 text-[11px] text-gray-500">Class starting values: {bases.join(' / ')} · Changes reclaim or spend only this character’s earned stat points.</p>
        </div>
        <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-semibold text-gray-200">Skill points</h3><div className="flex items-center gap-2"><span className="text-xs text-amber-300">{unspentSkills} unspent</span><button type="button" onClick={resetSkills} disabled={busy || !hasSkillAllocations} className="text-xs text-gray-400 hover:text-white disabled:opacity-30">Reset skills</button></div></div>
          <p className="text-sm text-gray-300">{skills.reduce((sum, value) => sum + value, 0)} allocated · {skillBudget} total earned</p>
          <p className="mt-2 text-[11px] text-gray-500">Skill levels include hard points only. Item bonuses are not changed.</p>
        </div>
      </div>

      <div className="mb-3 flex gap-2 border-b border-neutral-800 pb-2">
        {activeTreeNames.map((name, index) => <button key={name} type="button" onClick={() => setActiveTree(index)} className={`rounded px-3 py-1.5 text-sm ${activeTree === index ? 'bg-red-900/60 text-amber-100' : 'text-gray-400 hover:text-white'}`}>{name}</button>)}
      </div>
      <div className="grid grid-cols-3 gap-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridAutoRows: 'minmax(5.5rem, auto)' }}>
        {rules.skills.map((skill, index) => skill.tree === activeTree && <article key={skill.id} style={{ gridColumn: skill.column + 1, gridRow: skill.row + 1 }} className="group/skill relative z-0 flex min-w-0 flex-col justify-between rounded border border-neutral-800 bg-neutral-950 p-2 hover:z-30 focus-within:z-30">
          {(() => {
            const rank = skills[index] ?? 0
            const nextRank = rank < skill.maxLevel ? rank + 1 : null
            const currentEffects = getSkillEffectValues(skill.id, rank, skills, rules.skills)
            const nextEffects = nextRank === null ? [] : getSkillEffectValues(skill.id, nextRank, skills, rules.skills)
            return <>
          <div className="flex items-start justify-between gap-2"><div className="flex min-w-0 items-start gap-2"><img src={`/skill-icons/${skill.icon}`} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded border border-neutral-800 bg-black object-contain" /><div className="min-w-0"><h4 className="text-sm font-medium text-gray-100">{skill.name}</h4><p className="mt-0.5 text-[11px] text-gray-500">Level {skill.requiredLevel}{skill.prerequisites.length ? ` · needs ${skill.prerequisites.map((prerequisite) => rules.skills[prerequisite]?.name).join(', ')}` : ''}</p></div></div><span className="rounded bg-neutral-800 px-2 py-0.5 text-sm font-semibold text-amber-200">{skills[index] ?? 0}</span></div>
          <div role="tooltip" className={`invisible absolute top-[calc(100%+0.4rem)] ${skill.column === 2 ? 'right-0' : 'left-0'} z-50 w-72 max-w-[85vw] rounded-md border border-amber-800/70 bg-neutral-900 p-3 text-left opacity-0 shadow-xl transition-opacity group-hover/skill:visible group-hover/skill:opacity-100 group-focus-within/skill:visible group-focus-within/skill:opacity-100`}>
            <h4 className="text-sm font-semibold text-amber-100">{skill.name}</h4>
            <p className="mt-1 text-xs leading-relaxed text-gray-200">{skillDescriptions[String(skill.id)]?.description || skillDescriptions[String(skill.id)]?.short || 'Skill description is unavailable in the bundled classic data.'}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-neutral-700 pt-2 text-[11px]">
              <div className="rounded bg-neutral-950/70 p-2">
                <h5 className="font-semibold text-gray-300">{rank > 0 ? `At rank ${rank}` : 'Current rank'}</h5>
                {rank > 0 && currentEffects.length > 0 ? <ul className="mt-1 space-y-1 text-gray-200">{currentEffects.map((effect, effectIndex) => <li key={effectIndex}>{effect.label}: <strong className="text-amber-200">{effect.value}</strong></li>)}</ul> : <p className="mt-1 text-gray-500">{rank > 0 ? 'No table formula available for this skill’s effects yet.' : 'Not allocated.'}</p>}
              </div>
              <div className="rounded bg-neutral-950/70 p-2">
                <h5 className="font-semibold text-gray-300">{nextRank === null ? 'Maximum rank' : `At rank ${nextRank}`}</h5>
                {nextRank !== null && nextEffects.length > 0 ? <ul className="mt-1 space-y-1 text-gray-200">{nextEffects.map((effect, effectIndex) => <li key={effectIndex}>{effect.label}: <strong className="text-amber-200">{effect.value}</strong></li>)}</ul> : <p className="mt-1 text-gray-500">{nextRank === null ? 'This skill is at its hard-point limit.' : 'No table formula available for this skill’s effects yet.'}</p>}
              </div>
            </div>
            <p className="mt-2 text-[10px] text-gray-500">Calculated from bundled classic LoD skill tables using hard skill points; item skill bonuses are not included.</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-neutral-700 pt-2 text-[11px]">
              <div><dt className="text-gray-500">Required level</dt><dd className="text-gray-200">{skill.requiredLevel}</dd></div>
              <div><dt className="text-gray-500">Hard point limit</dt><dd className="text-gray-200">{skill.maxLevel}</dd></div>
              <div><dt className="text-gray-500">Points allocated</dt><dd className="text-amber-200">{skills[index] ?? 0}</dd></div>
              <div className="col-span-2"><dt className="text-gray-500">Prerequisites</dt><dd className="text-gray-200">{skill.prerequisites.length ? skill.prerequisites.map((prerequisite) => rules.skills[prerequisite]?.name).join(', ') : 'None'}</dd></div>
            </dl>
            <span className="sr-only">Focus the skill controls to keep this description open.</span>
          </div>
          <div className="mt-2 flex justify-end gap-2"><button type="button" aria-label={`Remove point from ${skill.name}`} title={hasAllocatedDependents(index, skills) && (skills[index] ?? 0) <= 1 ? 'Keep one point because another allocated skill requires it' : undefined} disabled={busy || (skills[index] ?? 0) === 0 || ((skills[index] ?? 0) === 1 && hasAllocatedDependents(index, skills))} onClick={() => changeSkill(index, -1)} className="h-7 w-8 rounded border border-neutral-700 text-gray-300 hover:border-red-700 disabled:opacity-30">−</button><button type="button" aria-label={`Add point to ${skill.name}`} title={character.level < skill.requiredLevel ? `Requires character level ${skill.requiredLevel}` : undefined} disabled={busy || unspentSkills < 1 || (skills[index] ?? 0) >= skill.maxLevel || character.level < skill.requiredLevel || !skill.prerequisites.every((required) => skills[required] > 0)} onClick={() => changeSkill(index, 1)} className="h-7 w-8 rounded border border-amber-900 text-amber-300 hover:bg-amber-950/50 disabled:opacity-30">+</button></div>
            </>
          })()}
        </article>)}
      </div>

      {(error || skillErrors.length > 0) && <div className="mt-3 rounded border border-red-900/60 bg-red-950/30 p-2 text-xs text-red-200">{error ?? skillErrors[0]}</div>}
      {notice && <p className="mt-3 text-xs text-emerald-300">{notice}</p>}
      <div className="mt-4 border-t border-neutral-800 pt-4"><span className="text-xs text-gray-500">Changes save automatically after a brief pause. A verified versioned backup is created first.</span></div>
    </section>
    </fieldset>
  )
}

function attributesFromCharacter(character: CharacterData, bases: [number, number, number, number]) {
  return [character.strength, character.dexterity, character.vitality, character.energy].reduce((sum, value, index) => sum + value - bases[index], 0)
}
