'use client'

import { AlertTriangle, Ban, Inbox, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ActionTaken } from '@/lib/api/chat.api'
import type { TaskOutput } from '@/types'

export type InboxBucket = 'safe' | 'escalate' | 'ignore'

export interface CommunityInboxItem {
  platform?: string
  comment?: string
  reply?: string
  reason?: string
  sentiment?: string
  tags?: string[]
  needs_human_check?: boolean
  posted?: boolean
  bucket?: InboxBucket
  on_file?: boolean
}

export interface CommunityInboxPackage {
  safe: CommunityInboxItem[]
  escalate: CommunityInboxItem[]
  ignore: CommunityInboxItem[]
  not_connected: string[]
}

function asInbox(raw: ActionTaken['community_inbox'] | TaskOutput['community_inbox']): CommunityInboxPackage | null {
  if (!raw || typeof raw !== 'object') return null
  if (!('safe' in raw) && !('escalate' in raw) && !('ignore' in raw)) return null
  return {
    safe: Array.isArray(raw.safe) ? raw.safe : [],
    escalate: Array.isArray(raw.escalate) ? raw.escalate : [],
    ignore: Array.isArray(raw.ignore) ? raw.ignore : [],
    not_connected: Array.isArray(raw.not_connected) ? raw.not_connected.map(String) : [],
  }
}

export function buildCommunityInbox(actions?: ActionTaken[]): CommunityInboxPackage | null {
  for (const a of actions ?? []) {
    const pack = asInbox(a.community_inbox)
    if (pack) return pack
  }
  return null
}

export function buildCommunityInboxFromTask(
  output: TaskOutput | null | undefined,
): CommunityInboxPackage | null {
  return asInbox(output?.community_inbox)
}

function platformLabel(raw?: string) {
  const p = (raw || '').toLowerCase()
  if (p.includes('linkedin')) return 'LinkedIn'
  if (p.includes('instagram')) return 'Instagram'
  if (p.includes('facebook')) return 'Facebook'
  if (p.includes('twitter') || p === 'x') return 'X'
  return raw || 'Social'
}

function ItemCard({ item, tone }: { item: CommunityInboxItem; tone: InboxBucket }) {
  const border =
    tone === 'safe' ? 'border-emerald-100 bg-emerald-50/40'
      : tone === 'escalate' ? 'border-amber-100 bg-amber-50/50'
        : 'border-gray-100 bg-gray-50'
  return (
    <article className={`rounded-xl border px-3 py-2.5 ${border}`}>
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-gray-500">
          {platformLabel(item.platform)}
        </span>
        {item.on_file && (
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-gray-500">
            On file
          </span>
        )}
        {item.posted ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
            Posted
          </span>
        ) : tone === 'safe' && item.reply ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
            Draft — not posted
          </span>
        ) : null}
      </div>
      {item.comment ? (
        <p className="text-[13px] leading-snug text-[#0D0D0D]">“{item.comment}”</p>
      ) : (
        <p className="text-[13px] italic text-gray-400">No comment text on file</p>
      )}
      {item.reply ? (
        <p className="mt-1.5 text-[13px] leading-snug text-[#3F3F46]">
          <span className="font-medium text-gray-500">Draft: </span>
          {item.reply}
        </p>
      ) : null}
      {(item.reason || item.needs_human_check) && (
        <p className="mt-1 text-[11px] text-amber-800">
          {item.needs_human_check ? 'Needs a human check' : ''}
          {item.needs_human_check && item.reason ? ' — ' : ''}
          {item.reason}
        </p>
      )}
    </article>
  )
}

function Column({
  title,
  hint,
  icon,
  items,
  tone,
  empty,
}: {
  title: string
  hint: string
  icon: ReactNode
  items: CommunityInboxItem[]
  tone: InboxBucket
  empty: string
}) {
  return (
    <section className="min-w-0 flex-1 space-y-2">
      <div className="flex items-center gap-2">
        {icon}
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            {title} ({items.length})
          </p>
          <p className="text-[11px] text-gray-400">{hint}</p>
        </div>
      </div>
      {items.length ? (
        items.map((item, i) => (
          <ItemCard key={`${tone}-${i}`} item={item} tone={tone} />
        ))
      ) : (
        <p className="rounded-xl border border-dashed border-gray-200 px-3 py-4 text-[12px] text-gray-400">
          {empty}
        </p>
      )}
    </section>
  )
}

export function CommunityInbox({ pack }: { pack: CommunityInboxPackage }) {
  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-[#E8E8EC] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">
          <Inbox size={13} /> Community inbox
        </p>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
          Nothing posted from chat
        </span>
      </div>
      {pack.not_connected.length > 0 && (
        <p className="rounded-lg bg-gray-50 px-3 py-2 text-[12px] text-gray-600">
          Not connected: {pack.not_connected.join(', ')}. Nothing new can arrive
          from those until you connect. Comments already on file stay in the buckets.
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        <Column
          title="Safe"
          hint="Draft ready — glance before it goes live"
          icon={<ShieldCheck size={14} className="text-emerald-600" />}
          items={pack.safe}
          tone="safe"
          empty="No safe comments this pass"
        />
        <Column
          title="Escalate"
          hint="Needs you — complaint, price, or a fact we don't hold"
          icon={<AlertTriangle size={14} className="text-amber-600" />}
          items={pack.escalate}
          tone="escalate"
          empty="Nothing waiting on you"
        />
        <Column
          title="Ignore"
          hint="Spam or no reply"
          icon={<Ban size={14} className="text-gray-400" />}
          items={pack.ignore}
          tone="ignore"
          empty="Nothing ignored"
        />
      </div>
    </div>
  )
}
