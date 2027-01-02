# Xiaxia motion library · dsh-xiaxia-motion

[中文](README.md) · [MIT License](LICENSE) · [Issues](https://github.com/2676368593/dsh-xiaxia-motion/issues)

A plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) that connects the [夏夏的AI灵感 · motion source library](https://github.com/xiaxia-motion/xiaxia-motion-library) to the left sidebar. Browse and search ready-to-adapt UI motion source, and let an optional Agent skill read the real source and integration notes when you build interface motion.

![Xiaxia motion library panel: stats, search, filters and motion cards](assets/screenshot-library.png)

> Screenshot captured for the 1.0.0 release on DSH Desktop `0.3.0-rc.4` (the upstream catalog then had 352 effects across 37 issues). Version 1.0.1 was re-checked on DSH Desktop `0.4.0-rc.2`; catalog counts follow upstream updates (362 effects across 38 issues at the time of that check).

## Features

- **Persistent sidebar entry** — a spark icon opens the library panel. Search with Chinese keywords such as `底部导航 墨滴` (bottom navigation), `点赞 果冻` (like), `加载 玻璃` (loading), `旋钮 磁吸` (knob) or `滑块 橡皮筋` (slider); filter by issue or by all / interactive / animation-only; load more with pagination.
- **Effect detail** — original notes, AI recreation prompt, the package README, and absolute local paths to the main source, ZIP and notes page. Copy the prompt, source path, or an Agent instruction for that effect; open the live preview or upstream source.
- **Optional Agent skill** — registers `xiaxia-motion`: search candidates, read the actual source and README, then adapt into the current project. It is chosen on demand and is not forced into unrelated tasks.
- **Two Agent tools** — `xiaxia_motion_search` returns a short ranked list; `xiaxia_motion_read` returns the prompt, README, original notes, ZIP file list and local paths.
- **Manual download / update** — the panel's **详情与更新** (About & update) view and this plugin's page under **插件** (Plugins) both have an update button. The first click downloads the library; later clicks run a fast-forward `git pull`. Nothing downloads or updates automatically.

![About and update view with manual update button and update result](assets/screenshot-update.png)

## Requirements

- DeepSeek Harness `^0.3.0-rc.4 || ^0.4.0-rc.2` (verified on DSH Desktop `0.3.0-rc.4` and `0.4.0-rc.2`).
- Node.js 20 or newer (shipped with DSH; no separate runtime dependencies).
- `git` on `PATH`, needed only when downloading or updating the library.
- Access to GitHub (the first download is about 82 MB, shallow clone).

The plugin does **not** bundle the motion source, and has no npm runtime dependencies and no build scripts.

## Installation

After installing, confirm **夏夏动效库 / dsh-xiaxia-motion** is enabled on the **插件** (Plugins) page; a spark icon appears in the left rail. New Agent conversations pick up the skill and tools.

**DSH Desktop / Web UI**: open **插件 → 添加插件**, then add the GitHub source or release URL below according to what your DSH version offers.

**DSH CLI** (replace `<profile>` with your profile name, e.g. `web`):

```shell
# Install from GitHub source (no build)
dsh plugin --profile <profile> add github:2676368593/dsh-xiaxia-motion

# Or use the prebuilt v1.0.1 release tarball (supports DSH 0.3.0-rc.4 and 0.4.0-rc.2)
dsh plugin --profile <profile> add https://github.com/2676368593/dsh-xiaxia-motion/releases/download/v1.0.1/dsh-xiaxia-motion-1.0.1.tgz
```

You can also search the plugin market for 夏夏动效库 once it is listed (see the [awesome-dsh-plugin directory](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)).

## First run: download the library

1. Click **夏夏动效库** in the left rail.
2. The panel says the local motion library has not been downloaded yet. Click **下载动效库** (Download motion library); the update button on the About view or the plugin page also starts the first download.
3. When the clone completes (default `~/.dsh/xiaxia-motion-library`, on Windows `%USERPROFILE%\.dsh\xiaxia-motion-library`), the cards, prompts and source paths become available.

The first download is one shallow clone:

```text
git clone --depth 1 --origin origin -- https://github.com/xiaxia-motion/xiaxia-motion-library ~/.dsh/xiaxia-motion-library
```

You may also clone it yourself to that location, or set `repoDir` in the plugin config. A failed clone cleans up the partial directory and reports the Git error.

## Using the skill while building software

Describe the UI part and the feel you want. The Agent decides whether the optional skill fits the task:

> Use the xiaxia-motion skill to add an ink-drop-style switching motion to our bottom navigation. Show me the candidates first, then integrate the chosen one.

The workflow:

1. `xiaxia_motion_search` searches the library and returns an `id`, name, hint, implementation tools and live preview URL.
2. `xiaxia_motion_read` returns the creation prompt, package README, original notes, ZIP contents and absolute local paths.
3. The Agent opens the real source and README, adapts colors, sizing, callbacks, keyboard access, reduced-motion preference and responsive layout to your project, and runs the project's existing build and tests.

On an effect page, **复制 Agent 指令** copies an instruction that hands that effect to the current conversation. The full skill text lives in [`skills/xiaxia-motion.md`](skills/xiaxia-motion.md). If `xiaxia-motion` is not in the current session's skills yet, start a new conversation.

## Manual library updates

Two entry points share one update state:

- **夏夏动效库 → 详情与更新 → 更新动效库**
- **插件 → the plugin's detail page → 更新动效库** in the header

The Host then runs, inside `repoDir`:

```shell
git -C <repoDir> pull --ff-only --no-rebase --no-edit
```

- **No automatic updates.** Opening the panel, searching and Agent tool calls do not access the network; Git runs only after a click.
- After a successful pull the Host rebuilds its index and the panel refreshes its list, search and detail views.
- With no new commits it reports that the library is up to date, with the check time.
- With new commits it lists added / updated / removed effects (up to 30 each), new commits and the commit count.
- Failures show a reason and Git output, with credentials in URLs hidden.

**Safety**: tracked uncommitted changes (`repo_dirty`), a detached HEAD, a branch without an upstream, and history that cannot fast-forward (`not_fast_forward`) stop the update before anything is overwritten. The update timeout is 120 s, the first clone timeout is 300 s. Untracked files do not block an update. Repeated clicks while an update runs are rejected with `update_in_progress`.

## Configuration

Override the `config` of the `xiaxia-motion` row in your profile patch (do not add a second row):

```yaml
- id: xiaxia-motion
  config:
    repoDir: 'D:/my-libraries/xiaxia-motion-library'        # optional: an existing clone
    upstreamUrl: 'https://github.com/xiaxia-motion/xiaxia-motion-library'  # optional: mirror or fork
```

- `repoDir` defaults to `~/.dsh/xiaxia-motion-library`; it must be the root of a Git repository containing `catalog.json`.
- `upstreamUrl` is the URL used for the first clone; the default is the official upstream repository. A reachable mirror or fork may be used.
- Reload the plugin (or restart DSH) after changing configuration.

If you edit files inside the library, fast-forward updates will be refused; commit or discard those changes, or point `repoDir` at a separate clean clone.

## How it works, and permissions

- The Host mounts `/xiaxia-motion/api` on DSH's existing Web server as an `auth: 'required'` prefix. Only signed-in same-origin DSH sessions can call it; the browser half never reads files or runs Git itself.
- No extra ports, telemetry, external fonts / CDNs or API keys.
- The panel never executes code from the library; it renders text and constrained `http(s)` links. The ZIP reader reads only the package README / prompt at bounded sizes (4 MiB per entry, up to 5000 entries) and refuses paths that escape the repository.
- The only network access is the `git clone` / `git pull` triggered by the manual button (local Git accessing `upstreamUrl`).
- Disabling the plugin removes the sidebar entry, HTTP API, skill and tools; the repository already downloaded to `repoDir` stays on disk.

## Development and tests

```shell
node --check index.js
node --check library.js
node --check tools.js
node --check client.js
node --test tests/plugin.test.mjs
```

10 tests cover credential redaction, plain-text notes, prompt hints, real ZIP reading, the real upstream catalog / search / detail / both tools, API auth and parameter validation, real Git update and refusal states, first-run clone and cleanup after a failed clone. Tests that need the real upstream library are skipped without a local clone; shallow-clone upstream first (or use the panel's download button) to run the full suite locally. Local `git` is required.

## License and attribution

- Plugin code: [MIT](LICENSE).
- Motion source, prompts and notes come from [xiaxia-motion/xiaxia-motion-library](https://github.com/xiaxia-motion/xiaxia-motion-library), published by **夏夏的AI灵感** under the MIT License (Copyright (c) 2026 夏夏的AI灵感). This plugin does not redistribute that source; after downloading, keep the upstream `LICENSE`, `source/NOTICES.md` and the license files inside each ZIP. Third-party runtimes, fonts and photographs keep their own licenses. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- This is a community plugin, not affiliated with 夏夏的AI灵感 or DeepSeek.
