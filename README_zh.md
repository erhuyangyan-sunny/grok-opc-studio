[English](./README.md) | 简体中文

# grok-opc-studio

> **零依赖 CLI 与网页工作台：把一人公司「去 AI 味 + 毒舌主编审题」工作流变成可运行的 xAI Grok API 工具。**
>
> **在线演示：** https://erhuyangyan-sunny.github.io/grok-opc-studio/ *(免安装，默认离线演示模式，也可填入自己的 `XAI_API_KEY` 直连 Grok)*

这是 [`opc-no-burnout-kit`](https://github.com/erhuyangyan-sunny/opc-no-burnout-kit) 的可执行代码配套仓库。纯 Node.js ESM（`>= 18.0.0`），无需安装任何 npm 第三方包；无 API Key 时可用 `--demo` 离线体验，填入 `XAI_API_KEY` 即可直连 Grok。

---

## 核心功能

- **中英双语去 AI 味检测器（100% 本地离线）**：自动识别 `赋能 / 抓手 / 闭环 / 底层逻辑 / 总而言之`、`delve / game-changer / seamlessly / in conclusion` 等常见套话、模板开头结尾、叠用 `不仅……更是……` / `not only... but also` 与过多感叹号，输出 `0–100` 活人感评分、等级与修改建议。
- **Grok 毒舌主编审题（`Skill 05`）**：四维度 1–5 分评分表、总评（`Ship Now / Reposition / Kill`）、2 个致命硬伤、3 个更尖锐切口、以及 3 个防瞎编反问。
- **Grok 去 AI 味改写（`Skill 01`）**：自动把检测出的问题喂给 R-C-B-F 改写指令，遇到缺失事实标注 `[NEED FACT: ...]`，绝不编造数据。
- **X 公开构建小线程生成（`x-angle`）**：生成 3 条每条严格 `<= 280` 字符的短推文（免费 X 账号无需开会员），附 2 条可直接丢给 Grok 做 X 实时搜索的提示词。
- **CLI + 静态网页双形态**：既可 `npm start` 启动本地工作台，也可把 `web/` 直接部署到 GitHub Pages / Cloudflare Pages。

---

## 快速开始

```bash
git clone https://github.com/erhuyangyan-sunny/grok-opc-studio.git
cd grok-opc-studio

# 1. 本地离线检测中文 AI 味套话
node bin/grok-opc.mjs lint "随着AI技术的飞速发展，赋能闭环底层逻辑总而言之至关重要"

# 2. 离线演示模式运行主编审题
node bin/grok-opc.mjs critique "为什么一人公司用 AI 反而更累" --lang zh --demo

# 3. 启动网页工作台
npm start
# 打开 http://127.0.0.1:4173
```

### 连接真实 Grok API

```bash
export XAI_API_KEY="xai-你的密钥"
node bin/grok-opc.mjs critique "为什么一人公司用 AI 反而更累" --lang zh --platform wechat
node bin/grok-opc.mjs rewrite draft.md --voice my-voice.md --lang zh
```

---

## 运行测试

```bash
npm test
```

## License

[MIT License](./LICENSE)
