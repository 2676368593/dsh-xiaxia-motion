/**
 * 夏夏动效库 — Host half.
 *
 * Mounts a small authenticated same-origin JSON API on the DSH Web server
 * (`/xiaxia-motion/api`), registers two Agent tools and an optional runtime
 * skill. The browser half (client.js) never touches the filesystem or Git; it
 * calls these routes. The only mutating route is POST /update, which runs a
 * fast-forward `git pull` in the configured local clone.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  DEFAULT_REPO_DIR,
  LibraryError,
  MotionLibrary,
  SKILL_NAME,
  publicListItem,
} from './library.js'
import { createMotionTools } from './tools.js'

export const inject = ['webServer', 'tools']

/** Route prefix owned by this plugin. The browser resolves it relative to its page base. */
export const API_PREFIX = '/xiaxia-motion/api'

const MAX_BODY_BYTES = 16 * 1024
const PACKAGE_ID = 'dsh-xiaxia-motion'

const SKILL_DESCRIPTION = 'Use the local Xiaxia motion library (夏夏的AI灵感 · 动效源码库) when building UI: search ready-to-adapt motion effects, read their real source and integration notes, then adapt the chosen effect into the user\'s app.'
const SKILL_WHEN_TO_USE = 'When the user wants distinctive UI motion, micro-interactions, or a concrete reference implementation for web or mobile UI — buttons, switches, sliders, knobs, loading, progress, navigation, likes, clocks, volume, keyboards, cards, particles or materials. Not for general coding tasks without a motion need.'

let cachedSkillContent = null
function skillContent() {
  if (cachedSkillContent === null) {
    cachedSkillContent = readFileSync(new URL('./skills/xiaxia-motion.md', import.meta.url), 'utf8')
  }
  return cachedSkillContent
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  })
  res.end(body)
}

function fail(res, status, code, message, detail, extraHeaders = {}) {
  const error = { code, message }
  if (detail) error.detail = String(detail).slice(0, 800)
  sendJson(res, status, { ok: false, error }, extraHeaders)
}

/** Read a small JSON request body without buffering an unbounded upload. */
async function readJsonBody(req) {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    throw new LibraryError('too_large', '请求内容过大。', 413)
  }
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) throw new LibraryError('too_large', '请求内容过大。', 413)
    chunks.push(chunk)
  }
  if (total === 0) throw new LibraryError('invalid_json', '请求体为空。', 400)
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new LibraryError('invalid_json', '请求体不是有效的 JSON。', 400)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new LibraryError('invalid_json', '请求体必须是 JSON 对象。', 400)
  }
  return parsed
}

function intParam(searchParams, name, fallback) {
  const raw = searchParams.get(name)
  if (raw === null || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isInteger(value)) throw new LibraryError('invalid_query', `${name} 必须是整数。`, 400)
  return value
}

const ROUTES = {
  [`${API_PREFIX}/overview`]: { method: 'GET' },
  [`${API_PREFIX}/items`]: { method: 'GET' },
  [`${API_PREFIX}/item`]: { method: 'GET' },
  [`${API_PREFIX}/update`]: { method: 'POST' },
}

/**
 * Build the route handler around an injectable library (used by the package's
 * own tests with a real temporary Git repository).
 */
