import type { AlexItemKind } from '@/lib/api/alex.api'

/**
 * How each kind of thing Alex writes should read at a glance.
 *
 * These all used to land in one box under one heading, so a 3pm meeting brief replaced the
 * morning briefing and wore its name. The tone is the fix: a check-in is routine (grey), a
 * meeting brief is time-bound (Alex's purple), an alert is money burning (amber). The
 * founder should be able to tell them apart without reading a word.
 */
export type KindStyle = {
  /** Short label for the pill. The server also sends one; this wins when we know the kind. */
  label: string
  /** One line explaining what this kind IS, for the empty/expanded states. */
  blurb: string
  pill: string
  dot: string
}

const STYLES: Record<string, KindStyle> = {
  daily: {
    label: 'Morning briefing',
    blurb: 'Status snapshot — calendar, overdue work, approvals, goals',
    pill: 'bg-[#F3F4F6] text-[#4B5563]',
    dot: 'bg-[#9CA3AF]',
  },
  proactive: {
    label: "Alex's update",
    blurb: 'What Alex handled this morning, and what still needs you',
    pill: 'bg-[#F5F3FF] text-[#6D28D9]',
    dot: 'bg-[#8B5CF6]',
  },
  meeting_prep: {
    label: 'Meeting prep',
    blurb: 'Written before a meeting, so you walk in ready',
    pill: 'bg-[#F5F3FF] text-[#7C3AED]',
    dot: 'bg-[#8B5CF6]',
  },
  meeting_followup: {
    label: 'After meeting',
    blurb: 'Alex asking what came out of it',
    pill: 'bg-[#ECFDF5] text-[#047857]',
    dot: 'bg-[#10B981]',
  },
  mailbox_first_read: {
    label: 'First read',
    blurb: 'What Alex found the first time she read your mailbox',
    pill: 'bg-[#EFF6FF] text-[#1D4ED8]',
    dot: 'bg-[#3B82F6]',
  },
  campaign_alert: {
    label: 'Campaign alert',
    blurb: 'Something is spending and Alex stopped it',
    pill: 'bg-[#FFFBEB] text-[#B45309]',
    dot: 'bg-[#F59E0B]',
  },
}

const FALLBACK: KindStyle = {
  label: 'Update',
  blurb: 'Something Alex raised on his own',
  pill: 'bg-[#F3F4F6] text-[#4B5563]',
  dot: 'bg-[#9CA3AF]',
}

/**
 * A kind we don't know still has to render. The server sends its own `label`, so an
 * unlabelled item is a display bug where a missing one would be a lost message.
 */
export function kindStyle(kind: AlexItemKind, serverLabel?: string): KindStyle {
  const known = STYLES[kind]
  if (known) return known
  return serverLabel ? { ...FALLBACK, label: serverLabel } : FALLBACK
}

/** Where Alex asked something, in words - "on WhatsApp" reads better than a platform id. */
export function askedOnLabel(platforms: string[]): string {
  const names = platforms
    .map(p => (p === 'whatsapp' ? 'WhatsApp' : p.charAt(0).toUpperCase() + p.slice(1)))
    .filter(Boolean)
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** "2h ago" / "yesterday" - a founder reads recency, not timestamps. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
