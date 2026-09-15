import type { Approval } from '@/types'

export type Keyword = { text: string; match_type: string }
export type AdGroup = { name: string; final_url: string; keywords: Keyword[]; headlines: string[]; descriptions: string[] }
export type Sitelink = { text: string; final_url: string; description1?: string; description2?: string }
export type LeadForm = {
  fields: string[]; privacy_policy_url: string; headline: string; description: string
  business_name?: string; call_to_action?: string; call_to_action_text?: string
  thank_you_headline?: string; thank_you_description?: string
}
export type SiteImage = { url: string; source?: string; width?: number; height?: number }
export const leadFields = ['FULL_NAME', 'FIRST_NAME', 'LAST_NAME', 'EMAIL', 'PHONE_NUMBER', 'POSTAL_CODE', 'CITY', 'REGION', 'COUNTRY', 'WORK_EMAIL', 'COMPANY_NAME', 'WORK_PHONE', 'JOB_TITLE']

export type AdsCampaignEdit = {
  platform: string; campaign_name: string; campaign_type: string; objective: string
  budget: string; budget_currency: string; budget_period: string; locationsText: string
  language: string; bidding_strategy: string; target_cpa: string; conversion_goal: string
  audience: string; creative_angle: string; landing_url: string
  keywordsText: string; headlinesText: string; descriptionsText: string
  long_headline: string; business_name: string; ad_groups: AdGroup[]
  sitelinks: Sitelink[]; calloutsText: string; lead_form: LeadForm | null
  site_images: Record<string, SiteImage>; status: string
}

export function lines(value: unknown): string[] {
  return (Array.isArray(value) ? value.map(String) : typeof value === 'string' ? value.split('\n') : [])
    .map(s => s.trim()).filter(Boolean)
}
function objects(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(x => x && typeof x === 'object') : []
}
export function keywordText(keywords: Keyword[]): string {
  return keywords.map(k => k.match_type === 'EXACT' ? `[${k.text}]` : k.match_type === 'BROAD' ? k.text : `"${k.text}"`).join('\n')
}
export function parseKeywords(value: string): Keyword[] {
  return lines(value).map(s => s.startsWith('[') && s.endsWith(']')
    ? { text: s.slice(1, -1), match_type: 'EXACT' }
    : s.startsWith('"') && s.endsWith('"') ? { text: s.slice(1, -1), match_type: 'PHRASE' }
      : { text: s, match_type: 'BROAD' })
}

