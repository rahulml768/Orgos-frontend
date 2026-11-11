'use client'

import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { onboardingApi } from '@/lib/api/onboarding.api'
import type { TemplateModule } from '@/types'
import { ModulePicker } from './ModulePicker'

/** Install Marketing: the whole team - twelve people, nothing to choose between. */
export function MarketingInstallPanel({ modules, onInstall }: {
  modules: TemplateModule[]
  onInstall: (picked: string[]) => void
}) {
  const everyone = modules.map(m => m.key)
  const people = modules.reduce((n, m) => n + m.people.length, 0)
  return (
    <div>
      <p className="text-[13px] leading-relaxed text-[#52525B]">
        Installs the whole Marketing team{people ? ` - ${people} people` : ''}: strategy, writing,
        design, SEO and GEO, LinkedIn and X, ads, landing pages and email.
      </p>
      <button
        type="button"
        onClick={() => onInstall(everyone)}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#262626]"
      >
        <Plus size={14} /> Install Marketing
      </button>
    </div>
  )
}

/**
 * Marketing is installed: what is in it, and what else can be added. Adding changes nobody who
 * is already there - only the people the team does not have yet join.
 */
export function MarketingModulesPanel({ onChanged }: { onChanged?: () => void }) {
  const { getToken } = useAuthToken()
  const [modules, setModules] = useState<TemplateModule[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const token = await getToken()
        if (!token) return
        const got = await onboardingApi.getMarketingModules(token)
        if (!cancelled) setModules(got.installed ? got.modules : [])
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load the modules.')
      }
    })()
    return () => { cancelled = true }
  }, [getToken])

  const add = async () => {
    setBusy(true)
    setError('')
    setNote('')
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again.')
      const done = await onboardingApi.addMarketingModules(token, picked)
      setModules(done.modules)
      setPicked([])
      setNote(`${done.added.length} ${done.added.length === 1 ? 'person' : 'people'} joined Marketing.`)
      onChanged?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the modules.')
    } finally {
      setBusy(false)
    }
  }

  if (error && !modules) return <p className="text-[13px] text-red-600">{error}</p>
  if (!modules) return <div className="flex justify-center py-8"><Loader2 size={18} className="animate-spin" /></div>
  if (modules.length === 0) return <p className="text-[13px] text-[#72727E]">Install Marketing first.</p>

  const installed = modules.filter(m => m.installed).map(m => m.key)
  const left = modules.filter(m => !m.installed)
  return (
    <div>
      <p className="mb-3 text-[13px] text-[#52525B]">
        {left.length === 0
          ? 'Everything is installed.'
          : 'Which of these do you want next? Add one now or come back later.'}
      </p>
      <ModulePicker modules={modules} value={[...installed, ...picked]} locked={installed}
                    onChange={keys => setPicked(keys.filter(k => !installed.includes(k)))} disabled={busy} />
      {note && <p className="mt-3 text-[12.5px] font-semibold text-[#16A34A]">{note}</p>}
      {error && <p className="mt-3 text-[12.5px] text-red-600">{error}</p>}
      {left.length > 0 && (
        <button
          type="button"
          disabled={busy || picked.length === 0}
          onClick={() => void add()}
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#0D0D0D] px-3 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#262626] disabled:opacity-40"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <><Plus size={14} /> {picked.length === 0 ? 'Add selected' : `Add ${picked.length} ${picked.length === 1 ? 'part' : 'parts'}`}</>}
        </button>
      )}
    </div>
  )
}
