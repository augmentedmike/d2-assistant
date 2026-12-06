import { useMemo, useState } from 'react'
import catalog from './data/runewords.json'
import { matchesRecipeLevel, runewordPreview, type Recipe } from './runewordPresentation'

const recipes = catalog as Recipe[]
const rulesets = ['Standard LoD', 'LoD Ladder', 'D2R', 'Reign of the Warlock'] as const
type Ruleset = typeof rulesets[number]

function compatible(recipe: Recipe, ruleset: Ruleset): boolean {
  if (recipe.name === 'Hustle' && ruleset === 'Reign of the Warlock') return false
  if (recipe.patch.startsWith('RotW')) return ruleset === 'Reign of the Warlock'
  if (recipe.d2rOnly) return ruleset === 'D2R' || ruleset === 'Reign of the Warlock'
  if (recipe.ladderOnly) return ruleset !== 'Standard LoD'
  return true
}

function status(recipe: Recipe, ruleset: Ruleset): string {
  if (recipe.name === 'Hustle' && ruleset === 'Reign of the Warlock') return 'Legacy D2R name · see Mania / Hysteria'
  if (recipe.patch.startsWith('RotW')) return 'Reign of the Warlock only · expansion required'
  if (recipe.d2rOnly) return `D2R only · patch ${recipe.patch}`
  if (recipe.ladderOnly) return ruleset === 'Standard LoD' ? 'LoD Ladder only' : 'LoD Ladder · D2R available'
  return 'Standard LoD'
}

