'use client'

/**
 * The accounts behind one connector.
 *
 * "Gmail: Connected" was the whole story while a provider could only have one account, and
 * it stopped being true without anything on screen changing. A founder can now have their
 * personal Gmail and the shared mailbox customers write to on the same workspace, and the
 * difference is not cosmetic: which account is the default decides which mailbox Alex sends
 * from when nobody names one.
 *
 * Three things have to be visible here, and each of them is something a founder can
 * otherwise only discover after it has gone wrong:
 *
 *   WHICH ACCOUNTS  by the address they sign in as. "acc-2" tells nobody which mailbox they
 *                   are about to disconnect.
 *   WHICH IS DEFAULT  because that one answers for everything that did not ask by name.
 *   WHAT EACH CAN SEND AS  the verified send-as aliases, read from Gmail. This is the list
 *                   that decides whether a customer's reply can leave from the address they
 *                   wrote to, and until now it lived only in a database column.
 */

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, Star } from 'lucide-react'
import { integrationsApi, type ProviderAccount } from '@/lib/api/integrations.api'

type Props = {
  provider: string
  getToken: () => Promise<string | null>
  onAddAccount: () => void
  /** Bumped by the parent after a connect completes, so the list re-reads. */
  refreshKey?: number
  /** True while a connect is in flight, so the button says so. */
  connecting?: boolean
  /**
   * Why the last connect did not happen.
   *
   * Reported next to the button that started it. The page already had somewhere to put
   * this - up in the connector header - and that is far enough from "Add another" to be
   * missed entirely: the connect fails, the message appears off-screen, and the button
   * reads as doing nothing at all. A failure nobody can see is the same as a failure
   * nobody can fix.
   */
  error?: string
  /**
   * The last account for this provider has gone.
   *
   * The page owns "is this connector connected", and this component is the only place
   * that can know it stopped being true - so without telling it, half the screen keeps
   * describing a connection that is no longer there until someone reloads.
   */
  onAllDisconnected?: () => void
}

