'use client'

import { useCallback, useEffect, useState } from 'react'
import { Building2, Check, Loader2, Search, User } from 'lucide-react'
import { integrationsApi, type LinkedInPage } from '@/lib/api/integrations.api'

type Props = {
  getToken: () => Promise<string | null>

  refreshKey?: number
}


const PERSONAL = ''

export function LinkedInAuthor({ getToken, refreshKey }: Props) {
  const [pages, setPages] = useState<LinkedInPage[]>([])
  const [selected, setSelected] = useState<string>(PERSONAL)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) return
      const out = await integrationsApi.getLinkedInPages(token)
      setPages(out.pages || [])
      setSelected(out.selected || PERSONAL)
      if (!out.ok && !(out.pages || []).length) setError(out.error || null)
    } catch {
      setError('Could not read your LinkedIn pages.')
    } finally {
      setLoading(false)
    }
  }, [getToken])

  useEffect(() => { void load() }, [load, refreshKey])

  const choose = async (urn: string) => {
    if (urn === selected || saving) return
    setSaving(urn || PERSONAL)
    setError(null)
    setSaved(false)
    try {
      const token = await getToken()
      if (!token) return
      const out = await integrationsApi.chooseLinkedInPage(token, urn)
      if (!out.ok) { setError(out.error || 'Could not save that.'); return }
      setSelected(out.organization_urn || PERSONAL)
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2200)
    } catch {
      setError('Could not save that.')
    } finally {
      setSaving(null)
    }
  }

  if (loading) {
    return (
      <div className="mt-5 flex items-center gap-2 text-sm text-gray-400">
        <Loader2 size={14} className="animate-spin" /> Reading your LinkedIn pages…
      </div>
    )
  }


  if (!pages.length && !error) return null

  const options = [
    { urn: PERSONAL, name: 'Your own profile', sub: 'Posts appear under your name', personal: true },
    ...pages.map(p => ({
      urn: p.urn,
      name: p.name || 'Company page',
      sub: p.name ? `Company page · ${p.id}` : `Page ${p.id}`,
      personal: false,
    })),
  ]

  // An account can administer dozens of pages. Above a handful, a flat list is not a
  // choice - it is a wall to hunt through, and the chosen one scrolls out of sight.
  const SEARCHABLE_FROM = 6
  const shown = query.trim()
    ? options.filter(o =>
        o.name.toLowerCase().includes(query.trim().toLowerCase())
        || o.sub.toLowerCase().includes(query.trim().toLowerCase()))
    : options

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-[#323338]">
          Post as
          {saved && (
            <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#059669]">
              <Check size={11} /> Saved
            </span>
          )}
        </h3>
      </div>

      {error && <p className="mb-2 text-[12px] text-red-600">{error}</p>}

      {pages.length >= SEARCHABLE_FROM && (
        <div className="relative mb-2">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Search ${pages.length} pages...`}
            className="w-full rounded-lg border border-[#e6e9ef] py-1.5 pl-8 pr-3 text-[12.5px] text-[#323338] outline-none transition placeholder:text-gray-400 focus:border-[#6366F1]"
          />
        </div>
      )}

      {pages.length > 0 && (
        // Capped, not clipped: the list scrolls inside itself so a long one cannot push
        // the rest of the connector page off the screen.
        <div className={[
          'space-y-2',
          pages.length >= SEARCHABLE_FROM ? 'max-h-[276px] overflow-y-auto pr-1' : '',
        ].join(' ')}>
          {shown.length === 0 && (
            <p className="py-3 text-center text-[12px] text-gray-400">
              No page matches &ldquo;{query.trim()}&rdquo;.
            </p>
          )}
          {shown.map(opt => {
            const active = opt.urn === selected
            const busy = saving === (opt.urn || PERSONAL)
            return (
              <button
                key={opt.urn || 'personal'}
                type="button"
                onClick={() => void choose(opt.urn)}
                disabled={!!saving}
                className={[
                  'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition',
                  active
                    ? 'border-[#6366F1] bg-[#F8F7FF] shadow-soft'
                    : 'border-[#e6e9ef] bg-white hover:bg-gray-50 shadow-soft',
                  saving ? 'opacity-70' : '',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    active ? 'bg-[#6366F1] text-white' : 'bg-[#F3F4F6] text-[#6B7280]',
                  ].join(' ')}
                >
                  {opt.personal ? <User size={15} /> : <Building2 size={15} />}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-[#323338]">
                    {opt.name}
                  </span>
                  <span className="block truncate text-[11px] text-[#9CA3AF]">{opt.sub}</span>
                </span>

                <span
                  className={[
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    active ? 'border-[#6366F1] bg-[#6366F1]' : 'border-gray-300 bg-white',
                  ].join(' ')}
                >
                  {busy
                    ? <Loader2 size={10} className="animate-spin text-[#6366F1]" />
                    : active ? <Check size={10} className="text-white" /> : null}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <p className="mt-2 text-[11px] text-[#9CA3AF]">
        Everything Alex publishes to LinkedIn goes out under this. A post that has appeared
        cannot be un-seen, so this is asked rather than assumed.
      </p>
    </div>
  )
}
