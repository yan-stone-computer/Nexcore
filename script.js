(() => {
    const $ = id => document.getElementById(id);
    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* ═══════════════════════════════════════════════════════════
       3. 技术文章
       ═══════════════════════════════════════════════════════════ */
    const AUTHOR_FALLBACK = '启核 Nexcore';
    const ARTICLE_DIAGRAMS = {
        'llm-app-dev-guide': { src: 'assets/architecture/ai-app-architecture.svg', label: '分流、检索、上下文组装与模型生成的应用架构' },
        'skill-authoring-guide': { src: 'assets/architecture/skill-package-architecture.svg', label: 'SKILL.md、references 与 scripts 的渐进式加载结构' },
        'slow-hash-guide': { src: 'assets/architecture/password-hashing.svg', label: '随机盐、慢哈希派生与恒时校验流程' },
        'deepseek-builtin-vision': { src: 'assets/architecture/vision.svg', label: '视觉证据链：解析、融合与可读输出' },
        'completion-evidence': { src: 'assets/architecture/completion-evidence.svg', label: '工具回执、文件差异、渲染结果与交付门禁' },
        'context-budget-for-long-tasks': { src: 'assets/architecture/context.svg', label: '固定规则、项目注入、历史与输入四区预算' },
        'free-model-auto-routing': { src: 'assets/architecture/model-routing.svg', label: '任务识别、硬过滤、候选评分与安全回退' },
        'screenshot-layout-debug': { src: 'assets/architecture/screenshot-debug.svg', label: '截图复现、DOM 测量、共同根因与渲染验收' },
        'workspace-and-memory': { src: 'assets/architecture/memory.svg', label: '工作区、项目记忆与跨轮次召回' },
        'agent-execution-loop': { src: 'assets/architecture/agent-loop.svg', label: 'Agent 规划、执行、观察与交付闭环' },
        'local-storage-architecture': { src: 'assets/architecture/storage.svg', label: '应用数据库、工作区与本地文件边界' },
        'tool-permission-boundary': { src: 'assets/architecture/security.svg', label: '工具权限、审批与执行回执' }
    };
    let staticArticles = [];
    let staticArticlePromise = null;
    let searchKeyword = '';

    const articleList = $('articleList');
    const articleCount = $('articleCount');

    function loadStaticArticles() {
        if (staticArticlePromise) return staticArticlePromise;
        staticArticlePromise = (async () => {
            if (window.location?.protocol === "file:") {
                staticArticles = fromBundle();
                renderArticles();
                return staticArticles;
            }
            let loaded = [];
            try {
                const res = await fetch('articles/index.json', { cache: 'no-store' });
                if (!res.ok) throw new Error('manifest missing');
                const manifest = await res.json();
                if (!Array.isArray(manifest)) throw new Error('bad manifest');

                loaded = (await Promise.all(manifest.map(async (item) => {
                    const file = String(item.file || '').replace(/^\/+/, '');
                    if (!file) return null;

                    let content = '';
                    try {
                        const mdRes = await fetch('articles/' + file, { cache: 'no-store' });
                        if (mdRes.ok) content = await mdRes.text();
                    } catch (e) { /* 单篇正文取不到不中断，下面用内联正文顶上 */ }
                    if (!content) content = bundleText(file);
                    if (!content) return null;

                    return {
                        id: 'static-' + (item.id || file),
                        title: item.title || file.replace(/\.md$/i, ''),
                        author: item.author || AUTHOR_FALLBACK,
                        category: item.category || '其他',
                        date: item.date || new Date().toISOString(),
                        content,
                        static: true
                    };
                }))).filter(Boolean);
            } catch (e) {
                loaded = [];   // 连清单都取不到 → 整体退回内联兜底包
            }

            // 关键：只要没有一篇真正加载成功，就整体改用内联兜底包。
            // 否则「清单成功、正文全失败」会让列表静默变空。
            staticArticles = loaded.length ? loaded : fromBundle();

            renderArticles();

            return staticArticles;
        })();
        return staticArticlePromise;
    }

    // 从内联兜底包取单篇正文（file:// 下 fetch 被 CORS 拒绝，或静态服务器不返回 .md）
    function bundleText(file) {
        const bundle = window.ARTICLES_BUNDLE;
        if (!bundle || !bundle.contents) return '';
        const c = bundle.contents;
        const key = String(file || '').replace(/^\/+/, '');
        return c[key] || c[key.replace(/^.*\//, '')] || '';
    }

    // 离线兜底：读取 scripts/build_articles.py 生成的内联清单与正文
    function fromBundle() {
        const bundle = window.ARTICLES_BUNDLE;
        if (!bundle || !Array.isArray(bundle.manifest)) return [];
        return bundle.manifest
            .filter(item => item && item.file)
            .map(item => ({
                id: 'static-' + (item.id || item.file),
                title: item.title || String(item.file).replace(/\.md$/i, ''),
                author: item.author || AUTHOR_FALLBACK,
                category: item.category || '其他',
                date: item.date || new Date().toISOString(),
                content: bundleText(item.file),
                static: true
            }))
            .filter(a => a.content);
    }

    function formatDate(iso) {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const p = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }

    function renderMarkdown(text) {
        const raw = String(text || '');
        if (window.marked && window.DOMPurify) {
            try {
                return window.DOMPurify.sanitize(
                    window.marked.parse(raw, { breaks: true, gfm: true }),
                    { ADD_ATTR: ['target', 'rel'] }
                );
            } catch (e) { /* 走兜底 */ }
        }
        return esc(raw).replace(/\n/g, '<br>');
    }

    // 渲染后的正文再加工：去掉与弹窗标题重复的首个 H1、表格加滚动容器、外链新窗口打开
    function polishBody(container) {
        if (!container) return;
        const first = container.firstElementChild;
        if (first && first.tagName === 'H1') first.remove();
        container.querySelectorAll('table').forEach(t => {
            const box = document.createElement('div');
            box.className = 'tw';
            t.parentNode.insertBefore(box, t);
            box.appendChild(t);
        });
        container.querySelectorAll('a[href^="http"]').forEach(a => {
            a.target = '_blank';
            a.rel = 'noopener';
        });
    }

    function getFiltered() {
        const kw = searchKeyword.trim().toLowerCase();
        const list = staticArticles;
        if (!kw) return list;
        return list.filter(a =>
            (a.title || '').toLowerCase().includes(kw) ||
            (a.author || '').toLowerCase().includes(kw) ||
            (a.category || '').toLowerCase().includes(kw) ||
            (a.content || '').toLowerCase().includes(kw)
        );
    }

    const more = $('moreArticles');
    const reader = $('reader');
    let expanded = false;

    function renderArticles() {
        const results = getFiltered();
        articleCount.textContent = results.length + ' 篇';
        more.hidden = results.length <= 4;
        more.setAttribute('aria-expanded', String(expanded));
        more.textContent = expanded ? '收起文章' : '展开全部文章';
        articleList.classList.toggle('collapsed', !expanded);
        articleList.innerHTML = results.map(article => `
            <button class="article" data-id="${esc(article.id)}">
                <span>${esc(article.category)}</span>
                <b>${esc(article.title)}</b>
                <time>${formatDate(article.date)}</time>
                <svg aria-hidden="true"><use href="#plus"/></svg>
            </button>`).join('') || '<p class="art-empty">没有找到文章，请换个关键词。</p>';
    }

    function readArticle(id) {
        const article = staticArticles.find(item => item.id === id);
        if (!article) return;
        $('readerTitle').textContent = article.title;
        $('byline').textContent = [article.author, article.category, formatDate(article.date)].join(' · ');
        const body = $('bodyText');
        body.innerHTML = renderMarkdown(article.content);
        polishBody(body);
        const diagram = ARTICLE_DIAGRAMS[id.replace(/^static-/, '')];
        if (diagram && !article.content.includes('assets/architecture/')) {
            const image = document.createElement('img');
            image.src = diagram.src;
            image.alt = diagram.label;
            body.prepend(image);
        }
        reader.showModal();
        reader.scrollTop = 0;
    }

    articleList.addEventListener('click', event => {
        const trigger = event.target.closest('[data-id]');
        if (trigger) readArticle(trigger.dataset.id);
    });
    $('articleSearch').addEventListener('input', event => {
        searchKeyword = event.target.value;
        expanded = Boolean(searchKeyword.trim());
        renderArticles();
    });
    more.addEventListener('click', () => {
        expanded = !expanded;
        renderArticles();
        if (!expanded) {
            $('articles').scrollIntoView();
        } else {
            articleList.children[4].focus();
        }
    });
    $('readStep').addEventListener('click', async () => {
        const step = document.querySelector('#steps [aria-pressed="true"]');
        await loadStaticArticles();
        readArticle('static-' + step.dataset.article);
    });
    loadStaticArticles();
})();
