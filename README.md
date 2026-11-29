<div align="center">
  <h1>GleanBlog</h1>
  <p><strong>好好学习，天天向上</strong></p>
  <p>基于 Astro 7 与 Svelte 5 的个人博客站点，静态生成，双布局主题。</p>
  <p>
    <a href="https://github.com/LdyTima/GleanBlog">GitHub 仓库</a> ·
    <a href="https://github.com/LdyTima/GleanBlog/issues">反馈问题</a> ·
    <a href="docs/项目地图与个性化改造指南.md">项目文档</a>
  </p>
  <p>
    <a href="https://astro.build/"><img src="https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white" alt="Astro 7"></a>
    <img src="https://img.shields.io/badge/GleanBlog-V1.0.0-4A67D6" alt="GleanBlog V1.0.0">
    <a href="https://svelte.dev/"><img src="https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white" alt="Svelte 5"></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Node.js-%3E%3D22.12-339933?logo=node.js&logoColor=white" alt="Node.js 22.12+">
    <img src="https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white" alt="pnpm 9">
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-97CA00" alt="MIT License"></a>
  </p>
  <p><strong>简体中文</strong> · <a href="docs/README.en.md">English</a></p>
</div>

## 这是什么

个人博客「朝码夕拾」的源码。文章用 Markdown / MDX 管理，构建产物是纯静态的 `dist/`，可以部署到任意静态托管。

- **双布局主题**：`aemeath`（壁纸 + 卡片 + 侧栏）与 `pure`（单栏专注阅读），页面内容与路由共用一套，只在「外观设置」里切换
- **全静态**：Pagefind 全文搜索、RSS、sitemap 都在构建期生成，不需要后端
- **配置驱动**：站点身份、开关、壁纸、配色、侧栏组件都在 `src/config/` 里改，基本不用碰组件代码

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Astro 7（静态生成）+ Svelte 5（交互岛） |
| 样式 | Tailwind CSS 4 + Stylus 变量；主题色由 `--hue` 派生 |
| 内容 | Markdown / MDX，三个集合：`posts` / `projects` / `spec` |
| 页面切换 | Swup.js（SPA 式过渡） |
| 搜索 | Pagefind（构建期建索引） |
| 代码块 | Expressive Code + 17 个自定义 remark/rehype 插件 |

## 快速开始

环境要求：**Node.js ≥ 22.12**、**pnpm 9**（`preinstall` 会强制 pnpm）。

