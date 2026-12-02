import type { Routine } from '@/lib/api/routines.api'

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// 1 -> "1st", 22 -> "22nd": how a person says a day of the month.
export function ordinal(n: number): string {
  const suffix = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${suffix[(v - 20) % 10] || suffix[v] || suffix[0]}`
}

// "09:00" -> "9:00 AM" in the reader's own clock style; the hour itself is the routine's.
export function timeLabel(runAt: string): string {
  const [h, m] = runAt.split(':').map(Number)
  if (Number.isNaN(h)) return runAt
  return new Date(Date.UTC(2000, 0, 1, h, m || 0)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
}

// The schedule in words, e.g. "Every Monday · 9:00 AM"; the timezone is shown in the details.
export function whenText(r: Pick<Routine, 'cadence' | 'weekday' | 'month_day' | 'run_at'>): string {
  const day = r.cadence === 'daily' ? 'Every day'
    : r.cadence === 'weekly' ? `Every ${WEEKDAYS[r.weekday ?? 0]}`
    : `${ordinal(r.month_day ?? 1)} of every month`
  return `${day} · ${timeLabel(r.run_at)}`
}

// A moment as a short day, read in the routine's timezone so "Monday" means its Monday.
export function dayIn(iso: string, timeZone: string, withTime = false): string {
  const opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}) }
  try {
    return new Date(iso).toLocaleString(undefined, { ...opts, timeZone })
  } catch {
    return new Date(iso).toLocaleString(undefined, opts)   // an unknown zone falls back to the reader's
  }
}
