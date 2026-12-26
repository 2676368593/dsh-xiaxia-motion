/**
 * Xiaxia motion library — Host-side reader.
 *
 * Reads the local clone at `repoDir` (catalog.json, notes/*.md, zips/*.zip)
 * into a small searchable index, and owns the one mutating operation:
 * a serialized `git pull --ff-only` triggered by the panel's manual button.
 * Nothing here writes into the upstream repository except that pull.
 */
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'

export const SKILL_NAME = 'xiaxia-motion'
export const UPSTREAM_URL = 'https://github.com/xiaxia-motion/xiaxia-motion-library'

/**
 * Portable default location for the local clone, inside the user's DSH home.
 * The Host plugin's `repoDir` config overrides it.
 */
export function defaultRepoDir() {
  return path.join(os.homedir(), '.dsh', 'xiaxia-motion-library')
}

export const DEFAULT_REPO_DIR = defaultRepoDir()

const CATALOG_FILE = 'catalog.json'
const MAX_ZIP_ENTRY_BYTES = 4 * 1024 * 1024
const README_LIMIT = 16_000
const PROMPT_LIMIT = 8_000
const SECTION_LIMIT = 16_000

export class LibraryError extends Error {
  constructor(code, message, status = 500, detail = undefined) {
    super(message)
    this.name = 'LibraryError'
    this.code = code
    this.status = status
    this.detail = detail
  }
}

export function isLibraryError(error) {
  return error instanceof LibraryError
}

// --------------------------------------------------------------------- git --

/** Hide any embedded credentials before a URL or Git stderr reaches the UI. */
export function sanitizeText(value) {
  return String(value ?? '')
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/gi, '$1***@')
    .replace(/\u0000/g, '')
    .trim()
}

function redactUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  try {
    const url = new URL(raw)
    url.username = ''
    url.password = ''
    return url.href
  } catch {
    return sanitizeText(raw)
  }
}

/** Turn a Git remote into a browsable web URL, when it points at one. */
export function remoteWebUrl(remote) {
  const raw = String(remote ?? '').trim()
  if (!raw) return ''
  const scp = /^(?:ssh:\/\/)?git@([^:/\s]+)[:/](.+?)(?:\.git)?\/?$/.exec(raw)
  if (scp) return `https://${scp[1]}/${scp[2].replace(/\.git$/, '')}`
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:' && url.protocol !== 'ssh:') return ''
    url.username = ''
    url.password = ''
    url.search = ''
    url.hash = ''
    const pathname = url.pathname.replace(/\.git$/, '').replace(/\/$/, '')
    return `${url.protocol === 'ssh:' ? 'https:' : url.protocol}//${url.host}${pathname}`
  } catch {
    return ''
  }
}

function gitEnv() {
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'never',
    GIT_OPTIONAL_LOCKS: '0',
    LC_ALL: 'C',
  }
}

function runGit(repoDir, args, { timeout = 20_000 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      ['-C', repoDir, '-c', 'core.quotepath=false', ...args],
      { encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 8 * 1024 * 1024, env: gitEnv() },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({ stdout: String(stdout ?? ''), stderr: String(stderr ?? '') })
          return
        }
        let code = 'git_failed'
        let message = 'Git command failed'
        if (error.code === 'ENOENT') {
          code = 'git_missing'
          message = '未找到 Git。请先安装 Git 并确保 git 在 PATH 中。'
        } else if (error.killed || error.signal === 'SIGTERM') {
          code = 'git_timeout'
          message = 'Git 命令超时。'
        }
        const wrapped = new LibraryError(code, message, 500, sanitizeText(stderr || error.message).slice(0, 800))
        wrapped.stderr = sanitizeText(stderr || error.message)
        reject(wrapped)
      },
    )
  })
}

