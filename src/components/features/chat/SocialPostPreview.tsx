'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuthToken } from '@/hooks/useAuthToken'
import type { ActionTaken, GeneratedAsset } from '@/lib/api/chat.api'
import { approvalsApi } from '@/lib/api/approvals.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'
import type { TaskOutput } from '@/types'
import {
  ChevronLeft, ChevronRight, Download, Loader2, CheckCircle2,
  X, ThumbsUp, MessageCircle, Repeat2, Send,
} from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

export interface SocialPreviewPackage {
  platform: 'linkedin' | 'instagram' | 'facebook' | 'twitter' | 'general'
  caption: string
  assets: GeneratedAsset[]
  companyName: string
  variants: Array<{ platform: string; caption: string; asset_id?: string; unsourced?: string[] }>
}

function addAsset(out: GeneratedAsset[], seen: Set<string>, asset: GeneratedAsset | undefined) {
  if (!asset?.asset_id || seen.has(asset.asset_id)) return
  seen.add(asset.asset_id)
  out.push({
    asset_id: asset.asset_id,
    platform: asset.platform,
    prompt: asset.prompt,
    url: asset.url || `/api/v1/assets/${asset.asset_id}/file`,
  })
}

function collectAssets(actions: ActionTaken[]): GeneratedAsset[] {
  const seen = new Set<string>()
  const out: GeneratedAsset[] = []
  for (const a of actions) {
    for (const asset of a.assets ?? []) {
      addAsset(out, seen, asset)
    }
    for (const p of a.social_posts ?? []) {
      if (p.asset_id) {
        addAsset(out, seen, {
          asset_id: p.asset_id,
          platform: p.platform,
          url: `/api/v1/assets/${p.asset_id}/file`,
        })
      }
    }
  }
  return out
}

function stripDeliverableHeader(text: string): string {
  return text
    .replace(/^Deliverable:\s*[^\n]+\n?/i, '')
    .replace(/^---\s*\n?/m, '')
    .trim()
}

