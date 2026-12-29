# 启核 Nexcore 品牌官网

这是一个可以直接部署到 GitHub Pages 子路径的静态站点。双击 index.html 即可在本地预览，无需构建步骤。网站本身不依赖 CDN。

## 内容维护

- products-data.js 保存产品入口、图标、用途和截图说明。设有 screen 的产品同时出现在精选区和界面预览区，其他作品在「全部产品」中展开。repo 填写 yan-stone-computer 名下的仓库名。
- 首页的启核种子会随指针移动，点击种子重新发牌并切换产品。点选扇形手牌同步切换下方预览，再点一次翻面。支持左右按钮、方向键、鼠标拖动和手机横滑。动效默认跟随系统设置，首屏左下角可手动开关。关闭时，手牌直接展开，仍可切换和翻面。
- NexCode 沿用原工作台的官网地址。界面预览采用 2026-12-29 更新的真实截图：NexCode 桌面端 v3.0.0、启核图策 Web 端 AI 工作台、智贸法桥网页版首页。智贸法桥使用 WorkBuddy 分享地址，重新发布后如链接有变，请同步更新产品清单与 index.html 的 noscript 内容。
- experience.js 中的 projects 维护独立开源项目。页面不请求 GitHub API。
- articles 目录保存文章与离线包。修改 Markdown 后，核对 scripts/build_articles.py 的 ARTICLES，再运行 `python scripts/build_articles.py`。有新增架构图时，同步检查 script.js 的 ARTICLE_DIAGRAMS。
- script.js 管理文章搜索和阅读。直接打开本地文件时使用 articles/offline.js，HTTP 环境优先读取清单和各篇 Markdown，缺失时从离线包补齐。

## 检查

运行 `npm test` 检查文章正文缺失、正常加载、清单缺失和反向用例。测试只使用 Node 内置模块。

浏览器检查使用本机 Edge 和 playwright-core。安装该测试依赖后在本目录运行 `node scripts/check_site.cjs`。测试覆盖桌面和手机、深色主题、菜单、产品切换、图片放大、搜索、文章阅读和键盘返回。截图保存在 .taste-skill 目录。

## 素材与依赖

品牌标志沿用原官网。草地首图根据标志生成。产品图标与预览来自启核的各产品站、项目截图和智贸法桥公开入口。Public Sans 字体嵌入 assets/font.css，许可见 assets/OFL.txt。

交互动效使用 GSAP 3.14.2，遵循 [GSAP 标准许可](https://gsap.com/standard-license/)。文章解析沿用原站的 marked 和 DOMPurify。第三方库保留各自的版权声明。
