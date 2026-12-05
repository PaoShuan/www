# llm-index-2030

“指数 — 大语言模型 2017—2030”，一个单文件 HTML 长页面：以滚动叙事呈现大模型参数/能力指数的十年趋势，带配乐节拍同步的视觉动效。

## 是什么

纯前端静态页，无构建、无依赖。全部样式与逻辑内联在 `index.html` 里（约 49KB）。

## 怎么本地跑

直接双击 `index.html`，或：

```bash
npx serve .
```

## 怎么上线

- 访问路径：`/llm-index-2030/`
- 内容：本目录下除 `_` 开头以外的一切（`index.html` + `assets/`）
- 构建步骤：无，推仓库即生效

## 目录说明

| 路径 | 内容 |
|---|---|
| `index.html` | 页面本体，单文件自包含 |
| `assets/audio/MONTAGEM-PARA-SLAP.mp3` | 配乐，192kbps / 2.5MB，页面播放与 `_tools/video` 节拍分析共用同一份 |
| `_tools/video/` | 视频生成工具链，不部署 |

### `_tools/video/` 说明

把页面渲染成带节拍动效的视频。依赖 `playwright-core`（截图渲染）与 `ffmpeg-static`（合成）。

```bash
cd _tools/video
node beat.js      # 分析音频，产出节拍表 beats.json
node render.js    # 逐帧渲染页面并合成视频
```

`render.js` 通过相对路径读取 `../../index.html` 与 `../../assets/audio/MONTAGEM-PARA-SLAP.mp3`——移动这两个文件时必须同步改路径。`beats.json` 里存的是音频**绝对路径**，挪动工作区位置后要重新跑 `beat.js`。

## 变更记录

- 2026-12-05：工作区改为“单域名作品集”结构，本站由 `sites/llm-index-2030/` 上移为根下 `llm-index-2030/`，URL 定为 `/llm-index-2030/`。
- 2026-12-05：从工作区根目录迁入作品目录；音频移入 `assets/audio/`，视频工具移入 `_tools/video/`，并修正三处路径引用。
