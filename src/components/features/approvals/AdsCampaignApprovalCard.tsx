'use client'

import { useState, type ReactNode } from 'react'
import type { Approval } from '@/types'
import { campaignProblems, editFromApproval, keywordText, leadFields, lines, parseBudget, parseKeywords, type AdsCampaignEdit, type AdGroup } from './adsCampaignModel'
export { adsEditsToPayload, type AdsCampaignEdit } from './adsCampaignModel'

type Props = { approval: Approval; busy?: boolean; onApprove: (edit: AdsCampaignEdit) => void; onReject: () => void; compact?: boolean }
const inputStyle = 'mt-1 w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none focus:border-gray-500 disabled:opacity-60'

function Field({ label, value, onChange, multiline = false, missing = false, disabled, hint }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; missing?: boolean; disabled?: boolean; hint?: string
}) {
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState(value)
  const style = `${inputStyle} ${missing ? 'border-amber-400 bg-amber-50' : ''}`
  return <label className="block text-xs text-gray-600">
    {label}{missing && <span className="ml-1 text-amber-700">· needed</span>}
    {multiline ? <textarea aria-label={label} className={style} rows={3} value={typing ? draft : value} disabled={disabled} onFocus={() => { setDraft(value); setTyping(true) }} onBlur={() => setTyping(false)} onChange={e => { setDraft(e.target.value); onChange(e.target.value) }} />
      : <input aria-label={label} className={style} value={value} disabled={disabled} onChange={e => onChange(e.target.value)} />}
    {hint && <span className="mt-1 block text-[11px] text-gray-500">{hint}</span>}
  </label>
}

function Section({ title, summary, children, open = false }: { title: string; summary: string; children: ReactNode; open?: boolean }) {
  const [expanded, setExpanded] = useState(open)
  return <details className="rounded-lg border border-gray-200 bg-white" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-gray-900">
      {title}<span className="ml-2 font-normal text-gray-500">{summary}</span>
    </summary>
    <div className="space-y-3 border-t border-gray-100 p-3">{children}</div>
  </details>
}

