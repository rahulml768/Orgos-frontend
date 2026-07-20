import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PageGlow } from '../../_components/PageGlow'
import { getPost, postImageUrl } from '../data'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: 'Post not found' }
  const description = post.meta_description ?? post.excerpt ?? undefined
  const image = post.og_image_path ? postImageUrl(post.slug) : undefined
  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title, description, url: `/blog/${post.slug}`, type: 'article',
      ...(image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}),
    },
    ...(image ? { twitter: { card: 'summary_large_image', images: [image] } } : {}),
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  const published = post.published_at
    ? new Date(post.published_at).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : null

  return (
    <div className="orgos-site">
      <PageGlow />
      <article className="blog-post">
        <Link href="/blog" className="blog-post__back">
          ← All posts
        </Link>

        <header className="blog-post__head">
          <h1>{post.title}</h1>
          <p className="blog-post__meta">
            {post.author ? `${post.author}` : ''}
            {post.author && published ? ' · ' : ''}
            {published}
          </p>
        </header>

        {post.og_image_path && (
          // eslint-disable-next-line @next/next/no-img-element -- served by the API, not a
          // static asset the image optimiser can resolve at build time.
          <img
            src={postImageUrl(post.slug)}
            alt=""
            className="blog-post__image"
            width={1200}
            height={630}
          />
        )}

        <div className="blog-post__body">
          {/* Raw HTML is deliberately not enabled: this content is written by agents,
              and rendering arbitrary markup from a generated source invites trouble
              that markdown alone cannot cause. */}
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.body_markdown ?? ''}</ReactMarkdown>
        </div>

        {/* The post is the top of the funnel, so it ends where the reader can act —
            and the link carries the slug, which is how attribution knows which post
            produced the lead. */}
        <aside className="blog-post__cta">
          <h3>See this running on your own work</h3>
          <p>
            We&rsquo;ll show you a real department doing your actual job — the plan, the
            work produced, and where a person signs off.
          </p>
          <Link
            href={`/demo?utm_source=blog&utm_medium=post&utm_campaign=${post.slug}`}
            className="blog-post__cta-button"
          >
            Request a demo
          </Link>
        </aside>
      </article>
    </div>
  )
}
