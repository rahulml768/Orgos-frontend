import { MarkdownText } from '@/components/ui/MarkdownText'
import { avatarFromSlug } from '@/lib/agentAvatars'
import { parseDigest, type DigestSection, type DigestTone } from './digest'

/** A team member the digest may name - for the faces on a "Made by …" line. */
export type DigestPerson = { name: string; avatar?: string | null }

const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "Made by {makers}." is the line the step update writes itself (initiative_runner): the people
// named there are shown by face, matched by whole name against the team - nothing is guessed.
function makersIn(text: string, people: DigestPerson[]): DigestPerson[] {
  if (!/^Made by\b/.test(text.trim())) return []
  return people.filter(p => p.name && new RegExp(`\\b${escapeRe(p.name)}\\b`).test(text))
}

function Faces({ people }: { people: DigestPerson[] }) {
  return (
    <span className="mr-1.5 inline-flex -space-x-1.5 align-middle">
      {people.slice(0, 4).map(p => {
        const src = avatarFromSlug(p.avatar)
        return src
          // eslint-disable-next-line @next/next/no-img-element -- small fixed portrait
          ? <img key={p.name} src={src} alt={p.name} title={p.name} className="h-6 w-6 rounded-full bg-[#f1edff] object-cover ring-2 ring-white" />
          : <span key={p.name} title={p.name} className="grid h-6 w-6 place-items-center rounded-full bg-[#f1edff] text-[10px] font-bold text-[#5B3DF5] ring-2 ring-white">{p.name.slice(0, 1)}</span>
      })}
    </span>
  )
}

/**
 * A check-in rendered as the sections it was written in.
 *
 * The digest arrived as one markdown blob and left as one grey wall, which buried the
 * only distinction that matters: some of this is a report and some of it is a decision
 * waiting on the founder. Reading it end to end was the only way to find out which — for
 * something that arrives unprompted every morning, that is how a useful thing becomes one
 * nobody opens.
 *
 * Tint is spent where there is consequence and nowhere else. Colouring every block would
 * make the page loud AND make the one that matters indistinguishable, which is the exact
 * failure this is fixing, only brighter.
 */

const TONE: Record<DigestTone, { label: string; accent: string; chip: string; card: string }> = {
  action: {
    label: 'text-[#6D28D9]',
    accent: 'bg-[#7C3AED]',
    chip: 'bg-[#7C3AED] text-white',
    card: 'border-l-[3px] border-[#7C3AED] bg-gradient-to-br from-[#F7F4FF] to-[#FBFAFF] shadow-soft',
  },
  risk: {
    label: 'text-[#B91C1C]',
    accent: 'bg-[#DC2626]',
    chip: 'bg-[#DC2626] text-white',
    card: 'border-l-[3px] border-[#DC2626] bg-gradient-to-br from-[#FEF3F2] to-[#FFFBFB] shadow-soft',
  },
  done: { label: 'text-[#047857]', accent: 'bg-[#10B981]', chip: 'bg-[#ECFDF5] text-[#047857]', card: '' },
  plan: { label: 'text-[#1D4ED8]', accent: 'bg-[#3B82F6]', chip: 'bg-[#EFF6FF] text-[#1D4ED8]', card: '' },
  caveat: { label: 'text-[#B45309]', accent: 'bg-[#F59E0B]', chip: 'bg-[#FFFBEB] text-[#B45309]', card: '' },
  note: { label: 'text-[#6B7280]', accent: 'bg-[#9CA3AF]', chip: 'bg-[#F3F4F6] text-[#4B5563]', card: '' },
}

function Section({ section, people }: { section: DigestSection; people: DigestPerson[] }) {
  const tone = TONE[section.tone]
  const boxed = section.tone === 'action' || section.tone === 'risk'

  return (
    <section className="mt-5 first:mt-0">
      {section.title && (
        <div className="mb-2 flex items-center gap-2">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.accent}`} />
          <h3 className={`text-[10.5px] font-bold uppercase tracking-[0.08em] ${tone.label}`}>
            {section.title}
          </h3>
          {boxed && section.items.length > 1 && (
            <span className={`rounded-full px-1.5 py-px text-[10px] font-bold ${tone.chip}`}>
              {section.items.length}
            </span>
          )}
        </div>
      )}

      <div className={boxed ? `rounded-r-xl rounded-bl-xl px-3.5 py-3 ${tone.card}` : ''}>
        {section.items.map((item, i) => (
          <div key={i} className={`flex gap-2.5 ${i > 0 ? 'mt-2' : ''}`}>
            {item.bullet && (
              <span className={`mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full ${tone.accent}`} />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] leading-[1.6] text-[#26272B]">
                {(() => {
                  const makers = makersIn(item.text, people)
                  return makers.length > 0
                    ? <span className="flex items-center"><Faces people={makers} /><MarkdownText content={item.text} /></span>
                    : <MarkdownText content={item.text} />
                })()}
              </div>
              {item.detail.map((d, j) => (
                <div key={j} className="mt-0.5 text-[12.5px] leading-[1.55] text-[#6B7280]">
                  <MarkdownText content={d} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function DigestView({ content, people = [] }: { content: string; people?: DigestPerson[] }) {
  const sections = parseDigest(content)

  // A digest with no recognisable sections still has to render. Prompts get reworded and
  // meeting briefs have their own shape, so an unparsed one is a styling miss — dropping
  // it would be a lost message.
  if (sections.length === 0) {
    return (
      <div className="text-[13.5px] leading-relaxed text-[#374151]">
        <MarkdownText content={content} />
      </div>
    )
  }

  return (
    <div>
      {sections.map((s, i) => (
        <Section key={`${s.title}-${i}`} section={s} people={people} />
      ))}
    </div>
  )
}