/** Read branch, HEAD, remote, cleanliness and tracking state for the clone. */
export async function getRepoInfo(repoDir) {
  let stat
  try {
    stat = await fs.stat(repoDir)
  } catch {
    throw new LibraryError('repo_missing', `本地动效库尚未下载：${repoDir}。请在「夏夏动效库」面板点击「下载动效库」，或检查插件配置的 repoDir。`, 404)
  }
  if (!stat.isDirectory()) {
    throw new LibraryError('repo_missing', `本地动效库路径不是文件夹：${repoDir}`, 404)
  }

  let top
  try {
    top = (await runGit(repoDir, ['rev-parse', '--show-toplevel'])).stdout.trim()
  } catch (error) {
    throw new LibraryError('not_a_repo', `该目录不是 Git 仓库：${repoDir}`, 409, error.detail)
  }
  const [realRepo, realTop] = await Promise.all([fs.realpath(repoDir), fs.realpath(top)])
  if (path.resolve(realRepo).toLowerCase() !== path.resolve(realTop).toLowerCase()) {
    throw new LibraryError('not_a_repo', `该目录不是 Git 仓库的根目录：${repoDir}`, 409)
  }

  let head
  try {
    head = (await runGit(repoDir, ['rev-parse', '--verify', 'HEAD'])).stdout.trim()
  } catch (error) {
    throw new LibraryError('not_a_repo', '该仓库还没有可用的提交（HEAD）。', 409, error.detail)
  }

  const [log, branchOut, remoteOut, statusOut, upstreamOut] = await Promise.all([
    runGit(repoDir, ['log', '-1', '--format=%cI%x00%s']).then(r => r.stdout).catch(() => ''),
    runGit(repoDir, ['rev-parse', '--abbrev-ref', 'HEAD']).then(r => r.stdout.trim()).catch(() => 'HEAD'),
    runGit(repoDir, ['config', '--get', 'remote.origin.url']).then(r => r.stdout.trim()).catch(() => ''),
    runGit(repoDir, ['status', '--porcelain', '--untracked-files=no']).then(r => r.stdout).catch(() => ''),
    runGit(repoDir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).then(r => r.stdout.trim()).catch(() => ''),
  ])
  const [commitDate = '', ...subjectParts] = log.split('\u0000')
  const subject = subjectParts.join('\u0000').trim()
  const dirty = statusOut.trim() !== ''

  return {
    path: repoDir,
    branch: branchOut || 'HEAD',
    head,
    shortHead: head.slice(0, 7),
    commitDate: commitDate.trim(),
    subject,
    remoteUrl: redactUrl(remoteOut),
    webUrl: remoteWebUrl(remoteOut),
    upstream: upstreamOut || null,
    dirty,
    clean: !dirty,
  }
}

export function publicRepo(info) {
  return {
    path: info.path,
    branch: info.branch,
    head: info.head,
    shortHead: info.shortHead,
    commitDate: info.commitDate,
    subject: info.subject,
    remoteUrl: info.remoteUrl,
    webUrl: info.webUrl,
    upstream: info.upstream,
    dirty: info.dirty,
    clean: info.clean,
  }
}

function classifyGitError(error, action = 'pull') {
  const stderr = sanitizeText(error && error.stderr ? error.stderr : error && error.message ? error.message : '')
  const text = stderr.toLowerCase()
  const detail = stderr.slice(0, 700)
  if (error && error.code === 'git_timeout') {
    return new LibraryError('pull_timeout', action === 'clone' ? '下载动效库超时，请检查网络后重试。' : '拉取更新超时，请检查网络后重试。', 504, detail)
  }
  if (error && error.code === 'git_missing') {
    return new LibraryError('git_missing', '未找到 Git。请先安装 Git 并确保 git 在 PATH 中。', 500, detail)
  }
  if (/not possible to fast-forward|cannot fast-forward|diverging branches|need to specify how to reconcile/.test(text)) {
    return new LibraryError('not_fast_forward', '本地分支与远程分支已经分叉，无法快进更新。请手动处理本地提交后再试。', 409, detail)
  }
  if (/there is no tracking information|no upstream|no tracking|does not have any commits yet/.test(text)) {
    return new LibraryError('no_upstream', '当前分支没有可用的上游跟踪分支，无法拉取更新。', 409, detail)
  }
  if (/could not read username|terminal prompts disabled|authentication failed|permission denied|repository not found|returned error: 403|returned error: 401/.test(text)) {
    return new LibraryError('auth_failed', '远程仓库拒绝了访问。请确认网络与仓库地址，且本机 Git 凭据可以非交互地访问该仓库。', 502, detail)
  }
  if (/could not resolve host|unable to access|failed to connect|connection timed out|network is unreachable|recv failure|connection reset|ssl|tls|failed to receive handshake|proxy/.test(text)) {
    return new LibraryError('network', '无法连接远程仓库，请检查网络后重试。', 502, detail)
  }
  if (/would be overwritten|local changes|please commit your changes|stash them/.test(text)) {
    return new LibraryError('repo_dirty', '本地仓库有改动会与更新冲突，请先提交或撤销这些改动后重试。', 409, detail)
  }
  return new LibraryError('pull_failed', action === 'clone' ? '下载动效库失败，详情见下方 Git 输出。' : '拉取更新失败，详情见下方 Git 输出。', 502, detail)
}

