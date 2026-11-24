/* Brand marks, drawn inline.
 *
 * A coloured dot beside a company name is not a logo - it reads as decoration, and the
 * "works with" strip only does its job if a buyer can find THEIR tool by its shape
 * without reading the row. These are simplified but faithful: right colours, right
 * silhouette, at 18px they resolve the way the real marks do.
 *
 * Inline rather than files because there is no image request to fail, nothing to
 * configure, and they inherit the page's own rendering. The Google apps share the G,
 * with the product named beside it, which is how Google itself distinguishes them.
 *
 * Outside the marketing route group because the login page needs them too - and the
 * login page is where a returning buyer looks hardest at whether this is a real product.
 */

type Props = { size?: number }

export function SlackMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5.5 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 0 1 4 0v5a2 2 0 1 1-4 0v-5z" fill="#E01E5A" />
      <path d="M9 5.5a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 0 1 0 4H4a2 2 0 1 1 0-4h5z" fill="#36C5F0" />
      <path d="M18.5 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 0 1-4 0V4a2 2 0 1 1 4 0v5z" fill="#2EB67D" />
      <path d="M15 18.5a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 0 1 0-4h5a2 2 0 1 1 0 4h-5z" fill="#ECB22E" />
    </svg>
  )
}

export function WhatsAppMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2z" />
      <path fill="#fff" d="M9.2 7.4c-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.7 2.8 4.3 3.8 2.1.8 2.6.7 3 .6.5 0 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3l-1.7-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a7 7 0 0 1-2-1.3 7.7 7.7 0 0 1-1.5-1.8c-.1-.2 0-.4.1-.5l.4-.5c.1-.2.2-.3.3-.5 0-.2 0-.3 0-.5l-.5-1.6z" />
    </svg>
  )
}

export function GmailMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 20" aria-hidden="true">
      <path fill="#4285F4" d="M2 18V6.2l3 2.2V18H2.9A.9.9 0 0 1 2 18z" />
      <path fill="#34A853" d="M19 18v-9.6l3-2.2V18a.9.9 0 0 1-.9.9H19z" />
      <path fill="#FBBC04" d="M19 3.2 12 8.4 5 3.2 2 5.4v.8l3 2.2V18h14V8.4l3-2.2v-.8l-3-2.2z" />
      <path fill="#EA4335" d="M5 18V8.4L2 6.2v-.8l3-2.2 7 5.2 7-5.2 3 2.2v.8l-3 2.2V18" opacity=".001" />
      <path fill="#C5221F" d="M2 5.4 5 3.2l7 5.2-3 2.2-7-5.2z" />
      <path fill="#EA4335" d="M22 5.4 19 3.2l-7 5.2 3 2.2 7-5.2z" />
    </svg>
  )
}

export function GoogleMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.6z" />
      <path fill="#34A853" d="M12 22.5c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10.5 10.5 0 0 0 12 22.5z" />
      <path fill="#FBBC04" d="M6.2 14.1a6.3 6.3 0 0 1 0-4v-2.7H2.7a10.5 10.5 0 0 0 0 9.4l3.5-2.7z" />
      <path fill="#EA4335" d="M12 5.8c1.5 0 2.9.5 4 1.5l3-3A10.5 10.5 0 0 0 2.7 7.4l3.5 2.7C7 7.6 9.3 5.8 12 5.8z" />
    </svg>
  )
}

export function LinkedInMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path fill="#fff" d="M7.6 9.6H5.1V19h2.5V9.6zM6.3 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM19 19h-2.5v-4.6c0-1.1-.4-1.9-1.4-1.9-.8 0-1.2.5-1.4 1V19H11.2s0-8.5 0-9.4h2.5v1.3c.3-.5 1-1.3 2.5-1.3 1.8 0 3.2 1.2 3.2 3.8V19z" />
    </svg>
  )
}

export function MetaMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 16" fill="none" aria-hidden="true">
      <path d="M2.4 10.6c0 2 .9 3.3 2.4 3.3 1.2 0 2-.6 3.4-3l1.8-3c.4-.7.8-1.3 1.1-1.8l1 1.7 2.2 3.7c1.5 2.4 2.3 2.4 3.2 2.4 1.6 0 2.5-1.4 2.5-3.6 0-4-2.4-8-5.3-8-1.5 0-2.8 1.1-3.9 2.8C9.8 3.3 8.6 2.3 7.2 2.3 4.4 2.3 2.4 6 2.4 10.6zm12-4.3c1-1.6 1.8-2.4 2.6-2.4 1.6 0 2.9 2.4 2.9 5.4 0 1.1-.4 1.8-1.1 1.8-.7 0-1-.4-2-2.1l-2.4-2.7zM7.4 4c.8 0 1.6.8 2.3 2L8 8.9c-1.2 2-1.6 2.4-2.3 2.4-.7 0-1.1-.6-1.1-1.7 0-2.9 1.4-5.6 2.8-5.6z"
            fill="#0866FF" />
    </svg>
  )
}

