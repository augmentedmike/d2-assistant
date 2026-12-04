import { useMemo, useState } from 'react'

type Props = {
  value: string[]
  options: string[]
  onChange: (value: string[]) => void
}

export default function AffixFilter({ value, options, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = new Set(value)

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    return options.filter((option) => !q || option.toLowerCase().includes(q))
  }, [options, query])

  const toggle = (option: string) => {
    const next = new Set(selected)
    if (next.has(option)) next.delete(option)
    else next.add(option)
    onChange([...next].sort())
  }

  return (
    <div className="relative min-w-0">
      <div className="flex">
        <input
          type="search"
          role="combobox"
          aria-label="Filter by affix"
          aria-expanded={open}
          aria-controls="bank-affix-options"
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Filter by affix…"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setQuery('')
            setOpen(false)
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setQuery('')
              setOpen(false)
            }
            if (event.key === 'ArrowDown') setOpen(true)
          }}
          className="w-full min-w-0 rounded border border-neutral-700 bg-neutral-800 px-3 py-2 pr-9 text-sm text-white placeholder:text-gray-400 focus:border-red-700 focus:outline-none"
        />
        {value.length > 0 && (
          <button
            type="button"
            aria-label="Clear affix filters"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('')
              onChange([])
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 px-1 text-gray-400 hover:text-white"
          >
            ×
          </button>
        )}
      </div>
      {open && (
        <ul
          id="bank-affix-options"
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded border border-neutral-700 bg-neutral-950 py-1 shadow-xl"
        >
          {suggestions.map((option) => (
            <li key={option} role="option" aria-selected={selected.has(option)}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => toggle(option)}
                className="w-full px-3 py-2 text-left text-xs flex items-center gap-2 text-amber-100 hover:bg-neutral-800"
              >
                {selected.has(option) ? (
                  <span className="text-red-500">✓</span>
                ) : (
                  <span className="text-neutral-500">○</span>
                )}
                {option}
              </button>
            </li>
          ))}
          {suggestions.length === 0 && query.trim() && (
            <li className="px-3 py-2 text-[10px] text-gray-500">No matching affixes.</li>
          )}
        </ul>
      )}
      {value.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {value.map((affix) => (
            <span key={affix} className="inline-flex items-center rounded border border-red-700 bg-red-950/30 px-2 py-0.5 text-[10px] text-red-200">
              {affix}
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => toggle(affix)}
                className="ml-1 text-red-400 hover:text-red-200"
                aria-label={`Remove ${affix} filter`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
