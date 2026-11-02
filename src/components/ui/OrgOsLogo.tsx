import { AgentraMark } from '@/components/brand/AgentraMark'
import { cn } from '@/lib/utils'

// Agentra mark: a "Z" monogram drawn as an orchestration flow - a node at the
// top-left, the Z path, and an accent node at the bottom-right (agents connected by
// the orchestration that runs between them). Dark rounded square, light glyph, for
// the app's light surfaces.
export function OrgOsLogo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <AgentraMark size={34} />
      <span className={`text-[14px] font-semibold tracking-[-0.01em] ${light ? 'text-white' : 'text-[#323338]'}`}>
        Agentra
      </span>
    </div>
  )
}
