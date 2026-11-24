'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Check, Copy } from 'lucide-react'
import { SITE } from '@/lib/site'
import { ChatGPTMark, ClaudeMark, GeminiMark } from '@/components/brand/logos'
import { avatarUrl } from './agentRoster'

/**
 * Agentra inside Claude and ChatGPT - the homepage section for the MCP connector.
 *
 * Light and compact on purpose: it is one more place Alex can be reached, beside the
 * WhatsApp section that follows, not a second hero. Every line is something the
 * connector does today (backend app/mcp); the exchange is labelled as an example.
 */
export function ConnectorBand() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(SITE.mcpUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the link is on screen to select by hand.
    }
  }

  return (
    <section className="zx-connector warm-container" aria-labelledby="zx-connector-title">
      <div className="zx-connector-copy">
        <div className="zx-connector-apps">
          <span><ClaudeMark size={18} /> Claude</span>
          <span><ChatGPTMark size={18} /> ChatGPT</span>
          <span><GeminiMark size={18} /> Gemini</span>
        </div>
        <h2 id="zx-connector-title">
          Work in Claude, ChatGPT or Gemini? <em>Alex comes with you.</em>
        </h2>
        <p>
          Add Agentra as a connector and ask for work from the chat you already use. Alex hands it to
          the right department. Anything that goes out still waits for your approval in Agentra.
        </p>

        <div className="zx-connector-link">
          <code>{SITE.mcpUrl}</code>
          <button type="button" onClick={() => void copy()}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="zx-connector-how">
          Add it as a <strong>custom connector</strong> (Claude, ChatGPT) or <strong>custom app</strong> (Gemini),
          sign in to Agentra, press Allow.
        </p>
      </div>

      <div className="zx-connector-chat" aria-label="Example: asking Alex for work from Claude">
        <div className="zx-connector-chat-head">
          <ClaudeMark size={18} />
          <strong>Claude</strong>
          <span>Example</span>
        </div>
        <div className="zx-connector-msgs">
          <p className="me">Ask Agentra to set up a 3-email welcome sequence. First one Tuesday at 10.</p>
          <div className="zx-connector-alex">
            <Image src={avatarUrl('alex')} alt="" width={30} height={30} />
            <div>
              <strong>Alex <span>· Agentra</span></strong>
              <p>
                Done. Elliot in Marketing wrote all three and queued them for Tuesday, Thursday and the
                following Monday at 10:00.
              </p>
              <div className="zx-connector-pending">3 approvals waiting for you in Agentra</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
