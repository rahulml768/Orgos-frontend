'use client'

import { Repeat } from 'lucide-react'
import type { ActionTaken } from '@/lib/api/chat.api'
import type { TaskOutput } from '@/types'

export type EvergreenKind = 'recycle' | 'first_post' | 'too_soon'

export interface EvergreenPost {
  category?: string
  platform?: string
  copy?: string
  source?: string
  kind?: EvergreenKind | string
  next_at?: string
  needs_visual?: boolean
}

export interface EvergreenCategory {
  name?: string
  count?: number
  recycle?: number
  first_post?: number
  too_soon?: number
  posts?: EvergreenPost[]
}

export interface EvergreenPackage {
  recycle_after_days?: number
  empty?: boolean
  post_count?: number
  why?: string
  categories: EvergreenCategory[]
}

const CATEGORIES = [
  'Educational',
  'Promotional',
  'Social proof',
  'Culture',
  'Engagement',
  'Curated',
] as const

function asPack(raw: ActionTaken['evergreen'] | TaskOutput['evergreen']): EvergreenPackage | null {
  if (!raw || typeof raw !== 'object') return null
  if (!('categories' in raw) && raw.empty == null) return null
  return {
    recycle_after_days: Number(raw.recycle_after_days) || 21,
    empty: Boolean(raw.empty),
    post_count: Number(raw.post_count) || 0,
    why: raw.why || '',
    categories: Array.isArray(raw.categories) ? raw.categories : [],
  }
}

export function buildEvergreen(actions?: ActionTaken[]): EvergreenPackage | null {
  for (const a of actions ?? []) {
    const pack = asPack(a.evergreen)
    if (pack) return pack
  }
  return null
}

export function buildEvergreenFromTask(
  output: TaskOutput | null | undefined,
): EvergreenPackage | null {
  return asPack(output?.evergreen)
}

function platformLabel(raw?: string) {
  const p = (raw || '').toLowerCase()
  if (p.includes('linkedin')) return 'LinkedIn'
  if (p.includes('instagram')) return 'Instagram'
  if (p.includes('facebook')) return 'Facebook'
  if (p.includes('twitter') || p === 'x') return 'X'
  return raw || 'Social'
}

function kindLabel(kind?: string) {
  if (kind === 'recycle') return 'Recycle'
  if (kind === 'first_post') return 'First post'
  if (kind === 'too_soon') return 'Too soon'
  return kind || 'Library'
}

function kindTone(kind?: string) {
  if (kind === 'recycle') return 'bg-emerald-50 text-emerald-800'
  if (kind === 'first_post') return 'bg-amber-50 text-amber-800'
  return 'bg-gray-100 text-gray-600'
}

function when(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function postsFor(pack: EvergreenPackage, name: string): EvergreenPost[] {
  const row = pack.categories.find(c => (c.name || '') === name)
  return row?.posts ?? []
}

export function EvergreenRecycle({ pack }: { pack: EvergreenPackage }) {
  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-[#E8E8EC] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">
          <Repeat size={13} /> Evergreen library
        </p>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
          Nothing posted from chat
        </span>
      </div>
      <p className="text-[12px] text-gray-500">
        Rest period: {pack.recycle_after_days ?? 21} days. Recycle = already live and
        rested. First post = on file, not yet published. Too soon = still resting.
      </p>
      {pack.why ? <p className="text-[12px] text-gray-500">{pack.why}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map(name => {
          const posts = postsFor(pack, name)
          return (
            <section key={name} className="min-w-0 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {name} ({posts.length})
              </p>
              {posts.length ? (
                posts.map((p, i) => (
                  <article
                    key={`${name}-${i}`}
                    className="rounded-xl border border-gray-100 px-3 py-2.5"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-gray-500">
                        {platformLabel(p.platform)}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${kindTone(p.kind)}`}>
                        {kindLabel(p.kind)}
                      </span>
                    </div>
                    <p className="text-[13px] leading-snug text-[#0D0D0D]">
                      {(p.copy || '').slice(0, 180) || 'No copy on file'}
                    </p>
                    {p.next_at ? (
                      <p className="mt-1 text-[11px] text-gray-400">
                        Next: {when(p.next_at)}
                      </p>
                    ) : null}
                    {p.needs_visual ? (
                      <p className="mt-1 text-[11px] text-amber-800">Visual still to be made</p>
                    ) : null}
                  </article>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-gray-200 px-3 py-4 text-[12px] text-gray-400">
                  Nothing in this category
                </p>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