```sh
pnpm install
pnpm dev          # http://localhost:4321
```

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` / `pnpm start` | 本地开发服务器 |
| `pnpm build` | 完整构建：图标 → 占位色 → Astro 构建 → 字体子集 → Pagefind 索引 |
| `pnpm preview` | 预览生产构建 |
| `pnpm check` | Astro 诊断（类型 + 模板） |
| `pnpm type-check` | TypeScript 检查 |
| `pnpm check:content` | 内容体检：图片引用、孤立图片目录、空目录、重复标题 |
| `pnpm check:content:fix` | 内容体检并自动修复可修复的图片引用 |
| `pnpm lint` / `pnpm format` | Biome 检查修复 / 格式化 |
| `pnpm new-post <文件名>` | 新建文章 |
| `pnpm post-studio` | 本地图形化写作工具（`:4323`） |
| `pnpm icons` / `pnpm lqips` | 重新生成图标内联表 / 图片占位色 |

## 目录结构

```text
.
├── src/
│   ├── config/      站点与主题配置（改造主战场，30 个文件）
│   ├── content/     文章、项目、独立页面
│   ├── pages/       路由（文件路径即 URL）
│   ├── layouts/     页面骨架（Layout / MainGridLayout）
│   ├── components/  Astro 与 Svelte 组件（13 个域，138 个文件）
│   ├── styles/      Tailwind 入口与 Stylus 变量
│   ├── plugins/     remark / rehype 插件
│   └── utils/       内容排序、目录、加密、图片等工具
├── public/          静态资源（壁纸、favicon、音乐、lottie、看板娘模型）
├── scripts/         构建与内容辅助脚本
├── docs/            项目文档、英文 README、第三方许可
├── .github/         CI 工作流、Issue 与 PR 模板、CONTRIBUTING
├── .wallpaper-sources/  壁纸原始大图（本地留存，已 gitignore）
└── 构建配置：astro.config.mjs / tsconfig.json / biome.json / pagefind.yml 等
```

## 写作与内容

```sh
pnpm new-post my-first-post.md   # 生成 src/content/posts/my-first-post.md
```

URL 规则是 `/posts/<相对路径去扩展名>/`，**中文文件名会产出转义 URL，建议用 ASCII 命名**。

常用 frontmatter：

| 字段 | 说明 |
| --- | --- |
| `title` / `published` | 必填，标题与发布时间 |
| `description` | 卡片摘要、SEO、RSS |
| `tags` / `category` | 标签与分类 |
| `draft` | `true` 时仅生产构建排除（`pnpm dev` 里仍可见） |
| `pinned` / `pinnedOrder` | 置顶及排序 |
| `image` | 封面；填 `api` 走随机图 |
| `password` | 非空即加密正文（AES-256-GCM），并强制关闭评论 |
| `comment` | 是否显示评论，默认 `true` |

- 项目卡片：`src/content/projects/*.md`，正文即项目说明
- 关于 / 友链 / 留言板正文：`src/content/spec/` 下对应文件

## 配置入口

| 配置 | 作用 |
| --- | --- |
| `src/config/siteConfig.ts` | 站名、域名、描述、主题色相、页面开关、分页、图片优化 |
| `src/config/profileConfig.ts` | 头像、昵称、简介、社交链接 |
| `src/config/navBarConfig.ts` | 顶部导航菜单 |
| `src/config/sidebarConfig.ts` | 左右侧栏与移动端组件 |
| `src/config/backgroundWallpaper.ts` | 壁纸模式与图库 |
| `src/config/homeCardConfig.ts` | 首页壁纸卡片：快捷链接 / RSS / 欢迎便签 / 装饰贴纸 |
| `src/config/commentConfig.ts` / `analyticsConfig.ts` | 评论系统与访问统计 |

> 改完配置**要重启 `pnpm dev`**，配置文件不会热更新。

完整的层次说明、每处改动的原因与踩坑记录见 [项目地图与个性化改造指南](docs/项目地图与个性化改造指南.md)。

## 分支策略

| 分支 | 用途 |
| --- | --- |
| `v1.0.0` | **当前迭代分支**，日常改动都提交并推送到这里 |
| `main` | 稳定快照，暂时不动，需要时再合并 |

## 部署

```sh
pnpm build        # 产物在 dist/
```

- 部署前务必把 `src/config/siteConfig.ts` 的 `site_url` 改成正式域名 —— sitemap、RSS、canonical 都依赖它
- 纯静态托管（Vercel / Netlify / Cloudflare Pages / OSS）直接上传 `dist/` 即可
- 需要 Cloudflare Workers 适配器时，构建前设置 `CF_WORKERS=1`

## 文档

| 文档 | 内容 |
| --- | --- |
| [项目地图与个性化改造指南](docs/项目地图与个性化改造指南.md) | 各层职责、改造路线、全部改动台账、踩坑清单 |
| [图片替换清单](docs/图片替换清单.md) | 所有可替换图片的位置与尺寸 |
| [双主题说明](docs/site-themes.md) | 两套布局的差异与切换机制 |
| [版本说明](docs/versioning.md) / [字体性能](docs/font-performance.md) | 版本号规则、字体加载优化 |
| [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) | 提交规范 |

## 版权与致谢

GleanBlog 是基于 [Aemeath](https://github.com/Jarvis0227/Aemeath) 的再次开发：双主题架构、页面组件与内容组织方式来自上游，本项目在其之上做站点化改造。Aemeath 又在 [CuteLeaf / Firefly](https://github.com/CuteLeaf/Firefly) 与 [saicaca / Fuwari](https://github.com/saicaca/fuwari) 的基础上继续开发，感谢原作者与贡献者。Pure 布局参考并适配 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)，保留其 [Apache-2.0 许可声明](docs/licenses/astro-theme-pure-LICENSE.txt)。

项目代码许可见 [MIT License](LICENSE)，第三方声明见 [`docs/licenses/`](docs/licenses/)。角色、壁纸、音乐和其他第三方素材的权利属于对应权利人，使用与再分发时请分别核对其适用许可。
