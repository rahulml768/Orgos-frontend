/**
 * The mark for a team member who sits below a lead: the channel's own logo for the people who
 * work a channel (LinkedIn, X, Instagram, Reddit...), a plain role icon for everyone else.
 *
 * Cartoon portraits stop at the leads. Below them the thing that tells a reader what the person
 * does is the channel or the craft, and a row of near-identical faces says nothing about that.
 * Brand marks are drawn here, not imported: the icon set has no brand logos.
 */

import {
  BarChart3, Bot, FileText, KeyRound, Mail, Megaphone, MessageSquareQuote, Palette, PenLine,
  Presentation, Search, Share2, Sparkles, Target, Type, Users, Wrench, type LucideIcon,
} from 'lucide-react'

type Brand = { bg: string; fg: string; glyph: React.ReactNode }

const text = (t: string, size = 56) => (
  <text x="50" y="68" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700"
        fontSize={size} fill="currentColor">{t}</text>
)

/** Channel -> its mark. Keys are the channel name, matched loosely against role or label. */
const BRANDS: Record<string, Brand> = {
  linkedin: { bg: '#0A66C2', fg: '#fff', glyph: text('in', 54) },
  x: {
    bg: '#000', fg: '#fff',
    glyph: <path d="M26 24 L74 76 M74 24 L26 76" stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none" />,
  },
  instagram: {
    bg: 'linear-gradient(135deg,#F9CE34 0%,#EE2A7B 50%,#6228D7 100%)', fg: '#fff',
    glyph: (
      <>
        <rect x="24" y="24" width="52" height="52" rx="15" fill="none" stroke="currentColor" strokeWidth="7" />
        <circle cx="50" cy="50" r="12" fill="none" stroke="currentColor" strokeWidth="7" />
        <circle cx="66" cy="34" r="4" fill="currentColor" />
      </>
    ),
  },
  reddit: { bg: '#FF4500', fg: '#fff', glyph: text('r/', 44) },
  facebook: { bg: '#1877F2', fg: '#fff', glyph: text('f', 66) },
  tiktok: { bg: '#010101', fg: '#fff', glyph: text('♪', 58) },
}

const ROLE_ICONS: Record<string, LucideIcon> = {
  technical: Wrench, keyword: KeyRound, geo: Sparkles, seo: Search,
  longform: PenLine, copywriter: Type, writer: FileText, designer: Palette, voice: MessageSquareQuote,
  presentation: Presentation, deck: Presentation, ads: Megaphone, meta: Megaphone, google: Megaphone,
  demand: Target, email: Mail, analyst: BarChart3, social: Share2, team: Users,
}

/** Which brand, if any, this person works - read from their role slug or their title. */
function brandOf(key: string): Brand | null {
  const k = key.toLowerCase()
  if (k.includes('linkedin')) return BRANDS.linkedin
  if (k.includes('twitter') || /(^|[^a-z])x([^a-z]|$)/.test(k)) return BRANDS.x
  if (k.includes('instagram')) return BRANDS.instagram
  if (k.includes('reddit')) return BRANDS.reddit
  if (k.includes('facebook') || k.includes('tiktok')) return BRANDS.facebook
  return null
}

function roleIconOf(key: string): LucideIcon {
  const k = key.toLowerCase()
  for (const word of Object.keys(ROLE_ICONS)) if (k.includes(word)) return ROLE_ICONS[word]
  return Bot
}

export function RoleIcon({ role, size = 30 }: { role: string; size?: number }) {
  const radius = Math.round(size / 3)
  const brand = brandOf(role)
  if (brand) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden"
        style={{ width: size, height: size, borderRadius: radius, background: brand.bg, color: brand.fg }}
        role="img" aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" width={size * 0.78} height={size * 0.78}>{brand.glyph}</svg>
      </span>
    )
  }
  const Icon = roleIconOf(role)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center bg-[#EDE9FE] text-[#6D28D9]"
      style={{ width: size, height: size, borderRadius: radius }}
      role="img" aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.55)} strokeWidth={2} />
    </span>
  )
}