export function AdsCampaignApprovalCard({ approval, busy, onApprove, onReject, compact }: Props) {
  const [edit, setEdit] = useState(() => editFromApproval(approval))
  const set = <K extends keyof AdsCampaignEdit>(key: K, value: AdsCampaignEdit[K]) => setEdit(prev => ({ ...prev, [key]: value }))
  const google = edit.platform === 'google_ads'
  const search = edit.campaign_type === 'search'
  const pictures = google && !search
  const grouped = search && edit.ad_groups.length > 0
  const budget = parseBudget(edit.budget, edit.budget_currency)
  const problems = campaignProblems(edit)
  const warnings = lines(approval.payload?.preflight_warnings)
  const currency = edit.budget_currency || 'Currency unknown'
  const money = (n: number) => `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
  const daily = budget && edit.budget_period === 'monthly' ? budget / 30.4 : budget
  const typeLabel = edit.campaign_type === 'performance_max' ? 'Performance Max' : edit.campaign_type === 'display' ? 'Display' : 'Search'
  const changeGroup = (i: number, patch: Partial<AdGroup>) => set('ad_groups', edit.ad_groups.map((g, j) => j === i ? { ...g, ...patch } : g))
  const textField = (label: string, key: keyof AdsCampaignEdit, required = false, multiline = false) => <Field label={label} value={String(edit[key] ?? '')} onChange={v => set(key, v)} disabled={busy} missing={required && !String(edit[key] ?? '').trim()} multiline={multiline} />
  const editForm = (key: string, value: string | string[]) => edit.lead_form && set('lead_form', { ...edit.lead_form, [key]: value })

  return <div className={`rounded-xl border border-amber-200 bg-amber-50/40 ${compact ? 'p-3' : 'p-4'}`}>
    <p className="text-sm font-semibold text-gray-900">{edit.campaign_name || edit.objective || 'Campaign draft'}</p>
    <p className="mt-1 text-xs text-gray-600">{google ? `Google Ads · ${typeLabel}` : edit.platform.replaceAll('_', ' ')} · {google ? edit.status === 'ENABLED' ? 'Creates an active campaign · starts spending' : 'Creates paused · no spend until enabled' : 'Ready for approval'}</p>
    <div className="my-3 grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-gray-200 bg-white p-3 text-xs">
      <div><span className="block text-gray-500">Budget</span><strong>{budget ? money(budget) : 'Needed'}{edit.budget_period ? ` / ${edit.budget_period === 'monthly' ? 'month' : 'day'}` : ' · period needed'}</strong></div>
      <div><span className="block text-gray-500">Locations</span><strong>{edit.locationsText || 'Worldwide · no location restriction'}</strong></div>
      <div className="col-span-2"><span className="block text-gray-500">What counts as success</span><strong>{edit.conversion_goal || edit.objective || 'Needed'}</strong></div>
    </div>
    <div className={`space-y-2 overflow-y-auto ${compact ? 'max-h-[480px]' : 'max-h-[640px]'}`}>
      <Section title="Campaign" summary={`${currency} · ${edit.bidding_strategy.replaceAll('_', ' ')}`} open={!budget || !edit.budget_period || !edit.landing_url}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={`Budget (${currency})`} value={edit.budget} onChange={v => set('budget', v)} disabled={busy} missing={!budget} hint="Amount only; choose the period beside it." />
          <label className="text-xs text-gray-600">Budget period
            <select aria-label="Budget period" className={inputStyle} value={edit.budget_period} disabled={busy} onChange={e => set('budget_period', e.target.value)}>
              <option value="">Choose period</option><option value="daily">Per day</option><option value="monthly">Per month</option>
            </select>
          </label>
        </div>
        {daily && edit.budget_period === 'monthly' ? <p className="text-xs text-gray-500">Average daily budget: {money(daily)} (monthly ÷ 30.4).</p> : null}
        {textField('Campaign name', 'campaign_name', true)}
        {textField('Objective', 'objective', true)}
        {textField('Landing page', 'landing_url', google)}
        {textField('Locations · one per line', 'locationsText', false, true)}
        {textField('What counts as a lead or sale', 'conversion_goal')}
        {google && <p className="text-[11px] text-gray-500">Google uses the account’s conversion settings. A new outcome needs its tracking set up before it can be measured.</p>}
        {textField('Audience', 'audience')}
        {google && <>
          {textField('Language', 'language', true)}
          <label className="block text-xs text-gray-600">Bidding
            <select aria-label="Bidding" className={inputStyle} value={edit.bidding_strategy} disabled={busy} onChange={e => set('bidding_strategy', e.target.value)}>
              {['manual_cpc', 'maximize_clicks', 'maximize_conversions', 'target_cpa', 'maximize_conversion_value'].map(s => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
          {edit.bidding_strategy === 'target_cpa' && textField(`Target cost per lead (${currency})`, 'target_cpa', true)}
        </>}
      </Section>
      {google && search && <Section title="Ad groups" summary={`${grouped ? edit.ad_groups.length : 1} themed group${edit.ad_groups.length > 1 ? 's' : ''}`}>
        {grouped ? edit.ad_groups.map((g, i) => <div key={i} className="space-y-2 rounded-md border border-gray-200 p-2">
          <Field label={`Group ${i + 1}`} value={g.name} onChange={v => changeGroup(i, { name: v })} disabled={busy} missing={!g.name} />
          <Field label="Landing page" value={g.final_url} onChange={v => changeGroup(i, { final_url: v })} disabled={busy} hint="Leave empty to use the campaign landing page." />
          <Field label="Keywords · one per line" value={keywordText(g.keywords)} onChange={v => changeGroup(i, { keywords: parseKeywords(v) })} multiline disabled={busy} missing={!g.keywords.length} hint={'Use "phrase match", [exact match], or unquoted broad match.'} />
          <button type="button" disabled={busy} onClick={() => set('ad_groups', edit.ad_groups.filter((_, j) => j !== i))} className="text-xs text-red-700 disabled:opacity-50">Remove group</button>
        </div>) : textField('Keywords · one per line', 'keywordsText', true, true)}
        <button type="button" className="text-xs font-medium text-gray-900 underline disabled:opacity-50" disabled={busy || edit.ad_groups.length >= 20} onClick={() => {
          const base = { name: edit.campaign_name || 'Main group', final_url: edit.landing_url, keywords: lines(edit.keywordsText).map(text => ({ text, match_type: 'PHRASE' })), headlines: lines(edit.headlinesText), descriptions: lines(edit.descriptionsText) }
          set('ad_groups', [...(grouped ? edit.ad_groups : [base]), { name: '', final_url: edit.landing_url, keywords: [], headlines: [], descriptions: [] }])
        }}>Add ad group</button>
      </Section>}
      <Section title="Ads" summary={grouped ? `Copy for ${edit.ad_groups.length} groups` : `${lines(edit.headlinesText).length} headlines`} open={google && !grouped && !edit.headlinesText}>
        {grouped ? edit.ad_groups.map((g, i) => <div className="space-y-2 rounded-md border border-gray-200 p-2" key={i}>
          <p className="text-xs font-semibold text-gray-900">{g.name || `Group ${i + 1}`}</p>
          <Field label="Headlines · 3–15, up to 30 characters each" value={g.headlines.join('\n')} onChange={v => changeGroup(i, { headlines: lines(v) })} multiline disabled={busy} missing={!g.headlines.length} />
          <Field label="Descriptions · 2–4, up to 90 characters each" value={g.descriptions.join('\n')} onChange={v => changeGroup(i, { descriptions: lines(v) })} multiline disabled={busy} missing={!g.descriptions.length} />
        </div>) : <>
          {textField('Headlines · one per line, up to 30 characters each', 'headlinesText', google, true)}
          {textField('Descriptions · one per line, up to 90 characters each', 'descriptionsText', google, true)}
        </>}
        {pictures && <>{textField('Long headline · up to 90 characters', 'long_headline', true)}{textField('Business name', 'business_name', true)}</>}
        {textField('Creative angle', 'creative_angle')}
      </Section>
      {google && <Section title="Extras" summary={`${edit.sitelinks.length} sitelinks · ${lines(edit.calloutsText).length} callouts${edit.lead_form ? ' · lead form' : ''}${Object.keys(edit.site_images).length ? ' · images' : ''}`}>
        {edit.campaign_type !== 'display' && <>
          {edit.sitelinks.map((s, i) => <div key={i} className="space-y-2 rounded-md border border-gray-200 p-2">
            {(['text', 'final_url', 'description1', 'description2'] as const).map(k => <Field key={k} label={{ text: 'Link text · up to 25 characters', final_url: 'Page URL', description1: 'Description 1 · optional, up to 35 characters', description2: 'Description 2 · optional, up to 35 characters' }[k]} value={s[k] || ''} onChange={v => set('sitelinks', edit.sitelinks.map((item, j) => j === i ? { ...item, [k]: v } : item))} disabled={busy} missing={(k === 'text' || k === 'final_url') && !s[k]} />)}
            <button type="button" disabled={busy} className="text-xs text-red-700" onClick={() => set('sitelinks', edit.sitelinks.filter((_, j) => j !== i))}>Remove sitelink</button>
          </div>)}
          <button type="button" disabled={busy || edit.sitelinks.length >= 8} className="text-xs underline disabled:opacity-50" onClick={() => set('sitelinks', [...edit.sitelinks, { text: '', final_url: '' }])}>Add sitelink</button>
          {textField('Callouts · one per line, up to 25 characters each', 'calloutsText', false, true)}
        </>}
        {search && <>
          <label className="flex items-center gap-2 text-xs text-gray-800"><input type="checkbox" checked={!!edit.lead_form} disabled={busy} onChange={e => set('lead_form', e.target.checked ? { fields: [], privacy_policy_url: '', headline: edit.ad_groups[0]?.headlines[0] || lines(edit.headlinesText)[0] || '', description: edit.ad_groups[0]?.descriptions[0] || lines(edit.descriptionsText)[0] || '', business_name: edit.business_name } : null)} />Collect leads directly on Google</label>
          {edit.lead_form && <div className="space-y-3 rounded-md border border-gray-200 p-3">
            <fieldset><legend className="mb-2 text-xs font-medium">Questions to ask</legend><div className="grid grid-cols-2 gap-2">
              {leadFields.map(f => <label key={f} className="flex items-center gap-2 text-xs text-gray-700"><input type="checkbox" disabled={busy} checked={edit.lead_form!.fields.includes(f)} onChange={e => editForm('fields', e.target.checked ? [...edit.lead_form!.fields, f] : edit.lead_form!.fields.filter(x => x !== f))} />{f.toLowerCase().replaceAll('_', ' ')}</label>)}
            </div></fieldset>
            <Field label="Privacy policy URL" value={edit.lead_form.privacy_policy_url} onChange={v => editForm('privacy_policy_url', v)} disabled={busy} missing={!edit.lead_form.privacy_policy_url} />
            <Section title="Form copy" summary="Review the generated text" open={!edit.lead_form.headline || !edit.lead_form.description}>
              {(['headline', 'description', 'business_name', 'call_to_action_text', 'thank_you_headline', 'thank_you_description'] as const).map(k => <Field key={k} label={k.replaceAll('_', ' ')} value={edit.lead_form![k] || ''} onChange={v => editForm(k, v)} disabled={busy} multiline={k.includes('description')} />)}
              <p className="text-xs text-gray-500">Call to action: {(edit.lead_form.call_to_action || 'LEARN_MORE').replaceAll('_', ' ')}</p>
            </Section>
            <p className="text-[11px] text-gray-500">Google checks account eligibility and requires the account owner to accept its lead form terms.</p>
          </div>}
        </>}
        {(pictures || Object.keys(edit.site_images).length > 0) && <div className="space-y-3">
          <p className="text-xs font-medium">Website images</p>
          {Object.entries(edit.site_images).map(([slot, pic]) => <div key={slot} className="space-y-2">
            <p className="text-xs capitalize text-gray-600">{slot}</p>
            {/^(https?):\/\//.test(pic.url) && <a href={pic.url} target="_blank" rel="noreferrer" className="block w-48 max-w-full">
              {/* Website URLs vary per company; preview the same centre crop used on upload. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic.url} alt={`${slot} image for the ad`} loading="lazy" referrerPolicy="no-referrer" className="w-full rounded-md border border-gray-200 object-cover object-center" style={{ aspectRatio: slot === 'landscape' ? '1.91' : '1' }} />
            </a>}
            <button type="button" className="text-xs text-red-700" disabled={busy} onClick={() => { const next = { ...edit.site_images }; delete next[slot]; set('site_images', next) }}>Remove website image</button>
          </div>)}
          <p className="text-[11px] text-gray-500">Selected website images upload after approval. {pictures ? 'Other required images come from your Google Ads library.' : 'Google checks whether your account is eligible to show image assets.'}</p>
        </div>}
      </Section>}
    </div>
    {warnings.length > 0 && <details className="mt-3 text-xs text-amber-900"><summary className="cursor-pointer">{warnings.length} notes from Logan’s checks</summary><ul className="mt-2 list-disc space-y-1 pl-4">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
    {problems.length > 0 && <ul aria-live="polite" className="mt-3 space-y-1 text-xs text-amber-800">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
    <div className="mt-3 flex gap-2">
      <button type="button" disabled={busy} onClick={onReject} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-600 disabled:opacity-50">Reject</button>
      <button type="button" disabled={busy || problems.length > 0} onClick={() => onApprove(edit)} className="flex-1 rounded-lg bg-gray-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Creating…' : google ? edit.status === 'ENABLED' ? 'Create and start spending' : 'Create paused campaign' : 'Approve launch'}</button>
    </div>
  </div>
}

export function isAdsCampaignApproval(ap: Approval): boolean {
  return (ap.type || '').toLowerCase() === 'ads_campaign'
}
