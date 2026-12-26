/**
 * 夏夏动效库 — Client half.
 *
 * Contributes a persistent entry to the left sidebar panel list, a main panel
 * that browses and searches the local motion library, and a manual update
 * action on this plugin's detail page in Plugins. Styles use DSH theme alias
 * tokens. The browser never touches the filesystem or Git directly: it calls
 * the authenticated Host routes under `/xiaxia-motion/api`.
 */
window.__ModuleLoader__.load({
  id: 'dsh-xiaxia-motion',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'xiaxiaMotion'
    const PANEL_ID = 'xiaxia-motion'
    const PACKAGE_NAME = 'dsh-xiaxia-motion'
    const PAGE_SIZE = 30

    // ------------------------------------------------------------- locale --

    const zh = {
      panel: '夏夏动效库',
      title: '夏夏动效库',
      subtitle: '把开源 UI 动效源码，变成你项目里的一处手感。',
      tabLibrary: '动效库',
      tabAbout: '详情与更新',
      statEffects: '组动效',
      statNotes: '期主题',
      statInteractive: '组可交互',
      commitLabel: '本地版本',
      searchPlaceholder: '搜索动效，例如：底部导航、点赞、加载、粒子…',
      searchLabel: '搜索动效',
      clearSearch: '清空搜索',
      searching: '正在搜索…',
      filterAllNotes: '全部期数',
      filterAll: '全部',
      filterInteractive: '可交互',
      filterAnimation: '纯动画',
      noteOption: '第 {note} 期 · {title}',
      resultCount: '共 {count} 组',
      resultCountQuery: '“{query}” · {count} 组',
      loading: '正在读取本地动效库…',
      loadMore: '加载更多',
      loadingMore: '加载中…',
      noResultsTitle: '没有找到匹配的动效',
      noResultsBody: '换个更宽泛的关键词，或清除筛选后再试；也可以到「详情与更新」拉取最新仓库。',
      clearFilters: '清除筛选',
      loadErrorTitle: '动效库读取失败',
      detailLoadErrorTitle: '动效详情读取失败',
      retry: '重试',
      tryLabel: '试试',
      suggestion0: '底部导航',
      suggestion1: '点赞',
      suggestion2: '加载',
      suggestion3: '开关',
      suggestion4: '滑块',
      suggestion5: '时钟',
      suggestion6: '卡片',
      suggestion7: '粒子',
      badgeInteractive: '可交互',
      badgeAnimation: '纯动画',
      cardAria: '查看动效：{name}',
      detailBack: '返回动效列表',
      detailLoading: '正在读取动效详情…',
      metaNote: '期数',
      metaDuration: '时长',
      metaKind: '类型',
      metaImplementation: '实现',
      metaTools: '工具',
      seconds: '{seconds} 秒',
      issueNumber: '第 {note} 期',
      sectionOriginal: '原片说明',
      sectionPrompt: 'AI 复刻提示词',
      sectionReadme: '包内接入说明（README）',
      sectionFiles: '本机文件',
      copy: '复制',
      copied: '已复制',
      copyFailed: '复制失败',
      copyPrompt: '复制提示词',
      copySourcePath: '复制源码路径',
      copyZipPath: '复制 ZIP 路径',
      copyAgent: '复制 Agent 指令',
      agentInstruction: '请使用 xiaxia-motion 技能，参考动效「{name}」（{id}，第 {note} 期）的源码和接入说明，把它适配进当前项目。先读取 {source} 与包内 README，再结合项目现有框架实现，并验证交互与响应式。',
      openPreview: '在线试玩',
      openSource: '查看上游源码',
      sourceLabel: '主源码',
      zipLabel: '离线包 ZIP',
      noteLabel: '说明页',
      filesHint: '以上文件已在本机克隆中，Agent 可直接读取。',
      promptEmpty: '该动效包未提供提示词。',
      readmeEmpty: '该动效包未提供 README。',
      sectionEmpty: '说明页暂无该动效的正文。',
      readmeSummary: '展开 README：接入、嵌入、调参与许可说明',
      aboutTitle: '仓库详情与更新',
      aboutSubtitle: '动效源码来自「夏夏的AI灵感」的 MIT 开源仓库。这里可以查看本地版本，并手动拉取最新动效。',
      repoCardTitle: '本地仓库',
      repoPath: '仓库路径',
      branchLabel: '分支',
      currentVersion: '当前版本',
      latestCommit: '最新提交',
      upstream: '远程仓库',
      stateLabel: '工作区状态',
      clean: '干净',
      dirty: '有未提交改动',
      countTotal: '动效总数',
      countIssues: '收录期数',
      countInteractive: '可交互动效',
      updateTitle: '手动更新动效库',
      updateBody: '点击后在本机动效仓库执行 git pull --ff-only，拉取最新动效源码、提示词与离线包。不会自动更新。',
      updateButton: '更新动效库',
      updating: '正在拉取更新…',
      updatingHint: '正在连接 GitHub 并拉取最新内容；通常几秒完成，首次下载约 82 MB 可能需要几分钟…',
      upToDate: '动效库已是最新版本',
      updated: '已更新到最新版本',
      downloadTitle: '下载本地动效库',
      downloadBody: '第一次使用需要把开源动效仓库克隆到本机；这是一次约 82 MB 的浅克隆，之后用「更新动效库」增量拉取。不会自动下载。',
      downloadButton: '下载动效库',
      downloading: '正在下载动效库…',
      downloadingHint: '正在从 GitHub 下载动效源码（约 82 MB），首次下载可能需要几分钟…',
      downloadPrereq: '需要联网与本机 Git；首次下载完成后，按钮会变为「更新动效库」。',
      cloned: '已下载动效库',
      clonedSummary: '共下载 {count} 组动效',
      setupTitle: '还没有下载本地动效库',
      setupBody: '第一次使用先把开源动效仓库下载到本机（约 82 MB）。完成后这里会列出全部动效，供你浏览，也供 Agent 搜索和读取源码。',
      setupPath: '保存位置：{path}',
      setupDownload: '下载动效库',
      setupDownloading: '正在下载动效库…',
      setupRetry: '重新下载',
      setupDetails: '查看详情与更新',
      setupHint: '下载只会克隆公开的开源仓库，不会修改你的项目。已经手动克隆过？可在插件配置里把 repoDir 指向它。',
      setupAboutNotice: '本地还没有动效库。当前配置路径：{path}',
      updateSummary: '新增 {added} 组 · 更新 {updated} 组 · 移除 {removed} 组',
      commitsCount: '拉取了 {count} 个新提交',
      addedList: '新增动效',
      updatedList: '更新的动效',
      removedList: '移除的动效',
      newCommitsTitle: '新提交',
      checkedAt: '检查时间：{time}',
      updateFailed: '更新失败',
      updatePrereq: '需要联网与本机 Git。首次点击会下载仓库（约 82 MB）；之后为快进更新，且仓库不能有未提交的改动。若本地分支与远程分叉，快进更新会停止并提示。',
      skillCardTitle: '在软件开发中使用',
      skillCardSubtitle: '已注册可选技能 xiaxia-motion，Agent 会按任务需要决定是否调用。',
      skillNameLabel: '技能名称',
      skillHow1: '直接描述你想要的界面手感，例如“给底部导航加入墨滴相连的切换动效”。',
      skillHow2: 'Agent 会搜索候选，再用 xiaxia_motion_read 读取提示词、接入说明与源码路径。',
      skillHow3: '在动效详情里可以复制“Agent 指令”，把指定动效交给当前对话。',
      skillToolsLabel: '配套工具',
      skillToolsValue: 'xiaxia_motion_search · xiaxia_motion_read',
      skillNote: '技能是按需选择的可选技能；如果当前会话的技能列表尚未刷新，新开一个会话即可。',
      skillExampleCopy: '复制示例指令',
      skillExampleText: '请使用 xiaxia-motion 技能，从夏夏动效库中挑选一款适合我当前界面的动效并接入项目，先说明候选与差异，再动手改代码。',
      detailActionLabel: '更新动效库',
      detailActionUpdating: '正在更新…',
      detailActionDone: '已更新',
      detailActionLatest: '已是最新',
      detailActionRetry: '重试更新',
      detailActionCloned: '已下载',
      attribution: '动效源码：夏夏的AI灵感 · MIT 开源。第三方素材与运行库保留各自许可。',
      viewUpstream: '打开 GitHub 仓库',
      'error.generic': '操作失败，请重试。',
      'error.client_network': '无法连接本机插件服务，请刷新页面后重试。',
      'error.network': '无法连接远程仓库（GitHub），请检查网络后重试。',
      'error.bad_response': '本机插件服务返回了无法识别的内容。',
      'error.forbidden': '未授权访问，请在已登录的 DSH 页面中重试。',
      'error.not_found': '接口不存在。',
      'error.method_not_allowed': '不支持的请求方式。',
      'error.unsupported_media_type': '不支持的请求类型。',
      'error.too_large': '请求内容过大。',
      'error.invalid_json': '请求内容无法解析。',
      'error.internal_error': '插件内部出现错误，请稍后重试。',
      'error.repo_missing': '本地动效库不存在，请检查插件配置的 repoDir。',
      'error.not_a_repo': '配置的目录不是 Git 仓库根目录。',
      'error.catalog_missing': '动效库缺少 catalog.json。',
      'error.catalog_invalid': '动效库的 catalog.json 无法解析。',
      'error.invalid_path': '仓库索引包含无效的路径。',
      'error.repo_dirty': '本地仓库有未提交的改动，已停止更新。请先提交或撤销这些改动后重试。',
      'error.detached_head': '本地仓库处于分离 HEAD 状态，无法快进更新。',
      'error.no_upstream': '当前分支没有配置上游跟踪分支，无法拉取更新。',
      'error.not_fast_forward': '本地分支与远程分支已经分叉，无法快进更新。',
      'error.auth_failed': '远程仓库拒绝了访问，请检查网络和本机 Git 凭据。',
      'error.pull_timeout': '下载或拉取动效库超时，请检查网络后重试。',
      'error.pull_failed': '下载或拉取动效库失败，详情见下方 Git 输出。',
      'error.update_in_progress': '动效库正在下载或更新，请稍候。',
      'error.git_missing': '未找到 Git，请先安装 Git 并确保 git 在 PATH 中。',
      'error.invalid_note': '期数筛选无效。',
      'error.invalid_mode': '类型筛选无效。',
      'error.invalid_limit': '分页大小无效。',
      'error.invalid_offset': '分页位置无效。',
      'error.invalid_id': '缺少动效 id。',
      'error.item_not_found': '没有找到这个动效，它可能已随仓库更新被移除。',
      'error.invalid_query': '查询参数无效。',
      'error.bad_request': '请求地址无效。',
      'error.aborted': '请求已取消。',
      'error.unknown': '发生未知错误，请稍后重试。',
    }

    const en = {
      panel: 'Xiaxia motion library',
      title: 'Xiaxia motion library',
      subtitle: 'Open-source UI motion, ready to become a feel in your own project.',
      tabLibrary: 'Motion library',
      tabAbout: 'About & update',
      statEffects: 'effects',
      statNotes: 'issues',
      statInteractive: 'interactive',
      commitLabel: 'Local version',
      searchPlaceholder: 'Search effects, e.g. bottom nav, like, loading, particles…',
      searchLabel: 'Search effects',
      clearSearch: 'Clear search',
      searching: 'Searching…',
      filterAllNotes: 'All issues',
      filterAll: 'All',
      filterInteractive: 'Interactive',
      filterAnimation: 'Animation only',
      noteOption: 'Issue {note} · {title}',
      resultCount: '{count} effects',
      resultCountQuery: '“{query}” · {count} effects',
      loading: 'Reading the local motion library…',
      loadMore: 'Load more',
      loadingMore: 'Loading…',
      noResultsTitle: 'No matching effects',
      noResultsBody: 'Try a broader keyword or clear the filters. You can also pull the latest repository from About & update.',
      clearFilters: 'Clear filters',
      loadErrorTitle: 'Could not read the motion library',
      detailLoadErrorTitle: 'Could not read this effect',
      retry: 'Retry',
      tryLabel: 'Try',
      suggestion0: 'bottom nav',
      suggestion1: 'like',
      suggestion2: 'loading',
      suggestion3: 'switch',
      suggestion4: 'slider',
      suggestion5: 'clock',
      suggestion6: 'card',
      suggestion7: 'particles',
      badgeInteractive: 'Interactive',
      badgeAnimation: 'Animation only',
      cardAria: 'Open effect: {name}',
      detailBack: 'Back to effects',
      detailLoading: 'Reading effect details…',
      metaNote: 'Issue',
      metaDuration: 'Duration',
      metaKind: 'Type',
      metaImplementation: 'Implementation',
      metaTools: 'Tools',
      seconds: '{seconds}s',
      issueNumber: 'Issue {note}',
      sectionOriginal: 'Original notes',
      sectionPrompt: 'AI recreation prompt',
      sectionReadme: 'Package README (integration notes)',
      sectionFiles: 'Local files',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      copyPrompt: 'Copy prompt',
      copySourcePath: 'Copy source path',
      copyZipPath: 'Copy ZIP path',
      copyAgent: 'Copy Agent instruction',
      agentInstruction: 'Use the xiaxia-motion skill. Read the source and integration notes for the effect “{name}” (id {id}, issue {note}) at {source} and the package README, then adapt it into the current project using its existing framework. Verify the interaction and responsive layout.',
      openPreview: 'Live preview',
      openSource: 'View upstream source',
      sourceLabel: 'Main source',
      zipLabel: 'Offline ZIP',
      noteLabel: 'Notes page',
      filesHint: 'These files are already in the local clone; the Agent can read them directly.',
      promptEmpty: 'This package has no prompt.',
      readmeEmpty: 'This package has no README.',
      sectionEmpty: 'The notes page has no section for this effect.',
      readmeSummary: 'Expand README: integration, embedding, tuning and license',
      aboutTitle: 'Repository & update',
      aboutSubtitle: 'The motion source comes from the MIT-licensed 夏夏的AI灵感 repository. Check the local version here and pull the latest effects manually.',
      repoCardTitle: 'Local repository',
      repoPath: 'Repository path',
      branchLabel: 'Branch',
      currentVersion: 'Current version',
      latestCommit: 'Latest commit',
      upstream: 'Remote',
      stateLabel: 'Worktree',
      clean: 'Clean',
      dirty: 'Uncommitted changes',
      countTotal: 'Total effects',
      countIssues: 'Issues',
      countInteractive: 'Interactive effects',
      updateTitle: 'Update the motion library manually',
      updateBody: 'Runs git pull --ff-only in the local motion repository to fetch the latest source, prompts and offline packages. Nothing updates automatically.',
      updateButton: 'Update motion library',
      updating: 'Pulling updates…',
      updatingHint: 'Connecting to GitHub and pulling the latest content; this usually takes a few seconds. The first download is about 82 MB and may take a few minutes…',
      upToDate: 'The motion library is already up to date',
      updated: 'Updated to the latest version',
      downloadTitle: 'Download the local motion library',
      downloadBody: 'First use shallow-clones the open-source motion library (about 82 MB) into your DSH home; later updates are incremental pulls. Nothing downloads automatically.',
      downloadButton: 'Download motion library',
      downloading: 'Downloading motion library…',
      downloadingHint: 'Downloading the motion source from GitHub (about 82 MB); the first download can take a few minutes…',
      downloadPrereq: 'Needs a network connection and local Git. After the first download, the button becomes Update motion library.',
      cloned: 'Motion library downloaded',
      clonedSummary: 'Downloaded {count} effects',
      setupTitle: 'The local motion library is not downloaded yet',
      setupBody: 'First use downloads the open-source motion repository (about 82 MB) to this machine. Afterwards, every effect is listed here for you to browse, and available to the Agent for searching and reading source.',
      setupPath: 'Saved to: {path}',
      setupDownload: 'Download motion library',
      setupDownloading: 'Downloading motion library…',
      setupRetry: 'Download again',
      setupDetails: 'Open About & update',
      setupHint: 'The download only clones the public open-source repository; it never modifies your project. Already cloned it by hand? Point repoDir in the plugin config at it.',
      setupAboutNotice: 'The local motion library is not downloaded yet. Configured path: {path}',
      updateSummary: '{added} added · {updated} updated · {removed} removed',
      commitsCount: 'Pulled {count} new commits',
      addedList: 'New effects',
      updatedList: 'Updated effects',
      removedList: 'Removed effects',
      newCommitsTitle: 'New commits',
      checkedAt: 'Checked: {time}',
      updateFailed: 'Update failed',
      updatePrereq: 'Needs a network connection and local Git. The first click downloads the repository (about 82 MB); later clicks fast-forward it, which requires no uncommitted tracked changes. If the local branch has diverged from the remote, the update stops and reports it.',
      skillCardTitle: 'Use it while building software',
      skillCardSubtitle: 'The optional xiaxia-motion skill is registered; the Agent decides when a task calls for it.',
      skillNameLabel: 'Skill name',
      skillHow1: 'Describe the interface feel you want, e.g. “add the ink-drop switching motion to the bottom navigation”.',
      skillHow2: 'The Agent searches candidates, then calls xiaxia_motion_read for the prompt, integration notes and source paths.',
      skillHow3: 'On an effect page, copy the Agent instruction to hand that effect to the current conversation.',
      skillToolsLabel: 'Tools',
      skillToolsValue: 'xiaxia_motion_search · xiaxia_motion_read',
      skillNote: 'This is an optional, on-demand skill. If the current session’s skill list has not refreshed yet, start a new conversation.',
      skillExampleCopy: 'Copy example instruction',
      skillExampleText: 'Use the xiaxia-motion skill to pick a motion effect from the Xiaxia library that fits my current UI and integrate it into the project. Explain the candidates and trade-offs first, then change code.',
      detailActionLabel: 'Update motion library',
      detailActionUpdating: 'Updating…',
      detailActionDone: 'Updated',
      detailActionLatest: 'Up to date',
      detailActionRetry: 'Retry update',
      detailActionCloned: 'Downloaded',
      attribution: 'Motion source: 夏夏的AI灵感 · MIT. Third-party assets and runtimes keep their own licenses.',
      viewUpstream: 'Open GitHub repository',
      'error.generic': 'Something went wrong. Please try again.',
      'error.client_network': 'Could not reach the local plugin service. Refresh the page and try again.',
      'error.network': 'Could not reach the remote repository (GitHub). Check your connection and try again.',
      'error.bad_response': 'The local plugin service returned an unrecognized response.',
      'error.forbidden': 'Not authorized. Try again from the signed-in DSH page.',
      'error.not_found': 'Unknown API route.',
      'error.method_not_allowed': 'Unsupported request method.',
      'error.unsupported_media_type': 'Unsupported request content type.',
      'error.too_large': 'The request body is too large.',
      'error.invalid_json': 'The request body could not be parsed.',
      'error.internal_error': 'The plugin hit an internal error. Please try again.',
      'error.repo_missing': 'The local motion library is missing. Check the plugin’s repoDir.',
      'error.not_a_repo': 'The configured directory is not a Git repository root.',
      'error.catalog_missing': 'The motion library is missing catalog.json.',
      'error.catalog_invalid': 'The motion library’s catalog.json could not be parsed.',
      'error.invalid_path': 'The repository index contains an invalid path.',
      'error.repo_dirty': 'The local repository has uncommitted changes, so the update stopped. Commit or discard them and retry.',
      'error.detached_head': 'The local repository is on a detached HEAD and cannot be fast-forwarded.',
      'error.no_upstream': 'The current branch has no upstream tracking branch, so it cannot be pulled.',
      'error.not_fast_forward': 'The local and remote branches have diverged; a fast-forward update is not possible.',
      'error.auth_failed': 'The remote repository refused access. Check the network and local Git credentials.',
      'error.pull_timeout': 'Downloading or updating the motion library timed out. Check your connection and retry.',
      'error.pull_failed': 'Downloading or updating the motion library failed; see the Git output below.',
      'error.update_in_progress': 'The motion library is already being downloaded or updated.',
      'error.git_missing': 'Git was not found. Install Git and make sure git is on your PATH.',
      'error.invalid_note': 'Invalid issue filter.',
      'error.invalid_mode': 'Invalid type filter.',
      'error.invalid_limit': 'Invalid page size.',
      'error.invalid_offset': 'Invalid page offset.',
      'error.invalid_id': 'Missing effect id.',
      'error.item_not_found': 'This effect was not found; it may have been removed by a repository update.',
      'error.invalid_query': 'Invalid query parameter.',
      'error.bad_request': 'Invalid request URL.',
      'error.aborted': 'The request was cancelled.',
      'error.unknown': 'Something went wrong. Please try again.',
    }

    const ERROR_CODES = new Set([
      'client_network', 'network', 'bad_response', 'forbidden', 'not_found', 'method_not_allowed', 'unsupported_media_type',
      'too_large', 'invalid_json', 'internal_error', 'repo_missing', 'not_a_repo', 'catalog_missing',
      'catalog_invalid', 'invalid_path', 'repo_dirty', 'detached_head', 'no_upstream', 'not_fast_forward',
      'auth_failed', 'pull_timeout', 'pull_failed', 'update_in_progress', 'git_missing', 'invalid_note',
      'invalid_mode', 'invalid_limit', 'invalid_offset', 'invalid_id', 'item_not_found', 'invalid_query',
      'bad_request', 'aborted',
    ])

    // -------------------------------------------------------------- helpers --

    function apiUrl(method) {
      const base = (typeof document !== 'undefined' && document.baseURI)
        || (typeof location !== 'undefined' ? location.href : 'http://dsh.internal/')
      const directory = new URL(base)
      directory.search = ''
      directory.hash = ''
      if (!directory.pathname.endsWith('/')) directory.pathname += '/'
      // Relative to the page base: Desktop forwards dsh-app://app/... to the Host
      // and reverse-proxied deployments keep their directory prefix.
      return new URL('xiaxia-motion/api/' + method, directory).href
    }

    class ApiError extends Error {
      constructor(code, message, detail, status) {
        super(message || code)
        this.name = 'ApiError'
        this.code = code
        this.detail = detail || ''
        this.status = status || 0
      }
    }

    function toAppError(error) {
      if (error && error.name === 'AbortError') return { code: 'aborted', detail: '' }
      if (error instanceof ApiError) return { code: error.code, message: error.message, detail: error.detail }
      return { code: 'unknown', message: String(error && error.message ? error.message : error), detail: '' }
    }

    async function readResponse(response) {
      let text = ''
      try { text = await response.text() } catch { /* handled below */ }
      let json = null
      try { json = JSON.parse(text) } catch { /* non-JSON error page */ }
      if (!response.ok || json === null || json.ok !== true) {
        let fallback = 'unknown'
        if (response.status === 403 || response.status === 401) fallback = 'forbidden'
        else if (response.status === 404) fallback = 'not_found'
        else if (response.status === 405) fallback = 'method_not_allowed'
        else if (response.status === 413) fallback = 'too_large'
        else if (response.status === 415) fallback = 'unsupported_media_type'
        else if (response.status >= 500) fallback = 'internal_error'
        else if (response.status === 400) fallback = 'bad_request'
        const code = json && json.error && json.error.code ? json.error.code : fallback
        const detail = json && json.error ? json.error.detail || '' : text.slice(0, 200)
        const message = json && json.error && json.error.message ? json.error.message : ('HTTP ' + response.status)
        throw new ApiError(code, message, detail, response.status)
      }
      return json.data
    }

    async function getJson(path, signal) {
      let response
      try {
        response = await fetch(apiUrl(path), { method: 'GET', credentials: 'same-origin', signal })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        throw new ApiError('client_network', String(error && error.message ? error.message : error))
      }
      return readResponse(response)
    }

    async function postJson(path, payload, signal) {
      let response
      try {
        response = await fetch(apiUrl(path), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(payload || {}),
          signal,
        })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        throw new ApiError('client_network', String(error && error.message ? error.message : error))
      }
      return readResponse(response)
    }

    function describeError(error, t) {
      const code = error && typeof error.code === 'string' ? error.code : 'unknown'
      return t('error.' + (ERROR_CODES.has(code) ? code : 'unknown'))
    }

    async function copyText(text, anchor) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch { /* fall back to the in-panel textarea below */ }
      try {
        const host = anchor && anchor.closest ? anchor.closest('.xxm-root') : null
        if (!host) return false
        const ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.top = '0'
        ta.style.left = '0'
        ta.style.width = '1px'
        ta.style.height = '1px'
        ta.style.opacity = '0'
        host.appendChild(ta)
        ta.focus()
        ta.select()
        let ok = false
        try { ok = document.execCommand('copy') } catch { ok = false }
        ta.remove()
        return ok
      } catch {
        return false
      }
    }

    function formatTime(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return String(iso)
      try { return date.toLocaleString() } catch { return String(iso) }
    }

    function formatDuration(seconds) {
      const value = Number(seconds)
      if (!Number.isFinite(value) || value < 0) return '0.0'
      return value >= 100 ? value.toFixed(0) : value.toFixed(1)
    }

    function shortHash(value) {
      return String(value || '').slice(0, 7)
    }

    // ---------------------------------------------------- shared update state --

    const updateStore = {
      state: { phase: 'idle', result: null, error: null },
      listeners: new Set(),
      snapshot() { return this.state },
      subscribe(fn) {
        this.listeners.add(fn)
        return () => { this.listeners.delete(fn) }
      },
      set(patch) {
        this.state = { ...this.state, ...patch }
        for (const fn of [...this.listeners]) {
          try { fn() } catch { /* a listener must not break an update */ }
        }
      },
    }

    async function runUpdate() {
      if (updateStore.state.phase === 'updating') return
      updateStore.set({ phase: 'updating', error: null })
      try {
        const result = await postJson('update', {})
        updateStore.set({ phase: 'done', result, error: null })
      } catch (error) {
        if (error && error.name === 'AbortError') {
          updateStore.set({ phase: 'idle', error: null })
          return
        }
        updateStore.set({
          phase: 'error',
          result: null,
          error: { code: error && error.code ? error.code : 'unknown', message: String(error && error.message ? error.message : error), detail: error && error.detail ? error.detail : '' },
        })
      }
    }

    function useUpdateState() {
      const [state, setState] = useState(updateStore.snapshot())
      useEffect(() => updateStore.subscribe(() => setState(updateStore.snapshot())), [])
      return state
    }

    // ---------------------------------------------------------------- icons --

    function iconSvg(props, nodes) {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: props && props.strokeWidth ? props.strokeWidth : 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      }, ...nodes)
    }
    const SearchIcon = props => iconSvg(props, [
      h('circle', { key: 1, cx: 11, cy: 11, r: 6.5 }),
      h('path', { key: 2, d: 'M16 16l4.2 4.2' }),
    ])
    const CloseIcon = props => iconSvg(props, [h('path', { key: 1, d: 'M6 6l12 12M18 6L6 18' })])
    const RefreshIcon = props => iconSvg(props, [
      h('path', { key: 1, d: 'M20 11a8 8 0 1 0-2.3 5.7' }),
      h('path', { key: 2, d: 'M20 5v6h-6' }),
    ])
    const CopyIcon = props => iconSvg(props, [
      h('rect', { key: 1, x: 9, y: 9, width: 11, height: 11, rx: 2.2 }),
      h('path', { key: 2, d: 'M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5' }),
    ])
    const CheckIcon = props => iconSvg(props, [h('path', { key: 1, d: 'M20 6 9 17l-5-5' })])
    const AlertIcon = props => iconSvg(props, [
      h('path', { key: 1, d: 'M12 3.5 22 20H2L12 3.5Z' }),
      h('path', { key: 2, d: 'M12 9.5v5' }),
      h('circle', { key: 3, cx: 12, cy: 17, r: 0.9, fill: 'currentColor', stroke: 'none' }),
    ])
    const ArrowLeftIcon = props => iconSvg(props, [
      h('path', { key: 1, d: 'M19 12H5' }),
      h('path', { key: 2, d: 'M11 18l-6-6 6-6' }),
    ])
    const ChevronRightIcon = props => iconSvg(props, [h('path', { key: 1, d: 'M9 5l7 7-7 7' })])
    const ExternalIcon = props => iconSvg(props, [
      h('path', { key: 1, d: 'M14 4h6v6' }),
      h('path', { key: 2, d: 'M20 4 11 13' }),
      h('path', { key: 3, d: 'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10' }),
    ])
    const InfoIcon = props => iconSvg(props, [
      h('circle', { key: 1, cx: 12, cy: 12, r: 9 }),
      h('path', { key: 2, d: 'M12 11v5' }),
      h('circle', { key: 3, cx: 12, cy: 7.8, r: 0.9, fill: 'currentColor', stroke: 'none' }),
    ])
    const SparkIcon = props => {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true, focusable: 'false', style: { display: 'block', flex: 'none' } },
        h('path', { d: 'M12 2.8c1.2 5.1 3.4 7.3 8.5 8.5-5.1 1.2-7.3 3.4-8.5 8.5-1.2-5.1-3.4-7.3-8.5-8.5 5.1-1.2 7.3-3.4 8.5-8.5Z' }),
        h('path', { d: 'M19 16.2c.4 1.8 1.1 2.5 2.9 2.9-1.8.4-2.5 1.1-2.9 2.9-.4-1.8-1.1-2.5-2.9-2.9 1.8-.4 2.5-1.1 2.9-2.9Z', opacity: 0.65 }))
    }

    /** Brand glyph: a spark with an afterimage arc. Follows the sidebar glyph state. */
    function BrandGlyph(props) {
      const size = props && typeof props.size === 'number' && props.size > 0 ? props.size : 20
      const ink = props && props.tone === 'brand' ? 'var(--dsw-alias-brand-primary)' : 'currentColor'
      const active = props && (props.tone === 'brand' || props.active === true)
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M7.6 24.6C4.7 18.2 8 10.5 15 7.7', stroke: ink, strokeOpacity: active ? 0.75 : 0.45, strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { d: 'M18.2 4.8c1.6 5.8 4 8.6 10.1 10.6-6.1 2-8.5 4.8-10.1 10.6-1.6-5.8-4-8.6-10.1-10.6 6.1-2 8.5-4.8 10.1-10.6Z', fill: ink }),
        h('path', { d: 'M27 23.7c.7 2.5 1.6 3.4 4 4.2-2.4.8-3.3 1.7-4 4.2-.7-2.5-1.6-3.4-4-4.2 2.4-.8 3.3-1.7 4-4.2Z', fill: '#F0A45C' }),
        h('circle', { cx: 7.1, cy: 28.8, r: 1.9, fill: '#2BBDAE' }))
    }

    function PanelIcon(props) {
      const size = props && typeof props.size === 'number' && props.size > 0 ? props.size : 20
      const active = props && (props.tone === 'brand' || props.active === true)
      return h(BrandGlyph, { size, active, tone: active ? 'brand' : 'current' })
    }

    // ----------------------------------------------------------- components --

    function CopyButton({ text, label, t, small = true }) {
      const [state, setState] = useState('idle')
      const timer = useRef(null)
      useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
      const onClick = event => {
        const anchor = event.currentTarget
        copyText(text, anchor).then(ok => {
          setState(ok ? 'done' : 'fail')
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => setState('idle'), 1800)
        })
      }
      return h('button', {
        type: 'button', className: 'xxm-btn' + (small ? ' xxm-btn-small' : ''), onClick,
        title: state === 'idle' ? label : state === 'done' ? t('copied') : t('copyFailed'),
      },
        state === 'done' ? h(CheckIcon, { size: 13 }) : h(CopyIcon, { size: 13 }),
        state === 'idle' ? label : state === 'done' ? t('copied') : t('copyFailed'))
    }

    function ErrorBlock({ title, error, t, onRetry }) {
      return h('div', { className: 'xxm-state', role: 'alert' },
        h('span', { className: 'xxm-stateicon' }, h(AlertIcon, { size: 26 })),
        h('p', { className: 'xxm-state-title' }, title),
        h('p', { className: 'xxm-state-body' }, describeError(error, t)),
        error && error.detail ? h('pre', { className: 'xxm-errdetail' }, error.detail) : null,
        onRetry ? h('button', { type: 'button', className: 'xxm-btn', onClick: onRetry }, h(RefreshIcon, { size: 14 }), t('retry')) : null)
    }

    // Module-level memory survives switching to another sidebar panel and back.
    const memory = {
      tab: 'library',
      overview: null,
      query: '',
      noteFilter: '',
      modeFilter: 'all',
      items: [],
      total: 0,
      hasMore: false,
      selectedId: null,
      item: null,
      listScroll: 0,
      scrollTop: 0,
    }

    // The library content is Chinese, so English labels still search Chinese terms.
    const SUGGESTIONS = [
      ['suggestion0', '底部导航'],
      ['suggestion1', '点赞'],
      ['suggestion2', '加载'],
      ['suggestion3', '开关'],
      ['suggestion4', '滑块'],
      ['suggestion5', '时钟'],
      ['suggestion6', '卡片'],
      ['suggestion7', '粒子'],
    ]

    function App({ t }) {
      const rootRef = useRef(null)
      const restoreScroll = useRef(null)
      const loadMoreAbort = useRef(null)
      const lastUpdateStamp = useRef(updateStore.snapshot().result ? updateStore.snapshot().result.checkedAt : null)

      const [tab, setTab] = useState(memory.tab)
      const [overview, setOverview] = useState(memory.overview)
      const [overviewPhase, setOverviewPhase] = useState(memory.overview ? 'ready' : 'loading')
      const [overviewError, setOverviewError] = useState(null)
      const [overviewNonce, setOverviewNonce] = useState(0)

      const [selectedId, setSelectedId] = useState(memory.selectedId)
      const [item, setItem] = useState(memory.item)
      const [itemPhase, setItemPhase] = useState('idle')
      const [itemError, setItemError] = useState(null)
      const [itemNonce, setItemNonce] = useState(0)

      const [query, setQuery] = useState(memory.query)
      const [noteFilter, setNoteFilter] = useState(memory.noteFilter)
      const [modeFilter, setModeFilter] = useState(memory.modeFilter)
      const [items, setItems] = useState(memory.items)
      const [total, setTotal] = useState(memory.total)
      const [hasMore, setHasMore] = useState(memory.hasMore)
      const [listPhase, setListPhase] = useState('idle')
      const [listError, setListError] = useState(null)
      const [listNonce, setListNonce] = useState(0)

      const updateState = useUpdateState()

      // ---- overview ----
      useEffect(() => {
        const controller = new AbortController()
        setOverviewPhase(prev => (memory.overview ? prev : 'loading'))
        setOverviewError(null)
        getJson('overview', controller.signal).then(data => {
          if (controller.signal.aborted) return
          memory.overview = data
          setOverview(data)
          setOverviewPhase('ready')
        }).catch(error => {
          if (error && error.name === 'AbortError') return
          setOverviewError(toAppError(error))
          setOverviewPhase('error')
        })
        return () => controller.abort()
      }, [overviewNonce])

      // ---- restore scroll when coming back from another sidebar panel ----
      useEffect(() => {
        if (rootRef.current) rootRef.current.scrollTop = memory.scrollTop || 0
        return () => {
          if (rootRef.current) memory.scrollTop = rootRef.current.scrollTop || 0
          if (loadMoreAbort.current) loadMoreAbort.current.abort()
        }
      }, [])

      // ---- reset scroll when opening an effect / changing tab ----
      useEffect(() => {
        if (selectedId) {
          if (rootRef.current) rootRef.current.scrollTop = 0
          return
        }
        if (restoreScroll.current !== null) {
          const top = restoreScroll.current
          restoreScroll.current = null
          if (rootRef.current) rootRef.current.scrollTop = top
        }
      }, [selectedId])

      // ---- list: fetch whenever query/filters/tab/selection change ----
      useEffect(() => {
        if (tab !== 'library' || selectedId) return undefined
        if (!overview || overview.needsSetup) return undefined
        const controller = new AbortController()
        const timer = setTimeout(() => {
          setListPhase('loading')
          setListError(null)
          const params = new URLSearchParams()
          params.set('limit', String(PAGE_SIZE))
          params.set('offset', '0')
          params.set('mode', modeFilter)
          const q = query.trim()
          if (q) params.set('q', q)
          if (noteFilter !== '') params.set('note', noteFilter)
          getJson('items?' + params.toString(), controller.signal).then(data => {
            if (controller.signal.aborted) return
            memory.query = query
            memory.noteFilter = noteFilter
            memory.modeFilter = modeFilter
            memory.items = data.items
            memory.total = data.total
            memory.hasMore = data.hasMore
            setItems(data.items)
            setTotal(data.total)
            setHasMore(data.hasMore)
            setListPhase('ready')
          }).catch(error => {
            if (error && error.name === 'AbortError') return
            setListError(toAppError(error))
            setListPhase('error')
          })
        }, 160)
        return () => {
          clearTimeout(timer)
          controller.abort()
        }
      }, [query, noteFilter, modeFilter, tab, selectedId, listNonce, overview])

      // ---- selected effect ----
      useEffect(() => {
        if (!selectedId) {
          setItem(null)
          setItemPhase('idle')
          setItemError(null)
          return undefined
        }
        const controller = new AbortController()
        const cached = memory.item && memory.item.id === selectedId ? memory.item : null
        if (cached) setItem(cached)
        setItemPhase('loading')
        setItemError(null)
        getJson('item?id=' + encodeURIComponent(selectedId), controller.signal).then(data => {
          if (controller.signal.aborted) return
          memory.item = data
          setItem(data)
          setItemPhase('ready')
        }).catch(error => {
          if (error && error.name === 'AbortError') return
          setItemError(toAppError(error))
          setItemPhase('error')
        })
        return () => controller.abort()
      }, [selectedId, itemNonce])

      // ---- refresh data after a successful manual update ----
      useEffect(() => {
        const stamp = updateState.result && updateState.result.checkedAt ? updateState.result.checkedAt : null
        if (stamp && stamp !== lastUpdateStamp.current) {
          lastUpdateStamp.current = stamp
          setOverviewNonce(n => n + 1)
          setListNonce(n => n + 1)
          setItemNonce(n => n + 1)
        }
      }, [updateState.result])

      // ---- handlers ----
      const switchTab = next => {
        if (next === tab) return
        if (tab === 'library' && !selectedId && rootRef.current) memory.listScroll = rootRef.current.scrollTop || 0
        memory.tab = next
        setTab(next)
        if (next === 'about') setOverviewNonce(n => n + 1)
        if (rootRef.current) rootRef.current.scrollTop = 0
      }

      const openItem = id => {
        if (rootRef.current) memory.listScroll = rootRef.current.scrollTop || 0
        memory.selectedId = id
        setSelectedId(id)
      }

      const backToList = () => {
        memory.selectedId = null
        restoreScroll.current = memory.listScroll || 0
        setSelectedId(null)
      }

      const clearFilters = () => {
        memory.query = ''
        memory.noteFilter = ''
        memory.modeFilter = 'all'
        setQuery('')
        setNoteFilter('')
        setModeFilter('all')
      }

      const loadMore = () => {
        if (listPhase === 'loadingMore' || !hasMore) return
        if (loadMoreAbort.current) loadMoreAbort.current.abort()
        const controller = new AbortController()
        loadMoreAbort.current = controller
        setListPhase('loadingMore')
        setListError(null)
        const params = new URLSearchParams()
        params.set('limit', String(PAGE_SIZE))
        params.set('offset', String(items.length))
        params.set('mode', modeFilter)
        const q = query.trim()
        if (q) params.set('q', q)
        if (noteFilter !== '') params.set('note', noteFilter)
        getJson('items?' + params.toString(), controller.signal).then(data => {
          if (controller.signal.aborted) return
          const seen = new Set(items.map(entry => entry.id))
          const merged = items.concat(data.items.filter(entry => !seen.has(entry.id)))
          memory.items = merged
          memory.total = data.total
          memory.hasMore = data.hasMore
          setItems(merged)
          setTotal(data.total)
          setHasMore(data.hasMore)
          setListPhase('ready')
        }).catch(error => {
          if (error && error.name === 'AbortError') return
          setListError(toAppError(error))
          setListPhase('ready')
        })
      }

      // ---- shared render bits ----
      const repo = overview && overview.repo ? overview.repo : null
      const stats = overview && overview.stats ? overview.stats : null

      const header = h('header', { className: 'xxm-header' },
        h('div', { className: 'xxm-brand' },
          h('span', { className: 'xxm-brandmark' }, h(BrandGlyph, { size: 30, tone: 'brand', active: true })),
          h('div', { className: 'xxm-brandtext' },
            h('h1', { className: 'xxm-title' }, t('title')),
            h('p', { className: 'xxm-sub' }, t('subtitle')))),
        repo ? h('div', { className: 'xxm-headmeta' },
          h('button', {
            type: 'button', className: 'xxm-chip xxm-chipbtn', onClick: () => switchTab('about'),
            title: t('tabAbout'),
          }, h(SparkIcon, { size: 12 }), t('commitLabel') + ' · ' + repo.shortHead)) : null)

      const tabs = h('div', { className: 'xxm-tabs', role: 'tablist' },
        h('button', {
          type: 'button', role: 'tab', className: 'xxm-tab', 'aria-selected': tab === 'library',
          onClick: () => switchTab('library'),
        }, t('tabLibrary')),
        h('button', {
          type: 'button', role: 'tab', className: 'xxm-tab', 'aria-selected': tab === 'about',
          onClick: () => switchTab('about'),
        }, t('tabAbout')))

      // ---- library list view ----
      const renderLibrary = () => {
        const children = []
        if (overviewPhase === 'loading' && !overview) {
          children.push(h('div', { className: 'xxm-state', key: 'loading' },
            h('span', { className: 'xxm-spinner', 'aria-hidden': true }),
            h('p', { className: 'xxm-state-body' }, t('loading'))))
        } else if (overviewPhase === 'error' && !overview) {
          children.push(h(ErrorBlock, { key: 'overview-error', title: t('loadErrorTitle'), error: overviewError, t, onRetry: () => setOverviewNonce(n => n + 1) }))
        } else if (overview && overview.needsSetup) {
          const busySetup = updateState.phase === 'updating'
          const setupError = updateState.phase === 'error' ? updateState.error : null
          const setupPath = (overview.setup && overview.setup.repoDir) || ''
          children.push(h('div', { className: 'xxm-state xxm-setup', key: 'setup' },
            h('span', { className: 'xxm-stateicon' }, h(SparkIcon, { size: 30 })),
            h('p', { className: 'xxm-state-title' }, t('setupTitle')),
            h('p', { className: 'xxm-state-body' }, t('setupBody')),
            setupPath ? h('p', { className: 'xxm-setup-path' }, t('setupPath', { path: setupPath })) : null,
            h('div', { className: 'xxm-setup-actions' },
              h('button', {
                type: 'button', className: 'xxm-btn xxm-btn-primary', onClick: () => runUpdate(),
                disabled: busySetup, 'aria-busy': busySetup ? 'true' : 'false',
              },
                busySetup ? h('span', { className: 'xxm-spinner xxm-spinner-onbrand', 'aria-hidden': true }) : h(RefreshIcon, { size: 15 }),
                busySetup ? t('setupDownloading') : setupError ? t('setupRetry') : t('setupDownload')),
              h('button', { type: 'button', className: 'xxm-btn', onClick: () => switchTab('about') }, t('setupDetails'))),
            busySetup ? h('p', { className: 'xxm-setup-hint', role: 'status' }, t('downloadingHint')) : null,
            setupError ? h('div', { className: 'xxm-notice xxm-notice-err', role: 'alert' },
              h('span', { className: 'xxm-noticeicon' }, h(AlertIcon, { size: 16 })),
              h('span', { className: 'xxm-noticebody' },
                h('strong', null, describeError(setupError, t)),
                setupError.detail ? h('pre', { className: 'xxm-errdetail' }, setupError.detail) : null)) : null,
            h('p', { className: 'xxm-fileshint xxm-setup-foot' }, t('setupHint'))))
        } else if (overview) {
          if (stats) {
            children.push(h('div', { className: 'xxm-stats', key: 'stats' },
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.total)), h('span', { className: 'xxm-statlabel' }, t('statEffects'))),
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.notes)), h('span', { className: 'xxm-statlabel' }, t('statNotes'))),
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.interactive)), h('span', { className: 'xxm-statlabel' }, t('statInteractive')))))
          }

          children.push(h('div', { className: 'xxm-searchrow', key: 'search' },
            h('div', { className: 'xxm-search' },
              h('span', { className: 'xxm-searchicon' }, h(SearchIcon, { size: 18 })),
              h('input', {
                className: 'xxm-input', type: 'text', value: query, placeholder: t('searchPlaceholder'),
                'aria-label': t('searchLabel'), autoComplete: 'off', spellCheck: false, enterKeyHint: 'search',
                onChange: event => { setQuery(event.target.value); memory.query = event.target.value },
                onKeyDown: event => { if (event.key === 'Escape' && query !== '') { event.preventDefault(); setQuery(''); memory.query = '' } },
              }),
              query !== '' ? h('button', {
                type: 'button', className: 'xxm-clear', onClick: () => { setQuery(''); memory.query = '' }, 'aria-label': t('clearSearch'), title: t('clearSearch'),
              }, h(CloseIcon, { size: 14 })) : null)))

          children.push(h('div', { className: 'xxm-filters', key: 'filters' },
            h('select', {
              className: 'xxm-select', 'aria-label': t('metaNote'), value: noteFilter,
              onChange: event => { setNoteFilter(event.target.value); memory.noteFilter = event.target.value },
            },
              h('option', { value: '' }, t('filterAllNotes')),
              (overview.notes || []).map(note => h('option', { key: String(note.note), value: String(note.note) }, t('noteOption', { note: String(note.note), title: note.title || '' })))),
            h('div', { className: 'xxm-seg', role: 'group', 'aria-label': t('metaKind') },
              [['all', t('filterAll')], ['interactive', t('filterInteractive')], ['animation', t('filterAnimation')]].map(([value, label]) =>
                h('button', {
                  key: value, type: 'button', className: 'xxm-segbtn', 'aria-pressed': modeFilter === value,
                  onClick: () => { setModeFilter(value); memory.modeFilter = value },
                }, label)))))

          children.push(h('div', { className: 'xxm-suggest', key: 'suggest' },
            h('span', null, t('tryLabel')),
            SUGGESTIONS.map(([key, value]) => h('button', {
              key, type: 'button', className: 'xxm-suggestbtn',
              onClick: () => { setQuery(value); memory.query = value },
            }, t(key)))))

          const busyFirst = listPhase === 'loading' && items.length === 0
          const busyReplace = listPhase === 'loading' && items.length > 0
          children.push(h('div', { className: 'xxm-resulthead', key: 'resulthead' },
            h('h2', { className: 'xxm-resulttitle' }, busyReplace ? t('searching') : (query.trim() !== '' ? t('resultCountQuery', { query: query.trim(), count: String(total) }) : t('resultCount', { count: String(total) }))),
            busyReplace ? h('span', { className: 'xxm-spinner', 'aria-hidden': true }) : null))

          if (listPhase === 'error' && items.length === 0) {
            children.push(h(ErrorBlock, { key: 'list-error', title: t('loadErrorTitle'), error: listError, t, onRetry: () => setListNonce(n => n + 1) }))
          } else if (busyFirst) {
            children.push(h('div', { className: 'xxm-state', key: 'list-loading' },
              h('span', { className: 'xxm-spinner', 'aria-hidden': true }),
              h('p', { className: 'xxm-state-body' }, t('loading'))))
          } else if (items.length === 0) {
            children.push(h('div', { className: 'xxm-state', key: 'empty' },
              h('span', { className: 'xxm-stateicon' }, h(SearchIcon, { size: 26 })),
              h('p', { className: 'xxm-state-title' }, t('noResultsTitle')),
              h('p', { className: 'xxm-state-body' }, t('noResultsBody')),
              h('button', { type: 'button', className: 'xxm-btn', onClick: clearFilters }, t('clearFilters'))))
          } else {
            children.push(h('div', { className: 'xxm-grid' + (busyReplace ? ' xxm-grid-busy' : ''), key: 'grid' },
              items.map(entry => h('button', {
                key: entry.id, type: 'button', className: 'xxm-card',
                'aria-label': t('cardAria', { name: entry.name }), onClick: () => openItem(entry.id),
              },
                h('span', { className: 'xxm-cardbody' },
                  h('span', { className: 'xxm-cardglyph', 'aria-hidden': true }, Array.from(entry.name)[0] || '✦'),
                  h('span', { className: 'xxm-cardtext' },
                    h('span', { className: 'xxm-cardtop' },
                      h('span', null, t('issueNumber', { note: String(entry.note) })),
                      h('span', { className: entry.interaction ? 'xxm-kind xxm-kind-on' : 'xxm-kind' }, entry.interaction ? t('badgeInteractive') : t('badgeAnimation'))),
                    h('span', { className: 'xxm-cardname' }, entry.name),
                    h('span', { className: 'xxm-cardhint' }, entry.hint || entry.noteTitle || '')),
                  h('span', { className: 'xxm-cardarrow' }, h(ChevronRightIcon, { size: 15 }))),
                h('span', { className: 'xxm-cardfoot' },
                  h('span', null, entry.tools || entry.implementation || entry.noteTitle || ''),
                  h('span', null, t('seconds', { seconds: formatDuration(entry.durationSeconds) })))))))

            if (listError) {
              children.push(h('div', { className: 'xxm-notice xxm-notice-err', key: 'more-error', role: 'alert' },
                h('span', { className: 'xxm-noticeicon' }, h(AlertIcon, { size: 16 })),
                h('span', null, describeError(listError, t)),
                h('button', { type: 'button', className: 'xxm-btn xxm-btn-small', onClick: loadMore }, t('retry'))))
            }
            if (hasMore) {
              children.push(h('div', { className: 'xxm-morewrap', key: 'more' },
                h('button', { type: 'button', className: 'xxm-btn', onClick: loadMore, disabled: listPhase === 'loadingMore' },
                  listPhase === 'loadingMore' ? h('span', { className: 'xxm-spinner', 'aria-hidden': true }) : null,
                  listPhase === 'loadingMore' ? t('loadingMore') : t('loadMore'))))
            }
          }

          children.push(h('footer', { className: 'xxm-foot', key: 'foot' },
            h('span', null, t('attribution')),
            repo && repo.webUrl ? h('a', { href: repo.webUrl, target: '_blank', rel: 'noopener noreferrer' }, t('viewUpstream') + ' ↗') : null))
        }
        return h('div', { className: 'xxm-view' }, ...children)
      }

      // ---- single effect detail ----
      const renderItem = () => {
        const back = h('div', { className: 'xxm-detailbar' },
          h('button', { type: 'button', className: 'xxm-back', onClick: backToList }, h(ArrowLeftIcon, { size: 15 }), t('detailBack')))

        if (!item && itemPhase === 'error') {
          return h('div', { className: 'xxm-view' }, back,
            h(ErrorBlock, { title: t('detailLoadErrorTitle'), error: itemError, t, onRetry: () => setItemNonce(n => n + 1) }))
        }
        if (!item) {
          return h('div', { className: 'xxm-view' }, back,
            h('div', { className: 'xxm-state' },
              h('span', { className: 'xxm-spinner', 'aria-hidden': true }),
              h('p', { className: 'xxm-state-body' }, t('detailLoading'))))
        }

        const paths = item.paths || {}
        const webUrl = repo && repo.webUrl ? repo.webUrl : ''
        const branch = repo && repo.branch ? repo.branch : 'main'
        const sourceHref = webUrl && item.onlineSource
          ? webUrl.replace(/\/$/, '') + '/blob/' + branch.split('/').map(encodeURIComponent).join('/') + '/' + item.onlineSource.split('/').map(encodeURIComponent).join('/')
          : ''
        const agentInstruction = t('agentInstruction', {
          name: item.name, id: item.id, note: String(item.note),
          source: paths.source || item.sourceFile || '',
        })
        const badgeKind = item.interaction ? t('badgeInteractive') : t('badgeAnimation')

        const fileRows = [
          ['sourceLabel', paths.source || item.sourceFile || ''],
          ['zipLabel', paths.zip || item.zip || ''],
          ['noteLabel', paths.note || item.notePage || ''],
        ]

        return h('div', { className: 'xxm-view' }, back,
          itemPhase === 'loading' ? h('div', { className: 'xxm-inlinebusy', role: 'status' }, h('span', { className: 'xxm-spinner', 'aria-hidden': true }), t('detailLoading')) : null,
          itemPhase === 'error' && itemError ? h('div', { className: 'xxm-notice xxm-notice-err', role: 'alert' },
            h('span', { className: 'xxm-noticeicon' }, h(AlertIcon, { size: 16 })),
            h('span', null, describeError(itemError, t))) : null,

          h('div', { className: 'xxm-detailhead' },
            h('div', { className: 'xxm-detailtext' },
              h('div', { className: 'xxm-badges' },
                h('span', { className: 'xxm-badge xxm-badge-brand' }, t('issueNumber', { note: String(item.note) })),
                item.noteTitle ? h('span', { className: 'xxm-badge' }, item.noteTitle) : null,
                h('span', { className: item.interaction ? 'xxm-badge xxm-badge-ok' : 'xxm-badge' }, badgeKind),
                h('span', { className: 'xxm-badge' }, t('seconds', { seconds: formatDuration(item.durationSeconds) }))),
              h('h2', { className: 'xxm-detailtitle' }, item.name),
              h('p', { className: 'xxm-detailhint' }, item.hint || ''))),

          h('div', { className: 'xxm-metagrid' },
            item.implementation ? h('div', { className: 'xxm-metaitem' }, h('span', { className: 'xxm-metakey' }, t('metaImplementation')), h('span', { className: 'xxm-metaval' }, item.implementation)) : null,
            item.tools ? h('div', { className: 'xxm-metaitem' }, h('span', { className: 'xxm-metakey' }, t('metaTools')), h('span', { className: 'xxm-metaval' }, item.tools)) : null,
            h('div', { className: 'xxm-metaitem' }, h('span', { className: 'xxm-metakey' }, t('metaDuration')), h('span', { className: 'xxm-metaval' }, t('seconds', { seconds: formatDuration(item.durationSeconds) })))),

          h('div', { className: 'xxm-actions' },
            item.liveUrl ? h('a', { className: 'xxm-btn xxm-btn-primary', href: item.liveUrl, target: '_blank', rel: 'noopener noreferrer' }, t('openPreview'), h(ExternalIcon, { size: 13 })) : null,
            sourceHref ? h('a', { className: 'xxm-btn', href: sourceHref, target: '_blank', rel: 'noopener noreferrer' }, t('openSource'), h(ExternalIcon, { size: 13 })) : null,
            item.prompt ? h(CopyButton, { text: item.prompt, label: t('copyPrompt'), t }) : null,
            paths.source ? h(CopyButton, { text: paths.source, label: t('copySourcePath'), t }) : null,
            h(CopyButton, { text: agentInstruction, label: t('copyAgent'), t })),

          h('section', { className: 'xxm-section' },
            h('h3', { className: 'xxm-sectiontitle' }, t('sectionOriginal')),
            h('div', { className: 'xxm-prose' }, item.sectionPlain || t('sectionEmpty'))),

          h('section', { className: 'xxm-section' },
            h('h3', { className: 'xxm-sectiontitle' }, t('sectionPrompt'),
              item.prompt ? h(CopyButton, { text: item.prompt, label: t('copyPrompt'), t }) : null),
            item.prompt ? h('pre', { className: 'xxm-pre' }, item.prompt) : h('p', { className: 'xxm-lead' }, t('promptEmpty'))),

          h('section', { className: 'xxm-section' },
            h('h3', { className: 'xxm-sectiontitle' }, t('sectionReadme')),
            item.readme
              ? h('details', { className: 'xxm-disclosure' },
                  h('summary', null, t('readmeSummary')),
                  h('pre', { className: 'xxm-pre' }, item.readme))
              : h('p', { className: 'xxm-lead' }, t('readmeEmpty'))),

          h('section', { className: 'xxm-section' },
            h('h3', { className: 'xxm-sectiontitle' }, t('sectionFiles')),
            h('div', { className: 'xxm-files' },
              fileRows.map(([key, value]) => h('div', { className: 'xxm-filerow', key },
                h('span', { className: 'xxm-filekey' }, t(key)),
                h('span', { className: 'xxm-filepath' }, value || '—'),
                value ? h(CopyButton, { text: value, label: t('copy'), t }) : null))),
            h('p', { className: 'xxm-fileshint' }, t('filesHint'))),

          item.zipError ? h('div', { className: 'xxm-notice xxm-notice-warn' },
            h('span', { className: 'xxm-noticeicon' }, h(InfoIcon, { size: 16 })),
            h('span', null, item.zipError)) : null)
      }

      // ---- about & update ----
      const renderAbout = () => {
        const children = [
          h('div', { key: 'abouthead' },
            h('h2', { className: 'xxm-h2' }, t('aboutTitle')),
            h('p', { className: 'xxm-lead' }, t('aboutSubtitle'))),
        ]

        if (overviewPhase === 'error' && !overview) {
          children.push(h(ErrorBlock, { key: 'about-error', title: t('loadErrorTitle'), error: overviewError, t, onRetry: () => setOverviewNonce(n => n + 1) }))
        } else if (overview && overview.needsSetup) {
          children.push(h('div', { className: 'xxm-notice', key: 'setup-about' },
            h('span', { className: 'xxm-noticeicon' }, h(InfoIcon, { size: 16 })),
            h('span', null, t('setupAboutNotice', { path: (overview.setup && overview.setup.repoDir) || '' }))))
        } else if (overview && repo) {
          const rows = []
          rows.push(h('dt', { key: 'k-path' }, t('repoPath')), h('dd', { key: 'v-path' }, h('span', { className: 'xxm-mono' }, repo.path)))
          rows.push(h('dt', { key: 'k-branch' }, t('branchLabel')), h('dd', { key: 'v-branch' }, repo.branch + (repo.upstream ? ' → ' + repo.upstream : '')))
          rows.push(h('dt', { key: 'k-ver' }, t('currentVersion')), h('dd', { key: 'v-ver' }, h('span', { className: 'xxm-mono' }, repo.shortHead), ' · ' + formatTime(repo.commitDate)))
          rows.push(h('dt', { key: 'k-sub' }, t('latestCommit')), h('dd', { key: 'v-sub' }, repo.subject || '—'))
          if (repo.webUrl) {
            rows.push(h('dt', { key: 'k-up' }, t('upstream')), h('dd', { key: 'v-up' }, h('a', { className: 'xxm-link', href: repo.webUrl, target: '_blank', rel: 'noopener noreferrer' }, repo.webUrl, ' ↗')))
          }
          rows.push(h('dt', { key: 'k-state' }, t('stateLabel')), h('dd', { key: 'v-state' }, h('span', { className: repo.dirty ? 'xxm-statewarn' : 'xxm-stateok' }, repo.dirty ? t('dirty') : t('clean'))))

          children.push(h('section', { className: 'xxm-cardpanel', key: 'repo' },
            h('h3', { className: 'xxm-h3' }, t('repoCardTitle')),
            h('dl', { className: 'xxm-kv' }, ...rows)))

          if (stats) {
            children.push(h('div', { className: 'xxm-stats', key: 'aboutstats' },
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.total)), h('span', { className: 'xxm-statlabel' }, t('countTotal'))),
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.notes)), h('span', { className: 'xxm-statlabel' }, t('countIssues'))),
              h('div', { className: 'xxm-stat' }, h('span', { className: 'xxm-statnum' }, String(stats.interactive)), h('span', { className: 'xxm-statlabel' }, t('countInteractive')))))
          }
        }

        // update panel — always available, even if the overview request failed
        const phase = updateState.phase
        const result = updateState.result
        const busy = phase === 'updating'
        const needDownload = Boolean(overview && overview.needsSetup)
        const updateChildren = [
          h('h3', { className: 'xxm-h3', key: 'title' }, needDownload ? t('downloadTitle') : t('updateTitle')),
          h('p', { className: 'xxm-lead', key: 'body' }, needDownload ? t('downloadBody') : t('updateBody')),
          h('div', { className: 'xxm-updaterow', key: 'buttonrow' },
            h('button', {
              type: 'button', className: 'xxm-btn xxm-btn-primary xxm-btn-update', onClick: () => runUpdate(),
              disabled: busy, 'aria-busy': busy ? 'true' : 'false',
            }, busy ? h('span', { className: 'xxm-spinner xxm-spinner-onbrand', 'aria-hidden': true }) : h(RefreshIcon, { size: 16 }),
              busy ? (needDownload ? t('downloading') : t('updating')) : (needDownload ? t('downloadButton') : t('updateButton'))),
            phase === 'idle' ? h('span', { className: 'xxm-updatetip' }, needDownload ? t('downloadPrereq') : t('updatePrereq')) : null),
        ]

        if (phase === 'updating') {
          updateChildren.push(h('div', { className: 'xxm-notice', role: 'status', key: 'status' },
            h('span', { className: 'xxm-noticeicon' }, h('span', { className: 'xxm-spinner', 'aria-hidden': true })),
            h('span', null, needDownload ? t('downloadingHint') : t('updatingHint'))))
        } else if (phase === 'done' && result) {
          const changed = result.status === 'updated'
          const cloned = result.status === 'cloned'
          const succeeded = changed || cloned
          const changes = result.changes || {}
          const added = changes.added || []
          const updated = changes.updated || []
          const removed = changes.removed || []
          const commits = result.newCommits || []
          updateChildren.push(h('div', { className: succeeded ? 'xxm-notice xxm-notice-ok' : 'xxm-notice', role: 'status', key: 'status' },
            h('span', { className: 'xxm-noticeicon' }, succeeded ? h(CheckIcon, { size: 17 }) : h(InfoIcon, { size: 17 })),
            h('span', { className: 'xxm-noticebody' },
              h('strong', null, cloned ? t('cloned') : changed ? t('updated') : t('upToDate')),
              changed ? h('span', { className: 'xxm-noticeline' }, t('updateSummary', { added: String(changes.addedCount || 0), updated: String(changes.updatedCount || 0), removed: String(changes.removedCount || 0) })) : null,
              cloned ? h('span', { className: 'xxm-noticeline' }, t('clonedSummary', { count: String(changes.addedCount || 0) })) : null,
              changed && result.commitCount ? h('span', { className: 'xxm-noticeline' }, t('commitsCount', { count: String(result.commitCount) })) : null,
              h('span', { className: 'xxm-noticeline' }, t('checkedAt', { time: formatTime(result.checkedAt) })))))
          if (changed && added.length) {
            updateChildren.push(h('div', { className: 'xxm-changelist', key: 'added' },
              h('span', { className: 'xxm-changetitle' }, t('addedList')),
              h('ul', { className: 'xxm-chips' }, ...added.map(entry => h('li', { key: entry.id }, entry.name)))))
          }
          if (updated.length) {
            updateChildren.push(h('div', { className: 'xxm-changelist', key: 'updated' },
              h('span', { className: 'xxm-changetitle' }, t('updatedList')),
              h('ul', { className: 'xxm-chips' }, ...updated.map(entry => h('li', { key: entry.id }, entry.name)))))
          }
          if (removed.length) {
            updateChildren.push(h('div', { className: 'xxm-changelist', key: 'removed' },
              h('span', { className: 'xxm-changetitle' }, t('removedList')),
              h('ul', { className: 'xxm-chips' }, ...removed.map(entry => h('li', { key: entry.id }, entry.name)))))
          }
          if (commits.length) {
            updateChildren.push(h('div', { className: 'xxm-changelist', key: 'commits' },
              h('span', { className: 'xxm-changetitle' }, t('newCommitsTitle')),
              h('ul', { className: 'xxm-commits' }, ...commits.map(commit => h('li', { key: commit.short }, h('code', null, commit.short), commit.subject)))))
          }
        } else if (phase === 'error' && updateState.error) {
          updateChildren.push(h('div', { className: 'xxm-notice xxm-notice-err', role: 'alert', key: 'status' },
            h('span', { className: 'xxm-noticeicon' }, h(AlertIcon, { size: 17 })),
            h('span', { className: 'xxm-noticebody' },
              h('strong', null, t('updateFailed')),
              h('span', { className: 'xxm-noticeline' }, describeError(updateState.error, t)),
              updateState.error.detail ? h('pre', { className: 'xxm-errdetail' }, updateState.error.detail) : null)))
        }

        children.push(h('section', { className: 'xxm-cardpanel', key: 'update' }, ...updateChildren))

        children.push(h('section', { className: 'xxm-cardpanel', key: 'skill' },
          h('h3', { className: 'xxm-h3' }, t('skillCardTitle')),
          h('p', { className: 'xxm-lead' }, t('skillCardSubtitle')),
          h('dl', { className: 'xxm-kv' },
            h('dt', null, t('skillNameLabel')), h('dd', null, h('span', { className: 'xxm-mono' }, 'xiaxia-motion')),
            h('dt', null, t('skillToolsLabel')), h('dd', null, h('span', { className: 'xxm-mono' }, t('skillToolsValue')))),
          h('ol', { className: 'xxm-howto' },
            h('li', null, t('skillHow1')),
            h('li', null, t('skillHow2')),
            h('li', null, t('skillHow3'))),
          h('div', { className: 'xxm-actions' },
            h(CopyButton, { text: t('skillExampleText'), label: t('skillExampleCopy'), t, small: false })),
          h('p', { className: 'xxm-fileshint' }, t('skillNote'))))

        children.push(h('footer', { className: 'xxm-foot', key: 'aboutfoot' },
          h('span', null, t('attribution')),
          repo && repo.webUrl ? h('a', { href: repo.webUrl, target: '_blank', rel: 'noopener noreferrer' }, t('viewUpstream') + ' ↗') : null))

        return h('div', { className: 'xxm-view' }, ...children)
      }

      let body
      if (tab === 'about') body = renderAbout()
      else if (selectedId) body = renderItem()
      else body = renderLibrary()

      return h('div', {
        ref: rootRef, className: 'xxm-root',
        onScroll: event => { memory.scrollTop = event.currentTarget.scrollTop || 0 },
      },
        h('style', null, CSS),
        h('div', { className: 'xxm-column' }, header, tabs, body))
    }

    // ------------------------------------------------- plugin manager action --

    function DetailUpdateButton({ t }) {
      const state = useUpdateState()
      const busy = state.phase === 'updating'
      const result = state.result
      let label = t('detailActionLabel')
      let message = ''
      if (busy) label = t('detailActionUpdating')
      else if (state.phase === 'error') {
        label = t('detailActionRetry')
        message = describeError(state.error, t)
        } else if (result) {
          if (result.status === 'updated') {
            label = t('detailActionDone')
            message = t('updateSummary', { added: String(result.changes.addedCount || 0), updated: String(result.changes.updatedCount || 0), removed: String(result.changes.removedCount || 0) })
          } else if (result.status === 'cloned') {
            label = t('detailActionCloned')
            message = t('clonedSummary', { count: String(result.changes && result.changes.addedCount || 0) })
          } else {
          label = t('detailActionLatest')
          message = result.repo && result.repo.shortHead ? result.repo.shortHead : ''
        }
      }
      return h(React.Fragment, null,
        h('style', null, DETAIL_CSS),
        h('span', { className: 'xxm-detailaction' },
          h('button', {
            type: 'button', className: 'xxm-btn', onClick: () => runUpdate(), disabled: busy,
            'aria-busy': busy ? 'true' : 'false', title: t('updateBody'),
          }, busy ? h('span', { className: 'xxm-spinner', 'aria-hidden': true }) : h(RefreshIcon, { size: 14 }), label),
          message ? h('span', { className: state.phase === 'error' ? 'xxm-detailmsg xxm-detailmsg-err' : 'xxm-detailmsg', role: 'status' }, message) : null))
    }

    function DetailUpdateAction(props) {
      const subject = props && props.subject
      const name = subject && subject.pkg && subject.pkg.name
      if (name !== PACKAGE_NAME) return null
      return h(DetailUpdateButton, { t: props.t })
    }

    // ----------------------------------------------------------------- style --

    const CSS = `
.xxm-root {
  --xxm-gutter: clamp(16px, 3vw, 36px);
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  scrollbar-gutter: stable;
}
.xxm-root *, .xxm-root *::before, .xxm-root *::after { box-sizing: border-box; }
.xxm-root button, .xxm-root input, .xxm-root select { font-family: inherit; }
.xxm-column { width: 100%; max-width: 1080px; margin: 0 auto; padding: 0 var(--xxm-gutter) 56px; }
.xxm-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; padding: 26px 0 16px; }
.xxm-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.xxm-brandmark { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; flex: none; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)); border: 1px solid var(--dsw-alias-border-l1); }
.xxm-brandtext { min-width: 0; }
.xxm-title { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -0.01em; }
.xxm-sub { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.55; }
.xxm-headmeta { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding-top: 6px; }
.xxm-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.xxm-chipbtn { cursor: pointer; }
.xxm-chipbtn:hover { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); }
.xxm-tabs { display: flex; gap: 4px; padding: 4px; width: fit-content; max-width: 100%; background: var(--dsw-alias-bg-layer-2); border-radius: 12px; margin-bottom: 18px; }
.xxm-tab { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); height: 32px; padding: 0 14px; border-radius: 9px; font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
.xxm-tab[aria-selected="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }
.xxm-tab:hover { color: var(--dsw-alias-label-primary); }
.xxm-tab:focus-visible, .xxm-card:focus-visible, .xxm-btn:focus-visible, .xxm-segbtn:focus-visible, .xxm-suggestbtn:focus-visible, .xxm-back:focus-visible, .xxm-chipbtn:focus-visible, .xxm-clear:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.xxm-view { min-width: 0; }
.xxm-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
.xxm-stat { border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.xxm-statnum { font-size: 22px; font-weight: 650; line-height: 1.2; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.xxm-statlabel { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.xxm-searchrow { display: flex; gap: 8px; align-items: center; }
.xxm-search { position: relative; flex: 1 1 320px; min-width: 0; }
.xxm-searchicon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--dsw-alias-label-secondary); display: flex; pointer-events: none; }
.xxm-input { width: 100%; height: 42px; padding: 0 40px 0 38px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; outline: none; }
.xxm-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.85; }
.xxm-input:focus-visible { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.xxm-clear { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 28px; height: 28px; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.xxm-clear:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.xxm-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
.xxm-select { height: 34px; max-width: 100%; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; outline: none; cursor: pointer; }
.xxm-select:focus-visible { border-color: var(--dsw-alias-brand-primary); }
.xxm-seg { display: inline-flex; gap: 2px; padding: 3px; background: var(--dsw-alias-bg-layer-2); border-radius: 10px; max-width: 100%; flex-wrap: wrap; }
.xxm-segbtn { height: 28px; border: 0; border-radius: 8px; padding: 0 10px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.xxm-segbtn[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; }
.xxm-suggest { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.xxm-suggestbtn { height: 26px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.xxm-suggestbtn:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.xxm-resulthead { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 18px 0 10px; }
.xxm-resulttitle { margin: 0; font-size: 14px; font-weight: 600; }
.xxm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 10px; transition: opacity 0.15s ease; }
.xxm-grid-busy { opacity: 0.55; }
.xxm-card { appearance: none; display: flex; flex-direction: column; gap: 8px; width: 100%; text-align: left; padding: 12px 12px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }
.xxm-card:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 65%, var(--dsw-alias-bg-layer-1)); }
.xxm-cardbody { display: flex; align-items: flex-start; gap: 10px; width: 100%; }
.xxm-cardglyph { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-brand-primary); font-weight: 650; font-size: 15px; line-height: 1; }
.xxm-cardtext { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 auto; }
.xxm-cardtop { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11.5px; color: var(--dsw-alias-label-secondary); line-height: 1.5; }
.xxm-kind { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); font-size: 10.5px; white-space: nowrap; }
.xxm-kind-on { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); }
.xxm-cardname { font-size: 15px; font-weight: 650; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.xxm-cardhint { font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.xxm-cardarrow { color: var(--dsw-alias-label-secondary); margin-top: 6px; flex: none; }
.xxm-cardfoot { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.xxm-cardfoot span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.xxm-morewrap { display: flex; justify-content: center; padding: 18px 0 4px; }
.xxm-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1; text-decoration: none; cursor: pointer; white-space: nowrap; }
.xxm-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.xxm-btn:disabled { opacity: 0.55; cursor: default; }
.xxm-btn-small { height: 30px; padding: 0 10px; font-size: 12px; border-radius: 9px; }
.xxm-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
.xxm-btn-primary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); }
.xxm-btn-update { height: 40px; padding: 0 18px; font-size: 14px; border-radius: 11px; }
.xxm-link { color: var(--dsw-alias-brand-primary); text-decoration: none; }
.xxm-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.xxm-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 42px 18px; text-align: center; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); }
.xxm-stateicon { color: var(--dsw-alias-state-idle-primary); display: flex; }
.xxm-state[role="alert"] .xxm-stateicon { color: var(--dsw-alias-state-error-primary); }
.xxm-state-title { margin: 0; font-size: 15px; font-weight: 600; }
.xxm-state-body { margin: 0; max-width: 440px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.65; }
.xxm-setup { padding: 46px 20px; gap: 10px; }
.xxm-setup-path { margin: 0; max-width: 100%; color: var(--dsw-alias-label-secondary); font-size: 12px; font-family: ui-monospace, "Cascadia Code", Consolas, monospace; overflow-wrap: anywhere; }
.xxm-setup-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 4px; }
.xxm-setup-hint { margin: 0; max-width: 460px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.7; }
.xxm-setup-foot { max-width: 460px; }
.xxm-setup .xxm-notice { width: 100%; max-width: 640px; text-align: left; }
.xxm-spinner { width: 14px; height: 14px; flex: none; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent); border-top-color: var(--dsw-alias-brand-primary); animation: xxm-spin 0.8s linear infinite; display: inline-block; }
.xxm-spinner-onbrand { border-color: color-mix(in srgb, var(--dsw-alias-bg-base) 35%, transparent); border-top-color: var(--dsw-alias-bg-base); }
@keyframes xxm-spin { to { transform: rotate(360deg); } }
.xxm-errdetail { margin: 8px 0 0; max-width: 100%; max-height: 180px; overflow: auto; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border-radius: 8px; padding: 8px 10px; text-align: left; }
.xxm-cardpanel { border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); padding: 18px; margin-bottom: 14px; }
.xxm-h2 { margin: 0 0 4px; font-size: 20px; font-weight: 650; letter-spacing: -0.01em; }
.xxm-h3 { margin: 0 0 4px; font-size: 15px; font-weight: 650; }
.xxm-lead { margin: 0 0 12px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.7; }
.xxm-kv { display: grid; grid-template-columns: 100px minmax(0, 1fr); gap: 8px 14px; margin: 12px 0 0; font-size: 13px; }
.xxm-kv dt { color: var(--dsw-alias-label-secondary); margin: 0; }
.xxm-kv dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
.xxm-mono { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 12px; overflow-wrap: anywhere; }
.xxm-stateok { color: var(--dsw-alias-state-success-primary); }
.xxm-statewarn { color: var(--dsw-alias-state-warn-primary); }
.xxm-updaterow { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.xxm-updatetip { flex: 1 1 260px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; }
.xxm-notice { display: flex; gap: 10px; align-items: flex-start; border-radius: 12px; padding: 10px 12px; font-size: 13px; line-height: 1.65; margin-top: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.xxm-notice-ok { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.xxm-notice-err { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.xxm-notice-warn { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.xxm-noticeicon { margin-top: 3px; flex: none; display: flex; color: var(--dsw-alias-label-secondary); }
.xxm-notice-ok .xxm-noticeicon { color: var(--dsw-alias-state-success-primary); }
.xxm-notice-err .xxm-noticeicon { color: var(--dsw-alias-state-error-primary); }
.xxm-notice-warn .xxm-noticeicon { color: var(--dsw-alias-state-warn-primary); }
.xxm-noticebody { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 auto; }
.xxm-noticeline { display: block; color: var(--dsw-alias-label-secondary); font-size: 12.5px; overflow-wrap: anywhere; }
.xxm-changelist { margin-top: 10px; }
.xxm-changetitle { display: block; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); margin-bottom: 4px; }
.xxm-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.xxm-chips li { padding: 2px 8px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); font-size: 12px; }
.xxm-commits { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; }
.xxm-commits code { font-family: ui-monospace, Consolas, monospace; color: var(--dsw-alias-label-secondary); margin-right: 6px; }
.xxm-howto { margin: 12px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; font-size: 13px; line-height: 1.7; color: var(--dsw-alias-label-primary); }
.xxm-detailbar { margin-bottom: 8px; }
.xxm-back { appearance: none; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px 0 6px; border: 0; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.xxm-back:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.xxm-inlinebusy { display: flex; align-items: center; gap: 8px; margin: 4px 0 10px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.xxm-detailhead { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: flex-start; justify-content: space-between; }
.xxm-detailtext { min-width: 0; }
.xxm-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.xxm-badge { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 8px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.xxm-badge-brand { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.xxm-badge-ok { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 30%, var(--dsw-alias-border-l1)); }
.xxm-detailtitle { margin: 0; font-size: 24px; line-height: 1.3; font-weight: 650; letter-spacing: -0.01em; overflow-wrap: anywhere; }
.xxm-detailhint { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.7; max-width: 780px; }
.xxm-metagrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px 16px; margin: 14px 0 0; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); font-size: 12.5px; }
.xxm-metaitem { display: flex; gap: 8px; min-width: 0; }
.xxm-metakey { color: var(--dsw-alias-label-secondary); flex: none; }
.xxm-metaval { min-width: 0; overflow-wrap: anywhere; }
.xxm-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 14px 0 4px; }
.xxm-section { margin-top: 22px; }
.xxm-sectiontitle { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin: 0 0 8px; font-size: 15px; font-weight: 650; }
.xxm-prose { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13.5px; line-height: 1.8; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 12px 14px; }
.xxm-pre { margin: 0; max-height: 420px; overflow: auto; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 12px; line-height: 1.7; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 12px 14px; }
.xxm-files { display: flex; flex-direction: column; gap: 6px; }
.xxm-filerow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.xxm-filekey { color: var(--dsw-alias-label-secondary); flex: none; width: 76px; }
.xxm-filepath { flex: 1 1 260px; min-width: 0; overflow-wrap: anywhere; font-family: ui-monospace, Consolas, monospace; }
.xxm-fileshint { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.7; }
.xxm-disclosure { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); padding: 8px 12px; }
.xxm-disclosure summary { cursor: pointer; font-size: 13px; color: var(--dsw-alias-label-primary); font-weight: 600; }
.xxm-disclosure[open] summary { margin-bottom: 8px; }
.xxm-disclosure .xxm-pre { border: 0; padding: 0; background: transparent; border-radius: 0; }
.xxm-foot { margin-top: 26px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); display: flex; flex-wrap: wrap; gap: 6px 16px; justify-content: space-between; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.7; }
.xxm-foot a { color: var(--dsw-alias-label-secondary); text-decoration: none; }
.xxm-foot a:hover { color: var(--dsw-alias-label-primary); text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 640px) {
  .xxm-stats { grid-template-columns: 1fr; }
  .xxm-kv { grid-template-columns: 1fr; gap: 2px; }
  .xxm-kv dd { margin-bottom: 8px; }
  .xxm-title { font-size: 21px; }
  .xxm-detailtitle { font-size: 21px; }
  .xxm-grid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .xxm-root *, .xxm-root *::before, .xxm-root *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; }
  .xxm-spinner { animation: none; }
}
`

    const DETAIL_CSS = `
.xxm-detailaction { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.xxm-detailaction .xxm-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; line-height: 1; cursor: pointer; white-space: nowrap; }
.xxm-detailaction .xxm-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.xxm-detailaction .xxm-btn:disabled { opacity: 0.6; cursor: default; }
.xxm-detailaction .xxm-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.xxm-detailaction .xxm-spinner { width: 12px; height: 12px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--dsw-alias-label-secondary) 30%, transparent); border-top-color: var(--dsw-alias-brand-primary); animation: xxm-detail-spin 0.8s linear infinite; display: inline-block; flex: none; }
.xxm-detailaction .xxm-detailmsg { font-size: 12px; color: var(--dsw-alias-label-secondary); max-width: 300px; overflow-wrap: anywhere; }
.xxm-detailaction .xxm-detailmsg-err { color: var(--dsw-alias-state-error-primary); }
@keyframes xxm-detail-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .xxm-detailaction .xxm-spinner { animation: none; } }
`

    // ---------------------------------------------------------------- apply --

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'xiaxia-motion: dictionaries')
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 6,
          label: () => t('panel'),
          locale: NS,
        }, PanelIcon))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, App))

        ctx.slots.inject('plugins.detail.actions', () => ctx.slots.register({
          name: 'plugins.detail.actions',
          id: 'xiaxia-motion-update',
          order: 20,
          locale: NS,
        }, DetailUpdateAction))
      },
    }
  },
})
