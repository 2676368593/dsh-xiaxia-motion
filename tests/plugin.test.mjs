import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  DEFAULT_REPO_DIR,
  LibraryError,
  MotionLibrary,
  deriveHint,
  readZipDocs,
  remoteWebUrl,
  sanitizeText,
  sectionToPlain,
} from '../library.js'
import { API_PREFIX, createApiHandler } from '../index.js'
import { READ_TOOL_NAME, SEARCH_TOOL_NAME, createMotionTools } from '../tools.js'

const HAS_REPO = fs.existsSync(path.join(DEFAULT_REPO_DIR, 'catalog.json'))

// ---------------------------------------------------------------- pure helpers

test('remote URLs are normalized and credentials never leak', () => {
  assert.equal(remoteWebUrl('https://github.com/xiaxia-motion/xiaxia-motion-library.git'), 'https://github.com/xiaxia-motion/xiaxia-motion-library')
  assert.equal(remoteWebUrl('git@github.com:xiaxia-motion/xiaxia-motion-library.git'), 'https://github.com/xiaxia-motion/xiaxia-motion-library')
  assert.equal(remoteWebUrl('https://user:secret@github.com/foo/bar.git'), 'https://github.com/foo/bar')
  assert.equal(remoteWebUrl(''), '')
  assert.ok(!sanitizeText('fatal: https://user:secret@example.com/x.git failed').includes('secret'))
  assert.equal(sanitizeText('fatal: https://user:secret@example.com/x.git failed'), 'fatal: https://***@example.com/x.git failed')
})

test('note sections become readable plain text', () => {
  const plain = sectionToPlain([
    '## 目光追踪',
    '',
    '[在线试玩](https://example.com/a) · [下载源码 ZIP](https://example.com/b) · [在线读主源码](../source/a.js)',
    '',
    '单组件截取帧区间 [166, 454)，每秒 60 帧。',
    '',
    '### 可复制的提示词',
    '',
    '请用 **React** 和 `SVG` 实现「目光追踪」。',
    '',
    '| 列一 | 列二 |',
    '| --- | --- |',
    '| 值一 | [链接](https://example.com) |',
  ].join('\n'))
  assert.match(plain, /^目光追踪/)
  assert.ok(!plain.includes('在线试玩'))
  assert.ok(!plain.includes('https://'))
  assert.match(plain, /单组件截取帧区间 \[166, 454\)，每秒 60 帧。/)
  assert.match(plain, /请用 React 和 SVG 实现「目光追踪」。/)
  assert.match(plain, /值一  ·  链接/)
})

test('hints are derived from the creation prompt when no summary exists', () => {
  assert.equal(deriveHint('请用 React 和 SVG 单独实现「目光追踪」。墨绿小头像轻微偏头，瞳孔始终留在眼白内部。参考 effect.js 中的原始绘图坐标。'), '墨绿小头像轻微偏头，瞳孔始终留在眼白内部。')
  assert.equal(deriveHint('', '回退'), '回退')
})

test('ZIP reader reads README and prompt from the real package', { skip: !HAS_REPO }, async () => {
  const buf = await fsp.readFile(path.join(DEFAULT_REPO_DIR, 'zips', '37-nav-ink.zip'))
  const docs = readZipDocs(buf)
  assert.match(docs.readme, /墨滴相连/)
  assert.match(docs.prompt, /墨滴相连/)
  assert.ok(docs.files.includes('37-nav-ink/effect.js'))
})

// ------------------------------------------------------------- real library

