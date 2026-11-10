/**
 * Where a founder is in onboarding, kept across a full page load.
 *
 * Onboarding is one client page holding its step in React state, and two things wipe that
 * state mid-way: connecting a tool (the OAuth flow leaves the site and comes back) and a
 * plain refresh. Either one used to land the founder on the dashboard - the company already
 * exists after step 1, so the guard took them for someone who had finished - with the
 * teams half set up and the remaining steps unreachable.
 *
 * Keyed by company, so a second workspace never resumes the first one's progress.
 */

const KEY = 'orgos-onboarding-progress'

export interface OnboardingProgress {
  companyId: string
  step: number
  selectedIds: string[]
  companyName: string
}

export function saveOnboardingProgress(p: OnboardingProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* private mode or storage full: resuming falls back to step 2 */
  }
}

export function loadOnboardingProgress(companyId: string): OnboardingProgress | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<OnboardingProgress>
    if (p.companyId !== companyId || typeof p.step !== 'number') return null
    return {
      companyId,
      step: p.step,
      selectedIds: Array.isArray(p.selectedIds) ? p.selectedIds.map(String) : [],
      companyName: typeof p.companyName === 'string' ? p.companyName : '',
    }
  } catch {
    return null
  }
}

export function clearOnboardingProgress(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
}

/**
 * The step to resume at: the saved one, but never step 1 (the company exists) and never
 * past the review steps - Launch is a click, not a place to land.
 */
export function resumeStep(saved: OnboardingProgress | null, totalSteps: number): number {
  const step = saved?.step ?? 2
  // Progress saved when onboarding had seven steps can name one that no longer exists.
  return Math.min(Math.max(step, 2), totalSteps)
}
