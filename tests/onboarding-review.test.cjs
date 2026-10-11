/* eslint-disable @typescript-eslint/no-require-imports -- plain node scripts, run without a bundler */
// The brand confirm step sends only what the founder actually changed: an untouched palette
// re-sent as an edit would mark it founder-set, and the backend would then stop re-reading
// the site's colours for good.
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

function load(relative, replacements = {}) {
  const filename = path.resolve(__dirname, relative)
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const child = new Module(filename, module)
  child.filename = filename
  child.paths = module.paths
  child.require = name => (name in replacements ? replacements[name] : require(name))
  child._compile(compiled, filename)
  return child.exports
}

const stub = {}
const { diffDraft } = load('../src/components/features/onboarding/BrandReview.tsx', {
  '@/hooks/useAuthToken': { useAuthToken: () => ({ getToken: async () => 't' }) },
  '@/lib/api/onboarding.api': { onboardingApi: stub, apiErrorMessage: (_e, f) => f },
  '@/components/features/company/CompanyProfileFields': { inputClass: '', textareaClass: '' },
})

const brand = {
  status: 'ready',
  has: { strategy: true, visuals: true, voice: true },
  confirmed: false,
  founder_set: [],
  strategy: {
    category: 'Digital agency', positioning: 'Growth partner', primary_message: 'More leads',
    worldview: '', audience: ['SMBs', 'Clinics'], category_is_not: [],
  },
  visuals: {
    logo_url: null, colors: [{ hex: '#111111', use: 'accent', name: '' }],
    typography: [], imagery_style: '', terms: [],
  },
  voice: [{ dimension: 'tone', guideline: 'Plain', say: 'We fix it', never: 'Synergy' }],
}

const draftOf = b => ({
  category: b.strategy.category,
  positioning: b.strategy.positioning,
  primary_message: b.strategy.primary_message,
  audience: b.strategy.audience.join(', '),
  colors: b.visuals.colors.map(c => ({ ...c })),
  voice: b.voice.map(v => ({ ...v })),
})

test('an untouched draft sends nothing', () => {
  assert.deepEqual(diffDraft(brand, draftOf(brand)), {})
})

test('only the edited strategy field is sent', () => {
  const d = { ...draftOf(brand), category: '  Performance agency ' }
  assert.deepEqual(diffDraft(brand, d), { strategy: { category: 'Performance agency' } })
})

test('audience is split on commas and compared as a list', () => {
  const same = { ...draftOf(brand), audience: 'SMBs ,Clinics,' }
  assert.deepEqual(diffDraft(brand, same), {})
  const changed = { ...draftOf(brand), audience: 'SMBs, Dentists' }
  assert.deepEqual(diffDraft(brand, changed).strategy, { audience: ['SMBs', 'Dentists'] })
})

test('a changed palette is sent whole, blank rows dropped', () => {
  const d = { ...draftOf(brand), colors: [{ hex: '#4F46E5', use: 'primary', name: '' }, { hex: '', use: '', name: '' }] }
  assert.deepEqual(diffDraft(brand, d), { colors: [{ hex: '#4F46E5', use: 'primary', name: '' }] })
})

test('voice is only sent when a guide exists and changed', () => {
  const d = { ...draftOf(brand), voice: [{ dimension: 'tone', guideline: 'Warm', say: '', never: '' }] }
  assert.deepEqual(diffDraft(brand, d).voice, [{ dimension: 'tone', guideline: 'Warm', say: '', never: '' }])
  const noGuide = { ...brand, has: { ...brand.has, voice: false }, voice: [] }
  assert.equal(diffDraft(noGuide, { ...draftOf(noGuide), voice: [{ dimension: 'x', guideline: 'y' }] }).voice, undefined)
})

test('strategy edits are not sent before a strategy exists', () => {
  const early = { ...brand, has: { ...brand.has, strategy: false } }
  assert.equal(diffDraft(early, { ...draftOf(early), category: 'Something' }).strategy, undefined)
})
