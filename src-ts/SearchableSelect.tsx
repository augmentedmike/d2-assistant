import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import { fuzzyFilter } from './fuzzy'

export type SearchableOption = {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

/**
 * Single-select dropdown with fuzzy search over its options.
 *
 * The trigger is a text input: focusing it opens the list, typing filters it,
 * and the arrow keys, Enter, Escape, or Tab drive the rest. Every dropdown in
 * the app uses this component so the interaction stays consistent.
 */
export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Search…',
  disabled = false,
  id,
  ariaLabel,
  className = '',
}: {
  options: SearchableOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  id?: string
  ariaLabel?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const generatedId = useId()
  const selectId = id ?? generatedId
  const selected = options.find((option) => option.value === value)
  const matches = useMemo(
    () => fuzzyFilter(options, query, (option) => `${option.label} ${option.hint ?? ''}`),
    [options, query],
  )
  // Typing can shrink the list under the highlighted index.
  const activeIndex = matches.length === 0 ? 0 : Math.min(active, matches.length - 1)
  const listId = `${selectId}-options`
  const optionId = (index: number) => `${selectId}-option-${index}`

  function close() {
    setOpen(false)
    setQuery('')
    setActive(0)
  }

  function choose(option: SearchableOption) {
    if (option.disabled) return
    onChange(option.value)
    close()
  }

  function openList() {
    setOpen(true)
    setQuery('')
    setActive(0)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openList()
      } else if (matches.length > 0) {
        setActive((current) => Math.min(current + 1, matches.length - 1))
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (matches.length > 0) setActive((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      if (open && matches[activeIndex]) {
        event.preventDefault()
        choose(matches[activeIndex])
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') {
      close()
    }
  }

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[activeIndex] ? optionId(activeIndex) : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={selected ? selected.label : placeholder}
        value={open ? query : (selected?.label ?? '')}
        onFocus={openList}
        onClick={() => {
          if (!open) openList()
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        onBlur={close}
        className="w-full rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white focus:border-red-700 focus:outline-none disabled:opacity-50"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full min-w-48 overflow-auto rounded border border-neutral-700 bg-neutral-800 py-1 shadow-xl"
        >
          {matches.length === 0 && (
            <li className="px-3 py-1.5 text-sm text-gray-500">No matches</li>
          )}
          {matches.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled}
              onMouseDown={(event) => {
                event.preventDefault()
                choose(option)
              }}
              className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5 text-sm ${
                index === activeIndex ? 'bg-red-950/80 text-red-100' : 'text-gray-300 hover:bg-neutral-700'
              } ${option.disabled ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <span className="truncate">{option.label}</span>
              {option.hint && (
                <span className="shrink-0 text-[10px] text-gray-500">{option.hint}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
