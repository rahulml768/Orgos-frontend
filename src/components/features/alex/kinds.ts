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
  /** Soft card wash — enough color to tell kinds apart, never loud. */
  wash: string
  accent: string
}

const STYLES: Record<string, KindStyle> = {
  daily: {
    label: 'Morning briefing',
    blurb: 'Status snapshot — calendar, overdue work, approvals, goals',
    pill: 'bg-[#e8f0ea] text-[#3d5c45]',
    dot: 'bg-[#6b8f74]',
    wash: 'bg-[#f3f7f4]',
    accent: 'bg-[#8eae96]',
  },
  proactive: {
    label: "Alex's update",
    blurb: 'What Alex handled this morning, and what still needs you',
    pill: 'bg-[#eee8fa] text-[#5b3d9e]',
    dot: 'bg-[#8B5CF6]',
    wash: 'bg-[#f6f3fc]',
    accent: 'bg-[#b9a3e8]',
  },
  meeting_prep: {
    label: 'Meeting prep',
    blurb: 'Written before a meeting, so you walk in ready',
    pill: 'bg-[#e8eefc] text-[#3d4f8f]',
    dot: 'bg-[#6b82d4]',
    wash: 'bg-[#f3f6fd]',
    accent: 'bg-[#9aaddc]',
  },
  meeting_followup: {
    label: 'After meeting',
    blurb: 'Alex asking what came out of it',
    pill: 'bg-[#e5f4ee] text-[#2f6b54]',
    dot: 'bg-[#3d9b78]',
    wash: 'bg-[#f1f9f5]',
    accent: 'bg-[#7dbea3]',
  },
  mailbox_first_read: {
    label: 'First read',
    blurb: 'What Alex found the first time she read your mailbox',
    pill: 'bg-[#e8f1fb] text-[#2f5f8f]',
    dot: 'bg-[#5b8ec9]',
    wash: 'bg-[#f3f7fc]',
    accent: 'bg-[#8eb4d8]',
  },
  campaign_alert: {
    label: 'Campaign alert',
    blurb: 'Something is spending and Alex stopped it',
    pill: 'bg-[#f8eee2] text-[#8a5a28]',
    dot: 'bg-[#d4a05a]',
    wash: 'bg-[#fbf6ee]',
    accent: 'bg-[#e0b87a]',
  },
}

const FALLBACK: KindStyle = {
  label: 'Update',
  blurb: 'Something Alex raised on his own',
  pill: 'bg-[#efe8dc] text-[#6b5d4d]',
  dot: 'bg-[#c4b8a8]',
  wash: 'bg-[#faf6f0]',
  accent: 'bg-[#d4c8b8]',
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
