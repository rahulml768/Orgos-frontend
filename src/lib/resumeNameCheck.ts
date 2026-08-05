/** Client-side résumé filename vs applicant name — mirrors backend check for instant feedback. */

const GENERIC = new Set([
  'resume', 'cv', 'curriculum', 'vitae', 'my', 'the', 'final', 'updated',
  'new', 'copy', 'document', 'file', 'application', 'job', 'profile',
])

function nameTokens(text: string, minLen = 2): string[] {
  const normalized = text.replace(/([a-z])([A-Z])/g, '$1 $2')
  return (normalized.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    t => t.length >= minLen && !GENERIC.has(t),
  )
}

function tokensOverlap(applicant: string[], other: string[]): boolean {
  return applicant.some(a =>
    other.some(o => a === o || (a.length >= 3 && o.includes(a)) || (o.length >= 3 && a.includes(o))),
  )
}

export function checkResumeNameMatch(applicantName: string, filename: string): string | null {
  const applicant = nameTokens(applicantName, 2)
  if (!applicant.length) return null

  const stem = filename.replace(/\.[^.]+$/, '')
  const fileTokens = nameTokens(stem, 3)
  if (!fileTokens.length) return null

  if (tokensOverlap(applicant, fileTokens)) return null

  const foreign = fileTokens.filter(
    f => !applicant.some(a => a === f || a.includes(f) || f.includes(a)),
  )
  if (!foreign.length) return null

  const who = foreign.slice(0, 2).map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(' ')
  const first = applicantName.trim().split(/\s+/)[0] || 'you'
  return `The résumé filename looks like it belongs to ${who}, not ${first}. Please upload your own résumé.`
}
