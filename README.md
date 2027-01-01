<div align="center">

<img src="img/Bili-Insight.png" alt="Bili Insight Logo" width="180" />

# Bili Insight

**鼠标悬停在 B 站视频卡片上，直接告诉你这视频值不值得看。**<br />
不用点进去，不用拖进度条，点一下要点时间戳直接跳到正片。

<p>
  <a href="https://github.com/2951121599/Bili-Insight/releases/latest">
    <img src="https://img.shields.io/github/v/release/2951121599/Bili-Insight?label=Release&color=00a1d6" alt="Latest Release" />
  </a>
  <a href="https://github.com/2951121599/Bili-Insight/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/2951121599/Bili-Insight/CI?branch=main&label=CI" alt="CI Status" />
  </a>
  <a href="http://creativecommons.org/licenses/by-nc-sa/4.0/">
    <img src="https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey" alt="License" />
  </a>
</p>

<p>
  <a href="https://github.com/2951121599/Bili-Insight/releases/latest"><strong>下载最新版</strong></a> ·
  <a href="#30-秒上手">30 秒上手</a> ·
  <a href="#支持场景">支持场景</a> ·
  <a href="#费用与隐私">费用与隐私</a> ·
  <a href="#进阶与开发">进阶与开发</a>
</p>

</div>

---

<div align="center">
  <img src="img/preview-card.png" alt="Bili Insight 悬停结论卡片预览" width="100%" />
</div>

## 核心能力

- **先给结论，再看细节**：悬停卡片顶部直接给出三档判断（`值得看` / `扫一眼` / `跳过`）、`0–100` 评分与一句话总结，不再堆一大段水摘要。
- **要点带时间戳，点击直达进度**：2–4 条有依据的核心要点，每条附带字幕真实时间点（如 `08:20`）。在播放页点击**原位 seek 播放器**，在列表页点击**新标签打开对应进度**。
- **四维辅助信号**：一眼看出信息密度、适合谁看、同质化风险与时间成本；同时保留点赞、投币、收藏、分享、投稿时间与时长。
- **字幕透明标注**：优先取人工中文 CC，其次 AI 中文与其它语言字幕；使用 AI 字幕时会提示「识别可能有错字」，无字幕视频会明确标注「仅依据标题与简介推断」，不硬编内容。
- **防误触、控成本**：默认悬停 `600ms` 才触发（支持 `0–5000ms` 自定义并实时生效），鼠标滑走立即取消在飞请求，结果本地缓存 7 天。

## 支持场景

| 场景 | 页面 / 入口 | 悬停预览 | 点击时间戳 |
| --- | --- | :---: | --- |
| 首页 / 推荐 / 分区 | `bilibili.com` 各类视频卡片 | 支持 | 新标签打开 `?t=` |
| 动态 / 个人空间 | 动态流与空间投稿卡片 | 支持 | 新标签打开 `?t=` |
| 稍后再看列表页 | `bilibili.com/watchlater/list` | 支持 | 新标签打开 `?t=` |
| 顶栏弹窗 | 导航栏「收藏 / 稍后再看」下拉卡片 | 支持 | 新标签打开 `?t=` |
| 播放页（常规 / 稍后再看） | `/video/BV...` 与 `/list/watchlater?bvid=...` | 支持 | **原位 seek 当前播放器** |

## 30 秒上手