export function HubSpotMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M17.3 9.1V6.7a1.9 1.9 0 1 0-1.9-1.9v.2l-6 3.4a4.4 4.4 0 0 0-1.7-1V4.9a2 2 0 1 0-1.5 0v2.5a4.5 4.5 0 1 0 3.9 7.9l1.9 1.5a3.6 3.6 0 1 0 1-1.2l-1.9-1.5a4.4 4.4 0 0 0-.3-3.6l6-3.4h.5zM7 13.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm10.5 3.3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"
            fill="#FF7A59" />
    </svg>
  )
}

export function SalesforceMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 17" fill="none" aria-hidden="true">
      <path d="M9.8 2.4a4 4 0 0 1 6.6 1 4.9 4.9 0 0 1 6.5 4.6 4.7 4.7 0 0 1-6.7 4.3 3.7 3.7 0 0 1-5.1 1.3 4.2 4.2 0 0 1-7.8-1.3A3.8 3.8 0 0 1 4.6 5a4.4 4.4 0 0 1 5.2-2.6z"
            fill="#00A1E0" />
    </svg>
  )
}

export function MailchimpMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#FFE01B" />
      <path fill="#241C15" d="M8.4 8.4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7.2 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM12 17.4c-2.4 0-4.3-1.4-4.3-3h1.5c0 .7 1.2 1.5 2.8 1.5s2.8-.8 2.8-1.5h1.5c0 1.6-1.9 3-4.3 3z" />
    </svg>
  )
}

export function WordPressMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#21759B" />
      <path fill="#fff" d="M4.4 12a7.6 7.6 0 0 0 4.3 6.8L5.1 9A7.5 7.5 0 0 0 4.4 12zm12.7-.4c0-.9-.3-1.5-.6-2-.4-.6-.8-1.1-.8-1.7 0-.7.5-1.3 1.2-1.3h.1A7.6 7.6 0 0 0 5.9 8.2h.6l1.9-.1c.3 0 .3.4 0 .5l-.7.1 2.2 6.6 1.4-4-1-2.6-.7-.1c-.3 0-.3-.5.1-.5l1.9.1 1.9-.1c.3 0 .4.4 0 .5l-.7.1 2.2 6.5.6-2c.3-.9.5-1.6.5-2.2zM12.2 13l-1.8 5.2a7.6 7.6 0 0 0 4.6-.1l-2.8-5.1zm6.1-4a5.8 5.8 0 0 1-.5 2.8l-2.3 6.7A7.6 7.6 0 0 0 18.3 9z" />
    </svg>
  )
}

export function InstagramMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="igg" x1="2" y1="22" x2="22" y2="2">
          <stop offset="0" stopColor="#FFC107" />
          <stop offset=".5" stopColor="#F44336" />
          <stop offset="1" stopColor="#9C27B0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#igg)" />
      <circle cx="12" cy="12" r="4.4" stroke="#fff" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="#fff" />
    </svg>
  )
}

export function TikTokMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15.8 2h-2.9v14a2.5 2.5 0 1 1-2.5-2.5c.3 0 .5 0 .8.1v-3a5.5 5.5 0 1 0 4.6 5.4V8.6a6.6 6.6 0 0 0 3.9 1.2V6.9a3.8 3.8 0 0 1-3.9-3.8V2z"
            fill="#EE1D52" />
      <path d="M14.9 2.9h-2.9v14a2.5 2.5 0 1 1-2.5-2.5c.3 0 .5 0 .8.1v-3a5.5 5.5 0 1 0 4.6 5.4V9.5a6.6 6.6 0 0 0 3.9 1.2V7.8a3.8 3.8 0 0 1-3.9-3.8v-1z"
            fill="#69C9D0" opacity=".85" />
    </svg>
  )
}

export function XMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M17.6 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.1 21H2l7.3-8.3L2 3h6.4l4.4 5.9L17.6 3zm-1.1 16.1h1.7L7.6 4.8H5.8l10.7 14.3z" />
    </svg>
  )
}

export function PipedriveMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#017737" />
      <path fill="#fff" d="M12.6 6.6c-1.3 0-2.2.6-2.7 1.3l-.1-1.1H7.3c0 .6.1 1.3.1 2.2v9.4h2.5v-4.1c.4.5 1.2.9 2.2.9 2.2 0 4.2-1.7 4.2-4.5 0-2.5-1.6-4.1-3.7-4.1zm-.7 6.5c-.9 0-1.6-.6-1.8-1.4v-1.4c.2-.9.9-1.5 1.8-1.5 1.2 0 1.9 1 1.9 2.1 0 1.3-.7 2.2-1.9 2.2z" />
    </svg>
  )
}

