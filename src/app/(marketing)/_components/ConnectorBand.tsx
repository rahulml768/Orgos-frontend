'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Copy, ShieldCheck, UserCheck, Unplug } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { SITE } from '@/lib/site'
import { AgentraMark } from '@/components/brand/AgentraMark'

/**
 * Agentra inside Claude and ChatGPT - the homepage band for the MCP connector.
 *
 * Every line here is something the connector does today (backend app/mcp): ask Alex,
 * read approvals, tasks and documents; approving stays in Agentra. The example
 * conversation is labelled as one. Keep it that way: this band is the promise, and the
 * connector is what keeps it.
 */
export function ConnectorBand() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(SITE.mcpUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked (http, old browser): the link is on screen to select by hand.
    }
  }

  return (
    <section className="zx-connector warm-container" aria-labelledby="zx-connector-title">
      <div className="zx-connector-band">
        <div className="zx-connector-copy">
          <span className="warm-eyebrow">NEW · CLAUDE &amp; CHATGPT</span>
          <h2 id="zx-connector-title">
            Your whole organization, <em>inside the assistant you already use.</em>
          </h2>
          <p>
            Add Agentra to Claude or ChatGPT with one link. Ask for the work there - Alex hands it to
            the right department - and anything that goes out still waits for your approval.
          </p>

          <div className="zx-connector-link">
            <code>{SITE.mcpUrl}</code>
            <button type="button" onClick={() => void copy()}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>

          <ol className="zx-connector-steps">
            <li><span>1</span>Copy the link</li>
            <li><span>2</span>Add it as a custom connector in Claude or ChatGPT</li>
            <li><span>3</span>Sign in to Agentra and press Allow</li>
          </ol>

          <ul className="zx-connector-points">
            <li><ShieldCheck size={16} aria-hidden="true" /> Approvals stay with you, in Agentra</li>
            <li><UserCheck size={16} aria-hidden="true" /> It sees only what your role can see</li>
            <li><Unplug size={16} aria-hidden="true" /> Disconnect any time from Settings</li>
          </ul>

          <Link className="zx-connector-cta" href={ROUTES.SIGNUP}>
            Get your workspace <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="zx-connector-chat" aria-label="Example: asking Agentra for work from an AI assistant">
          <div className="zx-connector-chat-head">
            <span className="zx-dot" /><span className="zx-dot" /><span className="zx-dot" />
            <em>Example conversation</em>
          </div>
          <div className="zx-connector-msgs">
            <p className="me">Ask Agentra to set up a 3-email welcome sequence for new signups. First one Tuesday at 10.</p>
            <div className="zx-connector-tool">
              <AgentraMark size={16} />
              <span>Agentra · ask_alex</span>
              <i>done</i>
            </div>
            <p className="them">
              Elliot in Marketing wrote all three emails and queued them for Tuesday, Thursday and the
              following Monday at 10:00. <strong>3 approvals are waiting for you in Agentra.</strong>
            </p>
            <div className="zx-connector-approve">
              <div>
                <strong>Welcome email 1</strong>
                <span>New signups · Tue 10:00</span>
              </div>
              <b>Review in Agentra</b>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