1. 前往 [Releases](https://github.com/2951121599/Bili-Insight/releases/latest) 下载最新的 `bili-insight-*.zip` 并解压到本地目录（也可直接 `git clone` 本仓库，使用其中的 `chrome-extension` 目录）。
2. 在 Chrome / Edge / 其他 Chromium 浏览器打开 `chrome://extensions/`，开启右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选中解压后的目录（目录内直接包含 `manifest.json`）。
4. 点击浏览器右上角扩展图标，填入配置后点击「保存」与「测试连接」，提示「连接正常」即可使用。

<div align="center">
  <img src="img/preview-popup.png" alt="Bili Insight 设置弹窗" width="380" />
</div>

| 配置项 | 默认值 / 说明 |
| --- | --- |
| API Key | 你的 DeepSeek Key，可在 [platform.deepseek.com](https://platform.deepseek.com) 申请 |
| 接口地址 | `https://api.deepseek.com`（支持任意 OpenAI 兼容网关或自建转发） |
| 模型 | `deepseek-flash` |
| 悬停延迟 | `600` 毫秒（范围 `0–5000`，保存后无需刷新已打开的 B 站页面，实时生效） |
| 显示词云 | 默认关闭（开启后会占掉卡片首屏） |

> [!NOTE]
> - **关于 Chrome 应用商店**：商店版本目前仍停留在早期的 `0.3.2` 旧版，请直接通过 [Releases](https://github.com/2951121599/Bili-Insight/releases/latest) 安装最新版。
> - **关于 360 等浏览器**：使用同一份压缩包，加载前将目录里的 `manifest_360.json` 改名为 `manifest.json` 即可。

## 费用与隐私

- **成本极低**：默认使用 `deepseek-flash`（1M 上下文，输入 0.15 美元 / 输出 0.60 美元每百万 token），一条 20 分钟视频字幕约 8k token，单次判断不到一分钱；悬停场景显式关闭思考模式（`thinking: disabled`），结论与大纲合并为单次调用。
- **不会白烧 Token**：默认 `600ms` 悬停防误触 + 鼠标滑走自动 abort 请求 + 本地缓存 7 天（上限 300 条，按 LRU 淘汰）。
- **隐私安全**：API Key 仅保存在浏览器本地 `chrome.storage.sync`，请求由浏览器直连模型接口，不经过任何第三方中转服务器；字幕抓取限定白名单域名（`*.hdslb.com` / `*.bilibili.com` HTTPS）。

## 进阶与开发

<details>
<summary><strong>架构与设计取舍（流程图 / 字幕策略 / 为何去掉 refine 链）</strong></summary>

```mermaid
sequenceDiagram
    participant 用户
    participant 内容脚本
    participant Service Worker
    participant DeepSeek

    用户->>内容脚本: 悬停 B 站视频卡片（达到延迟阈值）
    内容脚本->>B站: 取视频信息（WBI 签名）
    内容脚本->>用户: 先渲染互动数据，不等模型
    内容脚本->>Service Worker: 请求字幕 + 判断
    Service Worker->>B站: 抓字幕 JSON（域名白名单校验）
    Service Worker->>DeepSeek: chat/completions（整条字幕一次读完）
    DeepSeek->>Service Worker: 结构化 JSON 结论与时间戳
    Service Worker->>用户: 卡片补上「值不值得看」
```

- **字幕来源与长视频采样**：同时查询 `/x/web-interface/view` 与 `/x/player/wbi/v2`（按 `cid` 取，分 P 跟随当前 P），忽略弹幕转成的字幕，按「人工中文 CC > AI 中文 > 其它语言」择优；超长字幕按**首 70% + 尾 30%** 采样，避免长视频结尾的总结段被截断。
- **为什么去掉 refine 链**：早期版本使用 `gpt-3.5-turbo-16k`，上下文装不下长字幕只能分块精炼（见 `img/refine_chain.png`），延迟随视频时长线性增长。换到 1M 上下文的 `deepseek-flash` 后，整条字幕一次就能读完，因此连同 langchain 依赖一起移除。

</details>

<details>
<summary><strong>自建转发服务（团队共享 Key / 统一计费，可选）</strong></summary>

插件默认直连模型接口，无需后端。如果你不想把 Key 分发到每台设备，可以部署仓库自带的 `api.py`：

```bash
pip install -r requirements.txt
DEEPSEEK_API_KEY=sk-xxx RELAY_TOKEN=your-token uvicorn api:app --port 8000
```

随后将插件「接口地址」改为 `http://127.0.0.1:8000`（或你的域名），「API Key」填入 `RELAY_TOKEN` 即可。未配置 `RELAY_TOKEN` 时转发端点会返回 `503`，防止变成公开代理。

| 端点 | 用途 |
| --- | --- |
| `/chat/completions` | 转发端点，服务端持 Key，客户端仅带 `RELAY_TOKEN` |
| `/summary` | 直接返回结构化判断，方便 curl 调试 |
| `/outline` | 直接返回 markmap 用的 Markdown 大纲 |
| `/run/predict` | 兼容旧版插件的 Gradio 风格接口 |
| `/health` | 健康检查 |

</details>

<details>
<summary><strong>本地测试与 CI（不联网、零 Key 即可跑全套用例）</strong></summary>

所有自动化用例都不访问外网：模型请求打到测试进程内的 OpenAI 兼容假上游，B 站接口与 DOM 全部本地打桩。

```bash
# 后端 + manifest 一致性校验
pip install -r requirements-dev.txt
python -m pytest

# 扩展脚本测试（Node 22+，无需 npm install）
node --test tests/js/*.js
```

| 文件 | 覆盖范围 |
| --- | --- |
| `tests/test_llm.py` | 提示词拼装、脏数据收敛、时间戳解析与夹取、超长字幕首尾采样、单次调用与错误路径 |
| `tests/test_api.py` | 服务端点、relay 鉴权 `401/503`、坏请求 `400`、上游失败 `502` |
| `tests/test_manifest.py` | `host_permissions` 覆盖、声明资源存在且非空、两份 manifest 一致性、设置页字段接线 |
| `tests/js/test_bg_page.js` | 单次调用、缓存命中/过期/版本失效、429 退避与 5xx 上限、滑走取消、字幕白名单校验（CWE-918） |
| `tests/js/test_biliapi.js` | 请求编排去重与 abort、字幕择优、分 P 取 `cid`、player 接口失败兜底、忽略弹幕字幕 |
| `tests/js/test_content_dom.js` | 脚本加载顺序、各场景 `bvid` 提取与边界、卡片 `z-index` 层级、悬停延迟与实时同步、原位 seek |

CI（`.github/workflows/ci.yml`）会在 Node 22 / 24、Python 3.10 / 3.12 与 manifest 静态校验上自动运行。真机验证重点：悬停有字幕视频确认出结论且 `chrome.storage.local` 写入 `bi:c:BVxxx:*`，刷新后再次悬停不应再发新的 `chat/completions`。

</details>

## 交流与反馈

欢迎提 [Issue](https://github.com/2951121599/Bili-Insight/issues) 或 PR，也可以直接添加作者微信交流：

<div align="center">
  <img src="img/Wechat_Taylor.jpeg" alt="作者微信" width="180" />
</div>

## 参考资料

- [吕立青：BiliGPT](https://github.com/JimmyLv/BibiGPT)
- [插件：让你瞬间了解 B 站 UP 主（biliscope）](https://github.com/gaogaotiantian/biliscope)
- [Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved)

## License

<a rel="license" href="http://creativecommons.org/licenses/by-nc-sa/4.0/"><img alt="知识共享许可协议" style="border-width:0" src="https://i.creativecommons.org/l/by-nc-sa/4.0/88x31.png" /></a><br />
本作品采用 <a rel="license" href="http://creativecommons.org/licenses/by-nc-sa/4.0/">知识共享署名-非商业性使用-相同方式共享 4.0 国际许可协议</a> 进行许可。
