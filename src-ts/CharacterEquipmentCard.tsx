import type { EquippedItem, ItemAppraisal } from './lib/tauri'
import { classicItemIcon } from './itemIcons'
import ItemAppraisalSummary from './ItemAppraisalSummary'

export default function CharacterEquipmentCard({ item, appraisal, characterClass }: { item: EquippedItem; appraisal: ItemAppraisal | null; characterClass: string }) {
  const icon = classicItemIcon(item.code, item.variable_gfx_id)
  return <div className="group/equipped relative flex items-start justify-between gap-3 rounded border border-neutral-800 bg-neutral-950/50 p-3">
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-neutral-800 bg-black/40 p-1">
        {icon ? <img src={icon} alt="" className="max-h-full max-w-full object-contain" draggable={false} /> : <span className="font-mono text-[9px] text-neutral-600">{item.code}</span>}
      </div>
      <div className="min-w-0">
        <div className="text-sm font-medium text-white">{item.name}</div>
        <div className="mt-1 text-xs text-gray-400">{item.slot} · {item.item_type} · {item.code}</div>
      </div>
    </div>
    <div className="flex shrink-0 flex-wrap justify-end gap-1">
      <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-gray-300">{item.identified ? 'Identified' : 'Unidentified'}</span>
      {item.ethereal && <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-300">Ethereal</span>}
      {item.socketed && <span className="rounded bg-amber-950/50 px-1.5 py-0.5 text-[10px] text-amber-300">Socketed</span>}
    </div>
    {item.identified && appraisal && <aside role="tooltip" className="invisible absolute left-0 top-[calc(100%+0.4rem)] z-50 max-h-[80vh] w-80 max-w-[calc(100vw-24px)] overflow-auto rounded-md border border-amber-800/70 bg-neutral-950 p-3 text-left opacity-0 shadow-xl transition-opacity group-hover/equipped:visible group-hover/equipped:opacity-100 group-focus-within/equipped:visible group-focus-within/equipped:opacity-100">
      <h3 className="font-semibold text-amber-100">{appraisal.named_item?.name ?? appraisal.base_item}</h3>
      <p className="mt-1 text-xs text-gray-400">{item.slot} · {appraisal.item_type}</p>
      <ItemAppraisalSummary appraisal={appraisal} characterClass={characterClass} />
    </aside>}
  </div>
}
