# ZhaWu — 作品集

个人小作品集站点。一个域名，一个首页，作品以子目录形式挂在下面。

**动手前先读 [`AGENTS.md`](./AGENTS.md)**（尤其是其他会话的 agent，那是施工守则）。

## 作品

| 路径 | 作品 | 形态 | 状态 |
|---|---|---|---|
| [`rainy-night-shop/`](./rainy-night-shop/) | 雨夜小卖部 | Three.js 雨夜街景 | 原版展示 |
| [`lake-garden/`](./lake-garden/) | 湖中花园 | Three.js 湖心花园 | 原版展示 |
| [`black-hole-game/`](./black-hole-game/) | 黑洞吞噬 | Canvas 限时小游戏 | 原版展示 |
| [`wireframe-cube/`](./wireframe-cube/) | 线框立方体 | Canvas 透视投影与惯性 | 原版展示 |
| [`particle-emblem/`](./particle-emblem/) | 粒子图形 — 上传图标变粒子 | 单文件 HTML，上传图标转粒子 + 复杂度检测 + 导出离线文件，六参数可调可还原 | 已上线 |
| [`chen/`](./chen/) | 辰 · 司辰 — 一个住在电脑里的她 | 单文件 HTML，11 场自动巡演（2:36）+ 手动翻看页 | 已上线 |
| [`llm-index-2030/`](./llm-index-2030/) | 指数 — 大语言模型 2017—2030 | 单文件 HTML 长页面 + 节拍同步视频工具链 | 已上线 |

## 访问路径

- `https://paoshuan.dpdns.org/` → 首页，作品卡片
- `https://paoshuan.dpdns.org/particle-emblem/` → 该作品
- `https://paoshuan.dpdns.org/chen/` → 该作品
- `https://paoshuan.dpdns.org/llm-index-2030/` → 该作品

## 目录

| 路径 | 用途 | 进 git | 上线 |
|---|---|---|---|
| `index.html` | 首页 | ✅ | ✅ |
| `<slug>/` | 各个作品 | ✅ | ✅ |
| `shared/` | 跨作品复用的字体 / CSS / JS / 图片 | ✅ | ✅ |
| `_素材/` | 原始素材库：未整理的图 / 音 / 视频 / 字体 | ❌ | ❌ |
| `_临时/` | 沙盒：外部克隆、试玩、一次性产物 | ❌ | ❌ |
| `_模板/` | 新作品骨架，复制即用 | ❌ | ❌ |
| `文档/` | 调研与笔记 | ❌ | ❌ |
| `_归档/` | 废弃存档 | ❌ | ❌ |

## 约定速记

- 根目录只放：首页、作品目录、`shared/`、辅助目录、管理文件
- **进网址的用英文，不进网址的可以用中文**（判断标准就这一条）
- `_` 开头 = **不上线**；进不进 git 要单独看（`_tools/` 进 git，`_临时/` `_素材/` 不进）
- 部署只有一条路：`git push` → Cloudflare 自动构建。**不要手动跑 `wrangler deploy`**
- 不用空格、全角空格、`final`、`v2`、`新建文件夹`
- 外部克隆一律放 `_临时/`，别放根目录；历史 `.git` 存档放 `_归档/`
- 版本交给 git，别用文件名堆
