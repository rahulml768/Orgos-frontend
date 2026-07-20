/** Published landing pages, read server-side (workspace id stays off the client). */

export type LandingPageContent = {
  headline?: string
  subhead?: string
  sections?: { heading?: string; body?: string }[]
  objections?: { objection?: string; answer?: string }[]
  trust_elements?: string[]
  cta?: string
}

export type LandingPage = {
  id: string
  slug: string
  title: string
  offer: string | null
  goal: string | null
  meta_description: string | null
  content: LandingPageContent
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const WORKSPACE_ID = process.env.ORGOS_COMPANY_ID ?? ''

export async function getLandingPage(slug: string): Promise<LandingPage | null> {
  if (!WORKSPACE_ID) return null
  try {
    const res = await fetch(`${API}/pages/public/${WORKSPACE_ID}/${slug}`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    const body = await res.json()
    return (body?.data ?? null) as LandingPage | null
  } catch {
    return null
  }
}
