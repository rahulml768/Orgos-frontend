import { cn } from '@/lib/utils'

// Zavorik AI mark: a "Z" monogram drawn as an orchestration flow - a node at the
// top-left, the Z path, and an accent node at the bottom-right (agents connected by
// the orchestration that runs between them). Dark rounded square, light glyph, for
// the app's light surfaces.
export function OrgOsLogo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#0D0D0D]">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5.5 6.5H18.5L5.5 17.5H18.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="5.5" cy="6.5" r="1.9" fill="#fff"/>
          <circle cx="18.5" cy="6.5" r="1.9" fill="#fff"/>
          <circle cx="5.5" cy="17.5" r="1.9" fill="#fff"/>
          <circle cx="18.5" cy="17.5" r="2.3" fill="#A78BFA"/>
        </svg>
      </div>
      <span className={`text-[14px] font-semibold tracking-[-0.01em] ${light ? 'text-white' : 'text-[#323338]'}`}>
        Zavorik AI
      </span>
    </div>
  )
}
