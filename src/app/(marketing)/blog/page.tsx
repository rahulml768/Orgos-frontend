import type { Metadata } from 'next'
import Link from 'next/link'
import { PageGlow } from '../_components/PageGlow'
import { listPosts } from './data'

// An empty index ("No posts yet") is a thin page - kept out of the index until the first
// post exists, so it can't drag down how Google rates the rest of the site.
export async function generateMetadata(): Promise<Metadata> {
  const posts = await listPosts().catch(() => [])
  return {
    title: 'Blog - how AI departments actually run',
    description:
      'Notes from building Zavorik: what AI agents do well inside a company, where humans stay in the loop, and what breaks when you let software run a department.',
    alternates: { canonical: '/blog' },
    ...(posts.length === 0 && { robots: { index: false, follow: true } }),
  }
}

// Published posts change when someone approves one, so the list is revalidated on a
// short interval rather than baked in at build time.
export const revalidate = 300

export default async function BlogIndex() {
  const posts = await listPosts()

  return (
    <div className="orgos-site">
      <PageGlow />
      <section className="blog-index">
        <header className="blog-index__head">
          <h1>Blog</h1>
          <p>Notes from building an AI company - what works, what doesn&rsquo;t, and why.</p>
        </header>

        {posts.length === 0 ? (
          <p className="blog-index__empty">No posts yet. The first one is being written.</p>
        ) : (
          <ul className="blog-list">
            {posts.map(post => (
              <li key={post.id} className="blog-card">
                <Link href={`/blog/${post.slug}`}>
                  <h2>{post.title}</h2>
                  {post.excerpt && <p>{post.excerpt}</p>}
                  <span className="blog-card__meta">
                    {post.author ? `${post.author} · ` : ''}
                    {post.published_at
                      ? new Date(post.published_at).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })
                      : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
