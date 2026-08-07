/**
 * Splitting a digest back into the sections it was written in.
 *
 * Alex is asked for a digest with labelled parts — what he DID, what comes NEXT, what
 * NEEDS the founder, what he ASSUMED — and he writes them. Then the app fed the whole blob
 * to a markdown renderer, which threw the labels away and produced a grey wall. So the one
 * question a founder opens a check-in to answer — "is there anything here for ME?" — could
 * only be answered by reading all of it.
 *
 * This is not sniffing natural language for keywords. The headings are OUR OWN protocol:
 * the prompt asks for them by name and the model writes them back. Even so, a heading is
 * matched by SHAPE — a whole line that is bold — rather than against a list of titles: the
 * daily digest, the weekly review and the meeting briefs all use different ones, and a
 * title list would silently stop recognising a section the day someone reworded a prompt.
 * The known titles only pick the TONE, and anything unrecognised still renders.
 *
 * Mirrors `app/services/digest_format.py`, which does the same job for the email. Two
 * implementations because the alternative is the server sending pre-rendered HTML into the
 * app, and a digest that arrives as markup cannot be restyled, searched or collapsed here.
 */

export type DigestTone = 'action' | 'risk' | 'done' | 'plan' | 'caveat' | 'note'

export interface DigestItem {
  bullet: boolean
  text: string
  /** Indented continuations — the "is waiting on:" under a risk, kept with its finding. */
  detail: string[]
  /**
   * The text after a heading's dash, which INTRODUCES the section rather than being an
   * item in it. Flagged so the "needs you" count doesn't include a description and put a
   * number on the chip that the body then contradicts.
   */
  lead?: boolean
}

export interface DigestSection {
  title: string
  tone: DigestTone
  items: DigestItem[]
}

/** A whole line that is nothing but bold, with an optional bullet before and " - tail" after. */
const HEADING = /^\s*[•\-*]?\s*\*\*?([^*\n]{2,60}?)\*\*?\s*(?:[-–—]\s*(.*))?$/
/** Shouted headings the signals write ("AT RISK - …") — Python wrote those, not Alex. */
const SHOUTED = /^\s*([A-Z][A-Z' ]{3,40})\s*[-–—:]\s*(.*)$/
const BULLET = /^\s*[-•*⚠✗▸·⛔▶]\s+/

const TONES: Record<string, DigestTone> = {
  did: 'done',
  next: 'plan',
  'needs you': 'action',
  assumed: 'caveat',
  'at risk': 'risk',
  'the run-up': 'plan',
  risks: 'risk',
  opportunities: 'plan',
}

/**
 * The tone for a heading, tolerant of how it happens to be worded.
 *
 * Matched by CONTAINMENT rather than equality, because the prompt keeps being tuned and
 * the headings move with it — "Did" becomes "What I did", "Needs you" becomes "What needs
 * you". Each of those is an improvement to the digest, and an exact-match lookup would
 * answer every one of them by quietly dropping the section to the neutral tone. A styling
 * rule that stops applying is worse than one that never did: nothing fails, the founder
 * just gets a greyer page and nobody finds out why.
 *
 * Longest key first, so "risks" can't be claimed by a shorter key contained in it.
 */
function toneFor(title: string): DigestTone {
  const key = title.trim().toLowerCase().replace(/^\d+[.)]\s*/, '')
  const known = Object.keys(TONES).sort((a, b) => b.length - a.length)
  for (const k of known) {
    if (key.includes(k)) return TONES[k]
  }
  return 'note'
}

/**
 * A bold run that is really a sentence. "*Landing page* is blocked" matches the heading
 * shape and is not one; the tell is length and end punctuation, because nobody writes a
 * section called "We should talk to the designer." A sentence that slips through renders
 * as an empty section — ugly, and much cheaper than losing a real one.
 */
function looksLikeProse(line: string): boolean {
  const s = line.trim().replace(/^[•*\-\s]+|[\s]+$/g, '')
  return s.length > 60 || /[.!?]$/.test(s)
}

export function parseDigest(raw: string): DigestSection[] {
  const sections: DigestSection[] = []
  let current: DigestSection = { title: '', tone: 'note', items: [] }

  const push = () => {
    if (current.title || current.items.length) sections.push(current)
  }

  for (const line of (raw || '').split('\n')) {
    if (!line.trim()) continue

    let title: string | null = null
    let tail = ''

    const h = HEADING.exec(line)
    if (h && !looksLikeProse(line)) {
      title = h[1].trim()
      tail = (h[2] || '').trim()
    } else {
      const s = SHOUTED.exec(line)
      if (s) {
        title = s[1].trim().replace(/\b\w/g, c => c.toUpperCase()).replace(/\B\w/g, c => c.toLowerCase())
        tail = (s[2] || '').trim()
      }
    }

    if (title) {
      push()
      current = { title, tone: toneFor(title), items: [] }
      if (tail) current.items.push({ bullet: false, text: tail, detail: [], lead: true })
      continue
    }

    const bullet = BULLET.test(line)
    const nested = /^\s{3,}/.test(line) && !bullet
    const text = line.replace(/^\s*[-•*]\s+/, '').trim()

    if (nested && current.items.length) {
      current.items[current.items.length - 1].detail.push(text)
      continue
    }
    current.items.push({ bullet, text, detail: [] })
  }

  push()
  return sections.filter(s => s.title || s.items.length)
}

/**
 * How many things in here actually need the founder.
 *
 * Shown on the collapsed strip so the dashboard answers "do I have to open this?" without
 * being opened. A quiet day saying so up front is the whole point — if every check-in
 * looks equally urgent, none of them do.
 */
export function actionCount(sections: DigestSection[]): number {
  return sections
    .filter(s => s.tone === 'action' || s.tone === 'risk')
    .reduce((n, s) => n + s.items.filter(i => i.text.trim() && !i.lead).length, 0)
}