export function ProviderAccounts({
  provider, getToken, onAddAccount, refreshKey, connecting, error: connectError,
  onAllDisconnected,
}: Props) {
  const [accounts, setAccounts] = useState<ProviderAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getToken()
      if (!token) return
      // Ask before listing. Composio's sign-in leaves the page, so a connection started
      // here was saved before anyone had signed in and could not say which account it
      // was. Landing back on this screen is the moment that has changed - and without
      // asking again the new mailbox stays filed under a connection id, invisible to
      // everything that looks accounts up by address.
      try {
        await integrationsApi.reconcileAccounts(token, provider)
      } catch {
        // Best effort. A reconcile that fails must not stop the list from rendering -
        // the accounts already on file are still worth showing.
      }
      const rows = await integrationsApi.getAccounts(token, provider)
      setAccounts(rows)
      setError('')
      return rows.length
    } catch {
      // A list that cannot be read must not claim there are no accounts - that reads as
      // "nothing is connected", which is the one wrong thing to say here.
      setError('Could not load the connected accounts.')
    } finally {
      setLoading(false)
    }
    // Unknown rather than zero: a list that would not load must not be reported as
    // "nothing left", which is what would tear the rest of the page down.
    return null
  }, [getToken, provider])

  useEffect(() => { void load() }, [load, refreshKey])

  const makeDefault = async (account: ProviderAccount) => {
    setBusy(account.account_ref + 'primary')
    try {
      const token = await getToken()
      if (!token) return
      await integrationsApi.setPrimaryAccount(token, provider, account.account_ref)
      await load()
    } finally {
      setBusy('')
    }
  }

  /**
   * Only ever turns it OFF from here.
   *
   * Granting it is a decision with a reason behind it - "stop asking me about scheduling
   * mail" - and it is made in conversation, where the reason is on the screen next to it.
   * A checkbox on a settings page is where somebody grants it by accident. Revoking is the
   * opposite: it has to be findable by a person who is NOT thinking about scheduling, who
   * came here because something went out that they did not expect.
   */
  const stopAutosend = async (account: ProviderAccount) => {
    setBusy(account.account_ref + 'autosend')
    try {
      const token = await getToken()
      if (!token) return
      await integrationsApi.setSchedulingAutosend(token, provider, account.account_ref, false)
      await load()
    } finally {
      setBusy('')
    }
  }

  const disconnect = async (account: ProviderAccount) => {
    setBusy(account.account_ref + 'disconnect')
    try {
      const token = await getToken()
      if (!token) return
      // Always by account. Omitting it disconnects every account of the provider, which
      // from a screen showing two would take down a mailbox nobody touched.
      await integrationsApi.disconnect(token, provider, account.account_ref)
      const left = await load()
      // Tell the page when the last account goes. Without this the provider stayed
      // "Connected" in the header, and everything gated on that stayed on screen, until
      // somebody reloaded - so the account list said gone and the rest of the page said
      // still there, and only one of them was right.
      if (left === 0) onAllDisconnected?.()
    } finally {
      setBusy('')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-gray-400">
        <Loader2 size={14} className="animate-spin" /> Loading accounts...
      </div>
    )
  }
  if (!accounts.length) return null

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-[#323338]">
          Connected accounts
          <span className="ml-1.5 font-normal text-gray-400">({accounts.length})</span>
        </h3>
        <button
          type="button"
          onClick={onAddAccount}
          disabled={connecting}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-[12px] font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
        >
          {connecting
            ? <><Loader2 size={13} className="animate-spin" /> Opening sign-in…</>
            : <><Plus size={13} /> Add another</>}
        </button>
      </div>

      {(error || connectError) && (
        <p className="mb-2 text-[12px] text-red-600">{error || connectError}</p>
      )}

      <div className="space-y-2">
        {accounts.map(account => (
          <div
            key={account.account_ref || account.label}
            className="rounded-xl border border-[#e6e9ef] bg-white p-3 shadow-soft"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[13px] font-medium text-[#323338]">
                    {account.label}
                  </p>
                  {account.is_primary && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F3F0FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#6366F1]">
                      <Star size={9} /> Default
                    </span>
                  )}
                </div>
                {/* What this account may send as. The list a reply's From address is
                    chosen from - so seeing it is how a founder knows a customer's mail can
                    be answered from the address they wrote to. */}
                {account.addresses.length > 0 && (
                  <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
                    sends as {account.addresses.join(', ')}
                  </p>
                )}
                {account.status && account.status !== 'connected' && (
                  <p className="mt-0.5 text-[11px] font-medium text-amber-600">
                    {account.status}
                  </p>
                )}
                {/* Said here because the actions list below cannot say it, and its
                    silence was a lie: Send Email renders as "Ask" while a scheduling
                    email from this mailbox has already gone. A founder reading that
                    screen was forming a false belief about their own outbox. */}
                {account.scheduling_autosend && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                    Scheduling emails send without asking
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {account.scheduling_autosend && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => void stopAutosend(account)}
                    className="rounded-lg border border-amber-300 px-2 py-1 text-[11.5px] font-medium text-amber-700 transition hover:bg-amber-50 disabled:opacity-50"
                  >
                    {busy === account.account_ref + 'autosend' ? '…' : 'Ask me again'}
                  </button>
                )}
                {!account.is_primary && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => void makeDefault(account)}
                    className="rounded-lg border border-gray-200 px-2 py-1 text-[11.5px] font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    {busy === account.account_ref + 'primary' ? '…' : 'Make default'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => void disconnect(account)}
                  className="rounded-lg border border-red-200 px-2 py-1 text-[11.5px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  {busy === account.account_ref + 'disconnect' ? '…' : 'Disconnect'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2 text-[11px] leading-snug text-[#9CA3AF]">
        The default account is the one used whenever nothing names another - including
        replies Alex sends on your behalf.
      </p>
    </div>
  )
}
