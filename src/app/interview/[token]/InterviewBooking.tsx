'use client'

/**
 * Pick a time, get a link. That is the whole page.
 *
 * Two decisions worth naming, because both are about the person on the other end:
 *
 *   - **Times are shown in THEIR time zone, and the zone is named.** The company chose the
 *     slots in its own working hours; the candidate reads them wherever they are. Printing
 *     a bare "3:00 PM" with no zone is how somebody joins an interview four hours late and
 *     believes it was their fault.
 *   - **The joining link is on the page, not only in an email.** They booked here; coming
 *     back here on the day is the obvious thing to do, and "check your email" is a promise
 *     that depends on a message that may have gone to spam.
 */

import { useCallback, useEffect, useState } from 'react'

const RAW_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const API = RAW_API.replace(/\/$/, '').endsWith('/api/v1')
  ? RAW_API.replace(/\/$/, '')
  : `${RAW_API.replace(/\/$/, '')}/api/v1`

type Invite = {
  status: 'open' | 'booked' | 'expired'
  options?: string[]
  duration_minutes?: number
  note?: string | null
  chosen_slot?: string
  join_url?: string | null
}

const zone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return ''
  }
}

function dayLabel(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long',
  })
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function InterviewBooking({ token }: { token: string }) {
  const [invite, setInvite] = useState<Invite | null>(null)
  const [loading, setLoading] = useState(true)
  const [choosing, setChoosing] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API}/hiring/public/interview/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      })
      if (!res.ok) {
        setInvite(null)
        return
      }
      const body = await res.json()
      setInvite((body?.data ?? null) as Invite | null)
    } catch {
      setInvite(null)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    let alive = true
    fetch(`${API}/hiring/public/interview/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(body => { if (alive) setInvite((body?.data ?? null) as Invite | null) })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token])

  const choose = async (slot: string) => {
    setChoosing(slot)
    setError('')
    try {
      const res = await fetch(
        `${API}/hiring/public/interview/${encodeURIComponent(token)}/choose`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot }),
        },
      )
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        // Their time was taken while they were reading the page - the honest answer is the
        // fresh list, not a red error over a stale one.
        setError(body?.message ?? body?.error ?? 'That time is no longer available.')
        await load()
        return
      }
      setInvite({
        status: 'booked',
        chosen_slot: body?.data?.chosen_slot ?? slot,
        duration_minutes: body?.data?.duration_minutes,
        join_url: body?.data?.join_url ?? null,
      })
    } catch {
      setError('Something went wrong on our side. Try that again in a moment.')
    } finally {
      setChoosing(null)
    }
  }

  const grouped = (invite?.options ?? []).reduce<Record<string, string[]>>((acc, iso) => {
    const key = dayLabel(iso)
    ;(acc[key] ||= []).push(iso)
    return acc
  }, {})

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        {loading ? (
          <p style={styles.muted}>Loading…</p>
        ) : !invite ? (
          <>
            <h1 style={styles.h1}>This link isn’t valid</h1>
            <p style={styles.body}>
              It may have already been used, or replaced by a newer one. If you were
              expecting to book an interview, reply to the email you received and the team
              will send a fresh link.
            </p>
          </>
        ) : invite.status === 'expired' ? (
          <>
            <h1 style={styles.h1}>This invitation has expired</h1>
            <p style={styles.body}>
              The times offered here have passed. Reply to the email you received and the
              team will send new ones.
            </p>
          </>
        ) : invite.status === 'booked' ? (
          <>
            <div style={styles.tick}>✓</div>
            <h1 style={styles.h1}>You’re booked</h1>
            <p style={styles.slot}>
              {invite.chosen_slot ? dayLabel(invite.chosen_slot) : ''}
              <br />
              <strong>{invite.chosen_slot ? timeLabel(invite.chosen_slot) : ''}</strong>
              {invite.duration_minutes ? ` · ${invite.duration_minutes} minutes` : ''}
            </p>
            <p style={styles.zone}>Times shown in your time zone{zone() ? ` (${zone()})` : ''}</p>
            {invite.join_url ? (
              <>
                <a href={invite.join_url} style={styles.primary} target="_blank" rel="noreferrer">
                  Join the call
                </a>
                <p style={styles.muted}>
                  The same link is in your calendar invitation. Come back here any time.
                </p>
              </>
            ) : (
              <p style={styles.muted}>
                A calendar invitation with the joining details is on its way.
              </p>
            )}
          </>
        ) : (
          <>
            <h1 style={styles.h1}>Choose a time that suits you</h1>
            {invite.note ? <p style={styles.body}>{invite.note}</p> : null}
            <p style={styles.zone}>
              {invite.duration_minutes ? `${invite.duration_minutes} minutes · ` : ''}
              shown in your time zone{zone() ? ` (${zone()})` : ''}
            </p>

            {Object.entries(grouped).map(([day, slots]) => (
              <div key={day} style={{ marginTop: 22 }}>
                <p style={styles.day}>{day}</p>
                <div style={styles.slots}>
                  {slots.map(iso => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => void choose(iso)}
                      disabled={choosing !== null}
                      style={{
                        ...styles.slotBtn,
                        ...(choosing === iso ? styles.slotBtnBusy : {}),
                      }}
                    >
                      {choosing === iso ? 'Booking…' : timeLabel(iso)}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {(invite.options ?? []).length === 0 && (
              <p style={styles.body}>
                No times are available on this invitation any more. Reply to the email you
                received and the team will send new ones.
              </p>
            )}
          </>
        )}

        {error && <p style={styles.error}>{error}</p>}
      </div>
    </main>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    background: '#f5f6f8',
    fontFamily: 'var(--font-body), system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    background: '#fff',
    borderRadius: 16,
    padding: '32px 28px',
    boxShadow: '0 1px 3px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.06)',
  },
  h1: { fontSize: 22, fontWeight: 700, color: '#1f2233', margin: '0 0 10px', lineHeight: 1.25 },
  body: { fontSize: 14, color: '#5b6072', lineHeight: 1.6, margin: '0 0 4px' },
  zone: { fontSize: 12, color: '#9aa0b3', margin: '8px 0 0' },
  day: { fontSize: 12, fontWeight: 700, color: '#9aa0b3', textTransform: 'uppercase', letterSpacing: '.04em', margin: '0 0 8px' },
  slots: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  slotBtn: {
    border: '1px solid #d7dae2',
    background: '#fff',
    borderRadius: 10,
    padding: '10px 16px',
    fontSize: 14,
    fontWeight: 600,
    color: '#1f2233',
    cursor: 'pointer',
  },
  slotBtnBusy: { opacity: 0.6, cursor: 'wait' },
  tick: {
    width: 40, height: 40, borderRadius: '50%', background: '#e3f7ee', color: '#00875a',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 20, fontWeight: 700, marginBottom: 14,
  },
  slot: { fontSize: 16, color: '#1f2233', lineHeight: 1.6, margin: '0 0 4px' },
  primary: {
    display: 'inline-block', marginTop: 16, background: '#0073ea', color: '#fff',
    padding: '11px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600,
    textDecoration: 'none',
  },
  muted: { fontSize: 12.5, color: '#9aa0b3', margin: '12px 0 0', lineHeight: 1.6 },
  error: { fontSize: 13, color: '#d64545', margin: '16px 0 0' },
}
