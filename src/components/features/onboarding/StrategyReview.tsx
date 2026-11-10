'use client'

/**
 * Onboarding step: the five documents your Marketing team works from, as they are written.
 *
 * Installing Marketing starts the research on its own (reading the site and the rivals, a
 * four-week plan, then five documents). Until now that work happened out of sight and the
 * founder met the result later, on a page they had to know to open. Here it is the first
 * thing they see after their facts and brand: what is being done, step by step, and then the
 * documents themselves, readable on the spot.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, ChevronDown, Loader2 } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { MarkdownText } from '@/components/ui/MarkdownText'
import {
  marketingFoundationApi,
  type MarketingFoundation,
} from '@/lib/api/marketing-foundation.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'

const POLL_MS = 5000

/** What the setup is doing, in the order it does it. `stage` is the backend's own word for it. */
const STAGES = [
  { key: 'research', label: 'Reading your site, your rivals and your brand' },
  { key: 'planning', label: 'Writing your four-week plan' },
  { key: 'documents', label: 'Writing your five documents' },
] as const

type Setup = NonNullable<MarketingFoundation['setup']>

function stageState(setup: Setup | null | undefined, key: (typeof STAGES)[number]['key']): 'done' | 'now' | 'later' {
  if (!setup) return 'later'
  if (setup.status === 'ready') return 'done'
  const at = STAGES.findIndex(s => s.key === setup.stage)
  const me = STAGES.findIndex(s => s.key === key)
  if (at < 0) return setup.status === 'running' && me === 0 ? 'now' : 'later'
  return me < at ? 'done' : me === at ? (setup.status === 'failed' ? 'later' : 'now') : 'later'
}