/** Currency comes from the account. This parses an amount, never an exchange rate. */
export function parseBudget(value: string, currency: string): number | null {
  let s = value.trim().toUpperCase().replace(/,/g, '')
  const code = currency.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(code)) return null
  const symbols: Record<string, string[]> = { '₹': ['INR'], '$': ['USD', 'AUD', 'CAD', 'SGD', 'HKD', 'NZD'], '€': ['EUR'], '£': ['GBP'] }
  for (const [symbol, allowed] of Object.entries(symbols)) {
    if (s.includes(symbol) && !allowed.includes(code)) return null
    s = s.split(symbol).join('')
  }
  s = s.replace(new RegExp(`\\b${code}\\b`, 'g'), '').trim()
  const match = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(K|M|L|LAC|LAKH|CR|CRORE)?$/)
  if (!match) return null
  const n = Number(match[1]) * ({ K: 1e3, M: 1e6, L: 1e5, LAC: 1e5, LAKH: 1e5, CR: 1e7, CRORE: 1e7 }[match[2]] ?? 1)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function editFromApproval(ap: Approval): AdsCampaignEdit {
  const original = ap.payload ?? {}
  const saved = original.edited_inputs && typeof original.edited_inputs === 'object' ? original.edited_inputs : {}
  const p: Record<string, unknown> = { ...original, ...saved, budget_currency: original.budget_currency, status: original.status }
  const str = (key: string, fallback = '') => String(p[key] ?? fallback)
  const lf = p.lead_form && typeof p.lead_form === 'object' ? p.lead_form as LeadForm & { questions?: string[] } : null
  const images: Record<string, SiteImage> = {}
  if (p.site_images && typeof p.site_images === 'object') {
    for (const [slot, pic] of Object.entries(p.site_images)) {
      if (typeof pic === 'string') images[slot] = { url: pic }
      else if (pic && typeof pic === 'object' && 'url' in pic) images[slot] = pic as SiteImage
    }
  }
  return {
    platform: str('platform', 'google_ads'), campaign_name: str('campaign_name', str('objective')),
    campaign_type: str('campaign_type', 'search'), objective: str('objective', str('goal')),
    budget: str('budget'), budget_currency: str('budget_currency', str('platform', 'google_ads') === 'google_ads' ? '' : 'USD').toUpperCase(), budget_period: str('budget_period'),
    locationsText: lines(p.locations).join('\n') || str('targeting'),
    language: str('language', 'en'), bidding_strategy: str('bidding_strategy', 'manual_cpc'),
    target_cpa: str('target_cpa'), conversion_goal: str('conversion_goal'),
    audience: str('audience'), creative_angle: str('creative_angle'),
    landing_url: str('landing_url', str('final_url', str('website'))),
    keywordsText: lines(p.keywords).join('\n'), headlinesText: lines(p.headlines).join('\n'),
    descriptionsText: lines(p.descriptions).join('\n'), long_headline: str('long_headline'), business_name: str('business_name'),
    ad_groups: objects(p.ad_groups).map(g => ({
      ...g, name: String(g.name ?? ''), final_url: String(g.final_url ?? ''),
      keywords: Array.isArray(g.keywords) ? g.keywords.map(k => typeof k === 'string'
        ? { text: k, match_type: 'PHRASE' } : { text: String(k.text ?? ''), match_type: String(k.match_type ?? 'PHRASE').toUpperCase() }) : [],
      headlines: lines(g.headlines).length ? lines(g.headlines) : lines(p.headlines),
      descriptions: lines(g.descriptions).length ? lines(g.descriptions) : lines(p.descriptions),
    })),
    sitelinks: objects(p.sitelinks).map(s => ({ ...s, text: String(s.text ?? s.link_text ?? ''), final_url: String(s.final_url ?? s.url ?? '') })),
    calloutsText: lines(p.callouts).join('\n'),
    lead_form: lf ? { ...lf, business_name: lf.business_name || str('business_name'), fields: lines(lf.fields ?? lf.questions), privacy_policy_url: lf.privacy_policy_url ?? '', headline: lf.headline ?? '', description: lf.description ?? '' } : null,
    site_images: images, status: str('status', 'PAUSED').toUpperCase(),
  }
}

export function adsEditsToPayload(e: AdsCampaignEdit): Record<string, unknown> {
  return {
    platform: e.platform, campaign_name: e.campaign_name.trim(), campaign_type: e.campaign_type,
    objective: e.objective.trim(), budget: parseBudget(e.budget, e.budget_currency) ?? e.budget,
    budget_currency: e.budget_currency, budget_period: e.budget_period,
    locations: lines(e.locationsText), targeting: e.locationsText.trim(),
    language: e.language, bidding_strategy: e.bidding_strategy, target_cpa: e.target_cpa || null,
    conversion_goal: e.conversion_goal.trim(), audience: e.audience.trim(), creative_angle: e.creative_angle.trim(),
    landing_url: e.landing_url.trim(), keywords: lines(e.keywordsText),
    headlines: lines(e.headlinesText), descriptions: lines(e.descriptionsText),
    long_headline: e.long_headline.trim(), business_name: e.business_name.trim(),
    ad_groups: e.ad_groups, sitelinks: e.sitelinks, callouts: lines(e.calloutsText),
    lead_form: e.lead_form, site_images: e.site_images,
  }
}