export default function Runewords({ showExtendedRulesets }: { showExtendedRulesets: boolean }) {
  const [selectedRuleset, setSelectedRuleset] = useState<Ruleset>('Standard LoD')
  const ruleset = !showExtendedRulesets && selectedRuleset !== 'Standard LoD' && selectedRuleset !== 'LoD Ladder'
    ? 'Standard LoD'
    : selectedRuleset
  const [search, setSearch] = useState('')
  const [socketCount, setSocketCount] = useState('')
  const [base, setBase] = useState('')
  const [availability, setAvailability] = useState('')
  const [minLevel, setMinLevel] = useState('')
  const [maxLevel, setMaxLevel] = useState('')

  const catalogRecipes = useMemo(() => showExtendedRulesets ? recipes : recipes.filter((recipe) => !recipe.d2rOnly), [showExtendedRulesets])
  const availableRulesets = showExtendedRulesets ? rulesets : rulesets.slice(0, 2)

  const bases = useMemo(() => [...new Set(catalogRecipes.flatMap((recipe) => recipe.bases))].sort(), [catalogRecipes])
  const visibleRecipes = catalogRecipes.filter((recipe) => {
    const term = search.trim().toLowerCase()
    const text = [recipe.name, recipe.runes.join(' '), recipe.bases.join(' '), recipe.effects.join(' ')].join(' ').toLowerCase()
    return (!term || text.includes(term)) && (!socketCount || recipe.sockets === Number(socketCount)) &&
      (!base || recipe.bases.includes(base)) && (!availability || status(recipe, ruleset).toLowerCase().includes(availability.toLowerCase())) &&
      matchesRecipeLevel(recipe, minLevel, maxLevel)
  }).sort((a, b) => a.name.localeCompare(b.name) || a.patch.localeCompare(b.patch))

  return <main className="flex-1 min-h-0 overflow-y-auto bg-neutral-950 p-4 sm:p-6 text-left">
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Runeword recipes</h1>
          <p className="mt-1 max-w-3xl text-sm text-gray-400">Ordered recipes, socket counts, and valid base types. The catalog works offline.</p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-gray-400">Game ruleset
          <select value={ruleset} onChange={(event) => setSelectedRuleset(event.target.value as Ruleset)} className="min-w-64 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white">
            {availableRulesets.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <div className="mb-5 rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-sm text-amber-100">
        <strong>Selected ruleset: {ruleset}.</strong> Use a nonmagical socketed base with exactly the listed sockets and insert runes in order. Recipes tagged D2R or Reign of the Warlock do not work in original LoD.
      </div>
      <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, rune, or base" className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-gray-500" />
        <select value={socketCount} onChange={(event) => setSocketCount(event.target.value)} className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white"><option value="">Any socket count</option>{[2,3,4,5,6].map((n) => <option key={n} value={n}>{n} sockets</option>)}</select>
        <select value={base} onChange={(event) => setBase(event.target.value)} className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white"><option value="">Any base type</option>{bases.map((value) => <option key={value}>{value}</option>)}</select>
        <select value={availability} onChange={(event) => setAvailability(event.target.value)} className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white"><option value="">Any availability</option><option>Standard LoD</option><option>Ladder</option>{showExtendedRulesets && <><option>D2R</option><option>Reign</option></>}</select>
        <input
          type="number"
          min="0"
          inputMode="numeric"
          name="d2a-recipe-min-level"
          autoComplete="off"
          placeholder="Min required level"
          aria-label="Minimum required character level"
          value={minLevel}
          onChange={(event) => setMinLevel(event.target.value)}
          className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-gray-500"
        />
        <input
          type="number"
          min="0"
          inputMode="numeric"
          name="d2a-recipe-max-level"
          autoComplete="off"
          placeholder="Max required level"
          aria-label="Maximum required character level"
          value={maxLevel}
          onChange={(event) => setMaxLevel(event.target.value)}
          className="rounded border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-gray-500"
        />
      </div>
      <div className="mb-3 text-xs text-gray-500">{visibleRecipes.length} recipes · names, bases, and ordered runes are shown</div>
      {visibleRecipes.length === 0 ? <div className="rounded-lg border border-dashed border-neutral-800 p-10 text-center text-sm text-gray-400">No recipes match. Try another ruleset or clear a filter.</div> :
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {visibleRecipes.map((recipe) => {
            const allowed = compatible(recipe, ruleset)
            const preview = runewordPreview(recipe)
            return <article key={recipe.id} className={`min-w-0 rounded-lg border bg-neutral-900/70 p-4 shadow-sm ${allowed ? 'border-neutral-800' : 'border-red-900/70'}`}>
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="text-lg font-semibold text-white">{recipe.name}</h2><p className="mt-1 text-xs text-gray-400">{recipe.sockets} sockets · level {recipe.level} · patch {recipe.patch}</p></div>
                <span className={`rounded-full border px-2 py-1 text-[11px] ${allowed ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-red-500/30 bg-red-500/10 text-red-300'}`}>{status(recipe, ruleset)}</span>
              </header>
              {recipe.ladder && <p className="mt-2 inline-flex rounded border border-orange-500/30 bg-orange-500/10 px-2 py-1 text-[11px] text-orange-200">Ladder / Offline variant</p>}
              {recipe.sourceNote && <p className="mt-2 text-xs leading-relaxed text-orange-200/80">{recipe.sourceNote}</p>}
              {!allowed && <p className="mt-3 rounded bg-red-950/40 px-2 py-1.5 text-xs text-red-200">Not available in {ruleset}.</p>}
              <div className="mt-4 grid grid-cols-1 items-stretch gap-3 xl:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)]">
                <section className="min-w-0 rounded-md border border-neutral-800 bg-neutral-950/70 p-3" aria-label={`${recipe.name} base item requirements`}>
                  <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-orange-200">Before · base item</p>
                  <h3 className="mt-2 text-sm font-semibold text-white">Nonmagical socketed base</h3>
                  <dl className="mt-3 space-y-2 text-xs">
                    <div><dt className="text-gray-500">Sockets</dt><dd className="mt-0.5 text-gray-200">Exactly {preview.before.sockets}</dd></div>
                    <div><dt className="text-gray-500">Allowed base types</dt><dd className="mt-0.5 leading-relaxed text-gray-200">{preview.before.bases.join(' · ')}</dd></div>
                    <div><dt className="text-gray-500">Base stats</dt><dd className="mt-0.5 leading-relaxed text-gray-400">{preview.before.baseItemNote}</dd></div>
                  </dl>
                </section>

                <section className="flex min-w-0 flex-col justify-center rounded-md border border-amber-900/40 bg-amber-950/10 p-3" aria-label={`${recipe.name} rune insertion order`}>
                  <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[.16em] text-gray-400">Insert in order</p>
                  <ol className="space-y-1.5">
                    {preview.insertionOrder.map(({ socket, rune }) => <li key={`${socket}-${rune}`} className="flex items-center gap-2 rounded border border-amber-500/20 bg-neutral-950/80 px-2 py-2">
                      <span className="text-[9px] font-medium uppercase tracking-wide text-gray-500">Socket {socket}</span>
                      <span className="ml-auto font-semibold text-amber-200">{rune}</span>
                    </li>)}
                  </ol>
                  <p className="mt-2 text-center text-[10px] text-gray-500">{preview.insertionOrder.map(({ rune }) => rune).join(' → ')}</p>
                </section>

                <section className="min-w-0 rounded-md border border-orange-900/60 bg-orange-950/10 p-3" aria-label={`${recipe.name} completed item stats`}>
                  <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-orange-200">After · completed item</p>
                  <h3 className="mt-2 text-sm font-semibold text-white">{preview.after.name} in the chosen base</h3>
                  <dl className="mt-3 space-y-2 border-b border-neutral-800 pb-3 text-xs">
                    <div><dt className="text-gray-500">Required character level</dt><dd className="mt-0.5 text-gray-100">{preview.after.requiredLevel}</dd></div>
                    <div><dt className="text-gray-500">Base item stats</dt><dd className="mt-0.5 leading-relaxed text-gray-300">{preview.after.baseItemNote}</dd></div>
                  </dl>
                  <h4 className="mt-3 text-[10px] font-semibold uppercase tracking-[.16em] text-amber-200">{preview.after.name} bonuses</h4>
                  <ul className="mt-2 space-y-1.5">
                    {preview.after.effects.map((effect) => <li key={effect} className="flex gap-2 text-xs leading-relaxed text-amber-100"><span aria-hidden="true" className="text-orange-300">✦</span><span>{effect}</span></li>)}
                  </ul>
                </section>
              </div>
            </article>
          })}
        </div>}
    </div>
  </main>
}
