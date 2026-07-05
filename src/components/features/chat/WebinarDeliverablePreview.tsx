'use client'

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import {
  Calendar, Clock, ExternalLink, Mail, Presentation, ChevronDown,
  FileText, Megaphone, Mic, Palette, Share2, Layers, ChevronLeft, ChevronRight,
  Loader2, X,
} from 'lucide-react'
import type { ActionTaken, DeliverableFile, GeneratedAsset, ConnectSuggestion } from '@/lib/api/chat.api'
import type { TaskOutput } from '@/types'
import { MarkdownText } from '@/components/ui/MarkdownText'
import { stripDsmlMarkup, isDsmlNoise } from '@/lib/stripDsml'
import { ConnectToolCard } from '@/components/features/chat/ConnectToolCard'
import { collectConnectFromAction } from '@/lib/chat/connectSuggestions'
import { useAuthToken } from '@/hooks/useAuthToken'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

export interface WebinarPresentation {
  title: string
  link: string
  resourceId?: string
}

export type CampaignSectionKind =
  | 'presentation'
  | 'email'
  | 'landing'
  | 'script'
  | 'social'
  | 'brand'
  | 'plan'
  | 'other'

export interface CampaignSection {
  id: string
  kind: CampaignSectionKind
  title: string
  agentName?: string
  role?: string
  content: string
  link?: string
  internal?: boolean
  defaultOpen?: boolean
}

export interface WebinarPreviewPackage {
  eventType: string
  eventLabel: string
  title: string
  subtitle?: string
  dateLine?: string
  duration?: string
  presentations: WebinarPresentation[]
  slideAssets: GeneratedAsset[]
  connectSuggestions: ConnectSuggestion[]
  sections: CampaignSection[]
  planMarkdown: string
}

// ─── Detection ───────────────────────────────────────────────────────────────

const CAMPAIGN_KEYWORDS =
  /\b(webinar|virtual\s+event|live\s+session|workshop|masterclass|product\s+launch\s+event|launch\s+webinar|online\s+event|town\s*hall|demo\s+day)\b/i

const ROLE_HINTS: Record<CampaignSectionKind, RegExp> = {
  presentation: /presentation|slide|deck|ppt|google_slides/i,
  email: /email|mail|newsletter|drip/i,
  landing: /content_writer|copywriter|copy_writer/i,
  script: /content_writer|script|writer/i,
  social: /social|linkedin|instagram|twitter|promo/i,
  brand: /brand|voice|messaging/i,
  plan: /director|lead|coordinator|manager/i,
  other: /.*/,
}

