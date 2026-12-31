# HarnessPet 第三方软件及素材声明

2026-12-31 · Windows x64 · pnpm 11.21.0

[项目 MIT 许可证](LICENSE)只覆盖项目作者有权许可的部分。第三方组件保留原有版权和许可证。此处记录源码工程的依赖和将来分发时需要核对的文件。尚未制作或批准分发 Windows 安装包。

## 角色与图标

- 画师 [ZipZipPipe](https://space.bilibili.com/4168597) 和 [这个刀子真甜](https://space.bilibili.com/23315338) 的具体作品对应关系、改编及分发权限尚未核实。原画、参考图、差分、生成图片、旧托盘 PNG、外部包和衍生物不随项目 MIT 授权。见[素材说明](assets/README.md)。
- 项目自写的几何示例和几何托盘图标及其生成结果采用 MIT。自写 persona 文本的授权不延伸到所指的第三方形象、品牌、商标或原作设定。角色名用于区分界面选项，不表示品牌方授权、背书或提供对应模型。
- 模型服务、账户、输入输出与外部数据遵循相应服务和内容条款。

## 主要软件

| 组件 | 本机版本 | 许可与来源 |
|---|---|---|
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) SDK Client 和 dsh | 0.3.0-alpha.1 | MIT，Copyright (c) 2026 DeepSeek。[随包原文](third-party-licenses/DeepSeek.txt)适用于这两个包。worker 通过 npm 导入 SDK |
| @deepseek-ai/cordis | 4.2.1 | MIT。其他插件逐包列入清单 |
| [Electron](https://github.com/electron/electron) | 43.10.1 | MIT，Electron contributors 与 GitHub Inc.。[Electron 原文](third-party-licenses/Electron.txt)。Chromium 另有许可 |
| [Node.js](https://github.com/nodejs/node) | 项目脚本固定 24.22.3 | Node.js 自身采用 MIT，另含多项第三方声明。此运行时在 npm 包清单外单列，Electron 内置 Node 与独立 worker 运行时分别核对 |
| electron-vite、Vite、Vitest、tsx、@types/node | 4.0.1、7.3.8、4.1.12、4.23.13、24.13.3 | 直接开发依赖，MIT |
| TypeScript、[sharp](https://github.com/lovell/sharp) | 5.9.3、0.35.6 | 直接开发依赖，Apache-2.0。sharp 的原生库另计 |
| caniuse-lite | 1.0.30001810 | CC-BY-4.0。若复制其数据，保留来源、署名、许可链接和修改说明 |

## 分发前逐项核对

1. 对实际交付的源码、打包脚本内联代码、可执行文件、归档、资源、原生模块及 DLL 分别盘点。只复制审核通过的内容。保留适用的上游版权、许可、归属和修改声明，包括 [Apache-2.0 第 4 条](https://www.apache.org/licenses/LICENSE-2.0)要求保留的 NOTICE 内容。软件包的顶层声明可能没有列出内部所有组件。
2. 若分发 Electron，随对应版本保留 `electron/dist/LICENSE` 与 `electron/dist/LICENSES.chromium.html`。若另带 Node，保留实际 Node 发行版的完整 LICENSE 和第三方通知。若带 SDK 或 dsh，逐项检查实际携带的插件和原生依赖。
3. `@deepseek-ai/dsh-attachment-local` 的生产依赖包含 sharp 0.35.5。Windows 的 `@img/sharp-win32-x64` 0.35.5 和 0.35.6 分别含 libvips 8.18.7 和 8.18.8，均声明 Apache-2.0 AND LGPL-3.0-or-later。包顶层 LICENSE 仅见 Apache 文本。分发前按[LGPL 条款](https://spdx.org/licenses/LGPL-3.0-or-later.html)补齐相应 GPL 和 LGPL 文本、库使用声明及对应源码获取安排，核对用户替换或重新链接库的能力与其他捆绑编解码库的许可。
4. `@deepseek-ai/dsh-office-kit` 引入 [LibreOffice Kit](https://github.com/deepseek-ai/dsh-libreoffice-kit) 0.2.5 和 Windows x64 包 0.2.4，均声明 MPL-2.0。若分发，按 [MPL 第 3 条](https://www.mozilla.org/en-US/MPL/2.0/)向接收者说明如何取得对应受覆盖源码和修改。保留主包 LICENSE、NOTICE、frame-forwarding 及延迟加载许可。Windows 包核对 `licenses/`、`program/NOTICE`、`program/license.txt` 和 `sources/`，包括补丁、WebGPU 和 LibreOffice 第三方通知。验证源码可取得且与发布二进制匹配。
5. 逐项核对清单中标记为 `review` 的包。当前 24 项中有 19 项属于生产依赖树。已发现的嵌套声明包括上述 LibreOffice Windows 包、`@deepseek-ai/dsh-experimental-inspector/lib/devtools/` 及其 third_party、`@earendil-works/pi-schema/THIRD_PARTY_NOTICES/typebox-LICENSE`。其余 21 项如需随包提供，应从匹配版本的上游源码或发行档核实并补齐声明。清单本身不能替代许可原文。

## 清单复核方式

[依赖清单](third-party-packages.csv)按包名和版本去重，记录本机安装的 742 项 npm 包，其中 654 项出现在生产依赖树。两组均包含传递依赖。`other` 表示未出现在此次生产树中。`review` 表示未找到常见命名的顶层许可文件，不代表没有许可证。不同平台、安装选项或锁文件可能改变结果。

在新的 Windows x64 工作目录运行以下命令。pnpm 全量许可证命令无法解析本项目的 Node runtime 条目，因此脚本枚举本机 pnpm 虚拟存储中的实际包，并用生产清单标注范围。避免在残留旧依赖的目录中更新快照。

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd licenses list --prod --json | node scripts/license-inventory.mjs
```
