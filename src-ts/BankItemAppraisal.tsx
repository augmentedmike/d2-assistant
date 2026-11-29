import { useState } from 'react'
import { bankAppraiseItem } from './lib/tauri'
import type { ItemAppraisal } from './lib/tauri'
import { formatStoredProperty } from './bankItemPresentation'

export default function BankItemAppraisal({ itemId }: { itemId: number }) {
  const [open, setOpen] = useState(false)
  const [appraisal, setAppraisal] = useState<ItemAppraisal | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = async () => {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    if (appraisal || loading) return
    setLoading(true)
    setError(null)
    try {
      setAppraisal(await bankAppraiseItem(itemId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-3 border-t border-neutral-800 pt-2">
      <button type="button" aria-expanded={open} onClick={() => void toggle()} className="text-xs font-medium text-amber-200 hover:text-amber-100">
        {open ? 'Hide appraisal' : 'Appraise item'}
      </button>
      {open && (
        <section className="mt-3 rounded-md border border-amber-900/50 bg-neutral-950 p-3" aria-label="Item appraisal">
          {loading && <p className="text-xs text-gray-400">Reading local item data…</p>}
          {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
          {appraisal && <>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h4 className="font-semibold text-white">{appraisal.named_item?.name ?? appraisal.base_item}</h4>
              <span className="text-[11px] text-gray-400">{appraisal.quality} · item level {appraisal.item_level}</span>
            </div>
            {!appraisal.identified ? (
              <p className="mt-2 text-xs leading-relaxed text-amber-200">Identify this item in game to inspect its affixes and rolls. No hidden stats are guessed.</p>
            ) : <>
              {appraisal.runeword && <p className="mt-2 text-xs text-amber-200">Runeword item. Displayed values are read from its saved item record.</p>}
              {appraisal.affixes.length > 0 && <div className="mt-3">
                <h5 className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Recognized affixes</h5>
                <ul className="mt-1 space-y-1">
                  {appraisal.affixes.map((affix) => <li key={`${affix.kind}-${affix.id}`} className="text-xs text-gray-200">
                    <span className="text-amber-200">{affix.name}</span>
                    <span className="ml-1 text-gray-500">{affix.kind.toLowerCase()}{affix.level !== null ? ` · affix level ${affix.level}` : ''}</span>
                    {affix.properties.length > 0 && <ul className="ml-3 mt-1 list-disc space-y-0.5 text-[11px] text-gray-400">
                      {affix.properties.map((property, index) => <li key={`${property.code}-${index}`}>{property.code}{property.minimum !== null && property.maximum !== null ? ` ${property.minimum}–${property.maximum}` : ''}</li>)}
                    </ul>}
                  </li>)}
                </ul>
              </div>}
              {appraisal.properties.length > 0 ? <div className="mt-3">
                <h5 className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Observed rolls</h5>
                <ul className="mt-1 space-y-1">
                  {appraisal.properties.map((property, index) => <li key={`${property.stat}-${index}`} className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                    <span className="text-gray-200">{formatStoredProperty(`${property.stat} ${property.value >= 0 ? '+' : ''}${property.value}${property.layer ? ` (layer ${property.layer})` : ''}`)}</span>
                    <span className="text-right text-amber-100">{property.value}{property.minimum !== null && property.maximum !== null ? <span className="ml-1 text-gray-400">({property.minimum}–{property.maximum}{property.percentile !== null ? ` · ${property.percentile.toFixed(0)}% roll` : ''})</span> : <span className="ml-1 text-gray-500">({property.range_status})</span>}</span>
                  </li>)}
                </ul>
              </div> : <p className="mt-2 text-xs text-gray-500">No item properties were decoded.</p>}
              <p className="mt-3 border-t border-neutral-800 pt-2 text-[10px] text-gray-500">Computed locally from the bundled classic LoD data. Unsupported or ambiguous ranges are left unscored.</p>
            </>}
          </>}
        </section>
      )}
    </div>
  )
}
