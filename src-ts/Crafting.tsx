import { useEffect, useMemo, useState } from 'react'
import SearchableSelect from './SearchableSelect'
import {
  craftItem,
  craftingOptions,
  type CraftAffixOption,
  type CraftBase,
  type CraftingCatalog,
  type CraftRequest,
  type CraftSkill,
} from './lib/tauri' 

type Quality = CraftRequest['quality']

const qualityLabels: Record<Quality, string> = {
  normal: 'Normal',
  magic: 'Magic',
  rare: 'Rare',
}

function AffixSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: CraftAffixOption[]
  value: string
  onChange: (value: string) => void
}) {
  const selectOptions = useMemo(
    () => [
      { value: '', label: 'None' },
      ...options.map((option) => ({
        value: String(option.id),
        label: option.name,
        hint: option.required_level ? `lvl ${option.required_level}` : undefined,
      })),
    ],
    [options],
  )

  return (
    <label className="flex flex-col gap-1 text-xs text-gray-400">
      {label}
      <SearchableSelect
        options={selectOptions}
        value={value}
        onChange={onChange}
        placeholder="Search affixes…"
      />
    </label>
  )
}

export default function Crafting() {
  const [catalog, setCatalog] = useState<CraftingCatalog | null>(null)
  const [baseCode, setBaseCode] = useState('')
  const [quality, setQuality] = useState<Quality>('magic')
  const [prefix, setPrefix] = useState('')
  const [suffix, setSuffix] = useState('')
  const [sockets, setSockets] = useState(0)
  const [ethereal, setEthereal] = useState(false)
  const [skills, setSkills] = useState<CraftSkill[]>([])
  const [skillDraft, setSkillDraft] = useState('')
  const [skillLevel, setSkillLevel] = useState(1)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void craftingOptions()
      .then(setCatalog)
      .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)))
  }, [])

  useEffect(() => {
    if (!baseCode) return
    let active = true
    void craftingOptions(baseCode)
      .then((next) => {
        if (!active) return
        setCatalog((current) =>
          current ? { ...current, prefixes: next.prefixes, suffixes: next.suffixes } : next,
        )
        setPrefix('')
        setSuffix('')
        setSockets(0)
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : String(reason)))
    return () => {
      active = false
    }
  }, [baseCode])

  const base: CraftBase | undefined = catalog?.bases.find((entry) => entry.code === baseCode)
  const needsAffixes = quality !== 'normal'
  const baseOptions = useMemo(
    () =>
      (catalog?.bases ?? []).map((entry) => ({
        value: entry.code,
        label: entry.name,
        hint: `${entry.item_type} · ${entry.max_sockets} sockets`,
      })),
    [catalog?.bases],
  )
  const skillOptions = useMemo(
    () =>
      (catalog?.skills ?? []).map((skill) => ({
        value: String(skill.id),
        label: skill.name,
        hint: skill.class,
      })),
    [catalog?.skills],
  )

  function addSkill() {
    const id = Number(skillDraft)
    if (!id || skills.some((skill) => skill.id === id)) return
    setSkills((current) => [...current, { id, level: skillLevel }])
    setSkillDraft('')
  }

  function removeSkill(id: number) {
    setSkills((current) => current.filter((skill) => skill.id !== id))
  }

  async function submit() {
    if (!base) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const item = await craftItem({
        code: base.code,
        quality,
        prefix: prefix ? Number(prefix) : null,
        suffix: suffix ? Number(suffix) : null,
        sockets,
        ethereal,
        skills,
      })
      setNotice(`${item.base_item} was added to the bank.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-200">
            Craft test gear
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Build equipment locally to try a build before farming it. Crafted items are added to
            the bank and clearly labeled as test items; they are not legitimate drops.
          </p>
        </section>

        <section className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex flex-col gap-1 text-xs text-gray-400">
            Base item
            <SearchableSelect
              id="craft-base"
              options={baseOptions}
              value={baseCode}
              onChange={setBaseCode}
              placeholder="Search bases…"
            />
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1 text-xs text-gray-400">
              Quality
              <div className="flex gap-1">
                {(Object.keys(qualityLabels) as Quality[]).map((value) => (
                  <button
                    key={value}
                    onClick={() => setQuality(value)}
                    className={`rounded px-3 py-1 text-sm ${
                      quality === value
                        ? 'border border-red-800/70 bg-red-950/80 text-red-100'
                        : 'bg-neutral-800 text-gray-300 hover:bg-neutral-700'
                    }`}
                  >
                    {qualityLabels[value]}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 text-xs text-gray-400">
              Sockets
              <input
                type="number"
                min={0}
                max={base?.max_sockets ?? 0}
                value={sockets}
                disabled={!base}
                onChange={(event) =>
                  setSockets(Math.max(0, Math.min(base?.max_sockets ?? 0, Number(event.target.value) || 0)))
                }
                className="w-24 rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-white focus:border-red-700 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 pb-1 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={ethereal}
                onChange={(event) => setEthereal(event.target.checked)}
                className="accent-red-700"
              />
              Ethereal
            </label>
          </div>

          <div className="space-y-2 border-t border-neutral-800 pt-3">
            <p className="text-xs text-gray-400">Skill bonuses</p>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs text-gray-400">
                Skill
                <SearchableSelect
                  options={skillOptions}
                  value={skillDraft}
                  onChange={setSkillDraft}
                  placeholder="Choose a skill…"
                />
              </label>
              <label className="flex w-20 flex-col gap-1 text-xs text-gray-400">
                Level
                <input
                  type="number"
                  min={1}
                  value={skillLevel}
                  onChange={(event) => setSkillLevel(Math.max(1, Number(event.target.value) || 1))}
                  className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-white focus:border-red-700 focus:outline-none"
                />
              </label>
              <button
                onClick={addSkill}
                disabled={!skillDraft || skills.some((skill) => String(skill.id) === skillDraft)}
                className="rounded bg-neutral-800 px-3 py-1.5 text-sm text-gray-200 hover:bg-neutral-700 disabled:opacity-50"
              >
                Add
              </button>
            </div>
            {skills.length > 0 && (
              <ul className="flex flex-wrap gap-1">
                {skills.map((skill) => {
                  const option = catalog?.skills.find((entry) => entry.id === skill.id)
                  return (
                    <li
                      key={skill.id}
                      className="flex items-center gap-2 rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-gray-200"
                    >
                      +{skill.level} {option?.name ?? `Skill ${skill.id}`}
                      <button
                        onClick={() => removeSkill(skill.id)}
                        aria-label={`Remove ${option?.name ?? skill.id}`}
                        className="text-gray-500 hover:text-red-300"
                      >
                        ×
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {needsAffixes && (
            <div className="grid gap-4 sm:grid-cols-2">
              <AffixSelect
                label="Prefix"
                options={catalog?.prefixes ?? []}
                value={prefix}
                onChange={setPrefix}
              />
              <AffixSelect
                label="Suffix"
                options={catalog?.suffixes ?? []}
                value={suffix}
                onChange={setSuffix}
              />
            </div>
          )}

          {base && (
            <p className="text-xs text-gray-500">
              {base.name} · {base.item_type} · level req {base.level_req} · up to{' '}
              {base.max_sockets} sockets
            </p>
          )}

          <button
            onClick={() => void submit()}
            disabled={!base || busy}
            className="rounded bg-red-800 px-4 py-1.5 text-sm hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Crafting…' : 'Add to bank'}
          </button>

          {notice && <p className="text-sm text-amber-100">{notice}</p>}
          {error && <p className="text-sm text-red-300">{error}</p>}
        </section>
      </div>
    </div>
  )
}