export function campaignProblems(e: AdsCampaignEdit): string[] {
  const out: string[] = []
  const url = (s: string) => { try { return ['http:', 'https:'].includes(new URL(s).protocol) } catch { return false } }
  if (!e.budget_currency) out.push('Account currency is missing. Ask Logan to refresh this draft.')
  else if (!parseBudget(e.budget, e.budget_currency)) out.push(`Enter a positive budget in ${e.budget_currency}.`)
  if (!['daily', 'monthly'].includes(e.budget_period)) out.push('Choose a daily or monthly budget.')
  if (!e.objective.trim()) out.push('Add the campaign objective.')
  if (e.platform !== 'google_ads') return out
  if (!e.campaign_name.trim()) out.push('Add a campaign name.')
  if (!url(e.landing_url)) out.push('Add a valid landing page URL.')
  const copy = (h: string[], d: string[], label: string, display = false) => {
    if (new Set(h).size < (display ? 1 : 3) || h.length > 15 || h.some(s => s.length > 30)) out.push(`${label}: check headlines (up to 30 characters each).`)
    if (new Set(d).size < (display ? 1 : 2) || d.length > (display ? 5 : 4) || d.some(s => s.length > 90)) out.push(`${label}: check descriptions (up to 90 characters each).`)
  }
  if (e.campaign_type === 'search' && e.ad_groups.length) {
    if (e.ad_groups.length > 20) out.push('Use at most 20 ad groups.')
    if (new Set(e.ad_groups.map(g => g.name.trim().toLowerCase())).size !== e.ad_groups.length) out.push('Give every ad group a distinct name.')
    e.ad_groups.forEach((g, i) => {
      if (!g.name.trim() || !g.keywords.length || g.keywords.length > 20 || g.keywords.some(k => !k.text.trim() || k.text.length > 80)) out.push(`Ad group ${i + 1}: add a name and 1–20 keywords.`)
      if (g.final_url && !url(g.final_url)) out.push(`Ad group ${i + 1}: check its landing URL.`)
      copy(g.headlines, g.descriptions, g.name || `Ad group ${i + 1}`)
    })
  } else {
    copy(lines(e.headlinesText), lines(e.descriptionsText), 'Ads', e.campaign_type === 'display')
    if (e.campaign_type === 'search' && !lines(e.keywordsText).length) out.push('Add keywords to the ad group.')
  }
  if (e.campaign_type !== 'search' && (!e.long_headline.trim() || e.long_headline.length > 90 || !e.business_name.trim())) out.push('Add a business name and a long headline of up to 90 characters.')
  if (e.bidding_strategy === 'target_cpa' && !parseBudget(e.target_cpa, e.budget_currency)) out.push(`Enter a positive target cost per lead in ${e.budget_currency}.`)
  if (e.sitelinks.length > 8 || lines(e.calloutsText).length > 10) out.push('Use at most 8 sitelinks and 10 callouts.')
  if (e.sitelinks.some(s => !s.text.trim() || s.text.length > 25 || !url(s.final_url) || (s.description1?.length ?? 0) > 35 || (s.description2?.length ?? 0) > 35 || !!s.description1 !== !!s.description2)) out.push('Check sitelink text, URLs and paired descriptions.')
  if (lines(e.calloutsText).some(s => s.length > 25)) out.push('Keep each callout within 25 characters.')
  if (e.lead_form) {
    const f = e.lead_form
    if (!url(f.privacy_policy_url) || !f.fields.length || !f.headline.trim() || f.headline.length > 30 || !f.description.trim() || f.description.length > 200) out.push('Complete the lead form questions, privacy URL and copy.')
    if (!(f.business_name || e.business_name).trim() || (f.business_name || e.business_name).length > 25) out.push('Lead form: use a business name of up to 25 characters.')
    if (f.fields.some(s => !leadFields.includes(s))) out.push('Choose supported lead form questions.')
  }
  return out
}
