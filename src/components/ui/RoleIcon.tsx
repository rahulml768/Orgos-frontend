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
  meta: {
    bg: 'linear-gradient(135deg,#0064E0 0%,#0082FB 100%)', fg: '#fff',
    glyph: (
      <path d="M18 50 C18 30 38 30 50 50 C62 70 82 70 82 50 C82 30 62 30 50 50 C38 70 18 70 18 50 Z"
            fill="none" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    ),
  },
  google: {
    bg: '#fff', fg: '#4285F4',
    glyph: (
      <>
        <path d="M69.8 30.2 A28 28 0 0 0 25.8 36" fill="none" stroke="#EA4335" strokeWidth="11" />
        <path d="M25.8 36 A28 28 0 0 0 25.8 64" fill="none" stroke="#FBBC05" strokeWidth="11" />
        <path d="M25.8 64 A28 28 0 0 0 69.8 69.8" fill="none" stroke="#34A853" strokeWidth="11" />
        <path d="M69.8 69.8 A28 28 0 0 0 78 50 H52" fill="none" stroke="#4285F4" strokeWidth="11" />
      </>
    ),
  },
}

/** A role with no brand of its own: a glyph on a gradient tile of its own colour, so each
 *  reads as its own app the way Instagram and LinkedIn do - not a row of identical marks. */
const ROLE_ICONS: Record<string, { Icon: LucideIcon; bg: string }> = {
  technical: { Icon: Wrench, bg: 'linear-gradient(135deg,#475569,#1E293B)' },
  keyword: { Icon: KeyRound, bg: 'linear-gradient(135deg,#F59E0B,#D97706)' },
  geo: { Icon: Sparkles, bg: 'linear-gradient(135deg,#A855F7,#6366F1)' },
  seo: { Icon: Search, bg: 'linear-gradient(135deg,#10B981,#059669)' },
  longform: { Icon: PenLine, bg: 'linear-gradient(135deg,#F97316,#EA580C)' },
  copywriter: { Icon: Type, bg: 'linear-gradient(135deg,#EF4444,#DC2626)' },
  writer: { Icon: FileText, bg: 'linear-gradient(135deg,#3B82F6,#2563EB)' },
  designer: { Icon: Palette, bg: 'linear-gradient(135deg,#EC4899,#DB2777)' },
  voice: { Icon: MessageSquareQuote, bg: 'linear-gradient(135deg,#14B8A6,#0D9488)' },
  presentation: { Icon: Presentation, bg: 'linear-gradient(135deg,#F59E0B,#EA580C)' },
  deck: { Icon: Presentation, bg: 'linear-gradient(135deg,#F59E0B,#EA580C)' },
  ads: { Icon: Megaphone, bg: 'linear-gradient(135deg,#8B5CF6,#7C3AED)' },
  demand: { Icon: Target, bg: 'linear-gradient(135deg,#E11D48,#BE123C)' },
  email: { Icon: Mail, bg: 'linear-gradient(135deg,#0EA5E9,#0284C7)' },
  analyst: { Icon: BarChart3, bg: 'linear-gradient(135deg,#22C55E,#16A34A)' },
  social: { Icon: Share2, bg: 'linear-gradient(135deg,#6366F1,#4F46E5)' },
  team: { Icon: Users, bg: 'linear-gradient(135deg,#7C3AED,#6D28D9)' },
}

/** Which brand, if any, this person works - read from their role slug or their title. */
function brandOf(key: string): Brand | null {
  const k = key.toLowerCase()
  if (k.includes('linkedin')) return BRANDS.linkedin
  if (k.includes('twitter') || /(^|[^a-z])x([^a-z]|$)/.test(k)) return BRANDS.x
  if (k.includes('instagram')) return BRANDS.instagram
  if (k.includes('reddit')) return BRANDS.reddit
  if (k.includes('facebook') || k.includes('tiktok')) return BRANDS.facebook
  if (k.includes('meta')) return BRANDS.meta
  if (k.includes('google')) return BRANDS.google
  return null
}

function roleIconOf(key: string): { Icon: LucideIcon; bg: string } {
  const k = key.toLowerCase()
  for (const word of Object.keys(ROLE_ICONS)) if (k.includes(word)) return ROLE_ICONS[word]
  return { Icon: Bot, bg: 'linear-gradient(135deg,#7C3AED,#6D28D9)' }
}

export function RoleIcon({ role, size = 30 }: { role: string; size?: number }) {
  const radius = Math.round(size / 3)
  const brand = brandOf(role)
  if (brand) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden"
        style={{ width: size, height: size, borderRadius: radius, background: brand.bg, color: brand.fg,
                 boxShadow: brand.bg === '#fff' ? 'inset 0 0 0 1px #E5E7EB' : undefined }}
        role="img" aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" width={size * 0.78} height={size * 0.78}>{brand.glyph}</svg>
      </span>
    )
  }
  const { Icon, bg } = roleIconOf(role)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center text-white"
      style={{ width: size, height: size, borderRadius: radius, background: bg }}
      role="img" aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.55)} strokeWidth={2.2} />
    </span>
  )
}
