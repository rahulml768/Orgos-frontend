/**
 * Reads published posts from the backend.
 *
 * Server-side only: the workspace id stays out of the browser bundle, exactly as the
 * demo form does. Only published posts are exposed by that endpoint, so a draft cannot
 * leak by guessing a URL.
 */

export type BlogPost = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  author: string | null
  published_at: string | null
  keywords: string[] | null
  body_markdown?: string
  meta_description?: string | null
  og_image_path?: string | null
}

/** Public URL for a post's image. Served through the post, so only images that a
 *  published post points at are reachable - the asset library stays private. */
export function postImageUrl(slug: string): string {
  return `${API}/blog/public/${WORKSPACE_ID}/${slug}/image`
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const WORKSPACE_ID = process.env.ORGOS_COMPANY_ID ?? ''

export async function listPosts(): Promise<BlogPost[]> {
  if (!WORKSPACE_ID) return []
  try {
    const res = await fetch(`${API}/blog/public/${WORKSPACE_ID}`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return []
    const body = await res.json()
    return (body?.data ?? []) as BlogPost[]
  } catch {
    // A blog that can't reach the API should render empty, not crash the marketing site.
    return []
  }
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  if (!WORKSPACE_ID) return null
  try {
    const res = await fetch(`${API}/blog/public/${WORKSPACE_ID}/${slug}`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    const body = await res.json()
    return (body?.data ?? null) as BlogPost | null
  } catch {
    return null
  }
}
