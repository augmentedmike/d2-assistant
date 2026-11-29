import type { ItemAppraisal } from './lib/tauri'
import { formatStoredProperty } from './bankItemPresentation'

const classNames = ['Amazon', 'Sorceress', 'Necromancer', 'Paladin', 'Barbarian', 'Druid', 'Assassin']

function propertyDisplay(stat: string, layer: number, value: number, characterClass?: string) {
  const normalized = stat.toLowerCase().replace(/^item_/, '')
  if (normalized === 'addclassskills' && classNames[layer]) {
    const targetClass = classNames[layer]
    const relevance = characterClass ? (targetClass === characterClass ? ' · this class' : ` · ${targetClass}`) : ''
    return `${value >= 0 ? '+' : ''}${value} to ${targetClass} Skills${relevance}`
  }
  const withLayer = layer === 0 ? '' : ` (layer ${layer})`
  return formatStoredProperty(`${stat} ${value >= 0 ? '+' : ''}${value}${withLayer}`)
}

export default function ItemAppraisalSummary({ appraisal, characterClass }: { appraisal: ItemAppraisal; characterClass?: string }) {
  return <section className="mt-3 border-t border-amber-900/60 pt-2">
    <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-200">Appraisal · {appraisal.quality} · ilvl {appraisal.item_level}</h4>
    {appraisal.named_item && <p className="mt-1 text-xs text-amber-100">{appraisal.named_item.name}</p>}
    {appraisal.affixes.length > 0 && <ul className="mt-1 space-y-0.5 text-xs text-gray-200">
      {appraisal.affixes.map((affix) => <li key={`${affix.kind}-${affix.id}`}>{affix.name}</li>)}
    </ul>}
    {appraisal.properties.length > 0 ? <ul className="mt-2 space-y-1 text-xs">
      {appraisal.properties.map((property, index) => <li key={`${property.stat}-${index}`} className="flex justify-between gap-2">
        <span className="text-gray-300">{propertyDisplay(property.stat, property.layer, property.value, characterClass)}</span>
        <span className="shrink-0 text-right text-amber-100">{property.minimum !== null && property.maximum !== null ? `${property.minimum}–${property.maximum}${property.percentile !== null ? ` (${property.percentile.toFixed(0)}% roll)` : ''}` : property.range_status}</span>
      </li>)}
    </ul> : <p className="mt-1 text-xs text-gray-500">No supported property ranges were decoded.</p>}
    <p className="mt-2 text-[10px] text-gray-500">Classic LoD table data · deterministic and local</p>
  </section>
}