test('real library overview and search', { skip: !HAS_REPO }, async () => {
  const lib = new MotionLibrary()
  const overview = await lib.overview()
  assert.equal(overview.skill.name, 'xiaxia-motion')
  assert.ok(overview.stats.total >= 352)
  assert.ok(overview.stats.notes >= 37)
  assert.equal(overview.stats.interactive + overview.stats.animation, overview.stats.total)
  assert.equal(overview.stats.zipErrors, 0)
  assert.equal(overview.repo.branch, 'main')
  assert.equal(overview.repo.dirty, false)
  assert.equal(overview.repo.webUrl, 'https://github.com/xiaxia-motion/xiaxia-motion-library')
  assert.ok(overview.notes.some(issue => issue.note === 37 && issue.count >= 10))

  const hit = await lib.search({ query: '底部导航 墨滴', limit: 5 })
  const ink = hit.items.find(item => item.id === '37-nav-ink')
  assert.ok(ink, '37-nav-ink should still match 底部导航 墨滴')
  assert.equal(ink.name, '墨滴相连')
  assert.ok(ink.hint.includes('墨滴'))

  const issue = await lib.search({ note: 37, mode: 'interactive', limit: 50 })
  assert.ok(issue.total >= 10)
  assert.ok(issue.items.every(item => item.note === 37 && item.interaction))

  const animation = await lib.search({ mode: 'animation', limit: 1 })
  assert.ok(animation.total >= 1)
  assert.equal(animation.items[0].interaction, false)
  assert.equal(animation.hasMore, true)

  const none = await lib.search({ query: 'zzzzzz-not-a-real-effect-zzzzzz' })
  assert.equal(none.total, 0)
  await assert.rejects(() => lib.search({ mode: 'bogus' }), error => error instanceof LibraryError && error.code === 'invalid_mode')
  await assert.rejects(() => lib.search({ limit: 999 }), error => error.code === 'invalid_limit')
})

test('real library item detail and tools', { skip: !HAS_REPO }, async () => {
  const lib = new MotionLibrary()
  const item = await lib.getItem('37-nav-ink')
  assert.equal(item.name, '墨滴相连')
  assert.ok(item.paths.source.endsWith('37-nav-ink.js'))
  assert.ok(item.paths.zip.endsWith('37-nav-ink.zip'))
  assert.ok(item.prompt.includes('墨滴相连'))
  assert.ok(item.readme.includes('XiaxiaNav'))
  assert.ok(item.zipFiles.includes('37-nav-ink/effect.js'))
  assert.ok(item.sectionPlain.includes('墨滴相连'))
  await assert.rejects(() => lib.getItem('nope-nope'), error => error.code === 'item_not_found')
  await assert.rejects(() => lib.getItem(''), error => error.code === 'invalid_id')

  const tools = createMotionTools(lib)
  assert.deepEqual(tools.map(tool => tool.name), [SEARCH_TOOL_NAME, READ_TOOL_NAME])
  const search = await tools[0].execute({ query: '底部导航 墨滴', limit: 3 })
  assert.ok(search.total >= 1)
  assert.equal(search.returned, search.items.length)
  assert.ok(search.items.some(item => item.id === '37-nav-ink' && item.interaction === true))
  const rendered = tools[0].output.render({}, search)[0].text
  assert.match(rendered, /37-nav-ink/)
  assert.match(rendered, /xiaxia_motion_read/)

  const read = await tools[1].execute({ id: '37-nav-ink' })
  assert.equal(read.id, '37-nav-ink')
  assert.ok(read.sourcePath.endsWith('37-nav-ink.js'))
  assert.ok(read.zipPath.endsWith('37-nav-ink.zip'))
  assert.ok(read.prompt.includes('墨滴相连'))
  assert.ok(read.readme.includes('XiaxiaNav'))
  assert.equal(read.truncated, false)
  const readRendered = tools[1].output.render({}, read)[0].text
  assert.match(readRendered, /Local files/)
  assert.match(readRendered, /MIT/)

  await assert.rejects(() => tools[1].execute({ id: 'does-not-exist' }), error => /item_not_found/.test(error.message))
  await assert.rejects(() => tools[0].execute({ limit: 21 }), error => /limit must be/.test(error.message))
})

// --------------------------------------------------------------- API handler

