import React from 'react'

// Renders inline markdown: **bold**, *italic*, [link](url) and `code`. Bold is matched
// before italic (a `**` must win over a lone `*`), and italic forbids an inner asterisk so
// it never eats into a bold run. Missing italic was why whole lines wrapped in single
// asterisks - "*Report files attached: …*", "*Thin content*" - showed their raw stars.
// A bare URL is a link too - "Continue this: https://agentra.live/chat/…" sat in an update as
// text you could only copy. Our own site's links stay in the tab, shown as their path.
const OWN_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || 'https://agentra.live').replace(/\/+$/, '')

function bareLink(url: string, key: string): React.ReactNode {
  const own = url.startsWith(OWN_ORIGIN + '/')
  const label = own ? url.slice(OWN_ORIGIN.length) : url.replace(/^https?:\/\//, '')
  return (
    <a key={key} href={own ? url.slice(OWN_ORIGIN.length) : url} title={url}
       {...(own ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
       className="break-all text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]">
      {label.length > 48 ? `${label.slice(0, 47)}…` : label}
    </a>
  )
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  // The last alternative is a bare URL; it stops before trailing punctuation that ends a sentence.
  const re = /\*\*(.+?)\*\*|\*([^*\n]+?)\*|`([^`]+?)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"])/g
  let last = 0
  let m: RegExpExecArray | null
  let idx = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    if (m[1] !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-b${idx}`} className="font-semibold text-gray-900">{m[1]}</strong>)
    } else if (m[2] !== undefined) {
      nodes.push(<em key={`${keyPrefix}-i${idx}`} className="italic text-inherit">{m[2]}</em>)
    } else if (m[3] !== undefined) {
      nodes.push(
        <code key={`${keyPrefix}-c${idx}`} className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px] text-gray-800">
          {m[3]}
        </code>,
      )
    } else if (m[4] !== undefined && m[5] !== undefined) {
      nodes.push(
        <a key={`${keyPrefix}-l${idx}`} href={m[5]} target="_blank" rel="noopener noreferrer"
           className="text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]">
          {m[4]}
        </a>,
      )
    } else if (m[6] !== undefined) {
      nodes.push(bareLink(m[6], `${keyPrefix}-u${idx}`))
    }
    last = re.lastIndex
    idx += 1
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

// Any line belonging to a pipe table. Deliberately does NOT require the closing "|":
// text streams in a character at a time, so the row being typed right now is always
// half-written. Demanding a complete row makes every in-progress row fail the match and
// fall through to plain text - which is why a streaming table showed its last line as
// raw "| Built-in features| Event loop, modu". Accept the partial row and render it in
// the table; the next token completes it.
const TABLE_LINE = /^\s*\|/
// The separator under the header: |---|:--:|
const TABLE_DIVIDER = /^\s*\|[\s:|-]+\|?\s*$/

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(c => c.trim())

// Short cells (a name, a domain, an email) stay on one line; long ones wrap at a
// readable width instead of being squeezed to a word per line.
const fit = (cell: string) =>
  cell.length <= 28 ? 'whitespace-nowrap' : 'min-w-[14rem] max-w-[24rem]'

function Table({ head, body, keyPrefix }: { head: string[]; body: string[][]; keyPrefix: string }) {
  // Wide comparison tables must scroll inside their own box - never push the chat
  // column sideways. `contain: inline-size` keeps the box at the column's width even
  // inside flex parents that would otherwise grow to the table and clip it, and the
  // cells keep a readable minimum width: squeezed to fit, a nine-column prospect list
  // wrapped one word per line and still ran off the right edge.
  return (
    <div className="my-2 w-full overflow-x-auto rounded-[10px] border border-[#E8E8EC] [contain:inline-size]">
      <table className="min-w-full border-collapse text-[13.5px]">
        <thead>
          <tr className="bg-[#FAFAFA]">
            {head.map((cell, i) => (
              <th
                key={`${keyPrefix}-h${i}`}
                className={`${fit(cell)} border-b border-[#E8E8EC] px-3 py-2 text-left align-bottom font-semibold text-[#0D0D0D]`}
              >
                {renderInline(cell, `${keyPrefix}-h${i}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={`${keyPrefix}-r${r}`} className="border-b border-[#F4F4F5] last:border-0">
              {row.map((cell, c) => (
                <td key={`${keyPrefix}-r${r}c${c}`} className={`${fit(cell)} px-3 py-2 align-top text-[#3F3F46]`}>
                  {renderInline(cell, `${keyPrefix}-r${r}c${c}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function MarkdownText({ content, className }: { content: string; className?: string }) {
  const lines = content.split('\n')

  // Pull out pipe tables first. Without this a table renders as a wall of literal "|"
  // characters - which is exactly what a reader sees as broken output.
  const blocks: React.ReactNode[] = []
  const plain: { line: string; i: number }[] = []

  const flushPlain = () => {
    for (const { line, i } of plain) blocks.push(renderLine(line, i))
    plain.length = 0
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd()

    // Any run of consecutive lines starting with "|" is a table. We don't wait for the
    // |---| divider to prove it: mid-stream the divider hasn't arrived yet, and holding
    // out for it is what let raw pipes leak onto the screen. First line is the header,
    // dividers are dropped, the rest are rows - so the table builds up row by row as the
    // answer types itself out.
    if (TABLE_LINE.test(line)) {
      flushPlain()
      const rows: string[][] = []
      let j = i
      for (; j < lines.length; j++) {
        const raw = lines[j].trimEnd()
        if (!TABLE_LINE.test(raw)) {
          // A blank line between rows does not end the table. Models often put one after
          // every row of a wide table, and each row then rendered as its own one-row table
          // - the data row bold, as if it were a header, in a separate box. It ends only
          // when the next pipe line opens a NEW table (its own |---| divider follows it).
          if (raw.trim() || rows.length === 0) break
          let k = j
          while (k < lines.length && !lines[k].trim()) k++
          const next = k < lines.length ? lines[k].trimEnd() : ''
          if (!TABLE_LINE.test(next) || TABLE_DIVIDER.test((lines[k + 1] ?? '').trimEnd())) break
          j = k - 1
          continue
        }
        if (TABLE_DIVIDER.test(raw)) continue
        rows.push(splitRow(raw))
      }
      if (rows.length > 0) {
        const head = rows[0]
        // Pad the row still being typed out to the header's width, so the table doesn't
        // visibly reflow its columns with every token that lands.
        const body = rows.slice(1).map(r =>
          r.length < head.length ? [...r, ...Array(head.length - r.length).fill('')] : r,
        )
        blocks.push(<Table key={`t${i}`} head={head} body={body} keyPrefix={`t${i}`} />)
      }
      i = j - 1
      continue
    }
    plain.push({ line, i })
  }
  flushPlain()

  return <div className={`space-y-1.5 ${className ?? ''}`}>{blocks}</div>
}

function renderLine(raw: string, i: number): React.ReactNode {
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
}
