'use client'

import { Check, Lock } from 'lucide-react'
import type { TemplateModule } from '@/types'
import { agentAvatar, avatarFromSlug } from '@/lib/agentAvatars'

/** A person's face, or their initial when the roster has no portrait for them. */
function Face({ name, role, slug }: { name: string; role: string; slug?: string }) {
  const src = avatarFromSlug(slug) ?? agentAvatar(name, role)
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- small fixed avatar
    return <img src={src} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
  }
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDE9FE] text-[10px] font-bold text-[#6D28D9]">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** "social_lead" -> "Social lead" */
const pretty = (role: string) => {
  const text = role.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

interface Props {
  modules: TemplateModule[]
  /** Keys switched on, core included. */
  value: string[]
  onChange: (keys: string[]) => void
  /** Keys already installed: shown ticked and cannot be switched off from here. */
  locked?: string[]
  disabled?: boolean
}

/**
 * The parts of a department that comes in parts (Marketing). Core is always there; the owner
 * ticks what else they need, and can add the rest later from the Departments page.
 */
export function ModulePicker({ modules, value, onChange, locked = [], disabled }: Props) {
  const fixed = (m: TemplateModule) => m.always || locked.includes(m.key)
  const on = (m: TemplateModule) => fixed(m) || value.includes(m.key)
  const toggle = (m: TemplateModule) => {
    if (fixed(m) || disabled) return
    onChange(value.includes(m.key) ? value.filter(k => k !== m.key) : [...value, m.key])
  }
  // What this click adds: ticked parts that are not already installed.
  const adding = modules.filter(m => on(m) && !locked.includes(m.key))
  const people = adding.reduce((n, m) => n + m.people.length, 0)

  return (
    <div className="space-y-2">
      <p className="text-[12px] font-semibold text-[#52525B]">
        {adding.length === 0
          ? 'Tick a part to add it. You can add the rest any time.'
          : `${adding.length} ${adding.length === 1 ? 'part' : 'parts'} will be added (${adding.map(m => m.label).join(', ')}) - ${people} ${people === 1 ? 'person' : 'people'} will join.`}
      </p>
      {modules.map(m => {
        const ticked = on(m)
        const isFixed = fixed(m)
        return (
          <button
            key={m.key}
            type="button"
            disabled={disabled || isFixed}
            onClick={() => toggle(m)}
            aria-pressed={ticked}
            className={`flex w-full items-start gap-3 rounded-[12px] border-[1.5px] p-3 text-left transition ${
              ticked ? 'border-[#5B3DF5] bg-[#F7F4FC]' : 'border-[#E7E2EF] bg-white hover:border-[#CBBFF0]'
            } ${isFixed ? 'cursor-default' : ''} disabled:opacity-100`}
          >
            <span className={`mt-0.5 flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
              ticked ? 'border-[#5B3DF5] bg-[#5B3DF5]' : 'border-[#D4D4D8] bg-white'
            }`}>
              {isFixed && !m.always ? <Lock size={10} className="text-white" /> : ticked && <Check size={11} className="text-white" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-[13.5px] font-bold text-[#1D1A2B]">{m.label}</span>
                <span className="text-[11px] font-semibold text-[#72727E]">
                  {m.people.length} {m.people.length === 1 ? 'person' : 'people'}
                </span>
                {m.always && <span className="text-[10px] font-bold uppercase tracking-[0.4px] text-[#16A34A]">Always included</span>}
                {!m.always && locked.includes(m.key) && (
                  <span className="text-[10px] font-bold uppercase tracking-[0.4px] text-[#16A34A]">Installed</span>
                )}
              </span>
              <span className="mt-0.5 block text-[12px] leading-snug text-[#5F5A6E]">{m.about}</span>
              {m.people.length > 0 && (
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {m.people.map(p => (
                    <span key={p.role} className="flex items-center gap-1.5 rounded-full border border-[#E7E2EF] bg-white py-0.5 pl-0.5 pr-2 text-[11px] font-medium text-[#52525B]">
                      <Face name={p.name} role={p.role} slug={p.avatar} />
                      {p.name} - {pretty(p.role)}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