export function ZohoMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="5" fill="#E42527" />
      <path fill="#fff" d="M6.5 7.5h11v1.9l-7.4 5.2h7.4v1.9h-11v-1.9l7.4-5.2H6.5V7.5z" />
    </svg>
  )
}

/** Google Analytics - Google's own icon (gstatic analytics-suite), in its two oranges. */
export function GoogleAnalyticsMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 192 192" aria-hidden="true">
      <path fill="#F9AB00" d="M130,29v132c0,14.77,10.19,23,21,23c10,0,21-7,21-23V30c0-13.54-10-22-21-22S130,17.33,130,29z" />
      <path fill="#E37400" d="M75,96v65c0,14.77,10.19,23,21,23c10,0,21-7,21-23V97c0-13.54-10-22-21-22S75,84.33,75,96z" />
      <circle fill="#E37400" cx="41" cy="163" r="21" />
    </svg>
  )
}

/** Google Search Console - Google's own icon (from the Search Console wordmark), in colour. */
export function SearchConsoleMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="3.5 3.5 33 33" aria-hidden="true">
      <path fill="#FBBC04" d="M11.081 30.527l-4.72 4.721a.933.933 0 0 1-1.317 0l-.292-.292a.933.933 0 0 1 0-1.316l4.72-4.721a.933.933 0 0 1 1.318 0l.291.291a.93.93 0 0 1 0 1.317z" />
      <path fill="#4285F4" d="M23.75 32.5h6.042a6.04 6.04 0 0 0 6.041-6.042v-16.25a6.04 6.04 0 0 0-6.041-6.041 6.04 6.04 0 0 0-6.042 6.041V32.5z" />
      <path fill="#FBBC04" d="M13.75 32.5a6.04 6.04 0 0 0 6.042-6.042 6.04 6.04 0 0 0-6.042-6.041 6.04 6.04 0 0 0-6.042 6.041A6.04 6.04 0 0 0 13.75 32.5z" />
      <path fill="#34A853" d="M27.97 32.5h-5.887a6.04 6.04 0 0 1-6.041-6.042v-7.916a6.04 6.04 0 0 1 6.041-6.042 6.04 6.04 0 0 1 6.042 6.042v13.804a.154.154 0 0 1-.154.154z" />
      <path fill="#1967D2" d="M28.125 32.346V18.542a6.042 6.042 0 0 0-4.375-5.807V32.5h4.22a.154.154 0 0 0 .155-.154z" />
      <path fill="#EA4335" d="M19.792 26.575a6.04 6.04 0 0 0-3.75-5.59v5.59c0 1.72.72 3.273 1.875 4.373a6.024 6.024 0 0 0 1.875-4.373z" />
    </svg>
  )
}

/** Reddit - Simple Icons (CC0), in the brand colour. */
export function RedditMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#FF4500" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
    </svg>
  )
}

/** Claude: the warm-orange sunburst - rays of uneven length around a point. */
export function ClaudeMark({ size = 18 }: Props) {
  const rays = [10, 8, 10.5, 7.5, 9.5, 8.5, 10.5, 7.5, 9.5, 8, 10, 8.5]
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {rays.map((len, i) => {
        const a = (i / rays.length) * Math.PI * 2
        return (
          <line
            key={i}
            x1={12 + Math.cos(a) * 2}
            y1={12 + Math.sin(a) * 2}
            x2={12 + Math.cos(a) * len}
            y2={12 + Math.sin(a) * len}
            stroke="#D97757"
            strokeWidth={2.1}
            strokeLinecap="round"
          />
        )
      })}
    </svg>
  )
}

/** ChatGPT: OpenAI's knot. */
export function ChatGPTMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5zm-9.66-4.13a4.47 4.47 0 0 1-.53-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65zM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.87zm16.6 3.86-5.84-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.68a.79.79 0 0 0-.4-.66zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.79.79 0 0 0-.39.68zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z"
      />
    </svg>
  )
}

/** Gemini: the four-point spark, blue into violet. */
export function GeminiMark({ size = 18 }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="gemini-mark" x1="3" y1="21" x2="21" y2="3" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1C7DFF" />
          <stop offset=".55" stopColor="#6E8BFF" />
          <stop offset="1" stopColor="#A66BFF" />
        </linearGradient>
      </defs>
      <path
        fill="url(#gemini-mark)"
        d="M12 2c.5 5.3 4.7 9.5 10 10-5.3.5-9.5 4.7-10 10-.5-5.3-4.7-9.5-10-10 5.3-.5 9.5-4.7 10-10z"
      />
    </svg>
  )
}
