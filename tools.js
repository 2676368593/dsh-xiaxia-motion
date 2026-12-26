/**
 * Agent tools for the Xiaxia motion library.
 *
 * `xiaxia_motion_search` returns a short, ranked candidate list;
 * `xiaxia_motion_read` returns the prompt, package README and local paths for
 * one chosen effect. The skill tells the Agent to read the real source file
 * before adapting anything into a project.
 */
import { LibraryError } from './library.js'

export const SEARCH_TOOL_NAME = 'xiaxia_motion_search'
export const READ_TOOL_NAME = 'xiaxia_motion_read'

const DEFAULT_LIMIT = 8
const MAX_LIMIT = 20

function textBlock(text) {
  return [{ type: 'text', text }]
}

function toolFailure(operation, error) {
  if (error && (error.name === 'AbortError' || error.code === 'aborted')) return error
  const code = error instanceof LibraryError ? error.code : error && typeof error.code === 'string' ? error.code : 'error'
  const message = error && error.message ? error.message : String(error)
  const wrapped = new Error(`Xiaxia motion ${operation} failed (${code}): ${message}`)
  wrapped.code = code
  return wrapped
}

function capText(value, max) {
  const text = String(value ?? '')
  if (text.length <= max) return { text, truncated: false }
  return { text: text.slice(0, max) + '\n…[truncated]', truncated: true }
}

const SEARCH_DESCRIPTION = 'Search the local Xiaxia motion library (夏夏的AI灵感 · 动效源码库) for ready-to-adapt UI motion and interaction source code: buttons, switches, sliders, knobs, loading indicators, progress bars, navigation, likes, clocks, volume controls, keyboards, cards, particles, materials and more. Returns ranked summaries with an exact `id`, name, issue number, a one-line hint, implementation tools and a live preview URL. Use it before writing a distinctive UI motion, then call xiaxia_motion_read with the chosen id to get the original prompt, package README with integration notes, and local source/ZIP paths. Chinese keywords work best; omit the query to browse the newest effects.'

const READ_DESCRIPTION = 'Read one Xiaxia motion library effect identified by an `id` from xiaxia_motion_search. Returns the original creation prompt, the package README (integration, embedding, tuning and license notes), the original note section, the list of files inside the offline ZIP, and absolute local paths to the main source file, the ZIP package and the repo. Read the actual source at `sourcePath` (or the ZIP\'s effect.js / README.md) before adapting the effect into the user\'s project: do not invent an API from the prompt alone.'