export function StrategyReview({ marketingInstalled }: { marketingInstalled: boolean }) {
  const { getToken } = useAuthToken()
  const workspaceId = useAuthStore(s => s.activeWorkspace?.id)
  const [data, setData] = useState<MarketingFoundation | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [retrying, setRetrying] = useState(false)
  const alive = useRef(true)

  const read = useCallback(async () => {
    const token = await getToken()
    if (!token) return null
    const result = await marketingFoundationApi.get(token)
    if (!alive.current) return null
    // Documents of another workspace never show here.
    if (workspaceId && result.documents.some(d => d.company_id !== workspaceId)) {
      throw new Error('Your workspace changed. Reload to continue.')
    }
    setData(result)
    setError('')
    return result
  }, [getToken, workspaceId])

  useEffect(() => {
    alive.current = true
    if (!marketingInstalled) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      try {
        const result = await read()
        const status = result?.setup?.status
        const finished = status === 'ready' || status === 'failed'
        if (alive.current && !finished) timer = setTimeout(tick, POLL_MS)
      } catch (e) {
        if (alive.current) setError(apiErrorMessage(e, 'Could not load your documents.'))
      }
    }
    void tick()
    return () => { alive.current = false; if (timer) clearTimeout(timer) }
  }, [marketingInstalled, read])

  const retry = async () => {
    if (!workspaceId) return
    setRetrying(true)
    try {
      const token = await getToken()
      if (!token) throw new Error('Please sign in again.')
      setData(await marketingFoundationApi.retry(token, workspaceId))
      setError('')
      // Polling stopped on the failure; start it again.
      window.setTimeout(() => { void read().catch(() => undefined) }, POLL_MS)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not restart the setup.'))
    } finally {
      setRetrying(false)
    }
  }

  const setup = data?.setup
  const documents = data?.documents ?? []
  const working = !!setup && (setup.status === 'queued' || setup.status === 'running')

  return (
    <div className="max-w-[1100px]" data-testid="strategy-review">
      <div className="mb-6">
        <h1 className="zv-title">Your Marketing <em>playbook</em></h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A6E]">
          Five short documents - what you sell, who to win, how you stand against rivals, how you
          sound and what to publish. Every writer on your team works from them. Read them now;
          you can edit any of them later.
        </p>
      </div>

      {!marketingInstalled ? (
        <div className="rounded-[14px] border-[1.5px] border-dashed border-[#E7E2EF] bg-[#F7F4FC] px-4 py-4" data-testid="strategy-skipped">
          <p className="text-[13.5px] font-semibold text-[#1D1A2B]">Nothing to prepare yet</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#5F5A6E]">
            You did not pick Marketing, so there is no playbook to write. Add it from
            Departments any time and these five documents are prepared for you automatically.
          </p>
        </div>
      ) : (
        <>
          {error && (
            <p className="mb-3 flex items-start gap-1.5 text-[12.5px] font-semibold text-[#B91C1C]" role="alert">
              <AlertCircle size={13} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}

          {(working || setup?.status === 'ready' || setup?.status === 'failed' || !data) && (
            <ol className="mb-4 space-y-2 rounded-[14px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3.5" aria-label="Progress">
              {STAGES.map(stage => {
                const state = stageState(setup, stage.key)
                return (
                  <li key={stage.key} className="flex items-center gap-2.5 text-[13px]">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      state === 'done' ? 'bg-[#5B3DF5]' : 'border-[1.5px] border-[#D4D4D8] bg-white'
                    }`}>
                      {state === 'done' && <Check size={11} className="text-white" strokeWidth={3} />}
                      {state === 'now' && <Loader2 size={11} className="animate-spin text-[#5B3DF5]" />}
                    </span>
                    <span className={state === 'later' ? 'text-[#A1A1AA]' : 'font-medium text-[#1D1A2B]'}>{stage.label}</span>
                  </li>
                )
              })}
              {working && (
                <li className="pl-[30px] text-[11.5px] text-[#72727E]">
                  This takes a few minutes. Carry on - it keeps going in the background.
                </li>
              )}
            </ol>
          )}

          {setup?.status === 'failed' && (
            <div className="mb-4 rounded-[12px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-4 py-3">
              <p className="text-[12.5px] font-medium text-[#B91C1C]">
                Setup paused at {setup.stage}: {setup.error || 'something went wrong'}.
              </p>
              {data?.can_edit && (
                <button
                  type="button"
                  disabled={retrying}
                  onClick={() => void retry()}
                  className="mt-2 rounded-[8px] bg-[#1D1A2B] px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  {retrying ? 'Restarting…' : 'Try again'}
                </button>
              )}
            </div>
          )}

          {data && !setup && documents.length === 0 && (
            <div className="mb-4 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3">
              <p className="text-[12.5px] text-[#5F5A6E]">The playbook has not started yet.</p>
              {data.can_edit && (
                <button
                  type="button"
                  disabled={retrying}
                  onClick={() => void retry()}
                  className="mt-2 rounded-[8px] bg-[#5B3DF5] px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  {retrying ? 'Starting…' : 'Write my playbook'}
                </button>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            {documents.map(doc => {
              const isOpen = open === doc.document_key
              return (
                <article key={doc.document_key} className="rounded-[14px] border-[1.5px] border-[#E7E2EF] bg-white" data-testid={`doc-${doc.document_key}`}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : doc.document_key)}
                    className="flex w-full items-start gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-bold tracking-[-0.2px] text-[#1D1A2B]">{doc.title}</span>
                        <span className="rounded-full bg-[#F1EDFF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.4px] text-[#5B3DF5]">
                          {doc.status === 'reviewed' ? 'Reviewed' : 'Draft'}
                        </span>
                      </span>
                      {!isOpen && (
                        <span className="mt-1 line-clamp-3 block text-[12.5px] leading-relaxed text-[#5F5A6E]">
                          {preview(doc.content)}
                        </span>
                      )}
                    </span>
                    <ChevronDown size={16} className={`mt-1 shrink-0 text-[#A1A1AA] transition ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#EFEAF8] px-4 py-3.5">
                      <MarkdownText content={doc.content || 'Nothing recorded yet.'} />
                      {doc.sources.length > 0 && (
                        <p className="mt-3 text-[11px] text-[#72727E]">
                          Built from {doc.sources.length} source{doc.sources.length === 1 ? '' : 's'}:{' '}
                          {doc.sources.slice(0, 3).map(s => s.label).join(' · ')}
                          {doc.sources.length > 3 ? ' · …' : ''}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          {documents.length > 0 && (
            <p className="mt-3 text-[11.5px] text-[#72727E]">
              These are drafts, written from what is on record - anything that is not known says so.
              Edit them any time from Departments → Marketing.
            </p>
          )}
        </>
      )}
    </div>
  )
}

/** First readable lines of a markdown document, without the markup. */
function preview(markdown: string): string {
  return (markdown || '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260) || 'Nothing recorded yet.'
}
