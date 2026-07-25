import { cn } from '@/lib/utils'

// Zavorik AI mark: a "Z" monogram drawn as an orchestration flow - a node at the
// top-left, the Z path, and an accent node at the bottom-right (agents connected by
// the orchestration that runs between them). Dark rounded square, light glyph, for
// the app's light surfaces.
export function OrgOsLogo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#0D0D0D]">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6.8 7.2H17.2L6.8 16.8H17.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="6.8" cy="7.2" r="1.8" fill="#fff"/>
          <circle cx="17.2" cy="16.8" r="1.8" fill="#A78BFA"/>
        </svg>
      </div>
      <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#323338]">Zavorik AI</span>
    </div>
  )
}
