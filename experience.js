(() => {
  const byId = id => document.getElementById(id);
  const svg = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const external = 'target="_blank" rel="noopener"';
  const github = 'https://github.com/yan-stone-computer/';
  const root = document.documentElement;
  const products = window.PRODUCTS_DATA;
  const featured = products.filter(item => item.screen);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function enter(targets, options = {}) {
    if (window.gsap && !reduced.matches) {
      gsap.from(targets, { y: 12, opacity: 0, duration: .45, ease: 'power3.out',
        clearProps: 'transform,opacity', ...options });
    }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    byId('theme').setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#10191e' : '#ffffff';
  }
  applyTheme(root.dataset.theme || 'light');
  byId('theme').onclick = () => {
    applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('nexcore-theme', root.dataset.theme); } catch {}
  };

  const menu = byId('menu');
  const nav = byId('nav');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (open) nav.querySelector('a').focus({preventScroll: true});
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.querySelector('header').addEventListener('focusout', event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) toggleMenu(false);
  });
  matchMedia('(max-width: 850px)').addEventListener('change', () => toggleMenu(false));
  const links = [...nav.querySelectorAll('a')];
  function highlight() {
    const active = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < 150);
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', highlight, {passive:true});
  highlight();

  function productLink(item) {
    const label = `<img src="assets/${item.icon}" alt=""><span><b>${item.name}</b><small>${item.tag}</small></span>`;
    return item.site
      ? `<a href="${item.site}" ${external}>${label}${svg('out')}</a>`
      : `<button data-info="${item.name}">${label}${svg('plus')}</button>`;
  }
  byId('featured').innerHTML = featured.map(productLink).join('');
  const more = byId('moreList');
  more.innerHTML = products.filter(item => !item.screen).map(productLink).join('');
  const expand = byId('moreProducts');
  expand.hidden = !more.childElementCount;
  expand.onclick = () => {
    more.hidden = !more.hidden;
    expand.setAttribute('aria-expanded', String(!more.hidden));
    expand.firstElementChild.textContent = more.hidden ? '全部产品' : '收起';
    if (!more.hidden) enter(more.children, { stagger: .06 });
  };
  const reader = byId('reader');
  more.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const item = products.find(p => p.name === button.dataset.info);
    byId('byline').textContent = item.tag;
    byId('readerTitle').textContent = item.name;
    byId('bodyText').textContent = item.desc;
    reader.showModal();
    reader.scrollTop = 0;
  };
  reader.onclick = event => {
    if (event.target === reader) reader.close();
  };

  const viewer = byId('viewer');
  function enableZoom(image) {
    const button = document.createElement('button');
    button.className = 'zoom';
    button.setAttribute('aria-label', '放大预览');
    image.replaceWith(button);
    button.append(image);
    button.insertAdjacentHTML('beforeend', svg('zoom'));
    button.onclick = () => {
      const enlarged = image.cloneNode();
      enlarged.removeAttribute('id');
      enlarged.loading = 'eager';
      viewer.querySelector('img').replaceWith(enlarged);
      viewer.showModal();
      viewer.scrollTo(0, 0);
    };
  }
  viewer.onclick = event => {
    if (event.target === viewer || event.target.tagName === 'IMG') viewer.close();
  };
  enableZoom(byId('diagram'));
  const choices = byId('choices');
  const preview = byId('preview');
  const cardStatus = byId('cardStatus');
  const deck = byId('productDeck');
  let activeCard = -1;
  choices.innerHTML = featured.map(item => `
    <button class="deck-card" type="button" aria-label="${item.name}" aria-controls="preview">
      <span class="deck-faces" aria-hidden="true">
        <span class="deck-face deck-front">
          <img src="assets/${item.icon}" alt="" draggable="false">
          <span class="deck-name">${item.name}</span>
          <span class="deck-tag">${item.tag}</span>
        </span>
        <span class="deck-face deck-back">
          <span class="deck-tag">${item.name}</span>
          <strong>${item.title}</strong>
          <span class="deck-turn">↶</span>
        </span>
      </span>
    </button>`).join('');
  const cards = [...choices.children];
  function selectProduct(index) {
    const item = featured[index];
    if (!item || index === activeCard) return;
    activeCard = index;
    cards.forEach((button, i) => {
      button.classList.remove('is-flipped');
      button.setAttribute('aria-pressed', String(i === index));
    });
    cardStatus.textContent = '';
    preview.innerHTML = `
      <div class="description">
        <h2>${item.title}</h2>
        <p>${item.desc}</p>
        <div class="actions">
          <a class="ts-button" href="${item.site}" ${external}>${item.repo ? '访问官网' : '打开应用'}${svg('out')}</a>
          ${item.repo ? `<a href="${github + item.repo}" ${external}>查看源码</a>` : ''}
        </div>
      </div>
      <figure><img src="assets/${item.screen}" alt="${item.alt}" loading="lazy"><figcaption>${item.note}</figcaption></figure>`;
    if (item.screen === 'trade-screen.webp') preview.querySelector('img').classList.add('portrait');
    enableZoom(preview.querySelector("img"));
    enter(preview.children, {stagger: .06});
  }
  cards.forEach((button, i) => {
    button.onclick = () => {
      if (i !== activeCard) {
        selectProduct(i);
      } else {
        const flipped = button.classList.toggle('is-flipped');
        cardStatus.textContent = flipped ? featured[i].title : `${featured[i].name}，${featured[i].tag}`;
      }
    };
  });
  function cycleCards(direction, focus = false, from = activeCard) {
    const index = (from + direction + cards.length) % cards.length;
    selectProduct(index);
    if (focus) cards[index].focus({ preventScroll: true });
  }
  byId('prevCard').onclick = () => cycleCards(-1);
  byId('nextCard').onclick = () => cycleCards(1);
  choices.addEventListener('keydown', event => {
    const from = cards.indexOf(event.target);
    if (from < 0 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    cycleCards(event.key === 'ArrowLeft' ? -1 : 1, true, from);
  });
  let gestureStart;
  choices.addEventListener('touchstart', event => {
    gestureStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  choices.addEventListener('touchend', event => {
    if (!gestureStart) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - gestureStart.clientX;
    const dy = end.clientY - gestureStart.clientY;
    gestureStart = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    event.preventDefault();
    cycleCards(dx < 0 ? 1 : -1);
  }, { passive: false });
  choices.addEventListener('touchcancel', () => { gestureStart = null; });
  if (cards.length) {
    deck.hidden = false;
    selectProduct(0);
  }

  const projects = [
    ['nexcore-patchtape', 'PatchTape', '记录智能体的工具调用，把工作区还原到指定步骤。'],
    ['nexcore-skilltide', 'SkillTide', '自动更新智能体技能，保留你修改过的文件。'],
    ['aletheia-research-skill', 'Aletheia Research', '用 Codex 梳理文献、设计实验并交叉检查研究证据。'],
    ['research-figure-studio', 'Research Figure Studio', '根据论文或申报书绘制技术路线图，嵌入 Word 文档。'],
    ['c-drive-cleanup', 'C 盘清理助手', '先预览 Windows 系统盘的清理范围，再决定要删除什么。']
  ];
  byId('repos').innerHTML = projects.map(([repo, name, summary]) =>
    `<a href="${github + repo}" ${external}><span><b>${name}</b><small>${summary}</small></span>${svg('out')}</a>`
  ).join('');

  const steps = byId('steps');
  steps.onclick = event => {
    const selected = event.target.closest('button');
    if (!selected || selected.getAttribute('aria-pressed') === 'true') return;
    for (const step of steps.children) step.setAttribute('aria-pressed', String(step === selected));
    const diagram = byId('diagram');
    diagram.src = 'assets/architecture/' + selected.dataset.diagram + '.svg';
    diagram.alt = selected.firstChild.textContent + '流程图';
    enter(diagram, { overwrite: true, duration: .3 });
  };
  const copy = byId('copy');
  copy.onclick = async () => {
    const status = copy.lastElementChild;
    try {
      await navigator.clipboard.writeText('370626514');
      status.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(copy.querySelector('b'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '请手动复制';
    }
    setTimeout(() => status.textContent = '复制群号', 2600);
  };

  if (!window.gsap) return;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({defaults: {ease: 'power3.out', clearProps: 'transform,opacity'}})
      .from('.landscape img', {scale: 1.045, duration: 1.35})
      .from('.hero .wrap > *', {y: 18, opacity: 0, stagger: .08, duration: .7}, 0)
      .from('#featured > *', {y: 12, opacity: 0, stagger: .05, duration: .48}, .22);
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        enter(target, {y: 20, duration: .65});
        observer.unobserve(target);
      });
    });
    document.querySelectorAll('.showcase, .split > div, .explain, #articles .heading').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  });
})();