test('API handler: auth, methods, parameters and update errors', async () => {
  let lastSearch = null
  let failUpdate = null
  const fakeItem = { id: 'a', name: '甲', note: 1, noteTitle: 'T', hint: 'h', tools: 't', implementation: 'i', interaction: true, durationSeconds: 1, liveUrl: '' }
  const fakeLibrary = {
    async overview() { return { repo: { shortHead: 'abc1234' }, stats: { total: 1, notes: 1, interactive: 1, animation: 0, zipErrors: 0 }, notes: [], skill: { name: 'xiaxia-motion' } } },
    async search(options) {
      lastSearch = options
      if (options.mode === 'bogus') throw new LibraryError('invalid_mode', 'mode 只能是 all、interactive 或 animation。', 400)
      return { total: 1, offset: options.offset, limit: options.limit, query: options.query, note: null, mode: options.mode, hasMore: false, items: [fakeItem] }
    },
    async update() {
      if (failUpdate) throw failUpdate
      return { status: 'up_to_date', message: 'ok' }
    },
  }
  let peer = { id: 'test-peer' }
  const handler = createApiHandler(fakeLibrary, { warn() {} })
  const server = http.createServer((req, res) => handler(req, res, peer))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}${API_PREFIX}`
  const call = async (method, route, { body, headers = {} } = {}) => {
    const response = await fetch(base + route, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) })
    let json = null
    try { json = await response.json() } catch { /* ignore */ }
    return { status: response.status, json, headers: response.headers }
  }
  try {
    let r = await call('GET', '/overview')
    assert.equal(r.status, 200)
    assert.equal(r.json.ok, true)
    assert.equal(r.json.data.skill.name, 'xiaxia-motion')

    r = await call('GET', '/items?q=%E5%AF%BC%E8%88%AA&note=37&mode=interactive&limit=5&offset=10')
    assert.equal(r.status, 200)
    assert.deepEqual(lastSearch, { query: '导航', note: 37, mode: 'interactive', limit: 5, offset: 10 })
    assert.equal(r.json.data.items[0].id, 'a')

    r = await call('GET', '/items?limit=abc')
    assert.equal(r.status, 400)
    assert.equal(r.json.error.code, 'invalid_query')
    r = await call('GET', '/items?mode=bogus')
    assert.equal(r.status, 400)
    assert.equal(r.json.error.code, 'invalid_mode')

    r = await call('POST', '/update', { body: {} })
    assert.equal(r.status, 200)
    assert.equal(r.json.data.status, 'up_to_date')
    failUpdate = new LibraryError('repo_dirty', '本地仓库有未提交的改动', 409, 'git status output')
    r = await call('POST', '/update', { body: {} })
    assert.equal(r.status, 409)
    assert.equal(r.json.error.code, 'repo_dirty')
    assert.equal(r.json.error.detail, 'git status output')
    failUpdate = null

    r = await call('GET', '/update')
    assert.equal(r.status, 405)
    assert.equal(r.headers.get('allow'), 'POST')
    r = await call('POST', '/update', { body: {}, headers: { 'content-type': 'text/plain' } })
    assert.equal(r.status, 415)
    r = await call('POST', '/update', { body: '{bad' })
    assert.equal(r.status, 400)
    assert.equal(r.json.error.code, 'invalid_json')
    r = await call('POST', '/update', { body: { junk: 'x'.repeat(20000) } })
    assert.equal(r.status, 413)
    r = await call('GET', '/nope')
    assert.equal(r.status, 404)
    assert.equal(r.json.error.code, 'not_found')

    peer = undefined
    r = await call('GET', '/overview')
    assert.equal(r.status, 403)
    assert.equal(r.json.error.code, 'forbidden')
  } finally {
    server.close()
  }
})

// ------------------------------------------------------ real Git update flow

function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, '-c', 'user.name=Tester', '-c', 'user.email=tester@example.com', '-c', 'commit.gpgsign=false', ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  })
}

function entry(id, name, note = 1) {
  return { id, name, note, implementation: 'Canvas', tools: 'Canvas', sourceFile: `source/${id}.js`, onlineSource: `source/${id}.js`, zip: `zips/${id}.zip`, interaction: true, notePage: `notes/note-${note}.md`, liveUrl: `https://example.invalid/${id}`, durationSeconds: 1 }
}

