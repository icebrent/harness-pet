# HarnessPet

[MIT 许可证](LICENSE) 适用于项目自有代码和原创几何示例。画师素材与旧托盘图标除外，详见[许可证与素材边界](#许可证与素材边界)和[第三方声明](THIRD_PARTY_NOTICES.md)。

HarnessPet 是一个 Windows 优先的轻量 Electron 桌宠。它使用透明、无边框、置顶且不占用 taskbar 的窗口展示角色；用户点击角色或按 `Ctrl+Shift+Space` 唤出输入框，消息通过官方 DeepSeek Harness TypeScript SDK 发送给本机 Harness runtime，最终回答显示为角色头顶气泡。Windows notification area 中的 Tray 提供找回桌宠、新对话、角色切换、移动暂停与退出等低频控制。

当前版本实现桌宠与 Harness 连续对话的核心体验，并提供两种启动时确定的显示模式；不包含数据库、账号、Web 服务或自建 Agent loop。

- **Chibi mode**：默认模式。使用三套 Q 版角色，可运行中切换角色、随机在桌面横向走动并进入 sleep。
- **Kanban mode**：使用 `--mode=kanban` 启动，当前固定为正常人体比例的 `qwen-purple` 看板娘，不随机移动，通过六张静态表情差分响应 Harness 状态。

Kanban mode 不是 Live2D：它没有骨骼、模型或连续嘴型动画，只使用保持相同构图和对齐的静态立绘切换表情。两种模式复用同一套 Harness runtime、安全 IPC、session、气泡、输入框、拖动与透明区域鼠标穿透机制。

## 数据存储与隐私

角色选择保存在渲染进程的 `localStorage`。对话通过本机 Harness 交给配置的模型服务处理。会话记录和凭据由 Harness 管理，桌宠不保存凭据。输入消息前请确认所用服务和工作区适合处理这些内容。

## 环境依赖

- Windows 10/11
- pnpm 11.21.0。通过 pnpm 运行脚本时，项目使用 `devEngines.runtime` 固定的 Node.js 24.22.3，首次安装需要下载运行时，不替换全局 Node。直接运行 worker 时，系统 Node 必须满足 DSH 的 `^24.22.3 || >=26.13.1`。
- 正常对话需按 Harness 官方方式配置模型服务凭据。安装、构建、单元测试与下方的 SDK 初始化检查均不需要模型凭据。

使用 npm 发布的 `@deepseek-ai/dsh-sdk-client@0.3.0-alpha.1`，由 pnpm 锁定匹配的 `@deepseek-ai/dsh` 运行时与同伴依赖。无需克隆相邻的 Harness 源码仓库，也无需全局安装 dsh。Electron 主进程管理独立 Node worker，SDK 启动 `dsh --profile sdk`，通过 stdio JSON-RPC 通信。渲染进程仅使用受限 IPC。

新安装默认使用用户目录下的 `.harness-pet/workspace`。如果项目同级已有 `harness-pet-workspace`，沿用该目录，不移动原有文件。应用和真实会话测试使用同一工作区。请确认目录可信并且可写。

HarnessPet 通过 SDK 官方 `patches` 参数加载 `config/harness-pet.cordis.yml`，在保留 `sdk` profile、JSON-RPC server 与原有 coding-agent 身份的基础上追加中性的 HarnessPet base persona。该 patch 只由 HarnessPet runtime 加载，不修改 Harness 仓库，也不影响 Web UI agent presets；base persona 修改需要重启应用后生效。具体 character persona 集中定义在 `src/shared/characters.ts`，由每个新 session 的第一条真实用户消息一次性引导，不会单独调用模型或每轮重复注入。

Harness runtime 在 Windows 冷启动时可能超过 SDK 默认的 10 秒 initialize 上限，因此 HarnessPet 将 initialize 上限设为 60 秒；该设置不改变单轮模型执行语义。

Electron main 中的 `process.execPath` 指向 `electron.exe`，而当前 SDK 用 `process.execPath` 生成 runtime launch spec。为避免 Electron 可执行文件与 plain Node 的启动语义差异，`HarnessBridge` 使用 PATH 中的 Node 启动上述本地 worker，pnpm 脚本优先使用项目运行时；credential 和 `~/.dsh` 仍由官方 SDK/官方机制读取，Renderer 无法访问这些环境变量。

## 安装与运行

```powershell
pnpm install --frozen-lockfile
pnpm verify:sdk
pnpm dev
```

默认启动 Chibi mode：

```powershell
pnpm dev
# 等价于
pnpm dev -- --mode=chibi
```

启动 Kanban mode：

```powershell
pnpm dev -- --mode=kanban
```

打包后的 Electron executable 使用相同参数语义：

```powershell
HarnessPet.exe --mode=kanban
```

未知或非法 `--mode` 会输出一条简短 warning 并安全回退到 `chibi`。mode 只在 Electron main 启动时解析，运行过程中不切换。

`pnpm dev` 启动 Electron，启动时加载本地角色包。点击角色可打开输入框；拖动角色可移动窗口；`Ctrl+Shift+Space` 会先从当前鼠标所在显示器找回桌宠，再打开输入框。Tray 左键只找回并置顶桌宠，若窗口仍在任一显示器的 `workArea` 内则保留用户拖放的位置；off-screen 时才移动到鼠标所在显示器右下方且避开 taskbar。

Chibi mode 的 Tray 角色子菜单从共享 character registry 生成。切换会立即替换视觉素材、记住选择并创建新的 Harness session，但不会重启 Electron 或 Harness runtime；未发送的输入内容会保留。请求运行期间 Tray 角色子菜单和新对话会暂时禁用。Tray 还可暂停或恢复随机移动，暂停不影响手动拖动。Kanban mode 固定使用 `qwen-purple`，因此 Tray 不显示角色与移动菜单。Renderer 不再常驻显示角色 selector；`New conversation` 保持当前角色不变并生成新的 session id。两种新 session 都会在下一条真实用户消息中重新引导当前角色 persona，之后的连续提问只发送原始用户输入。

对话请求失败时，工作进程仅传递错误类别，气泡显示固定提示。应用不会把服务商原始异常、完整启动参数或预加载脚本路径写入这些提示或控制台。正常对话回复仍按原文显示。

## 构建与验证

HarnessPet 通过 DeepSeek Harness SDK 驱动桌宠。Codex Desktop 的自定义桌宠在仓库外单独维护，安装、构建和运行 HarnessPet 均无需这些素材。

`.gitignore` 排除本机角色包、参考图、旧托盘图标与导出物。新克隆可运行 `git config --local core.hooksPath .githooks` 启用提交检查。已有其他钩子时，在原 pre-commit 中调用 `node scripts/check-artwork.mjs` 即可。检查覆盖 Git 索引中的私人路径、常见图片和压缩包，包括强制加入的文件。它无法判断所有衍生内容的来源，提交前仍需检查暂存差异。

```powershell
pnpm check:artwork
pnpm typecheck
pnpm test
pnpm build
```

### SDK 初始化检查

`pnpm verify:sdk` 检查实际 Node 版本、SDK 和运行时版本及解析位置。它在临时工作区内使用隔离的用户配置、加载项目 persona 补丁，执行初始化握手后关闭进程，不发送模型消息。此检查不验证模型凭据或真实对话。依赖升级时同步复核 Node 要求、锁文件和 `pnpm-workspace.yaml` 中允许执行安装脚本的版本。

### 可选的真实会话测试

```powershell
pnpm harness:smoke
```

`harness:smoke` 会真实启动本机 Harness runtime，连续发送两次最小请求，并检查两次调用是否复用 session。它可能产生正常的 Harness 本地 session 记录，但不会读取或打印 credential。

## 外部角色包

托盘选择“导入角色包…”，选中以角色 ID 命名的目录，确认后重启。可分别替换 Chibi 的 `deepseek-blue`、`claude-orange`、`gpt-white` 和 Kanban 的 `qwen-purple`。仅更换外观，名称、人格、权限和会话规则由程序控制。新增身份仍需在代码中注册。

每个目录内放 `sprites/manifest.json` 及同目录的 PNG。Chibi 需要下方九个状态，Kanban 需要 idle、happy、think、talk、error、rest。清单包含数字 `version: 1`、`characterId`、`displayMode`（chibi 或 kanban）、`canvas`（width、height）、`anchor`（画布内的 x、y）和 `states`。每个状态使用同名文件，例如 `"idle": {"file": "idle.png"}`。所有帧须事先对齐、同尺寸、静态 PNG，单边最多 2048 像素，整包最多 1000 万像素，单帧最多 4 MiB，总计最多 12 MiB。兼容现有无版本清单及省略模式的 Chibi。请只导入可信来源的文件。

导入只写入规范化的清单和所需图片到 Electron 用户数据目录的 `characters/<id>/sprites`，旧包留在同级 `.import-*-previous` 目录。恢复时退出应用，另存当前包后将备份目录改回对应 ID。直接指定 `HARNESS_PET_CHARACTERS_DIR` 时使用包含各 ID 目录的本地绝对路径。

启动时逐角色优先使用已导入包，其次是环境变量目录。源码运行还会依次尝试项目同级的 `harness-pet-private/characters` 和项目内的 `assets/characters`。无有效包时显示项目自制的几何示例，保留选择。源码运行的托盘优先使用同级私人库的 `tray-icon.png`，其次是旧图标，最后使用内置几何图标。安装、开发、测试和构建均无需生成画师素材。仅在已有生成文件时运行旧素材的对齐测试。

## 素材处理（可选，旧素材工作流）

每个角色是一个独立的 character pack，原始九宫格固定放在 `assets/characters/<character-id>/source/poses.png`。九宫格状态顺序为：

```text
idle    happy   greet
think   walk-1  walk-2
back-1  back-2  sleep
```

```powershell
pnpm process:sprites
# 或只重建一个角色（共享画布仍按全部角色计算）
pnpm process:sprites --character claude-orange
```

处理流程：

1. 先在整张原图上提取 alpha 连通域，再按 3×3 中心把各连通域归属到九个状态；因此 `sleep` 等横向姿态即使跨越名义格线也不会被截断。
2. 按 alpha 通道计算每格完整包围盒，保留问号、感叹号、Zzz、翼和尾巴等内容。
3. 用每个角色 `idle` 中最大的 alpha 连通区域测量人物主体高度；以 `deepseek-blue` 为基准，为每个角色计算唯一 normalization scale，并对该角色九帧统一缩放。独立符号不参与身高测量。
4. 从人物主体的最低接地区域估算脚底中心 anchor；三套角色使用同一个透明 canvas 和 anchor，降低状态切换与角色切换时的位置跳动。
5. 为每个角色输出九张 PNG 和 `sprites/manifest.json`，其中记录 character id、source、canvas、anchor、状态文件和 normalization scale。

生成的 sprites 被 `.gitignore` 忽略，可随时从原图重建；原始 `poses.png` 不会被覆盖或重新生成。

### Kanban 表情素材

`qwen-purple` 不使用上述 Chibi 九宫格。原始差分位于 `assets/characters/qwen-purple/source/expressions.png`，是 3×2、每格 512×512 的透明 sheet，按行映射为：

```text
idle   happy   think
talk   error   rest
```

处理脚本保持每格缩放为 `1`，按人物主连通域的脚底中心将整格平移到共享 anchor，输出到 `assets/characters/qwen-purple/sprites/`。这样不会对各状态单独缩放，也不会修改 `source/original.png` 或 `source/expressions.png`。当前状态映射为 `idle → idle`、`thinking → think`、`answer → talk`、`error → error`；长时间无操作时可短暂显示 `rest`。Kanban mode 不使用 walk、back 或 Chibi sleep。

### 开发时注册新角色

1. 新建 `assets/characters/<stable-english-id>/source/poses.png`；仅在确有参考图时增加 `reference/`。
2. 在 `scripts/process-sprites.ts` 的角色清单中添加 id 和显示名。
3. 在 `src/shared/characters.ts` 注册相同 id、显示名和 persona；renderer registry 会据此装配对应 sprite 集合。
4. 在 `tests/sprites.test.ts` 增加该 id，然后运行 `pnpm process:sprites`、`pnpm typecheck`、`pnpm test` 和 `pnpm build`。

主进程校验当前模式的整套图片，Renderer 通过 IPC 获取图片数据，不接收磁盘路径，也不读取 Node `fs`。共享层只提供 character id、显示名与 persona，不包含 Electron/Node 依赖或视觉资源。选择结果保存在 renderer 的 `localStorage`，启动时通过安全 IPC 同步给 `HarnessBridge`；保存的 id 失效时两侧都回退到 `deepseek-blue`。切换只替换当前 `SpriteName` 对应的图片，因此视觉状态原位延续，同时 `HarnessBridge` 创建全新 session 并重置 persona bootstrap。

## 角色素材署名

本项目角色视觉素材的相关画师如下。角色形象及原始美术素材的著作权与其他相关权利归原画师或相应权利人所有：

- [ZipZipPipe](https://space.bilibili.com/4168597)
- [这个刀子真甜](https://space.bilibili.com/23315338)

仓库当前未记录两位画师与各 character pack 的逐一对应关系，因此此处仅列出已知画师署名，不对具体角色归属作未经确认的推断。

## 许可证与素材边界

- Copyright (c) 2026 icebrent。项目作者有权许可的源码、脚本、测试、配置及配套文档采用 [MIT](LICENSE)，包括自写的角色切换逻辑和 persona 文本。允许商业使用、修改和再分发，复制软件或其实质性部分时须保留版权和许可声明。
- `src/main/sample-frame.ts` 生成的 Chibi 和 Kanban 几何示例，以及 `src/main/main.ts` 中 `trayIcon()` 生成的通用几何图标及其输出，同样采用 MIT。加载外部图片的代码不会改变图片授权。
- [私人素材](assets/README.md)不适用 MIT。包括 `assets/characters/`、`assets/tray-icon.png`、参考图、精灵帧、表情差分、外部角色包、含这些形象的截图与衍生文件。相关权利归各自权利人。未确认授权前请勿复制、改编、再分发、商用或用于训练。项目不授予第三方角色形象、设定、名称或商标的使用权。
- 第三方软件、转载的许可文本与通知按各自条款处理，详见[第三方声明](THIRD_PARTY_NOTICES.md)。`package.json` 中的 `private: true` 用于防止误发 npm。

## 使用说明与免责声明

- `DeepSeek`、`Claude`、`GPT` 及相关名称、商标和产品归各自权利人所有。本项目中的角色名称仅用于区分 HarnessPet 角色形象，不代表相关公司对本项目的授权、认可、赞助或合作，也不表示角色实际连接对应公司的模型或服务。
- 本项目依赖 DeepSeek Harness、相关 SDK、模型 provider 及其他第三方软件或服务。使用者应自行遵守各第三方的许可证、服务条款、隐私政策、费用规则和所在地适用法律法规。
- AI 输出可能包含错误、不完整或不适当的信息，不构成医疗、法律、财务或其他专业建议。使用者应自行核验输出并对使用结果、工具调用以及由此产生的数据、费用或损失负责。
- 本项目按“现状”提供，不对适销性、特定用途适用性、准确性、稳定性、持续可用性或不侵权作任何明示或默示保证。在适用法律允许的最大范围内，项目维护者与代码贡献者不对因使用或无法使用本项目产生的直接或间接损失承担责任。本说明不构成法律意见。
- 如你是相关权利人，认为仓库中的署名、素材或使用方式需要更正或移除，请通过本仓库的 Issue 或维护者公开联系方式提出；维护者会在核实后及时处理。

## 技术架构与目录结构

```text
assets/
  characters/
    deepseek-blue/
      source/poses.png
      reference/turnaround.png
      sprites/             可重复生成的九状态与 manifest
    claude-orange/
      source/poses.png
      reference/turnaround.png
      sprites/
    gpt-white/
      source/poses.png
      reference/turnaround.png
      sprites/
    qwen-purple/
      source/original.png
      source/expressions.png
      sprites/             六张静态 Kanban 表情与 manifest
scripts/
  process-sprites.ts
  harness-smoke.ts
config/
  harness-pet.cordis.yml  HarnessPet 专属 SDK profile patch 与 persona
src/
  main/          Electron main、HarnessBridge 与 plain-Node SDK worker
  preload/       contextBridge 安全 IPC
  renderer/      桌宠、气泡、输入框与动画
  shared/        IPC 数据契约与集中 character metadata/persona
tests/
```

## 当前边界

- Harness 状态只映射为 `idle / thinking / answer / error`；不解析复杂 reasoning 或 tool 内部事件。
- SDK 使用随附的 `sdk` profile，并通过项目内 patch 追加中性 HarnessPet base persona；角色切换不会重载 profile、patch 或 credential。
- 回答时使用 `happy`，平时使用 `idle`；`greet` 只保留为独立素材，不伪装 talk 动画。
- Character 同时提供 visual skin 和轻量 conversational persona。`HarnessBridge` 保存当前 character、session id 与 bootstrap 状态；换角色会换 skin 并创建新 session，手动新对话则保持角色。两者都不重建单例 Harness runtime，也不会中断正在运行的请求。
- 回答气泡提供 `Reply` 和 `Dismiss`；继续提问复用当前 Harness session。长回答在内缩区域滚动，阅读时暂停自动收起计时。
- 透明区域通过 Windows 的 `setIgnoreMouseEvents(..., { forward: true })` 和逐像素 alpha 命中动态穿透。输入框、气泡及角色实像区域保持可交互。
- 已支持从源码独立安装 SDK 和构建。正式安装包仍需验证独立 Node、worker、配置和运行时依赖的打包及发现。
