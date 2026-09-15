const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function load(relative, replacements = {}) {
  const filename = path.resolve(__dirname, relative)
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const child = new Module(filename, module)
  child.filename = filename
  child.paths = module.paths
  child.require = name => replacements[name] ?? require(name)
  child._compile(compiled, filename)
  return child.exports
}
const model = load('../src/components/features/approvals/adsCampaignModel.ts')
const { AdsCampaignApprovalCard } = load('../src/components/features/approvals/AdsCampaignApprovalCard.tsx', { './adsCampaignModel': model })

const approval = {
  id: 'draft-1', type: 'ads_campaign', title: 'Create campaign',
  payload: {
    platform: 'google_ads', campaign_name: 'Care products', campaign_type: 'search',
    budget: 2000, budget_currency: 'INR', budget_period: 'daily', objective: 'Get leads',
    conversion_goal: 'Product enquiries', landing_url: 'https://example.com', locations: ['India'],
    ad_groups: ['Hair', 'Skin'].map(name => ({
      name, final_url: `https://example.com/${name.toLowerCase()}`,
      keywords: [{ text: `${name.toLowerCase()} care`, match_type: 'EXACT' }],
      headlines: [`${name} Care`, 'Shop Our Range', 'Explore Products'],
      descriptions: ['Discover our daily care products.', 'Find the products for your routine.'],
    })),
    sitelinks: [{ text: 'Our story', final_url: 'https://example.com/about' }], callouts: ['Daily care'],
    business_name: 'Example Care',
    lead_form: { fields: ['EMAIL'], headline: 'Ask About Our Products', description: 'Find your daily care routine.', privacy_policy_url: 'https://example.com/privacy' },
  },
}

test('account currency and explicit period survive editing a complete draft', () => {
  const edit = model.editFromApproval(approval)
  assert.deepEqual(model.campaignProblems(edit), [])
  edit.ad_groups[1].headlines[0] = 'Care For Your Skin'
  edit.sitelinks[0].text = 'Meet Our Team'
  const payload = model.adsEditsToPayload(edit)
  assert.equal(payload.budget, 2000)
  assert.equal(payload.budget_currency, 'INR')
  assert.equal(payload.budget_period, 'daily')
  assert.equal(payload.ad_groups[1].headlines[0], 'Care For Your Skin')
  assert.equal(payload.ad_groups[0].keywords[0].match_type, 'EXACT')
  assert.equal(payload.sitelinks[0].text, 'Meet Our Team')
  assert.deepEqual(payload.lead_form.fields, ['EMAIL'])
  assert.deepEqual(approval.payload.ad_groups[1].headlines[0], 'Skin Care')
})

test('money parser rejects another currency, ranges, nonfinite and negative amounts', () => {
  assert.equal(model.parseBudget('₹2k', 'INR'), 2000)
  assert.equal(model.parseBudget('CAD $25', 'CAD'), 25)
  for (const text of ['$2000', 'USD 2000', '-2000', '100-200', 'Infinity', '2000 per week']) {
    assert.equal(model.parseBudget(text, 'INR'), null, text)
  }
})

test('legacy cards cannot guess currency or period from a large number', () => {
  const edit = model.editFromApproval({ ...approval, payload: { ...approval.payload, budget_currency: null, budget_period: null } })
  assert.equal(edit.budget_currency, '')
  assert.equal(edit.budget_period, '')
  assert.match(model.campaignProblems(edit).join(' '), /currency.*daily or monthly/)
})

test('removing extras produces explicit empty values so old assets are removed from the draft', () => {
  const edit = model.editFromApproval(approval)
  edit.lead_form = null
  edit.sitelinks = []
  edit.calloutsText = ''
  const payload = model.adsEditsToPayload(edit)
  assert.equal(payload.lead_form, null)
  assert.deepEqual(payload.sitelinks, [])
  assert.deepEqual(payload.callouts, [])
})

test('keyword match types round-trip without changing targeting', () => {
  const keywords = [{ text: 'skin care', match_type: 'EXACT' }, { text: 'hair care', match_type: 'PHRASE' }, { text: 'care products', match_type: 'BROAD' }]
  assert.deepEqual(model.parseKeywords(model.keywordText(keywords)), keywords)
})

test('the review shows account money, locations and conversion goal with collapsed sections', () => {
  const html = renderToStaticMarkup(React.createElement(AdsCampaignApprovalCard, { approval, onApprove() {}, onReject() {} }))
  for (const visible of ['INR 2,000', 'India', 'Product enquiries', 'Campaign', 'Ad groups', 'Ads', 'Extras', 'Create paused campaign']) assert.ok(html.includes(visible), visible)
  assert.ok(!html.includes('Budget (USD'))
  assert.ok(!html.includes('monthly ÷ 30)'))
  assert.equal((html.match(/<details[^>]* open=/g) ?? []).length, 0)
})

test('PMax card previews the chosen website image and retains it on approval', () => {
  const ap = { ...approval, payload: { ...approval.payload, campaign_type: 'performance_max', ad_groups: [], lead_form: null,
    headlines: ['Care Products', 'Find Your Routine', 'Shop Today'], descriptions: ['Explore our range.', 'Find your daily routine.'], long_headline: 'Care products for your daily routine',
    site_images: { landscape: { url: 'https://example.com/care.jpg' } }, budget: 3040, budget_period: 'monthly' } }
  const edit = model.editFromApproval(ap)
  assert.equal(model.adsEditsToPayload(edit).site_images.landscape.url, 'https://example.com/care.jpg')
  const html = renderToStaticMarkup(React.createElement(AdsCampaignApprovalCard, { approval: ap, onApprove() {}, onReject() {} }))
  assert.ok(html.includes('Performance Max'))
  assert.ok(html.includes('https://example.com/care.jpg'))
  assert.ok(html.includes('INR 100'))
})