// -------------------------------------------------------------------- notes --

function normalizeText(value) {
  return typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim() : ''
}

function parseNoteSections(markdown) {
  const text = String(markdown ?? '').replace(/\r\n/g, '\n')
  const title = (text.match(/^#\s+(.+)$/m) || [])[1] || ''
  const sections = new Map()
  const matches = [...text.matchAll(/<a id="effect-([^"]+)"><\/a>/g)]
  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1]
    const start = matches[i].index + matches[i][0].length
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length
    sections.set(id, text.slice(start, end).trim())
  }
  return { title: title.trim(), sections }
}

/**
 * Convert one note section to readable plain text for search, tool output and
 * the panel's prose view. React escapes this text; no HTML from the repo is
 * ever interpreted as markup.
 */
export function sectionToPlain(section) {
  const lines = String(section ?? '').replace(/\r\n/g, '\n').split('\n')
  const out = []
  for (let line of lines) {
    const trimmed = line.trim()
    if (trimmed === '') {
      out.push('')
      continue
    }
    if (/^<a\s/i.test(trimmed) || /^<\/?(?:div|span|p|br|img)\b/i.test(trimmed)) continue
    const isTable = trimmed.startsWith('|')
    if (!isTable && /!?\[[^\]]*\]\([^)]*\)/.test(trimmed)) {
      const stripped = trimmed.replace(/!?\[[^\]]*\]\([^)]*\)/g, '').replace(/[·•|:\-\s]/g, '')
      if (stripped === '') continue
    }
    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      const title = heading[2].replace(/\s+#+\s*$/, '').trim()
      if (title) {
        out.push(title)
        out.push('')
      }
      continue
    }
    if (isTable) {
      const cells = trimmed.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(cell => cell.trim())
      if (cells.every(cell => /^:?-{2,}:?$/.test(cell) || cell === '')) continue
      const clean = cells
        .map(cell => cell.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim())
        .filter(Boolean)
      if (clean.length) out.push(clean.join('  ·  '))
      continue
    }
    let text = line.replace(/^\s*>\s?/, '')
    text = text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    text = text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/`([^`]+)`/g, '$1')
    if (/^\s*[-*+]\s+/.test(text)) text = text.replace(/^\s*[-*+]\s+/, '• ')
    if (/^\s*\d+\.\s+/.test(text)) text = text.replace(/^\s*(\d+)\.\s+/, '$1. ')
    out.push(text.replace(/\s+$/, ''))
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/** Short, human-readable hint derived from the package prompt when no summary exists. */
export function deriveHint(prompt, fallback = '') {
  const firstLine = String(prompt ?? '').split(/\r?\n/).map(s => s.trim()).find(Boolean) || ''
  let hint = firstLine.replace(/^.*?单独实现「[^」]*」[。.：:，,\s]*/, '')
  hint = hint.split(/参考\s*effect\.js|参考原始|参考原版|参考 /i)[0].trim()
  if (!hint) hint = firstLine
  if (hint.length > 96) hint = hint.slice(0, 94).trimEnd() + '…'
  return hint || fallback
}

// ---------------------------------------------------------------------- zip --

function findEocd(buf) {
  if (buf.length < 22) return -1
  const stop = Math.max(0, buf.length - 22 - 0xffff)
  for (let i = buf.length - 22; i >= stop; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i
  }
  return -1
}

/** Minimal read-only ZIP central directory reader (stored + deflate entries). */
export function readZipEntries(buf) {
  const eocd = findEocd(buf)
  if (eocd < 0) throw new Error('ZIP end-of-central-directory record not found')
  const total = buf.readUInt16LE(eocd + 10)
  const cdSize = buf.readUInt32LE(eocd + 12)
  const cdOffset = buf.readUInt32LE(eocd + 16)
  if (total === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) throw new Error('ZIP64 archives are not supported')
  if (cdOffset + cdSize > buf.length) throw new Error('ZIP central directory is out of bounds')
  let offset = cdOffset
  const entries = []
  for (let i = 0; i < total; i++) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== 0x02014b50) throw new Error('Invalid ZIP central directory entry')
    const flags = buf.readUInt16LE(offset + 8)
    const method = buf.readUInt16LE(offset + 10)
    const csize = buf.readUInt32LE(offset + 20)
    const usize = buf.readUInt32LE(offset + 24)
    const nameLen = buf.readUInt16LE(offset + 28)
    const extraLen = buf.readUInt16LE(offset + 30)
    const commentLen = buf.readUInt16LE(offset + 32)
    const localOffset = buf.readUInt32LE(offset + 42)
    if (offset + 46 + nameLen > buf.length) throw new Error('Invalid ZIP entry name')
    const nameBytes = buf.subarray(offset + 46, offset + 46 + nameLen)
    const name = nameBytes.toString((flags & 0x800) !== 0 ? 'utf8' : 'latin1')
    entries.push({ name, flags, method, csize, usize, localOffset })
    offset += 46 + nameLen + extraLen + commentLen
    if (entries.length > 5000) throw new Error('ZIP has too many entries')
  }
  return entries
}

export function readZipEntry(buf, entry, maxBytes = MAX_ZIP_ENTRY_BYTES) {
  if (entry.usize > maxBytes) throw new Error(`ZIP entry is too large: ${entry.name}`)
  const at = entry.localOffset
  if (at + 30 > buf.length || buf.readUInt32LE(at) !== 0x04034b50) throw new Error('Invalid ZIP local file header')
  const nameLen = buf.readUInt16LE(at + 26)
  const extraLen = buf.readUInt16LE(at + 28)
  const start = at + 30 + nameLen + extraLen
  if (start + entry.csize > buf.length) throw new Error('ZIP entry data is out of bounds')
  const compressed = buf.subarray(start, start + entry.csize)
  let data
  if (entry.method === 0) data = Buffer.from(compressed)
  else if (entry.method === 8) data = zlib.inflateRawSync(compressed, { maxOutputLength: maxBytes })
  else throw new Error(`Unsupported ZIP compression method: ${entry.method}`)
  if (data.length > maxBytes) throw new Error(`ZIP entry inflates beyond ${maxBytes} bytes`)
  return data.toString('utf8')
}

function pickZipEntry(entries, test) {
  const depth = name => name.split('/').length
  return entries
    .filter(entry => !/(^|\/)interactive\//.test(entry.name) && !/(^|\/)vendor\//.test(entry.name) && test(entry.name))
    .sort((a, b) => depth(a.name) - depth(b.name) || a.name.length - b.name.length)[0] || null
}

/** Read the package README and prompt from one ZIP buffer. */
export function readZipDocs(buf) {
  const entries = readZipEntries(buf)
  const readmeEntry = pickZipEntry(entries, name => /(^|\/)README\.md$/i.test(name))
  const promptEntry = pickZipEntry(entries, name => /(^|\/)提示词\.txt$/i.test(name) || /(^|\/)prompt\.txt$/i.test(name))
  const readme = readmeEntry ? readZipEntry(buf, readmeEntry) : ''
  const prompt = promptEntry ? readZipEntry(buf, promptEntry) : ''
  return { readme: normalizeText(readme), prompt: normalizeText(prompt), files: entries.map(entry => entry.name) }
}

// ------------------------------------------------------------------ library --

function safeChild(root, relative) {
  if (typeof relative !== 'string' || relative.trim() === '' || path.isAbsolute(relative)) {
    throw new LibraryError('invalid_path', `仓库索引包含无效的相对路径：${String(relative)}`, 500)
  }
  const resolved = path.resolve(root, relative)
  const fromRoot = path.relative(root, resolved)
  if (fromRoot === '' || fromRoot.startsWith('..') || path.isAbsolute(fromRoot)) {
    throw new LibraryError('invalid_path', `仓库索引包含越界路径：${relative}`, 500)
  }
  return resolved
}

function safeChildOrNull(root, relative) {
  try {
    return safeChild(root, relative)
  } catch {
    return null
  }
}

function stringField(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeEntry(raw, order) {
  if (!raw || typeof raw !== 'object') return null
  const id = stringField(raw.id)
  const name = stringField(raw.name)
  if (!id || !name) return null
  const note = Number.isFinite(Number(raw.note)) ? Number(raw.note) : 0
  const duration = Number(raw.durationSeconds)
  return {
    id,
    name,
    note,
    order,
    implementation: stringField(raw.implementation),
    durationSeconds: Number.isFinite(duration) ? duration : 0,
    tools: stringField(raw.tools),
    summary: stringField(raw.summary),
    sourceFile: stringField(raw.sourceFile),
    onlineSource: stringField(raw.onlineSource),
    zip: stringField(raw.zip),
    interaction: Boolean(raw.interaction),
    notePage: stringField(raw.notePage),
    liveUrl: stringField(raw.liveUrl),
    hasInteractiveSubpage: Boolean(raw.hasInteractiveSubpage),
  }
}

function parseCatalog(text) {
  let raw
  try {
    raw = JSON.parse(text)
  } catch {
    throw new LibraryError('catalog_invalid', '动效库的 catalog.json 无法解析，仓库内容可能不完整。', 502)
  }
  if (!Array.isArray(raw)) throw new LibraryError('catalog_invalid', '动效库的 catalog.json 不是数组。', 502)
  const items = []
  for (let i = 0; i < raw.length; i++) {
    const item = normalizeEntry(raw[i], i)
    if (item) items.push(item)
  }
  return items
}

export function publicListItem(item) {
  return {
    id: item.id,
    name: item.name,
    note: item.note,
    noteTitle: item.noteTitle,
    hint: item.hint,
    tools: item.tools,
    implementation: item.implementation,
    interaction: item.interaction,
    durationSeconds: item.durationSeconds,
    liveUrl: item.liveUrl,
    hasInteractiveSubpage: item.hasInteractiveSubpage,
  }
}

function cap(value, max) {
  const text = String(value ?? '')
  return text.length > max ? text.slice(0, max) : text
}

async function buildLibrary(repoDir, info, stamp) {
  let catalogText
  let catalogStat
  try {
    const catalogPath = path.join(repoDir, CATALOG_FILE)
    catalogStat = await fs.stat(catalogPath)
    catalogText = await fs.readFile(catalogPath, 'utf8')
  } catch {
    throw new LibraryError('catalog_missing', `动效库缺少 ${CATALOG_FILE}：${repoDir}`, 502)
  }
  const baseItems = parseCatalog(catalogText)

  const noteCache = new Map()
  const readNote = async notePage => {
    const key = notePage || ''
    if (noteCache.has(key)) return noteCache.get(key)
    let parsed = { title: '', sections: new Map() }
    if (key) {
      try {
        const text = await fs.readFile(safeChild(repoDir, key), 'utf8')
        parsed = parseNoteSections(text)
      } catch {
        // A missing or malformed note must not take the whole library down.
      }
    }
    noteCache.set(key, parsed)
    return parsed
  }

  const items = []
  let zipErrors = 0
  for (const base of baseItems) {
    const note = await readNote(base.notePage)
    const rawSection = note.sections.get(base.id) || ''
    const sectionPlain = cap(sectionToPlain(rawSection), SECTION_LIMIT)
    const heading = (rawSection.match(/^#{1,6}\s+(.+)$/m) || [])[1]?.trim() || ''

    let docs = { readme: '', prompt: '', files: [] }
    let zipError = null
    try {
      if (!base.zip) throw new Error('catalog entry has no zip path')
      const zipPath = safeChild(repoDir, base.zip)
      const buf = await fs.readFile(zipPath)
      docs = readZipDocs(buf)
    } catch (error) {
      zipErrors++
      zipError = String(error && error.message ? error.message : error).slice(0, 200)
    }

    const hint = base.summary || deriveHint(docs.prompt, heading || base.name)
    const noteTitle = note.title || ''
    items.push({
      ...base,
      noteTitle,
      heading,
      hint,
      sectionMarkdown: cap(rawSection, SECTION_LIMIT),
      sectionPlain,
      prompt: cap(docs.prompt, PROMPT_LIMIT),
      readme: cap(docs.readme, README_LIMIT),
      zipFiles: docs.files,
      zipError,
      _name: base.name.toLowerCase(),
      _id: base.id.toLowerCase(),
      _noteTitle: noteTitle.toLowerCase(),
      _hint: hint.toLowerCase(),
      _summary: base.summary.toLowerCase(),
      _tools: base.tools.toLowerCase(),
      _impl: base.implementation.toLowerCase(),
      _prompt: cap(docs.prompt, 4000).toLowerCase(),
      _section: cap(sectionPlain, 6000).toLowerCase(),
    })
  }

  const notesMap = new Map()
  for (const item of items) {
    const entry = notesMap.get(item.note) || { note: item.note, title: item.noteTitle, count: 0 }
    entry.count++
    if (!entry.title && item.noteTitle) entry.title = item.noteTitle
    notesMap.set(item.note, entry)
  }
  const notes = [...notesMap.values()].sort((a, b) => b.note - a.note)
  const stats = {
    total: items.length,
    notes: notes.length,
    interactive: items.filter(item => item.interaction).length,
    animation: items.filter(item => !item.interaction).length,
    zipErrors,
  }
  return { stamp, head: info.head, items, notes, stats, catalogMtime: catalogStat.mtimeMs }
}

function scoreItem(item, terms) {
  let score = 0
  let hits = 0
  for (const term of terms) {
    let s = 0
    if (item._name === term) s += 40
    else if (item._name.includes(term)) s += 16
    if (item._id.includes(term)) s += 8
    if (item._hint.includes(term)) s += 7
    if (item._summary.includes(term)) s += 6
    if (item._tools.includes(term)) s += 4
    if (item._impl.includes(term)) s += 4
    if (item._noteTitle.includes(term)) s += 3
    if (String(item.note) === term) s += 10
    if (item._prompt.includes(term)) s += 2
    if (item._section.includes(term)) s += 2
    if (s > 0) {
      hits++
      score += s
    }
  }
  return { score, hits }
}

/** Classify the configured directory without creating or modifying it. */
async function inspectRepoDir(repoDir) {
  try {
    const stat = await fs.stat(repoDir)
    if (!stat.isDirectory()) return 'not_directory'
    const entries = await fs.readdir(repoDir)
    return entries.length === 0 ? 'empty' : 'present'
  } catch (error) {
    if (error && error.code === 'ENOENT') return 'missing'
    throw error
  }
}

export class MotionLibrary {
  constructor(repoDir = DEFAULT_REPO_DIR, options = {}) {
    this.repoDir = path.resolve(repoDir || DEFAULT_REPO_DIR)
    const upstream = options && typeof options.upstreamUrl === 'string' ? options.upstreamUrl.trim() : ''
    this.upstreamUrl = upstream || UPSTREAM_URL
    this._cache = null
    this._updating = false
  }

  async _current() {
    const info = await getRepoInfo(this.repoDir)
    let catalogStat
    try {
      catalogStat = await fs.stat(path.join(this.repoDir, CATALOG_FILE))
    } catch {
      throw new LibraryError('catalog_missing', `动效库缺少 ${CATALOG_FILE}：${this.repoDir}`, 502)
    }
    const stamp = `${info.head}:${catalogStat.mtimeMs}:${catalogStat.size}`
    if (!this._cache || this._cache.stamp !== stamp) {
      this._cache = await buildLibrary(this.repoDir, info, stamp)
    }
    return { data: this._cache, info }
  }

  async overview() {
    const state = await inspectRepoDir(this.repoDir)
    const missing = state === 'missing' || state === 'empty' || state === 'not_directory'
    if (missing) {
      // A fresh installation has no library yet. This is a normal first-run
      // state, not a failure: the panel offers a manual download button.
      return {
        repo: null,
        stats: null,
        notes: [],
        skill: { name: SKILL_NAME },
        upstreamUrl: this.upstreamUrl,
        fetchedAt: new Date().toISOString(),
        needsSetup: true,
        setup: {
          state,
          repoDir: this.repoDir,
          message: state === 'not_directory'
            ? `动效库路径不是文件夹：${this.repoDir}`
            : `尚未下载动效库：${this.repoDir}`,
        },
      }
    }
    const { data, info } = await this._current()
    return {
      repo: publicRepo(info),
      stats: data.stats,
      notes: data.notes,
      skill: { name: SKILL_NAME },
      upstreamUrl: this.upstreamUrl,
      fetchedAt: new Date().toISOString(),
      needsSetup: false,
    }
  }

  async search(options = {}) {
    const { data } = await this._current()
    const rawQuery = typeof options.query === 'string' ? options.query.normalize('NFKC').replace(/\s+/g, ' ').trim() : ''
    const query = rawQuery.slice(0, 120)
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8)
    const note = options.note === undefined || options.note === null || options.note === '' ? null : Number(options.note)
    if (note !== null && (!Number.isInteger(note) || note < 1)) throw new LibraryError('invalid_note', 'note 必须是正整数。', 400)
    const mode = options.mode === undefined || options.mode === null || options.mode === '' ? 'all' : String(options.mode)
    if (!['all', 'interactive', 'animation'].includes(mode)) throw new LibraryError('invalid_mode', 'mode 只能是 all、interactive 或 animation。', 400)
    let limit = options.limit === undefined || options.limit === null || options.limit === '' ? 30 : Number(options.limit)
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new LibraryError('invalid_limit', 'limit 必须是 1 到 50 之间的整数。', 400)
    let offset = options.offset === undefined || options.offset === null || options.offset === '' ? 0 : Number(options.offset)
    if (!Number.isInteger(offset) || offset < 0) throw new LibraryError('invalid_offset', 'offset 必须是非负整数。', 400)

    const pool = data.items.filter(item => {
      if (note !== null && item.note !== note) return false
      if (mode === 'interactive' && !item.interaction) return false
      if (mode === 'animation' && item.interaction) return false
      return true
    })

    let ranked
    if (terms.length === 0) {
      ranked = pool.map(item => ({ item, score: 0 }))
    } else {
      const all = []
      const some = []
      for (const item of pool) {
        const { score, hits } = scoreItem(item, terms)
        if (hits === terms.length) all.push({ item, score })
        else if (hits > 0) some.push({ item, score })
      }
      ranked = all.length > 0 ? all : some
    }
    ranked.sort((a, b) => b.score - a.score || b.item.note - a.item.note || b.item.order - a.item.order)
    const total = ranked.length
    const slice = ranked.slice(offset, offset + limit)
    return {
      total,
      offset,
      limit,
      query,
      note,
      mode,
      hasMore: offset + slice.length < total,
      items: slice.map(pair => publicListItem(pair.item)),
    }
  }

  async getItem(id) {
    const key = typeof id === 'string' ? id.trim() : ''
    if (!key) throw new LibraryError('invalid_id', '缺少动效 id。', 400)
    const { data, info } = await this._current()
    const item = data.items.find(entry => entry.id === key)
    if (!item) throw new LibraryError('item_not_found', `没有找到动效：${key}`, 404)
    const repo = this.repoDir
    return {
      ...publicListItem(item),
      summary: item.summary,
      heading: item.heading,
      sectionMarkdown: item.sectionMarkdown,
      sectionPlain: item.sectionPlain,
      prompt: item.prompt,
      readme: item.readme,
      sourceFile: item.sourceFile,
      onlineSource: item.onlineSource,
      zip: item.zip,
      notePage: item.notePage,
      zipFiles: item.zipFiles,
      zipError: item.zipError,
      paths: {
        repo,
        // sourceFile in catalog.json names the file inside the ZIP; the clone's
        // browsable main source is onlineSource (source/<id>.js).
        source: safeChildOrNull(repo, item.onlineSource),
        zip: safeChildOrNull(repo, item.zip),
        note: safeChildOrNull(repo, item.notePage),
        packageSource: item.sourceFile,
      },
      repo: publicRepo(info),
    }
  }

  /**
   * Download the library on first use (shallow clone), then fetch and
   * fast-forward the local clone. Existing clones reject when the worktree
   * has tracked modifications, the branch is detached, or a pull is running.
   */
  async update() {
    if (this._updating) throw new LibraryError('update_in_progress', '动效库正在更新，请稍候。', 409)
    this._updating = true
    try {
      const state = await inspectRepoDir(this.repoDir)
      if (state === 'not_directory') {
        throw new LibraryError('repo_missing', `本地动效库路径不是文件夹：${this.repoDir}`, 409)
      }
      if (state === 'missing' || state === 'empty') return await this._clone(state)

      const before = await getRepoInfo(this.repoDir)
      if (before.dirty) {
        throw new LibraryError('repo_dirty', '本地仓库有未提交的改动，已停止更新。请先提交或撤销这些改动后重试。', 409)
      }
      if (!before.branch || before.branch === 'HEAD') {
        throw new LibraryError('detached_head', '本地仓库处于分离 HEAD 状态，无法快进更新。请先切换到跟踪远程的分支。', 409)
      }
      if (!before.upstream) {
        throw new LibraryError('no_upstream', '当前分支没有配置上游跟踪分支，无法拉取更新。', 409)
      }

      let pullOut
      try {
        pullOut = await runGit(this.repoDir, ['pull', '--ff-only', '--no-rebase', '--no-edit'], { timeout: 120_000 })
      } catch (error) {
        throw classifyGitError(error, 'pull')
      }

      const after = await getRepoInfo(this.repoDir)
      const checkedAt = new Date().toISOString()
      if (after.head === before.head) {
        return {
          status: 'up_to_date',
          message: '动效库已是最新版本。',
          repo: publicRepo(after),
          before: { head: before.head, shortHead: before.shortHead },
          after: { head: after.head, shortHead: after.shortHead, commitDate: after.commitDate, subject: after.subject },
          commitCount: 0,
          newCommits: [],
          changes: { added: [], updated: [], removed: [], addedCount: 0, updatedCount: 0, removedCount: 0, total: 0 },
          checkedAt,
        }
      }

      let oldMap = new Map()
      let newMap = new Map()
      let diffUnavailable = false
      try {
        const [oldText, newText] = await Promise.all([
          runGit(this.repoDir, ['show', `${before.head}:${CATALOG_FILE}`], { timeout: 30_000 }).then(r => r.stdout),
          runGit(this.repoDir, ['show', `${after.head}:${CATALOG_FILE}`], { timeout: 30_000 }).then(r => r.stdout),
        ])
        oldMap = new Map(parseCatalog(oldText).map(item => [item.id, item]))
        newMap = new Map(parseCatalog(newText).map(item => [item.id, item]))
      } catch {
        diffUnavailable = true
      }

      const added = []
      const updated = []
      const removed = []
      if (!diffUnavailable) {
        for (const [id, item] of newMap) {
          const old = oldMap.get(id)
          if (!old) added.push({ id, name: item.name, note: item.note })
          else if (JSON.stringify(old) !== JSON.stringify(item)) updated.push({ id, name: item.name, note: item.note })
        }
        for (const [id, item] of oldMap) {
          if (!newMap.has(id)) removed.push({ id, name: item.name, note: item.note })
        }
      }

      const [countOut, logOut] = await Promise.all([
        runGit(this.repoDir, ['rev-list', '--count', `${before.head}..${after.head}`]).then(r => r.stdout.trim()).catch(() => ''),
        runGit(this.repoDir, ['log', '--format=%h%x00%s', `${before.head}..${after.head}`]).then(r => r.stdout).catch(() => ''),
      ])
      const newCommits = logOut.split('\n').map(line => line.trim()).filter(Boolean).slice(0, 20).map(line => {
        const [short, ...subject] = line.split('\u0000')
        return { short, subject: subject.join('\u0000').trim() }
      })

      this._cache = null

      return {
        status: 'updated',
        message: `已拉取 ${newCommits.length || countOut || 0} 个新提交。`,
        repo: publicRepo(after),
        before: { head: before.head, shortHead: before.shortHead },
        after: { head: after.head, shortHead: after.shortHead, commitDate: after.commitDate, subject: after.subject },
        commitCount: Number.parseInt(countOut, 10) || newCommits.length,
        newCommits,
        changes: {
          added: added.slice(0, 30),
          updated: updated.slice(0, 30),
          removed: removed.slice(0, 30),
          addedCount: added.length,
          updatedCount: updated.length,
          removedCount: removed.length,
          total: added.length + updated.length + removed.length,
        },
        diffUnavailable,
        gitSummary: sanitizeText(`${pullOut.stdout}\n${pullOut.stderr}`).split('\n').filter(Boolean).slice(-6).join('\n').slice(0, 600),
        checkedAt,
      }
    } finally {
      this._updating = false
    }
  }

  /**
   * First-run download: shallow-clone the upstream library into `repoDir`.
   * Only a directory that was missing or empty is touched; a failed clone is
   * cleaned back to that state.
   */
  async _clone(state) {
    const parent = path.dirname(this.repoDir)
    await fs.mkdir(parent, { recursive: true })
    try {
      await runGit(parent, ['clone', '--depth', '1', '--origin', 'origin', '--', this.upstreamUrl, this.repoDir], { timeout: 300_000 })
    } catch (error) {
      try {
        if (state === 'missing') {
          await fs.rm(this.repoDir, { recursive: true, force: true })
        } else {
          const leftovers = await fs.readdir(this.repoDir)
          for (const name of leftovers) await fs.rm(path.join(this.repoDir, name), { recursive: true, force: true })
        }
      } catch { /* best-effort cleanup; the original Git error below matters more */ }
      throw classifyGitError(error, 'clone')
    }

    this._cache = null
    const { data, info } = await this._current()
    const checkedAt = new Date().toISOString()
    return {
      status: 'cloned',
      message: `已下载动效库：共 ${data.stats.total} 组动效。`,
      repo: publicRepo(info),
      before: null,
      after: { head: info.head, shortHead: info.shortHead, commitDate: info.commitDate, subject: info.subject },
      commitCount: 0,
      newCommits: [],
      changes: {
        added: data.items.slice(0, 30).map(item => ({ id: item.id, name: item.name, note: item.note })),
        updated: [],
        removed: [],
        addedCount: data.stats.total,
        updatedCount: 0,
        removedCount: 0,
        total: data.stats.total,
      },
      checkedAt,
    }
  }
}
