const assert = require('node:assert/strict')
const { test } = require('node:test')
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

const { checkLinkedIn, checkXHandle, siteDomain } = load('../src/lib/onboarding/presence.ts')

test('every usual LinkedIn link is stored one way, as the server stores it', () => {
  for (const typed of ['linkedin.com/company/acme', 'https://www.linkedin.com/company/acme/',
    'http://linkedin.com/company/acme?trk=x', '  in.linkedin.com/company/acme ']) {
    assert.deepEqual(checkLinkedIn(typed), { value: 'https://www.linkedin.com/company/acme' })
  }
})

test('a link that is not a LinkedIn page is flagged on the field, with an example', () => {
  for (const bad of ['acme', 'https://facebook.com/acme', 'linkedin.com', 'notlinkedin.com/company/acme']) {
    assert.match(checkLinkedIn(bad).error, /linkedin\.com\/company\//)
  }
})

test('every usual X handle is kept without the @', () => {
  for (const typed of ['acme_hq', '@acme_hq', 'x.com/acme_hq', 'https://twitter.com/acme_hq?s=21']) {
    assert.deepEqual(checkXHandle(typed), { value: 'acme_hq' })
  }
  for (const bad of ['acme hq', '@this_handle_is_far_too_long', 'acme!']) {
    assert.match(checkXHandle(bad).error, /@yourcompany/)
  }
})

test('both are optional', () => {
  assert.deepEqual(checkLinkedIn('  '), { value: '' })
  assert.deepEqual(checkXHandle(''), { value: '' })
})

test('the site being read is named by its domain, and only once it is an address', () => {
  assert.equal(siteDomain('https://www.agentra.live/about'), 'agentra.live')
  assert.equal(siteDomain('agentra.live'), 'agentra.live')
  assert.equal(siteDomain('agentra'), '')
  assert.equal(siteDomain(''), '')
})