const CONTENT_HINTS: Record<CampaignSectionKind, RegExp> = {
  presentation: /google\s+slides|slide\s+deck|presentation\s*id|open\s+in\s+google/i,
  email: /subject\s*line|email\s*(?:#?\d|one|two|three)|invite\s+sequence|reminder\s+email|preheader/i,
  landing: /registration\s+page|landing\s+page|sign\s*up|hero\s+headline|value\s+prop|register\s+now/i,
  script: /section\s+\d|timed\s+outline|0:\d{2}|agenda|speaker\s+notes|q\s*&\s*a\s+buffer/i,
  social: /linkedin\s+post|promo\s+post|#\w+|social\s+media|post\s+\d/i,
  brand: /brand\s+voice|messaging\s+pillar|no-?fly\s+list|tone\s+guide|guardrails/i,
  plan: /execution\s+plan|complete\s+plan|deliverables|platform\s+recommendation|target\s+registration/i,
  other: /.*/,
}

const SECTION_META: Record<CampaignSectionKind, { label: string; icon: ReactNode; order: number; internal?: boolean }> = {
  presentation: { label: 'Presentation', icon: <Presentation size={14} />, order: 0 },
  script: { label: 'Script & outline', icon: <Mic size={14} />, order: 1 },
  landing: { label: 'Registration page', icon: <ExternalLink size={14} />, order: 2 },
  email: { label: 'Email sequence', icon: <Mail size={14} />, order: 3 },
  social: { label: 'Social promo', icon: <Share2 size={14} />, order: 4 },
  plan: { label: 'Launch plan', icon: <Layers size={14} />, order: 5 },
  brand: { label: 'Brand voice notes', icon: <Palette size={14} />, order: 6, internal: true },
  other: { label: 'Team output', icon: <FileText size={14} />, order: 7 },
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  webinar: 'Webinar launch package',
  workshop: 'Workshop launch package',
  masterclass: 'Masterclass launch package',
  'virtual event': 'Virtual event package',
  'live session': 'Live session package',
  'product launch event': 'Launch event package',
  'online event': 'Event launch package',
  default: 'Campaign launch package',
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function stripDeliverableHeader(text: string): string {
  return stripDsmlMarkup(text)
    .replace(/^Deliverable:\s*[^\n]+\n?/i, '')
    .replace(/^---\s*\n?/m, '')
    .trim()
}

function collectSlideAssets(actions: ActionTaken[]): GeneratedAsset[] {
  const seen = new Set<string>()
  const out: GeneratedAsset[] = []

  const add = (asset: GeneratedAsset) => {
    if (!asset.asset_id || seen.has(asset.asset_id)) return
    const p = (asset.platform || '').toLowerCase()
    if (!/^slide[_-]?\d|slide|presentation|deck/.test(p)) return
    seen.add(asset.asset_id)
    out.push(asset)
  }

  const walk = (delegations: ActionTaken['delegations']) => {
    for (const d of delegations ?? []) {
      for (const a of (d as { assets?: GeneratedAsset[] }).assets ?? []) add(a)
      walk((d as { delegations?: ActionTaken['delegations'] }).delegations)
    }
  }

  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    for (const asset of a.assets ?? []) add(asset)
    walk(a.delegations)
  }

  return out.sort((a, b) => {
    const num = (p: string) => {
      const m = p.match(/slide[_-]?(\d+)/i)
      return m ? parseInt(m[1], 10) : 999
    }
    return num(a.platform || '') - num(b.platform || '')
  })
}

function harvestConnectSuggestions(actions: ActionTaken[]): ConnectSuggestion[] {
  const out: ConnectSuggestion[] = []
  for (const a of actions ?? []) {
    collectConnectFromAction(out, a as unknown as Record<string, unknown>)
    for (const p of (a as { connect_providers?: string[] }).connect_providers ?? []) {
      if (!p || out.some(s => s.provider === p)) continue
      out.push({
        type: 'connect_tool_suggestion',
        provider: p,
        reason: p === 'google_slides'
          ? "Connect Google Slides — we'll build your deck and save the link to Documents."
          : `Connect ${p.replace(/_/g, ' ')} for this event.`,
      })
    }
  }
  return out
}

function extractSlideLinks(text: string): { title: string; link: string }[] {
  const out: { title: string; link: string }[] = []
  const seen = new Set<string>()
  const mdLink = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g
  let m: RegExpExecArray | null
  while ((m = mdLink.exec(text)) !== null) {
    const link = m[2]
    if (!link.includes('docs.google.com/presentation') && !link.includes('slides.google')) continue
    if (seen.has(link)) continue
    seen.add(link)
    out.push({ title: m[1]?.trim() || 'Presentation', link })
  }
  const bare = /https?:\/\/docs\.google\.com\/presentation\/d\/[a-zA-Z0-9_-]+[^\s)"]*/g
  for (const link of text.match(bare) ?? []) {
    if (seen.has(link)) continue
    seen.add(link)
    out.push({ title: 'Presentation', link })
  }
  return out
}

function collectPresentations(actions: ActionTaken[]): WebinarPresentation[] {
  const seen = new Set<string>()
  const out: WebinarPresentation[] = []
  const add = (title: string, link: string) => {
    if (!link.startsWith('http') || seen.has(link)) return
    const isSlides =
      link.includes('docs.google.com/presentation') ||
      link.includes('slides.google')
    if (!isSlides) return
    seen.add(link)
    out.push({ title: title || 'Presentation', link })
  }
  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    for (const f of a.files ?? []) {
      const link = f.url || ''
      const isFileSlides =
        f.format === 'slides' ||
        (f as { report_type?: string }).report_type === 'presentation' ||
        link.includes('docs.google.com/presentation')
      if (isFileSlides) {
        add(f.name || (f as { title?: string }).title || 'Presentation', link)
      }
    }
    for (const d of a.delegations ?? []) {
      for (const slide of extractSlideLinks(d.output ?? '')) add(slide.title, slide.link)
    }
    for (const slide of extractSlideLinks(a.deliverable ?? '')) add(slide.title, slide.link)
  }
  return out
}

