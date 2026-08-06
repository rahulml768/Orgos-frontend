import type { AlexItemKind } from '@/lib/api/alex.api'
import { kindStyle } from './kinds'

/**
 * The pill that says what Alex wrote.
 *
 * Shared with the dashboard strip on purpose: that strip showed whichever item was newest
 * under the fixed heading "Alex's check-in", so a meeting brief silently impersonated the
 * morning briefing. One badge, one source of truth, both places.
 */
export function KindBadge({
  kind,
  label,
  className = '',
}: {
  kind: AlexItemKind
  label?: string
  className?: string
}) {
  const style = kindStyle(kind, label)
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${style.pill} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  )
}