function extractCaptionFromText(raw: string): string {
  let text = stripDeliverableHeader(raw)
  const captionBlock = text.match(
    /(?:POST CAPTION|Caption|LinkedIn Post)[^\n]*\n+([\s\S]*?)(?=\n---|\n🛡️|\n🔜|\n🖼️|\n\| Slide|\nHashtags:\s*\n|#{1,2}\s|$)/i,
  )
  if (captionBlock?.[1]) {
    text = captionBlock[1].trim()
  }
  text = text.replace(/^>\s?/gm, '').trim()
  const lines = text.split('\n')
  const captionLines: string[] = []
  for (const line of lines) {
    const t = line.trim()
    if (!t) {
      if (captionLines.length) captionLines.push('')
      continue
    }
    if (/^(🛡️|🔜|🖼️|📦|Design rationale|DO:|DON'T|Status|Slide \d)/i.test(t)) break
    if (t.startsWith('|') && t.includes('---')) break
    captionLines.push(line)
  }
  return captionLines.join('\n').trim()
}

function isSocialManager(role: string): boolean {
  const r = role.toLowerCase()
  if (r.includes('talent') || r.includes('acquisition')) return false
  return r.includes('social_media') || r.includes('social_manager')
}

function isContentWriter(role: string, name: string): boolean {
  const r = role.toLowerCase()
  const n = name.toLowerCase()
  return r.includes('content_writer') || n.includes('blake')
}

/** Did anyone who writes copy work on this turn, however deep in the delegation tree? */
type DelegationNode = { to?: string; name?: string; delegations?: DelegationNode[] }

function copyWriterRan(delegations: DelegationNode[] | undefined): boolean {
  for (const d of delegations ?? []) {
    if (isSocialManager(d.to ?? '') || isContentWriter(d.to ?? '', d.name ?? '')) return true
    if (copyWriterRan(d.delegations)) return true
  }
  return false
}

function findCaption(actions: ActionTaken[]): string {
  let fromWriter = ''
  let fromDeliverable = ''
  for (const a of actions) {
    if (a.type !== 'department_delegated') continue
    // A deliverable is only a caption when somebody who writes copy produced it. With
    // only the designer on the turn, Jordan's question back to the founder ("the
    // graphic tools need a headline - should I use a placeholder?") was laid out as the
    // LinkedIn post itself.
    const hadWriter = copyWriterRan(a.delegations)
    for (const d of a.delegations ?? []) {
      const role = d.to ?? ''
      const name = d.name ?? ''
      const cap = extractCaptionFromText(d.output ?? '')
      if (cap.length <= 40) continue
      // Quinn's adapted caption is what goes out. Blake's draft is the fallback
      // when she never ran — not the other way around.
      if (isSocialManager(role)) return cap
      if (!fromWriter && isContentWriter(role, name)) fromWriter = cap
    }
    if (hadWriter && !fromDeliverable && a.deliverable) {
      const cap = extractCaptionFromText(a.deliverable)
      if (cap.length > 40) fromDeliverable = cap
    }
  }
  return fromWriter || fromDeliverable
}

function detectPlatform(assets: GeneratedAsset[], actions: ActionTaken[]): SocialPreviewPackage['platform'] {
  const platforms = assets.map(a => (a.platform || '').toLowerCase())
  if (platforms.some(p => p.includes('linkedin'))) return 'linkedin'
  if (platforms.some(p => p.includes('instagram'))) return 'instagram'
  if (platforms.some(p => p.includes('facebook'))) return 'facebook'
  if (platforms.some(p => p.includes('twitter'))) return 'twitter'
  for (const a of actions) {
    const blob = `${a.task ?? ''} ${a.deliverable ?? ''}`.toLowerCase()
    if (blob.includes('linkedin')) return 'linkedin'
    if (blob.includes('instagram')) return 'instagram'
  }
  return 'general'
}

function sortCarouselAssets(assets: GeneratedAsset[]): GeneratedAsset[] {
  return [...assets].sort((a, b) => {
    const slideNum = (p: string) => {
      const m = p.match(/slide[_-]?(\d+)/i)
      return m ? parseInt(m[1], 10) : 0
    }
    const na = slideNum(a.platform || '')
    const nb = slideNum(b.platform || '')
    if (na && nb) return na - nb
    return 0
  })
}

function asPlatform(raw: string): SocialPreviewPackage['platform'] {
  const p = (raw || '').toLowerCase()
  if (p.includes('linkedin')) return 'linkedin'
  if (p.includes('instagram')) return 'instagram'
  if (p.includes('facebook')) return 'facebook'
  if (p.includes('twitter') || p === 'x') return 'twitter'
  return 'general'
}

function collectSocialPosts(actions?: ActionTaken[]): Array<{ platform: string; caption: string; asset_id?: string; unsourced?: string[] }> {
  const out: Array<{ platform: string; caption: string; asset_id?: string; unsourced?: string[] }> = []
  const seen = new Set<string>()
  for (const a of actions ?? []) {
    for (const p of a.social_posts ?? []) {
      const caption = (p.copy || p.caption || '').trim()
      if (caption.length < 8) continue
      const platform = p.platform || 'social'
      const key = `${platform}|${caption.slice(0, 80)}`
      if (seen.has(key)) continue
      seen.add(key)
      const unsourced = (p as { unsourced?: unknown }).unsourced
      out.push({ platform, caption, asset_id: p.asset_id,
        unsourced: Array.isArray(unsourced) ? unsourced.map(String).filter(Boolean) : undefined })
    }
  }
  return out
}

export function buildSocialPreview(
  actions?: ActionTaken[],
  companyName = 'Agentra',
): SocialPreviewPackage | null {
  if (!actions?.length) return null
  const assets = sortCarouselAssets(collectAssets(actions))
  const variants = collectSocialPosts(actions)
  const caption = variants[0]?.caption || findCaption(actions)
  if (!assets.length && !caption) return null
  const platform = variants[0]
    ? asPlatform(variants[0].platform)
    : detectPlatform(assets, actions)
  return { platform, caption, assets, companyName, variants }
}

function harvestAssetsFromDelegations(
  delegations: TaskOutput['delegations'],
): GeneratedAsset[] {
  const seen = new Set<string>()
  const out: GeneratedAsset[] = []
  const walk = (items: TaskOutput['delegations']) => {
    for (const d of items ?? []) {
      for (const a of d.assets ?? []) {
        addAsset(out, seen, a)
      }
      for (const p of d.social_posts ?? []) {
        if (p.asset_id) {
          addAsset(out, seen, {
            asset_id: p.asset_id,
            platform: p.platform,
            url: `/api/v1/assets/${p.asset_id}/file`,
          })
        }
      }
      walk(d.delegations)
    }
  }
  walk(delegations)
  return out
}

interface TaskOutputLike {
  deliverable?: string
  delegations?: TaskOutput['delegations']
  assets?: GeneratedAsset[]
  social_posts?: Array<{ platform?: string; copy?: string; caption?: string; asset_id?: string; unsourced?: string[] }>
}

/** Build the same LinkedIn-style preview from a Tasks page `output` blob. */
export function buildSocialPreviewFromTask(
  output: TaskOutputLike | null | undefined,
  companyName = 'Agentra',
): SocialPreviewPackage | null {
  if (!output) return null
  const fromDelegations = harvestAssetsFromDelegations(output.delegations)
  const fakeActions: ActionTaken[] = [{
    type: 'department_delegated',
    deliverable: output.deliverable,
    delegations: output.delegations,
    assets: [...(output.assets ?? []), ...fromDelegations],
    social_posts: output.social_posts,
  }]
  const assets = sortCarouselAssets(collectAssets(fakeActions))
  const variants = collectSocialPosts(fakeActions)
  const caption = variants[0]?.caption || findCaption(fakeActions)
  if (!assets.length && !caption) return null
  const platform = variants[0]
    ? asPlatform(variants[0].platform)
    : detectPlatform(assets, fakeActions)
  return { platform, caption, assets, companyName, variants }
}

function useAssetImage(asset: GeneratedAsset | undefined) {
  const { getToken } = useAuthToken()
  const [src, setSrc] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    void (async () => {
      const token = await getToken()
      if (!token || !asset?.asset_id) return
      const path = asset.url?.startsWith('http')
        ? asset.url
        : `${API_BASE}/assets/${asset.asset_id}/file`
      try {
        const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error('failed')
        const imageBlob = await res.blob()
        if (cancelled) return
        objectUrl = URL.createObjectURL(imageBlob)
        setBlob(imageBlob)
        setSrc(objectUrl)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [asset?.asset_id, asset?.url, getToken])

  return { src, blob, failed }
}

function platformLabel(p: SocialPreviewPackage['platform']) {
  const map = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', twitter: 'X', general: 'Social' }
  return map[p]
}

function PreviewImage({
  asset,
  className,
  onClick,
}: {
  asset: GeneratedAsset
  className?: string
  onClick?: () => void
}) {
  const { src, failed } = useAssetImage(asset)
  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 text-sm text-gray-400 ${className ?? ''}`}>
        Image unavailable
      </div>
    )
  }
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-gray-50 ${className ?? ''}`}>
        <Loader2 size={20} className="animate-spin text-gray-400" />
      </div>
    )
  }
  return (
    <button type="button" onClick={onClick} className={`block w-full ${onClick ? 'cursor-zoom-in' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className={className ?? 'w-full bg-[#ecebe8] object-contain'} />
    </button>
  )
}

function CaptionText({ text }: { text: string }) {
  const parts = text.split(/(\s#[\w]+)/g)
  return (
    <p className="whitespace-pre-wrap text-[14px] leading-[1.55] text-[#1d1d1f]">
      {parts.map((part, i) =>
        part.startsWith(' #') || part.startsWith('#') ? (
          <span key={i} className="text-[#0a66c2]">{part}</span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  )
}

export function SocialPostPreview({ pack }: { pack: SocialPreviewPackage }) {
  const { getToken } = useAuthToken()
  const [slide, setSlide] = useState(0)
  const [variant, setVariant] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [published, setPublished] = useState<{ link?: string } | null>(null)
  const [publishError, setPublishError] = useState('')

  const variants = pack.variants?.length
    ? pack.variants
    : [{ platform: pack.platform, caption: pack.caption }]
  const active = variants[Math.min(variant, variants.length - 1)] ?? variants[0]
  const platform = asPlatform(active.platform)
  const caption = active.caption || pack.caption
  const assets = (() => {
    const id = active.asset_id
    if (id) {
      const hit = pack.assets.filter(a => a.asset_id === id)
      if (hit.length) return hit
      return [{ asset_id: id, platform: active.platform, url: `/api/v1/assets/${id}/file` }]
    }
    return pack.assets
  })()
  const hasImage = assets.length > 0
  const isCarousel = assets.length > 1
  const current = assets[slide] ?? assets[0]
  const { src, blob } = useAssetImage(current)
  const igNeedsVisual = platform === 'instagram' && !hasImage

  // X is the one platform with a publisher of our own, so it is the one with a Publish button; the
  // others are published from their approval cards. A public post is not undone with a click, so it
  // asks once first.
  const publishNow = async () => {
    if (publishing || !caption) return
    const doubtful = active.unsourced ?? []
    const warning = doubtful.length
      ? `\n\nNot found in your company's facts:\n- ${doubtful.join('\n- ')}\n\nPublish anyway?`
      : ''
    if (!window.confirm(`Publish this post to X now? It goes live straight away.${warning}`)) return
    setPublishing(true)
    setPublishError('')
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again.')
      const out = await approvalsApi.publishPost(token, {
        platform: 'twitter', post_copy: caption, asset_id: active.asset_id,
      })
      const result = out.approval?.execution_result
      if (result?.status === 'published') setPublished({ link: result.link })
      else if (result?.status === 'not_connected')
        setPublishError('X is not connected. Connect it in Integrations, then publish again.')
      else setPublishError(result?.message || 'It was not published. Check Approvals for the reason.')
    } catch (e) {
      setPublishError(apiErrorMessage(e, 'Could not publish this post.'))
    } finally {
      setPublishing(false)
    }
  }

  const saveCurrent = useCallback(async () => {
    if (!src && !blob) return
    setSaving(true)
    try {
      const imageBlob = blob ?? await (await fetch(src!)).blob()
      const url = URL.createObjectURL(imageBlob)
      const link = document.createElement('a')
      const label = (current?.platform || 'image').replace(/_/g, '-')
      link.download = `agentra-${label}-${(current?.asset_id || 'img').slice(0, 8)}.png`
      link.href = url
      link.click()
      URL.revokeObjectURL(url)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }, [src, blob, current])

  useEffect(() => {
    if (!previewOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false)
      if (e.key === 'ArrowLeft' && isCarousel) setSlide(s => Math.max(0, s - 1))
      if (e.key === 'ArrowRight' && isCarousel) setSlide(s => Math.min(assets.length - 1, s + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen, isCarousel, assets.length])

  const plat = platformLabel(platform)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          {plat} preview - draft
        </p>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
          Not published
        </span>
      </div>

      {variants.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {variants.map((v, i) => (
            <button
              key={`${v.platform}-${i}`}
              type="button"
              onClick={() => setVariant(i)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                i === variant
                  ? 'bg-[#0D0D0D] text-white'
                  : 'bg-[#F4F4F5] text-[#3F3F46] hover:bg-[#E8E8EC]'
              }`}
            >
              {platformLabel(asPlatform(v.platform))}
            </button>
          ))}
        </div>
      )}

      <article className="overflow-hidden rounded-xl border border-[#E8E8EC] bg-white shadow-sm">
        <header className="flex items-start gap-3 px-4 pt-4 pb-2">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
            platform === 'instagram' ? 'bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]' : platform === 'twitter' ? 'bg-[#0F1419]' : 'bg-[#0a66c2]'
          }`}>
            {pack.companyName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold leading-tight text-[#191919]">{pack.companyName}</p>
            <p className="text-xs text-gray-500">{plat} · Draft preview</p>
            <p className="text-xs text-gray-400">Just now · 🌐</p>
          </div>
        </header>

        {caption && (
          <div className="px-4 pb-3">
            <CaptionText text={caption} />
          </div>
        )}

        {hasImage && current && (
        <div className="relative bg-[#f3f2ef]">
          <PreviewImage
            asset={current}
            className={`${
              platform === 'instagram' ? 'aspect-square' : 'aspect-[1.91/1]'
            } w-full bg-[#ecebe8] object-contain`}
            onClick={() => setPreviewOpen(true)}
          />
          {isCarousel && (
            <>
              <button
                type="button"
                onClick={() => setSlide(s => Math.max(0, s - 1))}
                disabled={slide === 0}
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow disabled:opacity-30"
                aria-label="Previous slide"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => setSlide(s => Math.min(assets.length - 1, s + 1))}
                disabled={slide === assets.length - 1}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow disabled:opacity-30"
                aria-label="Next slide"
              >
                <ChevronRight size={18} />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {assets.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === slide ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
              <span className="absolute right-3 top-3 rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium text-white">
                {slide + 1} / {assets.length}
              </span>
            </>
          )}
        </div>
        )}

        {igNeedsVisual && (
          <div className="mx-4 mb-3 rounded-lg border border-dashed border-[#E8E8EC] bg-[#FAFAFA] px-3 py-4 text-center text-xs text-gray-500">
            Visual still to be made — Instagram will not publish text-only.
          </div>
        )}

        <div className="flex items-center justify-between border-t border-gray-100 px-2 py-1 text-gray-500">
          {(platform === 'twitter' ? [
            { Icon: MessageCircle, label: 'Reply' },
            { Icon: Repeat2, label: 'Repost' },
            { Icon: ThumbsUp, label: 'Like' },
            { Icon: Send, label: 'Share' },
          ] : [
            { Icon: ThumbsUp, label: 'Like' },
            { Icon: MessageCircle, label: 'Comment' },
            { Icon: Repeat2, label: 'Repost' },
            { Icon: Send, label: 'Send' },
          ]).map(({ Icon, label }) => (
            <span
              key={label}
              className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs text-gray-400"
            >
              <Icon size={14} />
              {label}
            </span>
          ))}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-gray-100 px-4 py-2">
          <span className="text-xs text-gray-400">
            {hasImage
              ? (isCarousel ? `${assets.length} slides · Click image to enlarge` : 'Click image to enlarge')
              : 'How this reads on the feed — not posted'}
          </span>
          {hasImage && (
          <button
            type="button"
            onClick={() => void saveCurrent()}
            disabled={saving}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : saved ? (
              <CheckCircle2 size={12} className="text-green-600" />
            ) : (
              <Download size={12} />
            )}
            {saved ? 'Saved' : isCarousel ? 'Save slide' : 'Save image'}
          </button>
          )}
          {platform === 'twitter' && caption && (
            published ? (
              <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-green-700">
                <CheckCircle2 size={12} />
                Published
                {published.link && (
                  <a href={published.link} target="_blank" rel="noopener noreferrer" className="ml-1 underline">View on X</a>
                )}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void publishNow()}
                disabled={publishing}
                data-testid="publish-to-x"
                className="inline-flex items-center gap-1 rounded-md bg-[#0D0D0D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#262626] disabled:opacity-50"
              >
                {publishing ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                {publishing ? 'Publishing…' : 'Publish to X'}
              </button>
            )
          )}
        </footer>
        {(active.unsourced ?? []).length > 0 && !published && (
          <div className="border-t border-amber-100 bg-amber-50 px-4 py-2.5 text-xs text-amber-900" role="note" data-testid="unsourced-warning">
            <p className="font-semibold">Check before publishing - not found in your company&apos;s facts:</p>
            <ul className="mt-1 list-disc pl-4">
              {(active.unsourced ?? []).map(c => <li key={c}>{c}</li>)}
            </ul>
            <p className="mt-1 text-amber-800">Edit the post to remove it, or publish only if it is true.</p>
          </div>
        )}
        {publishError && (
          <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700" role="alert">{publishError}</p>
        )}
      </article>

      {previewOpen && current && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setPreviewOpen(false)}
          role="presentation"
        >
          <div
            className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <p className="text-sm font-medium text-gray-800">
                {plat} preview{isCarousel ? ` · slide ${slide + 1}` : ''}
              </p>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {caption && (
              <div className="max-h-32 overflow-y-auto border-b border-gray-100 px-4 py-3">
                <CaptionText text={caption} />
              </div>
            )}
            <div className="relative flex max-h-[55vh] items-center justify-center bg-[#f3f2ef] p-3">
              <PreviewImage
                asset={current}
                className="max-h-[50vh] max-w-full object-contain"
              />
              {isCarousel && (
                <>
                  <button
                    type="button"
                    onClick={() => setSlide(s => Math.max(0, s - 1))}
                    disabled={slide === 0}
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-2 shadow disabled:opacity-30"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlide(s => Math.min(assets.length - 1, s + 1))}
                    disabled={slide === assets.length - 1}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-2 shadow disabled:opacity-30"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-100 px-4 py-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void saveCurrent()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D0D0D] px-3 py-1.5 text-sm font-medium text-white"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Save image
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Brand voice / internal notes - collapsed, not mixed with the post preview */
export function TeamNotesCollapsible({ actions }: { actions?: ActionTaken[] }) {
  const notes: string[] = []
  for (const a of actions ?? []) {
    if (a.type !== 'department_delegated') continue
    for (const d of a.delegations ?? []) {
      const role = (d.to ?? '').toLowerCase()
      const name = (d.name ?? '').toLowerCase()
      if (role.includes('brand_voice') || name.includes('skylar')) {
        const body = stripDeliverableHeader(d.output ?? '')
        if (body.length > 80) notes.push(body)
      }
    }
  }
  if (!notes.length) return null
  return (
    <details className="rounded-xl border border-gray-100 bg-gray-50/60">
      <summary className="cursor-pointer px-4 py-2.5 text-xs font-medium text-gray-500">
        Brand voice notes (internal)
      </summary>
      <div className="border-t border-gray-100 px-4 py-3 text-xs leading-relaxed text-gray-600 whitespace-pre-wrap">
        {notes[0].slice(0, 2000)}
      </div>
    </details>
  )
}