export function createMotionTools(library) {
  const searchTool = {
    name: SEARCH_TOOL_NAME,
    description: SEARCH_DESCRIPTION,
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: 'Optional intent keywords, ideally Chinese: the UI part plus the desired feel or style, e.g. "底部导航 墨滴", "点赞 果冻", "加载 玻璃", "旋钮 磁吸", "卡片 3D", "粒子 星云". Multiple terms are matched together first, then any term. Omit to browse the newest entries.',
        },
        note: {
          type: 'integer',
          description: 'Optional issue number (1–37 in the current library) to restrict results to one issue.',
        },
        mode: {
          type: 'string',
          enum: ['all', 'interactive', 'animation'],
          description: 'Optional filter: "interactive" for effects with real input (mouse/touch/keyboard), "animation" for playback-only demonstrations, "all" (default) for both.',
        },
        limit: {
          type: 'integer',
          description: `Maximum results to return. Default ${DEFAULT_LIMIT}; allowed 1–${MAX_LIMIT}.`,
        },
      },
      required: [],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string' },
          total: { type: 'integer' },
          returned: { type: 'integer' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                note: { type: 'integer' },
                noteTitle: { type: 'string' },
                hint: { type: 'string' },
                tools: { type: 'string' },
                implementation: { type: 'string' },
                interaction: { type: 'boolean' },
                durationSeconds: { type: 'number' },
                liveUrl: { type: 'string' },
              },
              required: ['id', 'name', 'note', 'noteTitle', 'hint', 'tools', 'implementation', 'interaction', 'durationSeconds', 'liveUrl'],
            },
          },
        },
        required: ['query', 'total', 'returned', 'items'],
      },
      render(_args, value) {
        const lines = []
        if (value.total === 0) {
          lines.push(`No Xiaxia motion effects matched${value.query ? ` "${value.query}"` : ''}.`)
          lines.push('Try broader or different Chinese keywords, drop the note/mode filter, or browse with an empty query. If the library is missing or looks stale, ask the user to open the "夏夏动效库" panel: click "下载动效库" on first use, or "详情与更新" → "更新动效库" afterwards.')
          return textBlock(lines.join('\n'))
        }
        lines.push(`Xiaxia motion library — ${value.total} matching effect(s)${value.query ? ` for "${value.query}"` : ' (newest first)'}; showing ${value.returned}.`)
        value.items.forEach((item, index) => {
          lines.push('', `${index + 1}. ${item.name}  [id: ${item.id}]`, `   issue ${item.note}${item.noteTitle ? ' · ' + item.noteTitle : ''} · ${item.interaction ? 'interactive' : 'animation-only'} · ${item.durationSeconds}s`)
          if (item.hint) lines.push(`   ${item.hint}`)
          if (item.implementation) lines.push(`   implementation: ${item.implementation}`)
          if (item.tools) lines.push(`   tools: ${item.tools}`)
          if (item.liveUrl) lines.push(`   live preview: ${item.liveUrl}`)
        })
        lines.push('', 'Call xiaxia_motion_read with the chosen id to get its creation prompt, package README integration notes, and local source/ZIP paths. Read the real source before adapting it.')
        return textBlock(lines.join('\n'))
      },
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const query = input.query === undefined ? '' : input.query
      if (typeof query !== 'string') throw new Error('query must be a string')
      if (query.length > 200) throw new Error('query is too long; keep it under 200 characters')
      if (input.note !== undefined && (!Number.isInteger(input.note) || input.note < 1)) throw new Error('note must be a positive integer issue number')
      const mode = input.mode === undefined ? 'all' : input.mode
      if (!['all', 'interactive', 'animation'].includes(mode)) throw new Error('mode must be one of: all, interactive, animation')
      const limit = input.limit === undefined ? DEFAULT_LIMIT : input.limit
      if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) throw new Error(`limit must be an integer from 1 to ${MAX_LIMIT}`)
      let result
      try {
        result = await library.search({ query, note: input.note, mode, limit, offset: 0 })
      } catch (error) {
        throw toolFailure('search', error)
      }
      return {
        query: result.query,
        total: result.total,
        returned: result.items.length,
        items: result.items.map(item => ({
          id: item.id,
          name: item.name,
          note: item.note,
          noteTitle: item.noteTitle || '',
          hint: item.hint || '',
          tools: item.tools || '',
          implementation: item.implementation || '',
          interaction: Boolean(item.interaction),
          durationSeconds: item.durationSeconds || 0,
          liveUrl: item.liveUrl || '',
        })),
      }
    },
  }

  const readTool = {
    name: READ_TOOL_NAME,
    description: READ_DESCRIPTION,
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: {
          type: 'string',
          description: 'Exact effect id from a xiaxia_motion_search result, e.g. "37-nav-ink" or "29-button-shred". Do not pass a display name or URL.',
        },
      },
      required: ['id'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          note: { type: 'integer' },
          noteTitle: { type: 'string' },
          hint: { type: 'string' },
          implementation: { type: 'string' },
          tools: { type: 'string' },
          interaction: { type: 'boolean' },
          durationSeconds: { type: 'number' },
          liveUrl: { type: 'string' },
          sourcePath: { type: 'string' },
          zipPath: { type: 'string' },
          notePath: { type: 'string' },
          repoDir: { type: 'string' },
          zipFiles: { type: 'array', items: { type: 'string' } },
          prompt: { type: 'string' },
          readme: { type: 'string' },
          noteText: { type: 'string' },
          truncated: { type: 'boolean' },
        },
        required: ['id', 'name', 'note', 'noteTitle', 'hint', 'implementation', 'tools', 'interaction', 'durationSeconds', 'liveUrl', 'sourcePath', 'zipPath', 'notePath', 'repoDir', 'zipFiles', 'prompt', 'readme', 'noteText', 'truncated'],
      },
      render(_args, value) {
        const lines = [
          `${value.name}  [id: ${value.id}]`,
          `Issue ${value.note}${value.noteTitle ? ' · ' + value.noteTitle : ''} · ${value.interaction ? 'interactive' : 'animation-only'} · ${value.durationSeconds}s`,
          `Hint: ${value.hint}`,
          `Implementation: ${value.implementation}`,
          `Tools: ${value.tools}`,
          `Live preview: ${value.liveUrl}`,
          '',
          'Local files (read these before adapting):',
          `  source: ${value.sourcePath}`,
          `  zip:    ${value.zipPath}`,
          `  note:   ${value.notePath}`,
          `  repo:   ${value.repoDir}`,
        ]
        if (value.zipFiles.length) lines.push('', 'Offline package contents:', value.zipFiles.slice(0, 80).map(name => `  ${name}`).join('\n'))
        if (value.prompt) lines.push('', '=== Original creation prompt ===', value.prompt)
        if (value.readme) lines.push('', '=== Package README (integration, embedding, tuning, license) ===', value.readme)
        if (value.noteText) lines.push('', '=== Original note section ===', value.noteText)
        if (value.truncated) lines.push('', '[Some long text was truncated in this tool result; read the files above for the full content.]')
        lines.push('', 'Attribution: 夏夏的AI灵感 · MIT (keep the copyright and license text on substantial reuse; third-party assets keep their own licenses).')
        return textBlock(lines.join('\n'))
      },
    },
    async execute(args) {
      const id = args && typeof args.id === 'string' ? args.id.trim() : ''
      if (!id) throw new Error('id is required (use the exact id from xiaxia_motion_search)')
      let item
      try {
        item = await library.getItem(id)
      } catch (error) {
        throw toolFailure('read', error)
      }
      const prompt = capText(item.prompt, 4000)
      const readme = capText(item.readme, 8000)
      const noteText = capText(item.sectionPlain, 4000)
      return {
        id: item.id,
        name: item.name,
        note: item.note,
        noteTitle: item.noteTitle || '',
        hint: item.hint || '',
        implementation: item.implementation || '',
        tools: item.tools || '',
        interaction: Boolean(item.interaction),
        durationSeconds: item.durationSeconds || 0,
        liveUrl: item.liveUrl || '',
        sourcePath: item.paths.source || '',
        zipPath: item.paths.zip || '',
        notePath: item.paths.note || '',
        repoDir: item.paths.repo,
        zipFiles: Array.isArray(item.zipFiles) ? item.zipFiles.slice(0, 120) : [],
        prompt: prompt.text,
        readme: readme.text,
        noteText: noteText.text,
        truncated: prompt.truncated || readme.truncated || noteText.truncated,
      }
    },
  }

  return [searchTool, readTool]
}
