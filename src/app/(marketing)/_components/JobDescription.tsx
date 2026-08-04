'use client'

import { Component, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

type Props = { markdown: string }

class MarkdownBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

/** Renders listing markdown; never lets a bad tree blank the apply page. */
export function JobDescription({ markdown }: Props) {
  const fallback = (
    <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{markdown}</pre>
  )
  return (
    <MarkdownBoundary fallback={fallback}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </MarkdownBoundary>
  )
}
