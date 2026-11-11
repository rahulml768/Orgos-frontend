const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

function load(relative, replacements = {}) {
  const filename = path.resolve(__dirname, relative)
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const child = new Module(filename, module)
  child.filename = filename
  child.paths = module.paths
  child.require = name => replacements[name] ?? require(name)
  child._compile(compiled, filename)
  return child.exports
}

const { ROUTES } = load('../src/lib/constants.ts')
const { authDestination } = load('../src/lib/auth/post-auth.ts', { '@/lib/constants': { ROUTES } })
const templates = [{ id: 'marketing', name: 'Marketing' }, { id: 'sales', name: 'Sales' }]
const profile = { id: 'fresh-company', name: 'New company', onboarding_completed: false, timezone: 'Asia/Kolkata', goals: ['New pipeline'] }

function setup(overrides = {}) {
  return load('../src/lib/onboarding/setup.ts', {
    '@/lib/api/company.api': { companyApi: { getProfile: async () => profile, ...overrides.company } },
    '@/lib/api/departments.api': { departmentsApi: { list: async () => [], ...overrides.departments } },
    '@/lib/api/onboarding.api': { onboardingApi: { getTemplates: async () => templates, ...overrides.onboarding } },
  })
}

test('login resumes incomplete setup before following a dashboard deep link', () => {
  const incomplete = { has_workspace: true, active_workspace: { companies: { onboarding_completed: false } } }
  assert.equal(authDestination(incomplete, '/chat/old-thread'), '/onboarding')
  assert.equal(authDestination({ has_workspace: false }), '/onboarding')
})

test('invites retain priority and completed workspaces retain safe destinations', () => {
  assert.equal(authDestination({ has_workspace: true, pending_invite_token: 'invite-token', active_workspace: { companies: { onboarding_completed: false } } }), '/invite/invite-token')
  const complete = { has_workspace: true, active_workspace: { companies: { onboarding_completed: true } } }
  assert.equal(authDestination(complete, '/chat/new-thread'), '/chat/new-thread')
  assert.equal(authDestination(complete, '//other.example'), '/chat')   // an unsafe next is ignored
  assert.equal(authDestination(complete), '/chat')                       // with nowhere asked for, they land with Alex
})

test('refresh after company creation restores profile and resumes department selection', async () => {
  const saved = await setup().restoreSetup('token', profile.id)
  assert.equal(saved.profile.timezone, 'Asia/Kolkata')
  assert.deepEqual(saved.profile.goals, ['New pipeline'])
  assert.equal(saved.step, 2)
  assert.deepEqual(saved.installedIds, [])
})

test('OAuth return after team installation restores those teams and resumes at connect Google', async () => {
  const saved = await setup({ departments: { list: async () => [{ id: 'dept-one', name: ' Marketing ' }, { id: 'dept-two', name: 'Sales' }] } }).restoreSetup('token', profile.id)
  assert.equal(saved.step, 4)
  assert.deepEqual(saved.installedIds, ['marketing', 'sales'])
})

test('failed saved-profile fetch and workspace changes cannot silently become fresh setup', async () => {
  await assert.rejects(setup({ company: { getProfile: async () => { throw new Error('Network error') } } }).restoreSetup('token', profile.id), /Network error/)
  await assert.rejects(setup().restoreSetup('token', 'different-company'), /active workspace changed/)
})

test('Back and Continue update the same company and only the first Continue creates it', async () => {
  const calls = []
  const flow = setup({
    company: { updateProfile: async (token, data) => { calls.push(['update', data]); return { ...profile, ...data } } },
    onboarding: { createCompany: async (token, data) => { calls.push(['create', data]); return { ...profile, ...data } } },
  })
  const created = await flow.saveSetupProfile('token', null, { name: 'Initial name' })
  const updated = await flow.saveSetupProfile('token', created.id, { name: 'Corrected name' })
  assert.deepEqual(calls.map(c => c[0]), ['create', 'update'])
  assert.equal(updated.id, created.id)
  assert.equal(updated.name, 'Corrected name')
})

test('a failed update never retries by creating another workspace', async () => {
  let creates = 0
  const flow = setup({
    company: { updateProfile: async () => { throw new Error('Save failed') } },
    onboarding: { createCompany: async () => { creates++; return profile } },
  })
  await assert.rejects(flow.saveSetupProfile('token', profile.id, { name: 'Edited company' }), /Save failed/)
  assert.equal(creates, 0)
})

test('partial or empty department install cannot advance to integrations', async () => {
  await assert.rejects(setup({ onboarding: { installDepartments: async () => [{ name: 'Marketing' }] } }).installSetupDepartments('token', ['marketing', 'sales'], templates), /Some teams could not be installed/)
  await assert.rejects(setup({ onboarding: { installDepartments: async () => [] } }).installSetupDepartments('token', ['marketing'], templates), /Some teams could not be installed/)
  const result = await setup({ onboarding: { installDepartments: async () => [{ name: 'Marketing' }, { name: 'Sales' }] } }).installSetupDepartments('token', ['marketing', 'sales'], templates)
  assert.equal(result.length, 2)
})

test('completion failure remains a failure so the wizard can show retry instead of redirecting', async () => {
  await assert.rejects(setup({ onboarding: { complete: async () => { throw new Error('Completion failed') } } }).finishSetup('token'), /Completion failed/)
  await assert.rejects(setup({ onboarding: { complete: async () => profile } }).finishSetup('token'), /Setup was not completed/)
})

test('successful completion keeps the first growth-plan thread for the next screen', async () => {
  const done = await setup({ onboarding: { complete: async () => ({ ...profile, onboarding_completed: true, plan_session_id: 'first-plan' }) } }).finishSetup('token')
  assert.equal(done.plan_session_id, 'first-plan')
  assert.equal(done.onboarding_completed, true)
})