test('manual update fast-forwards a clone, reports changes and refuses unsafe states', async () => {
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'xxm-update-'))
  const upstream = path.join(tmp, 'upstream')
  const local = path.join(tmp, 'local')
  await fsp.mkdir(upstream, { recursive: true })
  const catalogPath = dir => path.join(dir, 'catalog.json')
  const writeCatalog = async (dir, items) => fsp.writeFile(catalogPath(dir), JSON.stringify(items, null, 2) + '\n')
  try {
    git(upstream, 'init', '-b', 'main')
    await writeCatalog(upstream, [entry('a', '甲')])
    git(upstream, 'add', '-A')
    git(upstream, 'commit', '-m', 'initial')
    git(tmp, 'clone', upstream, local)

    const lib = new MotionLibrary(local)
    let r = await lib.update()
    assert.equal(r.status, 'up_to_date')
    assert.equal(r.commitCount, 0)
    assert.equal(r.changes.total, 0)

    // upstream adds an effect
    await writeCatalog(upstream, [entry('a', '甲'), entry('b', '乙')])
    git(upstream, 'add', '-A')
    git(upstream, 'commit', '-m', 'add effect b')
    r = await lib.update()
    assert.equal(r.status, 'updated')
    assert.equal(r.commitCount, 1)
    assert.equal(r.newCommits.length, 1)
    assert.equal(r.newCommits[0].subject, 'add effect b')
    assert.deepEqual(r.changes.added, [{ id: 'b', name: '乙', note: 1 }])
    assert.equal(r.changes.addedCount, 1)
    assert.equal(r.changes.updatedCount, 0)
    assert.equal(r.repo.shortHead, git(local, 'rev-parse', '--short', 'HEAD').trim())
    assert.equal(r.repo.dirty, false)

    // the search index sees the new catalog without a plugin restart
    const after = await lib.overview()
    assert.equal(after.stats.total, 2)
    const found = await lib.search({ query: '乙' })
    assert.equal(found.items[0].id, 'b')

    r = await lib.update()
    assert.equal(r.status, 'up_to_date')

    // tracked local modifications stop the update before Git touches anything
    await fsp.appendFile(catalogPath(local), '\n')
    await assert.rejects(() => lib.update(), error => error instanceof LibraryError && error.code === 'repo_dirty' && error.status === 409)
    git(local, 'checkout', '--', 'catalog.json')

    // diverged history is rejected by --ff-only
    await writeCatalog(local, [entry('a', '甲'), entry('b', '乙'), entry('local', '本地')])
    git(local, 'add', '-A')
    git(local, 'commit', '-m', 'local edit')
    await writeCatalog(upstream, [entry('a', '甲'), entry('b', '乙'), entry('c', '丙')])
    git(upstream, 'add', '-A')
    git(upstream, 'commit', '-m', 'add effect c')
    await assert.rejects(() => lib.update(), error => error instanceof LibraryError && error.code === 'not_fast_forward' && error.status === 409)

    // a branch without an upstream cannot be pulled
    git(local, 'checkout', '-b', 'feature')
    try { git(local, 'branch', '--unset-upstream') } catch { /* already none */ }
    await assert.rejects(() => lib.update(), error => error instanceof LibraryError && error.code === 'no_upstream')

    // detached HEAD is refused
    git(local, 'checkout', '--detach', 'HEAD')
    await assert.rejects(() => lib.update(), error => error instanceof LibraryError && error.code === 'detached_head')
  } finally {
    await fsp.rm(tmp, { recursive: true, force: true })
  }
})

