import { getGemInfo } from './data/gem-info'

export default function GemSocketInfo({ itemCode }: { itemCode: string }) {
  const gem = getGemInfo(itemCode)
  if (!gem) return null

  return (
    <section className="mt-3 rounded-lg border border-neutral-800 bg-neutral-900/70 p-3">
      <div className="flex items-center gap-2 mb-2">
        <img src={gem.iconPath} alt="" className="w-6 h-6" />
        <span className={`font-semibold text-xs uppercase tracking-wider ${gem.color}`}>
          {gem.name} Gem
        </span>
        <span className="text-[10px] text-gray-500">Socketing effects</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {gem.effectsByQuality.map((quality) => (
          <div key={quality.quality} className="col-span-2">
            <dt className="text-gray-500 text-[10px] uppercase tracking-wider">
              {quality.quality} ({quality.level})
            </dt>
            <dd className="mt-0.5 text-amber-200">
              {quality.effects.map((e) => (
                <span key={e.slot} className="block">
                  {e.slot}: {e.effect}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[10px] text-gray-500">
        Values scale with gem quality (chipped → perfect). Socket a gem into an
        item to apply its effect.
      </p>
    </section>
  )
}