function classifySection(
  content: string,
  role = '',
  name = '',
  subtask = '',
): CampaignSectionKind {
  const blob = `${content}\n${role}\n${name}\n${subtask}`.toLowerCase()
  const scores: Partial<Record<CampaignSectionKind, number>> = {}
  const kinds: CampaignSectionKind[] = [
    'presentation', 'email', 'landing', 'script', 'social', 'brand', 'plan',
  ]
  for (const kind of kinds) {
    let score = 0
    if (ROLE_HINTS[kind].test(role) || ROLE_HINTS[kind].test(name)) score += 2
    if (CONTENT_HINTS[kind].test(blob)) score += 3
    if (kind === 'presentation' && extractSlideLinks(content).length) score += 5
    if (score) scores[kind] = score
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]
  return (best?.[0] as CampaignSectionKind) ?? 'other'
}

function sectionTitle(
  kind: CampaignSectionKind,
  agentName?: string,
  role?: string,
  content?: string,
): string {
  const meta = SECTION_META[kind]
  const heading = content?.match(/^#{1,3}\s+(.+)$/m)?.[1]?.trim()
  if (heading && heading.length < 80) return heading
  if (agentName) return `${meta.label} — ${agentName}`
  if (role) return `${meta.label} — ${role.replace(/_/g, ' ')}`
  return meta.label
}

function detectEventType(blob: string): { type: string; label: string } {
  const lower = blob.toLowerCase()
  for (const key of Object.keys(EVENT_TYPE_LABELS)) {
    if (key === 'default') continue
    if (lower.includes(key)) {
      return { type: key, label: EVENT_TYPE_LABELS[key] }
    }
  }
  if (/\bworkshop\b/i.test(blob)) return { type: 'workshop', label: EVENT_TYPE_LABELS.workshop }
  if (/\bwebinar\b/i.test(blob)) return { type: 'webinar', label: EVENT_TYPE_LABELS.webinar }
  if (/\bmasterclass\b/i.test(blob)) return { type: 'masterclass', label: EVENT_TYPE_LABELS.masterclass }
  return { type: 'campaign', label: EVENT_TYPE_LABELS.default }
}

function extractMeta(text: string, taskBlob: string): {
  title: string
  subtitle?: string
  dateLine?: string
  duration?: string
} {
  const clean = stripDeliverableHeader(text)
  const title =
    clean.match(/^#\s+(.+)$/m)?.[1]?.trim() ||
    clean.match(/\*\*Title:\*\*\s*(.+)/i)?.[1]?.trim() ||
    clean.match(/Title:\s*(.+)/i)?.[1]?.trim() ||
    clean.match(/^([A-Z][^\n|]{8,100})\n[-=]{3,}/m)?.[1]?.trim() ||
    taskBlob.match(/(?:webinar|workshop|event)[:\s—-]+([^\n.]{8,90})/i)?.[1]?.trim() ||
    'Launch event'

  const subtitle =
    clean.match(/\*\*Subtitle:\*\*\s*(.+)/i)?.[1]?.trim() ||
    clean.match(/subtitle[:\s]+(.+)/i)?.[1]?.trim() ||
    clean.match(/^#{1,2}\s+.+\n+([^#\n|][^\n]{12,120})/m)?.[1]?.trim()

  const dateLine =
    clean.match(/\*\*Date:\*\*\s*([^\n|]+)/i)?.[1]?.trim() ||
    clean.match(/Date:\s*([^\n|]+)/i)?.[1]?.trim() ||
    clean.match(
      /((?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)[^\n|]{0,100}\d{4}[^\n|]*/i,
    )?.[0]?.trim()

  const duration =
    clean.match(/\*\*Duration:\*\*\s*([^\n|]+)/i)?.[1]?.trim() ||
    clean.match(/Duration:\s*([^\n|]+)/i)?.[1]?.trim() ||
    clean.match(/\b\d+\s*(?:min(?:ute)?s?|hrs?|hours?)\b[^|\n]*/i)?.[0]?.trim()

  return { title, subtitle, dateLine, duration }
}

function walkDelegations(
  delegations: ActionTaken['delegations'],
  sections: CampaignSection[],
  seen: Set<string>,
  depth = 0,
) {
  for (const d of delegations ?? []) {
    const body = stripDeliverableHeader(d.output ?? '')
    if (body.length < 80 || isDsmlNoise(d.output ?? '')) {
      walkDelegations((d as { delegations?: ActionTaken['delegations'] }).delegations, sections, seen, depth + 1)
      continue
    }
    const role = d.to ?? ''
    const name = d.name ?? ''
    const kind = classifySection(body, role, name, d.subtask ?? '')
    const slides = extractSlideLinks(body)
    const key = `${kind}:${name}:${body.slice(0, 100)}`
    if (!seen.has(key)) {
      seen.add(key)
      const meta = SECTION_META[kind]
      sections.push({
        id: `${kind}-${name || role}-${sections.length}`,
        kind,
        title: sectionTitle(kind, name, role, body),
        agentName: name,
        role,
        content: body,
        link: slides[0]?.link,
        internal: meta.internal,
        defaultOpen: kind === 'script' || kind === 'landing',
      })
    }
    walkDelegations((d as { delegations?: ActionTaken['delegations'] }).delegations, sections, seen, depth + 1)
  }
}

function isCampaignAction(a: ActionTaken): boolean {
  // This premium slide/event preview is built from a single department's
  // delegations + slide assets. Cross-department coordinate results and plain
  // multi-part plans render through the normal deliverable path — never here.
  if (a.type !== 'department_delegated') return false

  // A REAL slide/presentation artifact is the only unambiguous "this is a deck"
  // signal — trust the artifact, not keywords.
  if (collectSlideAssets([a]).length > 0) return true
  if (collectPresentations([a]).length > 0) return true
  if ((a.files ?? []).some(f =>
    f.format === 'slides' || f.url?.includes('docs.google.com/presentation'),
  )) return true

  // Otherwise fire only when the TASK the user actually asked for is an event or
  // an explicit slide-deck request — NOT a stray "presentation"/"deck" word buried
  // in a long text plan, and NOT just "3+ delegations" (that flagged ordinary
  // multi-specialist plans as webinar packages and invented a fake slide deck).
  const task = (a.task ?? '').toLowerCase()
  if (CAMPAIGN_KEYWORDS.test(task)) return true
  if (/\b(slide\s*deck|google\s*slides|powerpoint|pitch\s*deck|present(?:ation)?\s+(?:deck|slides)|make\s+(?:me\s+)?slides)\b/i.test(task)) return true

  return false
}

function dedupeSections(sections: CampaignSection[]): CampaignSection[] {
  const byKind = new Map<string, CampaignSection>()
  for (const s of sections) {
    const existing = byKind.get(s.kind)
    if (!existing || s.content.length > existing.content.length) {
      byKind.set(s.kind, s)
    }
  }
  return [...byKind.values()].sort(
    (a, b) => (SECTION_META[a.kind]?.order ?? 9) - (SECTION_META[b.kind]?.order ?? 9),
  )
}

// ─── Builder ─────────────────────────────────────────────────────────────────

export function buildWebinarPreview(actions?: ActionTaken[]): WebinarPreviewPackage | null {
  if (!actions?.length) return null
  const campaignActions = actions.filter(isCampaignAction)
  if (!campaignActions.length) return null

  const taskBlob = campaignActions.map(a => a.task ?? '').join('\n')
  const deliverable = stripDeliverableHeader(
    campaignActions.map(a => a.deliverable ?? '').find(d => d.length > 200) ?? '',
  )
  const presentations = collectPresentations(actions)
  const sections: CampaignSection[] = []
  const seen = new Set<string>()

  for (const a of campaignActions) {
    walkDelegations(a.delegations, sections, seen)
  }

  // If combined deliverable is large and not duplicated in sections, add as plan
  if (deliverable.length > 200) {
    const planKind = classifySection(deliverable, '', '', taskBlob)
    const hasPlan = sections.some(s => s.kind === 'plan' || s.content.slice(0, 200) === deliverable.slice(0, 200))
    if (!hasPlan) {
      sections.push({
        id: 'combined-plan',
        kind: planKind === 'other' ? 'plan' : planKind,
        title: sectionTitle('plan', undefined, undefined, deliverable),
        content: deliverable,
        internal: false,
        defaultOpen: sections.length === 0,
      })
    }
  }

  const deduped = dedupeSections(sections)
  const slideAssets = collectSlideAssets(actions)
  const isSlideOnly =
    slideAssets.length > 0 ||
    presentations.length > 0 ||
    /\b(slides?|deck|presentation)\b/i.test(taskBlob)

  if (
    deliverable.length < 120 &&
    !presentations.length &&
    !slideAssets.length &&
    deduped.length < 2 &&
    !isSlideOnly
  ) {
    return null
  }

  const blob = `${taskBlob}\n${deliverable}`
  const event = detectEventType(blob)
  const meta = extractMeta(deliverable || blob, taskBlob)

  return {
    eventType: event.type,
    eventLabel: event.label,
    title: meta.title,
    subtitle: meta.subtitle,
    dateLine: meta.dateLine,
    duration: meta.duration,
    presentations,
    slideAssets,
    connectSuggestions: harvestConnectSuggestions(actions),
    sections: deduped,
    planMarkdown: deliverable,
  }
}

// ─── UI ──────────────────────────────────────────────────────────────────────

function slidesEmbedUrl(url: string): string | null {
  const m = url.match(/presentation\/d\/([a-zA-Z0-9_-]+)/)
  if (!m) return null
  return `https://docs.google.com/presentation/d/${m[1]}/embed?start=false&loop=false&delayms=3000`
}

function PresentationPanel({ deck }: { deck: WebinarPresentation }) {
  const embed = slidesEmbedUrl(deck.link)
  return (
    <div className="overflow-hidden rounded-xl border border-[#E8E8EC] bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-[#E8E8EC] bg-[#1A1F36] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 text-white">
          <Presentation size={18} className="shrink-0 text-[#E8915A]" />
          <span className="truncate text-sm font-medium">{deck.title}</span>
        </div>
        <a
          href={deck.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#E8915A] px-3 py-1.5 text-xs font-medium text-[#1A1F36] transition hover:bg-[#f0a06a]"
        >
          Open in Google Slides
          <ExternalLink size={12} />
        </a>
      </div>
      {embed ? (
        <div className="relative aspect-video w-full bg-[#F4F4F5]">
          <iframe
            src={embed}
            title={deck.title}
            className="absolute inset-0 h-full w-full border-0"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="flex aspect-video items-center justify-center bg-[#F8F9FA] p-6 text-center text-sm text-gray-500">
          <a href={deck.link} target="_blank" rel="noopener noreferrer" className="text-[#E8915A] underline">
            View presentation
          </a>
        </div>
      )}
    </div>
  )
}

function DynamicSection({ section }: { section: CampaignSection }) {
  const meta = SECTION_META[section.kind]
  return (
    <details
      className="group rounded-xl border border-gray-100 bg-white open:shadow-sm"
      open={section.defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-gray-800 marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="text-[#E8915A]">{meta.icon}</span>
        <span className="min-w-0 flex-1 truncate">{section.title}</span>
        {section.internal && (
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-gray-400">
            internal
          </span>
        )}
        {section.agentName && (
          <span className="hidden text-xs font-normal text-gray-400 sm:inline">{section.agentName}</span>
        )}
        <ChevronDown size={14} className="shrink-0 text-gray-400 transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-gray-100 px-4 py-3 text-[14px] leading-relaxed">
        {section.link && section.kind !== 'presentation' && (
          <a
            href={section.link}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-3 inline-flex items-center gap-1 text-sm text-[#E8915A] hover:underline"
          >
            Open slides <ExternalLink size={12} />
          </a>
        )}
        <MarkdownText content={section.content.slice(0, 12000)} />
      </div>
    </details>
  )
}

function useAssetImage(asset: GeneratedAsset) {
  const { getToken } = useAuthToken()
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    void (async () => {
      const token = await getToken()
      if (!token || !asset.asset_id) return
      const path = asset.url?.startsWith('http')
        ? asset.url
        : `${API_BASE}/assets/${asset.asset_id}/file`
      try {
        const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error('failed')
        const blob = await res.blob()
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [asset.asset_id, asset.url, getToken])

  return { src, failed }
}

function SlidePreviewImage({ asset, className }: { asset: GeneratedAsset; className?: string }) {
  const { src, failed } = useAssetImage(asset)
  if (failed) {
    return <div className={`flex items-center justify-center bg-gray-100 text-sm text-gray-400 ${className ?? ''}`}>Unavailable</div>
  }
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-[#1A1F36] ${className ?? ''}`}>
        <Loader2 size={24} className="animate-spin text-[#E8915A]" />
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={className ?? 'h-full w-full object-contain bg-[#1A1F36]'} />
  )
}

function SlideDeckCarousel({ assets }: { assets: GeneratedAsset[] }) {
  const [idx, setIdx] = useState(0)
  const [modal, setModal] = useState(false)
  const current = assets[idx] ?? assets[0]
  const label = (current?.platform || `Slide ${idx + 1}`).replace(/_/g, ' ')

  useEffect(() => {
    if (!modal) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal(false)
      if (e.key === 'ArrowLeft') setIdx(i => Math.max(0, i - 1))
      if (e.key === 'ArrowRight') setIdx(i => Math.min(assets.length - 1, i + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal, assets.length])

  return (
    <div className="overflow-hidden rounded-xl border border-[#E8E8EC] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#E8E8EC] bg-[#1A1F36] px-4 py-2.5 text-white">
        <p className="text-sm font-medium">Slide deck preview</p>
        <p className="text-xs text-white/70">
          {idx + 1} / {assets.length} · {label}
        </p>
      </div>
      <button type="button" onClick={() => setModal(true)} className="block w-full">
        <SlidePreviewImage asset={current} className="aspect-video w-full object-contain bg-[#1A1F36]" />
      </button>
      {assets.length > 1 && (
        <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx(i => Math.max(0, i - 1))}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex gap-1">
            {assets.map((a, i) => (
              <button
                key={a.asset_id}
                type="button"
                onClick={() => setIdx(i)}
                className={`h-1.5 w-1.5 rounded-full transition ${i === idx ? 'bg-[#E8915A] w-4' : 'bg-gray-300'}`}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={idx >= assets.length - 1}
            onClick={() => setIdx(i => Math.min(assets.length - 1, i + 1))}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
      {modal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setModal(false)}
        >
          <button type="button" className="absolute right-4 top-4 text-white" onClick={() => setModal(false)}>
            <X size={24} />
          </button>
          <div className="max-h-[90vh] max-w-5xl" onClick={e => e.stopPropagation()}>
            <SlidePreviewImage asset={current} className="max-h-[85vh] w-full object-contain" />
          </div>
        </div>
      )}
    </div>
  )
}

export function WebinarDeliverablePreview({
  pack,
  googleSlidesConnected = false,
  onConnected,
}: {
  pack: WebinarPreviewPackage
  googleSlidesConnected?: boolean
  onConnected?: (provider: string) => void
}) {
  const [planOpen, setPlanOpen] = useState(false)
  const visibleSections = pack.sections.filter(s => s.kind !== 'plan' && s.kind !== 'presentation')
  const planSection = pack.sections.find(s => s.kind === 'plan')
  const showCollapsiblePlan =
    pack.planMarkdown.length > 200 &&
    (!planSection || planSection.content.length < pack.planMarkdown.length * 0.9)

  const slidesSuggestion =
    pack.connectSuggestions.find(s => s.provider === 'google_slides') ??
    (!googleSlidesConnected && pack.presentations.length === 0
      ? {
          type: 'connect_tool_suggestion' as const,
          provider: 'google_slides',
          reason: "Connect Google Slides — we'll build your deck and save the link to Documents.",
        }
      : null)

  const showSlidesConnect = slidesSuggestion && !googleSlidesConnected && pack.presentations.length === 0

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[#E8E8EC] bg-gradient-to-br from-[#1A1F36] to-[#252b45] p-5 text-white shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-[#E8915A]">{pack.eventLabel}</p>
        <h3 className="mt-1 text-xl font-semibold leading-snug">{pack.title}</h3>
        {pack.subtitle && (
          <p className="mt-1 text-sm text-white/80">{pack.subtitle}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-white/70">
          {pack.dateLine && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={14} className="text-[#E8915A]" />
              {pack.dateLine}
            </span>
          )}
          {pack.duration && (
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} className="text-[#E8915A]" />
              {pack.duration}
            </span>
          )}
          {pack.sections.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Megaphone size={14} className="text-[#E8915A]" />
              {pack.sections.length} deliverable{pack.sections.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {pack.slideAssets.length > 0 && (
        <SlideDeckCarousel assets={pack.slideAssets} />
      )}

      {pack.presentations.length > 0 ? (
        <div className="space-y-3">
          {pack.presentations.map(p => (
            <PresentationPanel key={p.link} deck={p} />
          ))}
        </div>
      ) : showSlidesConnect && slidesSuggestion ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-dashed border-[#E8915A]/40 bg-[#FFF8F3] px-4 py-4 text-center text-sm text-gray-600">
            <Presentation size={28} className="mx-auto mb-2 text-[#E8915A]" />
            <p className="font-medium text-gray-800">Google Slides not connected yet</p>
            <p className="mt-1 text-xs text-gray-500">
              Connect below to publish the deck live. Slide images above are ready as a PowerPoint-style preview.
            </p>
          </div>
          <ConnectToolCard suggestion={slidesSuggestion} onConnected={onConnected} />
        </div>
      ) : pack.slideAssets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8915A]/40 bg-[#FFF8F3] px-4 py-6 text-center text-sm text-gray-600">
          <Presentation size={28} className="mx-auto mb-2 text-[#E8915A]" />
          <p className="font-medium text-gray-800">Slide deck pending</p>
          <p className="mt-1 text-xs text-gray-500">
            Morgan will generate visual slides and a Google Slides deck when the team finishes.
          </p>
        </div>
      ) : null}

      {visibleSections.map(s => (
        <DynamicSection key={s.id} section={s} />
      ))}

      {planSection && !showCollapsiblePlan && (
        <DynamicSection section={{ ...planSection, defaultOpen: false }} />
      )}

      {showCollapsiblePlan && (
        <div className="rounded-xl border border-gray-100 bg-gray-50/60">
          <button
            type="button"
            onClick={() => setPlanOpen(v => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-gray-700"
          >
            <span className="flex items-center gap-2">
              <Layers size={14} className="text-[#E8915A]" />
              Full launch plan
            </span>
            <ChevronDown size={16} className={`transition ${planOpen ? 'rotate-180' : ''}`} />
          </button>
          {planOpen && (
            <div className="max-h-[28rem] overflow-y-auto border-t border-gray-100 px-4 py-3 text-[14px]">
              <MarkdownText content={pack.planMarkdown.slice(0, 12000)} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Build webinar preview from Tasks page output blob. */
export function buildWebinarPreviewFromTask(
  output: {
    deliverable?: string
    delegations?: TaskOutput['delegations']
    files?: DeliverableFile[]
    description?: string
  } | null | undefined,
): WebinarPreviewPackage | null {
  if (!output?.deliverable && !output?.files?.length && !output?.delegations?.length) return null
  const taskHint =
    output.description ||
    (CAMPAIGN_KEYWORDS.test(output.deliverable ?? '') ? 'webinar' : 'campaign event')
  const fakeActions: ActionTaken[] = [{
    type: 'department_delegated',
    task: taskHint,
    deliverable: output.deliverable,
    delegations: output.delegations,
    files: output.files,
  }]
  return buildWebinarPreview(fakeActions)
}
