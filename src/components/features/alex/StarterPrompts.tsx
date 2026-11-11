'use client'

import { CalendarCheck, PenLine, Swords, Target, type LucideIcon } from 'lucide-react'

// Ways to start with Alex; each one sends a real request, worded as the founder would.
export const STARTERS: { icon: LucideIcon; label: string; prompt: string; tint: string }[] = [
  { icon: CalendarCheck, label: 'Plan this week', tint: '#5B3DF5', prompt: 'Plan this week for my teams, and tell me what you need from me.' },
  { icon: PenLine, label: 'What should we post?', tint: '#C2410C', prompt: 'What should we post this week, and where? Draft the first one for me.' },
  { icon: Target, label: 'Find my next customers', tint: '#0E7490', prompt: 'Who should we sell to first? Find companies that fit and tell me why.' },
  { icon: Swords, label: 'Where we beat competitors', tint: '#15803D', prompt: 'Compare us with our competitors and tell me where we can win.' },
]

// Starter requests as chips (in a bar) or as cards (on an empty chat).
export function StarterPrompts({ onPick, variant = 'cards', disabled = false }: {
  onPick: (prompt: string) => void
  variant?: 'cards' | 'chips'
  disabled?: boolean
}) {
  if (variant === 'chips') {
    return (
      <div className="flex flex-wrap gap-1.5">
        {STARTERS.map(s => (
          <button key={s.label} type="button" disabled={disabled} onClick={() => onPick(s.prompt)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--orgos-border)] bg-white/80 px-3 py-1.5 text-[12px] font-medium text-[var(--orgos-text-secondary)] transition hover:border-[#cfc3f7] hover:text-[var(--orgos-text)] disabled:opacity-50">
            <s.icon size={13} style={{ color: s.tint }} aria-hidden="true" />
            {s.label}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
      {STARTERS.map(s => (
        <button key={s.label} type="button" disabled={disabled} onClick={() => onPick(s.prompt)}
          className="group flex items-start gap-3 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-3.5 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-[#cfc3f7] disabled:opacity-50">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `${s.tint}14`, color: s.tint }}>
            <s.icon size={17} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-[13.5px] font-semibold text-[var(--orgos-text)]">{s.label}</span>
            <span className="mt-0.5 block text-[12px] leading-snug text-[var(--orgos-text-muted)]">{s.prompt}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
