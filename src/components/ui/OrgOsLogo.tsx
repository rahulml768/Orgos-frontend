import { cn } from '@/lib/utils'

export function OrgOsLogo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#0D0D0D]">
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
          <rect x="2" y="6" width="14" height="10" rx="2.5" stroke="white" strokeWidth="1.4"/>
          <circle cx="6.5" cy="10" r="1.5" fill="white"/>
          <circle cx="11.5" cy="10" r="1.5" fill="white"/>
          <path d="M6.5 13h5" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
          <line x1="9" y1="6" x2="9" y2="3.5" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
          <circle cx="9" cy="3" r="1.2" fill="white"/>
        </svg>
      </div>
      <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#323338]">Zavorik AI</span>
    </div>
  )
}