export function createApiHandler(library, logger) {
  async function handleRequest(req, res, peer) {
    if (!peer) {
      fail(res, 403, 'forbidden', '需要已登录的 DSH 会话才能访问本机动效库接口。')
      return
    }
    let url
    try {
      url = new URL(req.url ?? '/', 'http://dsh.internal')
    } catch {
      fail(res, 400, 'bad_request', '请求地址无效。')
      return
    }
    const route = ROUTES[url.pathname]
    if (!route) {
      fail(res, 404, 'not_found', '未知的动效库接口。')
      return
    }
    if (req.method !== route.method) {
      fail(res, 405, 'method_not_allowed', '不支持的请求方式。', undefined, { allow: route.method })
      return
    }

    try {
      if (url.pathname === `${API_PREFIX}/overview`) {
        sendJson(res, 200, { ok: true, data: await library.overview() })
        return
      }
      if (url.pathname === `${API_PREFIX}/items`) {
        const sp = url.searchParams
        const result = await library.search({
          query: sp.get('q') ?? '',
          note: sp.get('note') === null || sp.get('note') === '' ? undefined : intParam(sp, 'note', undefined),
          mode: sp.get('mode') || 'all',
          limit: intParam(sp, 'limit', 30),
          offset: intParam(sp, 'offset', 0),
        })
        sendJson(res, 200, { ok: true, data: { ...result, items: result.items.map(publicListItem) } })
        return
      }
      if (url.pathname === `${API_PREFIX}/item`) {
        const id = url.searchParams.get('id') ?? ''
        const item = await library.getItem(id)
        sendJson(res, 200, { ok: true, data: item })
        return
      }
      // POST /update — the only mutating route.
      const mediaType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
      if (mediaType !== 'application/json') {
        fail(res, 415, 'unsupported_media_type', 'Content-Type 必须是 application/json。')
        return
      }
      const controller = new AbortController()
      const onClose = () => { if (!res.writableEnded) controller.abort() }
      res.once('close', onClose)
      try {
        const body = await readJsonBody(req)
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw new LibraryError('invalid_json', '请求体必须是 JSON 对象。', 400)
        }
        // Abort only the response wait; Git itself is allowed to finish so the
        // clone is never left half-pulled by a dropped browser connection.
        const result = await library.update()
        if (controller.signal.aborted) return
        sendJson(res, 200, { ok: true, data: result })
      } finally {
        res.off('close', onClose)
      }
      return
    } catch (error) {
      if (res.writableEnded || res.destroyed) return
      if (error instanceof LibraryError) {
        if (error.status >= 500) logger?.warn?.(`[xiaxia-motion] ${error.code}: ${error.message}${error.detail ? ` — ${String(error.detail).slice(0, 300)}` : ''}`)
        fail(res, error.status || 500, error.code || 'error', error.message, error.detail)
      } else {
        logger?.warn?.(`[xiaxia-motion] unexpected error: ${String(error?.stack ?? error)}`)
        fail(res, 500, 'internal_error', '动效库接口遇到未预期的错误，请重试或查看 DSH 日志。')
      }
    }
  }

  return (req, res, peer) => {
    handleRequest(req, res, peer).catch(error => {
      logger?.warn?.(`[xiaxia-motion] request failed: ${String(error?.stack ?? error)}`)
      fail(res, 500, 'internal_error', '动效库接口遇到未预期的错误。')
    })
  }
}

/**
 * Cordis entry point.
 */
export function apply(ctx, config = {}) {
  const configured = config && typeof config.repoDir === 'string' && config.repoDir.trim() !== ''
    ? config.repoDir.trim()
    : DEFAULT_REPO_DIR
  const repoDir = path.resolve(configured)
  const upstreamUrl = config && typeof config.upstreamUrl === 'string' && config.upstreamUrl.trim() !== ''
    ? config.upstreamUrl.trim()
    : undefined
  const library = new MotionLibrary(repoDir, upstreamUrl ? { upstreamUrl } : {})
  const log = message => { try { ctx.logger?.info?.(`[xiaxia-motion] ${message}`) } catch { /* logging must never break activation */ } }

  const handler = createApiHandler(library, ctx.logger)
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'required',
    handler,
  }), 'xiaxia-motion: authenticated library API')

  for (const tool of createMotionTools(library)) {
    ctx.effect(() => ctx.tools.register(tool), `xiaxia-motion: ${tool.name} agent tool`)
  }

  let skills
  try {
    skills = typeof ctx.get === 'function' ? ctx.get('skills') : undefined
  } catch {
    skills = undefined
  }
  if (skills && typeof skills.register === 'function') {
    ctx.effect(() => skills.register({
      name: SKILL_NAME,
      description: SKILL_DESCRIPTION,
      whenToUse: SKILL_WHEN_TO_USE,
      source: 'xiaxia-motion',
      provider: 'xiaxia-motion',
      invocation: { modelInvocable: true, userInvocable: true },
      content: skillContent(),
    }), 'xiaxia-motion: optional agent skill')
    log(`registered optional skill "${SKILL_NAME}"`)
  } else {
    log('skills service unavailable; the optional skill was not registered')
  }

  log(`mounted ${API_PREFIX} for ${repoDir} (bundle ${PACKAGE_ID})`)
}
