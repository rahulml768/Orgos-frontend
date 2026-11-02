/* eslint-disable @typescript-eslint/no-require-imports -- plain node scripts, run without a bundler */
// Drives the real onboarding page in Chromium, with the backend API mocked statefully so the
// new steps (facts, documents, brand) can be exercised end to end. Asserts on the requests
// the page sends and saves screenshots for review.
//
// Run it:
//   1. NEXT_PUBLIC_API_URL=http://api.test/api/v1 npx next dev --webpack -p 3100
//   2. npx -y playwright@1.56.1 install chromium   (once, if you have no Chromium for it)
//   3. NODE_PATH=$(npm root -g) node tests/e2e/onboarding-review.e2e.cjs [screenshot-dir]
//      (needs `npm i -g playwright@1.56.1`, or run from a folder where playwright is installed)
// CHROMIUM_PATH points it at a specific browser binary; E2E_BASE at another dev server.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const BASE = process.env.E2E_BASE || 'http://localhost:3100'
const API = 'http://api.test/api/v1'
const OUT = process.argv[2] || path.join(__dirname, '..', '..', '.e2e-shots')
fs.mkdirSync(OUT, { recursive: true })

// ── mock backend state ───────────────────────────────────────────────────────
const state = {
  learnedCalls: 0,
  companyCreated: false,
  completed: false,
  connected: [],
  logoUploads: 0,
  foundationCalls: 0,
  facts: [
    { label: 'Product', value: 'AI receptionist for dental clinics', stated: true, origin: 'site', source: 'From https://smiledesk.in (auto-extracted)' },
    { label: 'Who it is for', value: 'Dental clinics in India', stated: true, origin: 'site', source: 'From https://smiledesk.in (auto-extracted)' },
    { label: 'Pricing', value: 'NOT STATED', stated: false, origin: 'site', source: 'From https://smiledesk.in (auto-extracted)' },
    { label: 'Refunds', value: 'NOT STATED', stated: false, origin: 'site', source: 'From https://smiledesk.in (auto-extracted)' },
  ],
  questions: [{ id: 'q1', question: 'Who are your 2-3 biggest competitors?', kind: 'competitors' }],
  documents: [],
  brand: {
    status: 'ready', has: { strategy: true, visuals: true, voice: true }, confirmed: false,
    confirmed_at: null, founder_set: [],
    strategy: {
      category: 'Dental practice software', positioning: 'The receptionist that never misses a call',
      primary_message: 'Every patient call answered, every slot filled', worldview: '',
      audience: ['Clinic owners', 'Practice managers'], category_is_not: ['Generic chatbot'],
    },
    visuals: {
      logo_url: '/api/v1/onboarding/brand/logo',
      colors: [{ hex: '#0EA5A4', use: 'background', name: 'ground' }, { hex: '#0F172A', use: 'text', name: 'ink' }, { hex: '#F59E0B', use: 'accent', name: '' }],
      typography: ['Inter'], imagery_style: '', terms: [],
    },
    voice: [
      { dimension: 'tone', guideline: 'Calm and reassuring', say: 'We will pick up.', never: 'Revolutionise your workflow' },
      { dimension: 'words', guideline: 'Short, everyday words', say: 'book, call, slot', never: 'leverage, synergy' },
    ],
  },
}
const requests = []
const consoleErrors = []

function learned() {
  state.learnedCalls += 1
  const working = state.learnedCalls === 1 // first poll: still reading the site
  const facts = working ? [] : state.facts
  return {
    status: working ? 'working' : 'ready', company: 'SmileDesk', site: 'https://smiledesk.in',
    source: 'From https://smiledesk.in (auto-extracted)', facts,
    gaps: facts.filter(f => !f.stated).map(f => f.label), brand: {}, competitors: [],
    questions: state.questions.map(q => q.question), open_questions: state.questions,
    documents: state.documents,
  }
}

// The playbook the backend writes after Marketing is installed: research, a plan, then five
// documents. Each poll of the page sees the next stage, so the step is exercised end to end.
const DOC_TITLES = { product_information: 'Product information', marketing_strategy: 'Marketing strategy',
  competitor_analysis: 'Competitor analysis', brand_voice: 'Brand voice', content_strategy: 'Content strategy' }
