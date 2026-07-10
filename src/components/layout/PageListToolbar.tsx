'use client'

import type { ReactNode } from 'react'
import { Search, ChevronDown, Filter } from 'lucide-react'

export type ListFilterOption = { value: string; label: string }

type StatusFilter = {
  value?: string
  onChange: (value: string) => void
  options: ListFilterOption[]
  ariaLabel?: string
}

type PageListToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  filterValue?: string
  onFilterChange?: (value: string) => void
  filterOptions?: ListFilterOption[]
  filterAriaLabel?: string
  className?: string
  /** Custom filter control on the right (overrides filterOptions select) */
  filterSlot?: ReactNode
  /** Optional leading status filter (e.g. Active / Done / All) shown as a dropdown */
  statusFilter?: StatusFilter
}

const selectBase =
  'h-9 appearance-none rounded-full border border-[#e6e9ef] bg-white pr-8 text-[13px] font-medium text-[#323338] outline-none transition hover:border-[#d5d8e0] focus:border-[#c5c7d0]'

export function PageListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search…',
  filterValue,
  onFilterChange,
  filterOptions,
  filterAriaLabel = 'Filter',
  className = '',
  filterSlot,
  statusFilter,
}: PageListToolbarProps) {
  const showFilter = Boolean(filterSlot || (filterOptions && filterOptions.length > 0))
  const showControls = showFilter || Boolean(statusFilter)
  // Show the funnel icon on the first available filter control.
  const firstFilterVal = filterOptions?.[0]?.value
  const filterActive = Boolean(filterValue && firstFilterVal && filterValue !== firstFilterVal)

  return (
    <div className={`flex flex-col gap-2.5 sm:flex-row sm:items-center ${className}`}>
      {/* Search — pill */}
      <div className="relative w-full sm:w-60 sm:shrink-0">
        <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
        <input
          type="search"
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-9 w-full rounded-full border border-[#e6e9ef] bg-white pl-9 pr-4 text-[13px] text-[#323338] outline-none transition placeholder:text-[#9aa0b3] focus:border-[#c5c7d0]"
        />
      </div>

      {showControls && (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {/* Status filter (Active / Done / All) — labelled */}
          {statusFilter && (
            <div className="relative shrink-0">
              <select
                aria-label={statusFilter.ariaLabel ?? 'Status'}
                value={statusFilter.value}
                onChange={e => statusFilter.onChange(e.target.value)}
                className={`${selectBase} pl-3.5`}
              >
                {statusFilter.options.map(o => (
                  <option key={o.value} value={o.value} className="text-[#323338]">{o.label}</option>
                ))}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            </div>
          )}

          {/* Main / department filter — icon-only funnel */}
          {showFilter && (
            <div className="relative shrink-0">
              {filterSlot ?? (
                <>
                  <select
                    aria-label={filterAriaLabel}
                    title={filterAriaLabel}
                    value={filterValue}
                    onChange={e => onFilterChange?.(e.target.value)}
                    className={`h-9 w-9 cursor-pointer appearance-none rounded-full border bg-white text-center text-transparent outline-none transition hover:border-[#d5d8e0] focus:border-[#c5c7d0] ${
                      filterActive ? 'border-[#c5c7d0]' : 'border-[#e6e9ef]'
                    }`}
                  >
                    {filterOptions!.map(o => (
                      <option key={o.value} value={o.value} className="text-[#323338]">{o.label}</option>
                    ))}
                  </select>
                  <Filter
                    size={15}
                    className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
                      filterActive ? 'text-[#0D0D0D]' : 'text-[#676879]'
                    }`}
                  />
                  {filterActive && (
                    <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#0D0D0D]" />
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
