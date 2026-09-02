'use client'

import { useCallback, useEffect, useState } from 'react'
import { Building2, Check, Loader2, User } from 'lucide-react'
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

      {pages.length > 0 && (
        <div className="space-y-2">
          {options.map(opt => {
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
