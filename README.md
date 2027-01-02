# 夏夏动效库 · dsh-xiaxia-motion

[English](README.en.md) · [MIT License](LICENSE) · [问题反馈](https://github.com/2676368593/dsh-xiaxia-motion/issues)

一个给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）用的插件：把 [夏夏的AI灵感 · 动效源码库](https://github.com/xiaxia-motion/xiaxia-motion-library) 接到左侧插件栏，浏览、搜索可直接阅读和改编的 UI 动效源码；Agent 在开发界面动效时，也可以按需调用 `xiaxia-motion` 技能，读取真实源码与接入说明。

![夏夏动效库面板：统计、搜索、筛选与动效卡片](assets/screenshot-library.png)

> 截图采集自 1.0.0 发布时的 DSH Desktop `0.3.0-rc.4`（当时上游有 352 组动效、37 期主题）。1.0.1 已在 DSH Desktop `0.4.0-rc.2` 上复核；目录数量随上游更新变化（复核时已更新到 362 组、38 期）。

## 功能

- **左侧常驻入口**：星芒图标「夏夏动效库」，主面板内浏览全部动效；支持中文关键词（如 `底部导航 墨滴`、`点赞 果冻`、`加载 玻璃`、`旋钮 磁吸`）、按期数、按「全部 / 可交互 / 纯动画」筛选与分页加载。
- **动效详情**：每组显示原片说明、AI 复刻提示词、离线包内的接入 README、本机源码 / ZIP / 说明页的绝对路径；可一键复制提示词、源码路径或带该动效信息的 Agent 指令，并可打开在线试玩和上游源码。
- **可选 Agent 技能**：注册 `xiaxia-motion`，说明先搜索候选、再读取真实源码与 README、最后适配进现有项目的工作流。技能是按需选择，不会在普通任务里强行加载。
- **两个 Agent 工具**：`xiaxia_motion_search` 返回简短的候选列表；`xiaxia_motion_read` 返回提示词、接入说明、原说明、ZIP 文件清单与本机路径。
- **手动下载 / 更新**：侧栏面板的「详情与更新」页，以及「插件」里本插件的详情页头部，都有更新按钮。首次点击下载动效库；之后点击执行快进 `git pull`。不会自动联网下载或更新。

![详情与更新页：手动更新按钮及更新结果](assets/screenshot-update.png)

## 环境要求

- DeepSeek Harness `^0.3.0-rc.4 || ^0.4.0-rc.2`（已在 DSH Desktop `0.3.0-rc.4` 和 `0.4.0-rc.2` 上验证）。
- Node.js 20 或更新版本（随 DSH 提供；插件无独立运行时依赖）。
- 系统 `git` 在 `PATH` 中——只有下载 / 更新动效库时需要。
- 能访问 GitHub（首次下载约 82 MB，浅克隆）；之后更新为增量拉取。

插件**不附带**动效源码库，也不带任何 npm 运行时依赖或构建脚本。

## 安装

安装后在 **插件** 页确认「夏夏动效库 / dsh-xiaxia-motion」已启用，左侧插件栏会出现星芒图标。新的 Agent 会话才会刷新技能与工具列表。

**DSH Desktop / Web 界面**：打开 **插件 → 添加插件**，选择本地插件目录，或使用下面的 GitHub / 发布包地址（以你当前 DSH 版本支持的添加方式为准）。

**DSH CLI**（把 `<profile>` 换成实际 profile 名，例如 `web`）：

```shell
# 直接从 GitHub 源码安装（无需构建）
dsh plugin --profile <profile> add github:2676368593/dsh-xiaxia-motion

# 或使用 v1.0.1 的预构建发布包（支持 DSH 0.3.0-rc.4 与 0.4.0-rc.2）
dsh plugin --profile <profile> add https://github.com/2676368593/dsh-xiaxia-motion/releases/download/v1.0.1/dsh-xiaxia-motion-1.0.1.tgz
```

也可以通过插件市场搜索「夏夏动效库」安装（上架状态以 [插件市场目录](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 为准）。

> 同一个 profile 里不要重复启用同一插件；替换版本后如果界面没有立刻变化，请刷新窗口或按 DSH 的提示重启。

## 第一次使用：下载动效库

插件本身很小，动效库在首次使用时下载到你自己的 DSH 主目录：

1. 点击左侧「夏夏动效库」。
2. 面板会显示「还没有下载本地动效库」，点击 **下载动效库**（「详情与更新」页或插件详情页的 **更新动效库** 按钮也可触发首次下载）。
3. 克隆完成后（默认位置 `~/.dsh/xiaxia-motion-library`，Windows 为 `%USERPROFILE%\.dsh\xiaxia-motion-library`），动效卡片就会列出，提示词与源码路径随即可用。

下载只执行一次浅克隆：

```text
git clone --depth 1 --origin origin -- https://github.com/xiaxia-motion/xiaxia-motion-library ~/.dsh/xiaxia-motion-library
```

也可以自己先克隆到该位置，或在插件配置里用 `repoDir` 指向已有克隆。克隆失败时插件会清理留下的半成品目录并显示 Git 错误，不会留下一个损坏的仓库。

## 在软件开发中使用技能

用自然语言描述部件和想要的感觉即可，Agent 会按任务决定是否使用该技能：

> 用 xiaxia-motion 技能，给底部导航加入类似「墨滴相连」的切换动效，先给候选再接入。

或让它从库里挑选：

> 请使用 xiaxia-motion 技能，从夏夏动效库中挑选一款适合我当前界面的动效并接入项目，先说明候选与差异，再动手改代码。

技能的工作流：

1. `xiaxia_motion_search`：按「界面部件 + 手感 / 风格」搜索中文关键词，可加期数、类型、数量；得到 `id`、名称、简介、实现工具与试玩链接。
2. `xiaxia_motion_read`：按 `id` 读取 AI 复刻提示词、包内 README、原始说明、ZIP 文件清单与绝对路径（主源码、ZIP、说明页、仓库根目录）。
3. Agent 打开真实源码和 README 后，再把配色、尺寸、回调、键盘 / 减少动效偏好与响应式适配进你的项目，并运行项目已有的构建和测试。

也可以在动效详情页点击 **复制 Agent 指令**，直接把指定动效交给当前对话。完整技能文本在 [`skills/xiaxia-motion.md`](skills/xiaxia-motion.md)。

> 如果当前会话的可用技能列表还没出现 `xiaxia-motion`，新开一个会话即可；这是 DSH 获取技能目录的时机。

## 手动更新动效库

有两种入口，共用同一个更新状态：

- 左侧「夏夏动效库」→ 顶部标签 **详情与更新** → **更新动效库**。
- **插件** 页打开本插件的详情页 → 头部 **更新动效库**。

点击后 Host 在 `repoDir` 中执行：

```shell
git -C <repoDir> pull --ff-only --no-rebase --no-edit
```

- **不会自动更新**：打开面板、搜索、Agent 调用工具都不会访问网络；只有点击按钮才会运行 Git。
- 拉取成功后，服务端索引失效重建，面板的列表、搜索和详情自动刷新。
- 无新提交时显示「动效库已是最新版本」与检查时间。
- 有新提交时显示新增 / 更新 / 移除的动效名（各最多 30 条）、新提交列表与提交数。
- 失败时显示原因和 Git 输出（URL 中的凭据会被隐藏）。

**安全边界**：有未提交的跟踪改动（`repo_dirty`）、分离 HEAD、没有上游跟踪分支，或本地与远程分支已分叉（`not_fast_forward`）时会停止更新，不会强拉或覆盖本地改动。更新超时 120 秒；首次克隆超时 300 秒。未跟踪文件不阻止更新。按钮有并发保护，一次更新未结束时的重复请求返回 `update_in_progress`。

需要：联网、系统 `git`、当前分支有上游（克隆默认 `origin/main`）。Git 找不到时返回 `git_missing`。

## 配置

在 profile 补丁里覆盖本插件这一行的 `config`（不要新建第二个同名插件行）：

```yaml
- id: xiaxia-motion
  config:
    repoDir: 'D:/my-libraries/xiaxia-motion-library'        # 可选：已有克隆的位置
    upstreamUrl: 'https://github.com/xiaxia-motion/xiaxia-motion-library'  # 可选：镜像或 fork 地址
```

- `repoDir`：默认 `~/.dsh/xiaxia-motion-library`；必须是 Git 仓库根目录，且包含 `catalog.json`。
- `upstreamUrl`：首次克隆使用的地址，默认上游官方仓库；也可以指向可达的镜像 / fork。
- 修改配置后让插件重载（或重启 DSH）生效。

如果手动改过仓库里的文件，快进更新会被拒绝；请先提交 / 撤销，或把 `repoDir` 指向另一份干净克隆。

## 工作原理与权限

```text
dsh-xiaxia-motion/
├─ index.js               Host：认证 API、Agent 工具与可选技能注册
├─ library.js             读取 catalog.json / notes / zips；Git 信息、首次克隆与快进更新
├─ tools.js               Agent 工具定义
├─ client.js              侧栏图标、主面板、插件详情页更新按钮
├─ skills/xiaxia-motion.md
├─ cordis.patch.yml       dsh.bundle 补丁（插入 xiaxia-motion 行）
├─ locale/ docs/ icon.svg/assets/
└─ tests/plugin.test.mjs
```

- Host 在 DSH 已有 Web 服务器上挂载 `/xiaxia-motion/api`（`auth: 'required'` 前缀）。只接受已登录的 DSH 同源会话；浏览器半部分不直接读写文件或运行 Git。
- 只监听 DSH 已有端口，不另开端口；没有遥测、没有外部字体 / CDN 资源、没有 API Key。
- 面板不执行仓库里的代码；只展示文本和受约束的 `http(s)` 链接。ZIP 解析只读每个包根部的 README / 提示词（单条目上限 4 MiB、最多 5000 条目），并拒绝跳出仓库的相对路径。
- 网络访问只发生在点击下载 / 更新按钮后的 `git clone` / `git pull`（由本机 Git 访问 `upstreamUrl`）。
- 关闭插件会移除侧栏入口、HTTP 接口、技能与工具；已经下载到 `repoDir` 的仓库仍留在磁盘上。

## 开发与测试

```shell
node --check index.js
node --check library.js
node --check tools.js
node --check client.js
node --test tests/plugin.test.mjs
```

共 10 项测试：URL 凭据清理、说明页转纯文本、提示词摘要、真实 ZIP 读取、真实上游仓库的索引 / 搜索 / 详情 / 两个工具、API 认证与参数校验、真实 Git 更新与各类拒绝状态、首次克隆与失败清理。

没有本地克隆时，依赖真实上游仓库的集成测试会跳过；在本地运行完整测试前，可先按上面的命令浅克隆上游（或直接使用面板里的「下载动效库」）。测试需要本机 `git`。

## 许可与署名

- 本插件代码：[MIT](LICENSE)。
- 动效源码、提示词与说明来自 [xiaxia-motion/xiaxia-motion-library](https://github.com/xiaxia-motion/xiaxia-motion-library)，由 **夏夏的AI灵感** 按 MIT 许可发布（Copyright (c) 2026 夏夏的AI灵感）。本插件不重新分发这些源码；下载后请保留上游 `LICENSE`、`source/NOTICES.md` 与各 ZIP 内的许可文件。第三方运行库、字体、摄影等素材适用各自许可。详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
- 本项目是第三方社区插件，与夏夏的AI灵感、DeepSeek 均无隶属关系。
