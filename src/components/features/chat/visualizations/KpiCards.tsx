'use client'

import type { KpiItem } from './types'

function deltaTone(delta: string): string {
  const d = delta.trim()
  if (d.startsWith('+') || /\bup\b/i.test(d)) return 'bg-[#F0FDF4] text-[#15803D]'
  if (d.startsWith('-') || /\bdown\b/i.test(d)) return 'bg-[#FEF2F2] text-[#B91C1C]'
  return 'bg-[#F4F4F5] text-[#52525B]'
}

export function KpiCards({ items }: { items: KpiItem[] }) {
  return (
    <div className={`grid gap-2 ${items.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
      {items.map((item, i) => (
        <div key={i} className="rounded-[10px] border border-[#F1F1F3] bg-[#FCFCFD] px-3 py-2.5">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.5px] text-[#9CA3AF]">
            {item.label}
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="truncate text-[19px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">
              {item.value}
            </span>
            {item.delta && (
              <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${deltaTone(item.delta)}`}>
                {item.delta}
              </span>
            )}
          </div>
          {item.hint && (
            <p className="mt-0.5 truncate text-[10.5px] text-[#A1A1AA]">{item.hint}</p>
          )}
        </div>
      ))}
    </div>
  )
}
