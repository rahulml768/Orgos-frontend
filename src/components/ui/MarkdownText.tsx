import React from 'react'

// Renders inline markdown: **bold** and `code`.
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const re = /\*\*(.+?)\*\*|`([^`]+?)`/g
  let last = 0
  let m: RegExpExecArray | null
  let idx = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    if (m[1] !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-b${idx}`} className="font-semibold text-gray-900">{m[1]}</strong>)
    } else if (m[2] !== undefined) {
      nodes.push(
        <code key={`${keyPrefix}-c${idx}`} className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px] text-gray-800">
          {m[2]}
        </code>,
      )
    }
    last = re.lastIndex
    idx += 1
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

export function MarkdownText({ content, className }: { content: string; className?: string }) {
  const lines = content.split('\n')
  return (
    <div className={`space-y-1.5 ${className ?? ''}`}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd()
        if (!line.trim()) return <div key={i} className="h-1.5" />

        const numMatch = line.match(/^\s*(\d+)\.\s+(.*)$/)
        if (numMatch) {
          return (
            <div key={i} className="flex gap-2.5">
              <span className="shrink-0 font-semibold text-gray-400">{numMatch[1]}.</span>
              <span className="flex-1 text-gray-700">{renderInline(numMatch[2], `l${i}`)}</span>
            </div>
          )
        }

        const bulletMatch = line.match(/^\s*[-•*]\s+(.*)$/)
        if (bulletMatch) {
          return (
            <div key={i} className="flex gap-2.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
              <span className="flex-1 text-gray-700">{renderInline(bulletMatch[1], `l${i}`)}</span>
            </div>
          )
        }

        const headingMatch = line.match(/^#{1,4}\s+(.*)$/)
        if (headingMatch) {
          return (
            <p key={i} className="pt-1 text-[15px] font-semibold text-gray-900">
              {renderInline(headingMatch[1], `l${i}`)}
            </p>
          )
        }

        return (
          <p key={i} className="text-gray-700">
            {renderInline(line, `l${i}`)}
          </p>
        )
      })}
    </div>
  )
}