test('a fresh install reports setup state until the manual download clones the library', async () => {
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'xxm-clone-'))
  const upstream = path.join(tmp, 'upstream')
  const local = path.join(tmp, 'nested', 'library')
  await fsp.mkdir(upstream, { recursive: true })
  try {
    git(upstream, 'init', '-b', 'main')
    await fsp.writeFile(path.join(upstream, 'catalog.json'), JSON.stringify([entry('a', '甲'), entry('b', '乙')], null, 2) + '\n')
    git(upstream, 'add', '-A')
    git(upstream, 'commit', '-m', 'initial')
    const upstreamUrl = pathToFileURL(upstream).href

    const lib = new MotionLibrary(local, { upstreamUrl })
    // Nothing has been cloned yet: this is a normal first-run state, not an error.
    const before = await lib.overview()
    assert.equal(before.needsSetup, true)
    assert.equal(before.repo, null)
    assert.equal(before.stats, null)
    assert.equal(before.setup.repoDir, local)
    assert.equal(before.setup.state, 'missing')
    await assert.rejects(() => lib.search({ query: '甲' }), error => error instanceof LibraryError && error.code === 'repo_missing')

    // The manual button clones lazily, including creating parent directories.
    const r = await lib.update()
    assert.equal(r.status, 'cloned')
    assert.equal(r.changes.addedCount, 2)
    assert.equal(r.changes.total, 2)
    assert.equal(r.repo.branch, 'main')
    assert.equal(r.repo.dirty, false)
    assert.equal(r.before, null)

    // The same instance now serves the downloaded library, and the next click is a normal pull.
    const after = await lib.overview()
    assert.equal(after.needsSetup, false)
    assert.equal(after.stats.total, 2)
    assert.equal((await lib.search({ query: '乙' })).items[0].id, 'b')
    assert.equal((await lib.update()).status, 'up_to_date')
  } finally {
    await fsp.rm(tmp, { recursive: true, force: true })
  }
})

test('a failed first download leaves no partial clone and an empty existing directory stays usable', async () => {
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'xxm-clone-fail-'))
  const local = path.join(tmp, 'library')
  try {
    await fsp.mkdir(local)
    const lib = new MotionLibrary(local, { upstreamUrl: pathToFileURL(path.join(tmp, 'no-such-upstream')).href })
    assert.equal((await lib.overview()).setup.state, 'empty')
    await assert.rejects(() => lib.update(), error => error instanceof LibraryError && error.code === 'pull_failed')
    // Cleaned back to an empty directory, still reported as first-run setup rather than a broken repo.
    assert.deepEqual(await fsp.readdir(local), [])
    assert.equal((await lib.overview()).needsSetup, true)

    // A plain file at the configured path is refused without touching it.
    const file = path.join(tmp, 'a-file')
    await fsp.writeFile(file, 'keep me')
    const lib2 = new MotionLibrary(file)
    assert.equal((await lib2.overview()).setup.state, 'not_directory')
    await assert.rejects(() => lib2.update(), error => error instanceof LibraryError && error.code === 'repo_missing')
    assert.equal(await fsp.readFile(file, 'utf8'), 'keep me')
  } finally {
    await fsp.rm(tmp, { recursive: true, force: true })
  }
})

test('the package manifest declares the DSH 0.4 install surface and both tested host ranges', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.name, 'dsh-xiaxia-motion')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(Array.isArray(manifest.dsh.client.inject))
  assert.equal(manifest.engines.node, '>=20')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.4 || ^0.4.0-rc.2')
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/)
  for (const file of ['index.js', 'library.js', 'tools.js', 'client.js', 'skills/xiaxia-motion.md', 'cordis.patch.yml', 'icon.svg']) {
    assert.ok(fs.existsSync(new URL('../' + file, import.meta.url)), file + ' should exist')
  }
})