function foundation() {
  state.foundationCalls += 1
  const n = state.foundationCalls
  const stage = n === 1 ? 'research' : n === 2 ? 'planning' : 'documents'
  if (n < 4) return { documents: [], can_edit: true, setup: { status: 'running', stage, attempts: 1 } }
  return {
    can_edit: true, setup: { status: 'ready', stage: 'complete', attempts: 1 },
    documents: Object.entries(DOC_TITLES).map(([key, title]) => ({
      company_id: 'co-1', document_key: key, title, status: 'draft', version: 1, updated_at: '2026-10-17T10:00:00Z',
      content: `## ${title}

SmileDesk sells an AI receptionist to dental clinics in India. **Pricing** is not stated on the site.

- Audience: clinic owners
- Rivals: none recorded`,
      sources: [{ kind: 'company_profile', label: 'Company profile and recorded website facts', url: 'https://smiledesk.in' }],
    })),
  }
}

const ok = data => ({ status: 200, body: { success: true, data, message: 'ok' } })
const fail = (status, code, message) => ({ status, body: { success: false, code, message, data: null } })

async function handle(method, url, body, raw) {
  const p = url.replace(API, '').split('?')[0]
  requests.push({ method, path: p, body })
  if (p === '/auth/me') {
    return ok({
      id: 'u1', email: 'founder@smiledesk.in',
      active_workspace: state.companyCreated
        ? { active_company_id: 'co-1', companies: { id: 'co-1', name: 'SmileDesk', onboarding_completed: state.completed } }
        : null,
    })
  }
  if (p === '/onboarding/company') {
    state.companyCreated = true
    return ok({ id: 'co-1', name: body.name, onboarding_completed: false, created_at: '' })
  }
  if (p.startsWith('/onboarding/departments/recommend') || p === '/onboarding/departments/templates') {
    return ok([{ id: 't-mkt', name: 'Marketing', description: 'Content, social and brand', icon: 'megaphone', display_order: 1,
      department_template_employees: [{ id: 'e1', name: 'Blake', role: 'content_writer' }],
      department_template_integrations: [{ id: 'i1', provider: 'gmail', is_required: false }], ai_recommended: true }])
  }
  if (p === '/onboarding/departments/install') return ok([{ id: 'd1', name: 'Marketing' }])
  if (p === '/integrations/') return ok(state.connected.map(provider => ({ provider, status: 'connected' })))
  // Composio's flow: the browser leaves for the provider and comes back to our callback,
  // /integrations?next=<where it started>. The provider leg is skipped here.
  if (p === '/integrations/connect') {
    return ok({ backend: 'composio', connection_id: 'ca_1',
      redirect_url: `${BASE}/integrations?next=${encodeURIComponent(body.return_to)}` })
  }
  if (p === '/integrations/save') { state.connected.push(body.provider); return ok({ id: 'int-1', provider: body.provider }) }
  if (p === '/knowledge') return ok({ sections: [] })
  if (p === '/integrations/catalog') return ok({ connectors: [], external_tools: [] })
  if (p === '/onboarding/learned') return ok(learned())
  if (p === '/onboarding/gaps') {
    for (const a of body.answers) {
      state.facts = state.facts.filter(f => f.label.toLowerCase() !== a.label.toLowerCase())
      state.facts.unshift({ label: a.label, value: a.answer, stated: true, origin: 'founder', source: 'From the founder (stated directly)' })
    }
    return ok(learned())
  }
  if (p === '/onboarding/documents' && method === 'POST') {
    const name = /filename="([^"]+)"/.exec(raw || '')?.[1] || 'file'
    if (!/\.(pdf|docx|pptx|txt|md|csv)$/i.test(name)) return fail(400, 'DOCUMENT_REJECTED', 'Upload a PDF, Word (.docx), PowerPoint (.pptx), text or CSV file.')
    const facts = ['Plans: Starter Rs 1,999/month, Clinic Rs 4,999/month', 'Free trial: 14 days']
    state.documents = [...new Set([...state.documents, name])]
    state.facts.push(...facts.map(f => ({ label: f.split(':')[0], value: f.split(': ')[1], stated: true, origin: 'document', source: `From ${name} (uploaded document)` })))
    return ok({ filename: name, facts, chars: 1200, learned: learned() })
  }
  if (p.startsWith('/onboarding/documents/') && method === 'DELETE') {
    const name = decodeURIComponent(p.split('/').pop())
    state.documents = state.documents.filter(d => d !== name)
    state.facts = state.facts.filter(f => f.source !== `From ${name} (uploaded document)`)
    return ok(learned())
  }
  if (p.startsWith('/alex/questions/')) {
    state.questions = state.questions.filter(q => !p.includes(q.id))
    return ok({ answered: true, message: 'Got it' })
  }
  if (p === '/onboarding/brand' && method === 'GET') return ok(state.brand)
  if (p === '/onboarding/brand' && method === 'PATCH') {
    const b = state.brand
    for (const c of body.colors || []) if (!/^#?[0-9a-f]{3,6}$/i.test(c.hex)) return fail(400, 'BRAND_EDIT_REJECTED', 'not a colour')
    if (body.strategy) { Object.assign(b.strategy, body.strategy); b.founder_set.push(...Object.keys(body.strategy)) }
    if (body.colors) { b.visuals.colors = body.colors; b.founder_set.push('visuals.colors') }
    if (body.voice) b.voice = body.voice
    if (body.confirm) { b.confirmed = true; b.confirmed_at = new Date().toISOString() }
    return ok(b)
  }
  if (p === '/onboarding/brand/logo' && method === 'POST') {
    state.logoUploads += 1
    state.brand.visuals.logo_source = 'founder'
    return ok({ ...state.brand, logo_persisted: true })
  }
  if (p === '/marketing/foundation' && method === 'GET') return ok(foundation())
  if (p === '/onboarding/complete') { state.completed = true; return ok({ id: 'co-1', onboarding_completed: true }) }
  return null
}

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect rx="8" width="120" height="40" fill="#0EA5A4"/><text x="60" y="26" font-family="Arial" font-size="16" fill="white" text-anchor="middle">SmileDesk</text></svg>`

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 } })
  await context.addCookies([{ name: 'orgos_token', value: 'test-token', url: BASE }])
  await context.addInitScript(() => {
    localStorage.setItem('orgos-auth', JSON.stringify({ state: { accessToken: 'test-token', userProfile: null, activeWorkspace: null, workspaceAccess: null }, version: 0 }))
  })
  const page = await context.newPage()
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  page.on('pageerror', e => consoleErrors.push(String(e)))

  const cors = {
    'access-control-allow-origin': BASE, 'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  }
  await context.route(`${API}/**`, async route => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (req.method() === 'GET' && req.url().endsWith('/onboarding/brand/logo')) {
      const svg = state.logoUploads ? LOGO_SVG.replace('#0EA5A4', '#6366F1').replace('SmileDesk', 'Uploaded') : LOGO_SVG
      return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'image/svg+xml' }, body: svg })
    }
    const raw = req.postData() || ''
    let body = null
    try { body = raw ? JSON.parse(raw) : null } catch { body = null }
    const out = await handle(req.method(), req.url(), body, raw)
    if (!out) return route.fulfill({ status: 404, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ success: false, message: 'not mocked' }) })
    return route.fulfill({ status: out.status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(out.body) })
  })

  const shot = name => page.screenshot({ path: path.join(OUT, name), fullPage: false })
  const cont = () => page.getByRole('button', { name: /^Continue/ }).click()

  // Steps 1-3 as a founder would
  // The website typed on the homepage (lib/firstTask) is already in the form - nothing retyped.
  await page.addInitScript(() => { try { localStorage.setItem('agentra_first_website', 'https://smiledesk.in') } catch {} })
  await page.goto(`${BASE}/onboarding`, { waitUntil: 'networkidle', timeout: 120000 })
  await page.getByPlaceholder('https://acme.com').waitFor()
  assert.equal(await page.getByPlaceholder('https://acme.com').inputValue(), 'https://smiledesk.in', 'website prefilled from the homepage')
  assert.equal(await page.evaluate(() => localStorage.getItem('agentra_first_website')), null, 'taken once')
  await page.getByPlaceholder('Acme Inc.').fill('SmileDesk')
  await page.getByRole('button', { name: /Technology/ }).click()
  await cont()
  await page.getByText('Marketing', { exact: true }).first().waitFor()
  await page.locator('button', { hasText: 'Content, social and brand' }).first().click()
  await cont()
  await page.getByText(/Step 3 of 7/).waitFor()

  // Connect Gmail: the page is left for the OAuth flow and comes back through
  // /integrations. It must land on step 3 again - not on the dashboard.
  await page.getByRole('button', { name: 'Connect', exact: true }).click()
  await page.waitForURL(/\/integrations/)
  await page.waitForURL(/\/onboarding/, { timeout: 60000 })
  await page.getByText(/Step 3 of 7 · Integrations/).waitFor()
  // The pointer is still where Connect was, and hovering the button reads "Disconnect".
  await page.mouse.move(5, 5)
  await page.getByRole('button', { name: 'Connected' }).waitFor()
  assert.equal(requests.find(r => r.path === '/integrations/connect').body.return_to, '/onboarding')
  await shot('00-back-from-oauth-step3.png')
  await cont()

  // ── Step 4: facts ──
  await page.getByText(/Step 4 of 7 · Your facts/).waitFor()
  await page.getByText(/Reading smiledesk\.in/).waitFor()
  await shot('01-facts-reading-site.png')
  await page.getByTestId('gap-form').waitFor({ timeout: 20000 })
  await shot('02-facts-gaps.png')

  await page.getByRole('textbox', { name: 'Pricing' }).fill('Rs 1,999/month per clinic, billed yearly')
  await page.getByRole('button', { name: /Save 1 answer/ }).click()
  await page.getByText(/Saved 1 - your team writes with it now/).waitFor()
  const gapReq = requests.find(r => r.path === '/onboarding/gaps')
  assert.deepEqual(gapReq.body, { answers: [{ label: 'Pricing', answer: 'Rs 1,999/month per clinic, billed yearly' }] })
  assert.equal(await page.getByRole('textbox', { name: 'Pricing' }).count(), 0, 'answered gap disappears')
  assert.ok(await page.getByText('Rs 1,999/month per clinic, billed yearly').isVisible())
  assert.ok(await page.getByText('You told us').first().isVisible())

  // Wrong file type -> the backend's sentence is shown
  await page.getByTestId('document-input').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('x') })
  await page.getByText(/Upload a PDF, Word/).waitFor()

  // Real upload
  await page.getByTestId('document-input').setInputFiles({ name: 'pricing-sheet.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 fake') })
  await page.getByTestId('document-result').waitFor()
  assert.ok(await page.getByText('Read 2 facts from pricing-sheet.pdf').isVisible())
  assert.ok(await page.getByText('pricing-sheet.pdf', { exact: true }).isVisible())

  // Open question answered in place
  await page.getByPlaceholder('Your answer').fill('Practo Ray, Clinicea')
  await page.getByRole('button', { name: 'Answer', exact: true }).click()
  await page.getByText('Who are your 2-3 biggest competitors?').waitFor({ state: 'detached' })
  assert.deepEqual(requests.find(r => r.path === '/alex/questions/q1/answer').body, { answer: 'Practo Ray, Clinicea' })
  await page.evaluate(() => document.querySelector('[data-testid="facts-review"]')?.closest('.overflow-y-auto')?.scrollTo(0, 0))
  await shot('03-facts-after-answer-and-upload.png')
  await page.getByTestId('facts-review').screenshot({ path: path.join(OUT, '03b-facts-full.png') })

  // Remove the document
  await page.getByRole('button', { name: 'Remove pricing-sheet.pdf' }).click()
  await page.getByText('pricing-sheet.pdf', { exact: true }).waitFor({ state: 'detached' })
  assert.ok(requests.some(r => r.method === 'DELETE' && r.path === '/onboarding/documents/pricing-sheet.pdf'))

  // A refresh mid-onboarding resumes here, with what was saved still there.
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText(/Step 4 of 7 · Your facts/).waitFor()
  await page.getByText('Rs 1,999/month per clinic, billed yearly').waitFor()
  await cont()

  // ── Step 5: brand ──
  await page.getByText(/Step 5 of 7 · Your brand/).waitFor()
  await page.getByText('Dental practice software').waitFor()
  await page.getByAltText('Your logo').waitFor()
  await shot('04-brand-review.png')

  // Upload the founder's own logo
  await page.getByTestId('logo-input').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('fake-png') })
  await page.getByTestId('logo-founder').waitFor()
  assert.equal(state.logoUploads, 1)
  assert.ok(await page.getByRole('button', { name: /Change logo/ }).isVisible())
  await page.getByTestId('brand-review').screenshot({ path: path.join(OUT, '04b-brand-full.png') })

  await page.getByRole('button', { name: /Edit/ }).click()
  await page.getByTestId('brand-editor').waitFor()
  await page.getByLabel('Category').fill('AI front desk for dental clinics')
  await page.getByLabel('Hex 3').fill('purple')
  await page.getByRole('button', { name: /Save & confirm/ }).click()
  await page.getByText(/"purple" is not a colour/).waitFor()
  await shot('05-brand-edit-bad-colour.png')
  await page.getByLabel('Hex 3').fill('#6366F1')
  await page.getByRole('button', { name: /Save & confirm/ }).click()
  await page.getByTestId('brand-confirmed').waitFor()
  const patch = requests.filter(r => r.method === 'PATCH' && r.path === '/onboarding/brand').pop()
  assert.deepEqual(patch.body.strategy, { category: 'AI front desk for dental clinics' })
  assert.equal(patch.body.colors[2].hex, '#6366F1')
  assert.equal(patch.body.voice, undefined, 'untouched voice is not re-sent')
  assert.equal(patch.body.confirm, true)
  assert.ok(await page.getByText('AI front desk for dental clinics').isVisible())
  await shot('06-brand-confirmed.png')

  // Phone width: the new steps must not scroll sideways
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  const overflowBrand = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  assert.equal(overflowBrand, false, 'no horizontal scroll at 390px (brand)')
  await shot('08-brand-mobile.png')
  await page.getByRole('button', { name: /Edit/ }).click()
  await page.getByTestId('brand-editor').waitFor()
  await page.waitForTimeout(300)
  const overflowEditor = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  assert.equal(overflowEditor, false, 'no horizontal scroll at 390px (brand editor)')
  await page.getByText('Colours', { exact: true }).scrollIntoViewIfNeeded()
  await shot('08b-brand-editor-mobile.png')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByText(/Step 4 of 7/).waitFor()
  await page.waitForTimeout(300)
  const overflowFacts = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  assert.equal(overflowFacts, false, 'no horizontal scroll at 390px (facts)')
  await shot('09-facts-mobile.png')
  await page.setViewportSize({ width: 1360, height: 900 })
  await cont()
  await page.getByText(/Step 5 of 7/).waitFor()
  await cont()

  // ── Step 6: the Marketing playbook, written while the founder reads their facts and brand ──
  await page.getByText(/Step 6 of 7 · Your playbook/).waitFor()
  await page.getByTestId('strategy-review').waitFor()
  await page.getByText('Reading your site, your rivals and your brand').waitFor()
  await shot('10-playbook-working.png')
  await page.getByTestId('doc-product_information').waitFor({ timeout: 45000 })
  for (const key of Object.keys(DOC_TITLES)) await page.getByTestId(`doc-${key}`).waitFor()
  assert.ok(await page.getByText('Draft').first().isVisible())
  await page.getByTestId('doc-marketing_strategy').getByRole('button').click()
  await page.getByTestId('doc-marketing_strategy').getByText('Pricing').waitFor()
  await shot('11-playbook-ready.png')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false,
    'no horizontal scroll at 390px (playbook)')
  await shot('12-playbook-mobile.png')
  await page.setViewportSize({ width: 1360, height: 900 })
  await cont()

  // ── Step 7: launch ──
  await page.getByText(/Step 7 of 7 · Launch/).waitFor()
  await shot('07-launch.png')

  await page.getByRole('button', { name: /Launch dashboard/ }).click()
  await page.waitForURL(/\/dashboard|\/chat/)
  assert.ok(requests.some(r => r.path === '/onboarding/complete'))
  assert.equal(await page.evaluate(() => localStorage.getItem('orgos-onboarding-progress')), null,
    'progress is cleared once onboarding completes')

  // After onboarding: the gap left open is still answerable on "What Alex knows".
  await page.goto(`${BASE}/alex?tab=knows`, { waitUntil: 'networkidle', timeout: 120000 })
  await page.getByTestId('gap-form').waitFor({ timeout: 30000 })
  await page.getByRole('textbox', { name: 'Refunds' }).fill('Full refund within 14 days')
  await page.getByRole('button', { name: /Save 1 answer/ }).click()
  await page.getByText('Full refund within 14 days').waitFor()
  assert.deepEqual(requests.filter(r => r.path === '/onboarding/gaps').pop().body,
    { answers: [{ label: 'Refunds', answer: 'Full refund within 14 days' }] })
  await page.getByTestId('document-drop').scrollIntoViewIfNeeded()
  await shot('10-alex-knows-after-answer.png')

  const relevant = consoleErrors.filter(e => !/Download the React DevTools|favicon|vercel|_vercel|speed-insights|Failed to load resource/i.test(e))
  console.log(JSON.stringify({ ok: true, requests: requests.map(r => `${r.method} ${r.path}`), consoleErrors: relevant }, null, 1))
  await browser.close()
})().catch(async e => {
  console.error('E2E FAILED:', e)
  console.error('requests:', requests.map(r => `${r.method} ${r.path}`).join('\n'))
  console.error('console errors:', consoleErrors.join('\n'))
  process.exit(1)
})
