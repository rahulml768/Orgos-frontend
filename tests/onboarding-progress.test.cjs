/* eslint-disable @typescript-eslint/no-require-imports -- plain node scripts, run without a bundler */
// Onboarding resumes after a refresh or an OAuth round trip, and the OAuth return path is
// only ever a relative in-app path, used once.
const assert = require('node:assert/strict')
const { test, beforeEach } = require('node:test')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

function load(relative) {
  const filename = path.resolve(__dirname, relative)
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const child = new Module(filename, module)
  child.filename = filename
  child.paths = module.paths
  child._compile(compiled, filename)
  return child.exports
}

const store = new Map()
global.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
}
beforeEach(() => store.clear())

const progress = load('../src/lib/onboarding/progress.ts')
const oauth = load('../src/lib/integrations/oauth-return.ts')

test('progress is kept per company', () => {
  progress.saveOnboardingProgress({ companyId: 'co-1', step: 4, selectedIds: ['t1'], companyName: 'Acme' })
  assert.deepEqual(progress.loadOnboardingProgress('co-1'),
    { companyId: 'co-1', step: 4, selectedIds: ['t1'], companyName: 'Acme' })
  assert.equal(progress.loadOnboardingProgress('co-2'), null)
  progress.clearOnboardingProgress()
  assert.equal(progress.loadOnboardingProgress('co-1'), null)
})

test('resume never lands on step 1, and never past the last step', () => {
  assert.equal(progress.resumeStep(null, 6), 2)
  assert.equal(progress.resumeStep({ step: 1 }, 6), 2)
  assert.equal(progress.resumeStep({ step: 4 }, 6), 4)
  assert.equal(progress.resumeStep({ step: 6 }, 3), 3)
  assert.equal(progress.resumeStep({ step: 7 }, 3), 3)
})

test('a corrupt saved value is ignored', () => {
  store.set('orgos-onboarding-progress', '{not json')
  assert.equal(progress.loadOnboardingProgress('co-1'), null)
})

test('oauth return path is used once', () => {
  oauth.rememberOAuthReturn('/onboarding')
  assert.equal(oauth.takeOAuthReturn(), '/onboarding')
  assert.equal(oauth.takeOAuthReturn(), null)
})

test('oauth return path expires', () => {
  oauth.rememberOAuthReturn('/chat/abc')
  assert.equal(oauth.takeOAuthReturn(Date.now() + 21 * 60 * 1000), null)
})

test('only relative in-app paths are remembered', () => {
  for (const bad of ['//evil.com', 'https://evil.com', '', '/integrations?x=1']) {
    oauth.rememberOAuthReturn(bad)
    assert.equal(oauth.takeOAuthReturn(), null, bad)
  }
  assert.equal(oauth.isSafeReturnPath('/onboarding'), true)
  assert.equal(oauth.isSafeReturnPath('//evil.com'), false)
})
