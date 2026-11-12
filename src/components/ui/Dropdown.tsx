'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Plus, Search } from 'lucide-react'

// A select that opens a list: one choice, or several with search and your own entries.
export function Dropdown({ value, onChange, options, placeholder = 'Select…', multiple = false, allowCustom = false, label }: {
  value: string[]
  onChange: (next: string[]) => void
  options: string[]
  placeholder?: string
  multiple?: boolean
  allowCustom?: boolean
  label: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()

  // Closes on a click outside or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const all = [...options, ...value.filter(v => !options.includes(v))]
  const q = query.trim().toLowerCase()
  const shown = q ? all.filter(o => o.toLowerCase().includes(q)) : all
  const canAdd = allowCustom && q && !all.some(o => o.toLowerCase() === q)

  const pick = (option: string) => {
    if (!multiple) { onChange(value[0] === option ? [] : [option]); setOpen(false); return }
    onChange(value.includes(option) ? value.filter(v => v !== option) : [...value, option])
  }
  const add = () => { pick(query.trim().slice(0, 40)); setQuery('') }
  const summary = value.length === 0 ? '' : value.length <= 2 ? value.join(', ') : `${value.slice(0, 2).join(', ')} +${value.length - 2}`

  return (
    <div ref={root} className="relative">
      <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        onClick={() => setOpen(o => !o)}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-[10px] border-[1.5px] bg-white px-3.5 text-left text-[13.5px] outline-none transition ${open ? 'border-[#0D0D0D] shadow-[0_0_0_3px_rgba(13,13,13,.06)]' : 'border-[#E8E8EC]'}`}>
        <span className={`truncate ${summary ? 'text-[#0D0D0D]' : 'text-[#A1A1AA]'}`}>{summary || placeholder}</span>
        <ChevronDown size={16} className={`shrink-0 text-[#71717A] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-[#E8E8EC] bg-white shadow-[0_18px_40px_-18px_rgba(29,26,43,.35)]">
          {multiple && (
            <div className="flex items-center gap-2 border-b border-[#F1F1F3] px-3">
              <Search size={14} className="shrink-0 text-[#A1A1AA]" aria-hidden="true" />
              <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder={allowCustom ? 'Search or add your own…' : 'Search…'}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (canAdd) add(); else if (shown[0]) pick(shown[0]) } }}
                className="h-10 w-full bg-transparent text-[13px] outline-none placeholder:text-[#A1A1AA]" aria-label={`Search ${label}`} />
            </div>
          )}
          <ul id={listId} role="listbox" aria-multiselectable={multiple} className="max-h-64 overflow-y-auto py-1">
            {shown.map(o => {
              const on = value.includes(o)
              return (
                <li key={o} role="option" aria-selected={on}>
                  <button type="button" onClick={() => pick(o)} className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-[13.5px] hover:bg-[#f7f2ea] ${on ? 'font-semibold text-[#862c76]' : 'text-[#27272A]'}`}>
                    {o}
                    {on && <Check size={15} className="shrink-0 text-[#c04fa8]" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
            {canAdd && (
              <li role="option" aria-selected={false}>
                <button type="button" onClick={add} className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13.5px] text-[#c04fa8] hover:bg-[#f7f2ea]">
                  <Plus size={14} aria-hidden="true" /> Add &ldquo;{query.trim()}&rdquo;
                </button>
              </li>
            )}
            {!shown.length && !canAdd && <li className="px-3.5 py-2 text-[13px] text-[#A1A1AA]">Nothing matches</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
