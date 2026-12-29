(() => {
  const byId = id => document.getElementById(id);
  const svg = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const external = 'target="_blank" rel="noopener"';
  const github = 'https://github.com/yan-stone-computer/';
  const root = document.documentElement;
  const products = window.PRODUCTS_DATA;
  const featured = products.filter(item => item.screen);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.dataset.motion = reduced.matches ? 'off' : 'on';
  function enter(targets, options = {}) {
    if (window.gsap && root.dataset.motion === 'on') {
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
  const previewSwitch = byId('previewSwitch');
  const seed = byId('seed');
  const stage = byId('stage');
  const suits = ['♠','♥','♣','♦'];
  let activeCard = -1;
  previewSwitch.innerHTML = featured.map(item => `<button aria-controls="preview">${item.name}</button>`).join('');
  choices.innerHTML = featured.map((item, index) => `
    <button class="deck-card" type="button" aria-label="${item.name}" aria-controls="preview">
      <span class="deck-faces" aria-hidden="true">
        <span class="deck-face deck-front">
          <span class="suit">${suits[index % suits.length]}</span>
          <img src="assets/${item.icon}" alt="" draggable="false">
          <span class="deck-name">${item.name}</span>
          <span class="suit">${suits[index % suits.length]}</span>
        </span>
        <span class="deck-face deck-back">
          <span class="deck-tag">${item.name}</span>
          <strong>${item.title}</strong>
          <span class="deck-turn">↶</span>
        </span>
      </span>
    </button>`).join('');
  const cards = [...choices.children];
  const switches = [...previewSwitch.children];
  function selectProduct(index) {
    const item = featured[index];
    if (!item || index === activeCard) return;
    activeCard = index;
    cards.forEach((button, i) => {
      button.classList.remove('is-flipped');
      button.setAttribute('aria-pressed', String(i === index));
      switches[i].setAttribute('aria-pressed', String(i === index));
    });
    byId('seeCard').textContent = `了解 ${item.name}`;
    cardStatus.textContent = item.name;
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
    if (item.screen === 'graph-screen.webp' || item.screen === 'trade-screen.webp') preview.querySelector('img').classList.add('wide');
    enableZoom(preview.querySelector("img"));
    enter(preview.children, {stagger: .06});
  }
  cards.forEach((button, i) => {
    switches[i].onclick = () => selectProduct(i);
    const slot = (i + 1) % cards.length - (cards.length - 1) / 2;
    button.style.setProperty('--slot', slot);
    button.style.setProperty('--drop', Math.pow(slot, 2));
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
  let drag;
  let suppressClick = false;
  choices.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const target = event.target.closest('.deck-card') || choices;
    target.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  choices.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!suppressClick) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      choices.classList.add('dragging');
      suppressClick = true;
    }
    if (root.dataset.motion === 'on') {
      const shift = Math.tanh(dx / 160);
      choices.style.transform = `translateX(${shift * 9}%) rotate(${shift * 9}deg)`;
    }
  });
  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    drag = null;
    choices.classList.remove('dragging');
    choices.style.removeProperty('transform');
    if (event.type === 'pointerup' && suppressClick && Math.abs(dx) >= 36) {
      cycleCards(dx < 0 ? 1 : -1);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    choices.addEventListener(type, finishDrag);
  }
  choices.addEventListener('click', event => {
    if (suppressClick && event.detail) event.stopPropagation();
    suppressClick = false;
  }, true);

  seed.onclick = () => cycleCards(1);
  if (cards.length) {
    byId('hand').hidden = false;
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
  const motion = byId('motion');
  let animations;
  function setMotion(enabled, initial = false) {
    root.dataset.motion = enabled ? 'on' : 'off';
    motion.title = enabled ? '关闭页面动效' : '开启页面动效';
    motion.setAttribute('aria-label', motion.title);
    animations?.revert();
    animations = enabled ? gsap.context(() => animate(initial)) : null;
  }
  function animate(initial) {
    if (initial) gsap.timeline({defaults: {ease: 'power3.out', clearProps: 'transform,opacity'}})
      .from('.landscape img', {scale: 1.045, duration: 1.35})
      .from('.intro > *', {y: 18, opacity: 0, stagger: .08, duration: .7}, 0)
      .from('#featured > *', {y: 12, opacity: 0, stagger: .05, duration: .48}, .22);
    const leaves = seed.querySelector('.leaves');
    const drops = [...stage.querySelectorAll('.dew')];
    const idle = gsap.timeline({repeat: -1, yoyo: true, defaults:{ease:'sine.inOut'}});
    idle.to('.seed-float', {yPercent:-5, rotation:3, duration:2.25}, 0)
        .to(leaves, {rotation:-5, svgOrigin:'1342 283', duration:2.25}, 0)
        .to(drops, {yPercent:i => i % 2 ? 56 : -55, duration:2.25}, 0);
    const visibility = new IntersectionObserver(([entry]) => idle.paused(!entry.isIntersecting));
    visibility.observe(stage);
    const deal = gsap.timeline({paused:true})
      .to(cards, {'--spread':0, duration:.23, stagger:.025, ease:'power2.in'})
      .to('.seed-art', {scale:.89, rotation:-8, duration:.2}, 0)
      .to('.seed-art', {scale:1, rotation:0, duration:.72, ease:'elastic.out(1.1,0.42)'}, .2)
      .to(drops, {scale:1.36, duration:.29, yoyo:true, repeat:1}, .17)
      .to(cards, {'--spread':1, duration:.72, stagger:.065, ease:'back.out(1.35)'}, .32);
    deal.pause(.32);
    const start = gsap.delayedCall(.18, () => deal.play());
    seed.onclick = () => {
      start.kill();
      cycleCards(1);
      deal.restart();
    };
    function track(event) {
      const bounds = seed.getBoundingClientRect();
      const x = gsap.utils.clamp(-1,1,(event.clientX - bounds.left) / bounds.width * 2 - 1);
      const y = gsap.utils.clamp(-1,1,(event.clientY - bounds.top) / bounds.height * 2 - 1);
      gsap.to(seed, {xPercent:x*6, yPercent:y*3, rotation:x*7, scale:seed.contains(event.target) ? 1.06 : 1, duration:.45, overwrite:'auto'});
      gsap.to('#sheen', {x:100+x*133, y:60+y*124, duration:.3, overwrite:'auto'});
      gsap.to(drops, {x:i => -x*(9+i*5), y:i => -y*(6+i*4), duration:.65, overwrite:'auto'});
    }
    function rest() {
      gsap.to(seed, {xPercent:0, yPercent:0, rotation:0, scale:1, duration:.8, ease:'elastic.out(1,.55)', overwrite:'auto'});
      gsap.to([byId('sheen'), ...drops], {x:0, y:0, duration:.7, overwrite:'auto'});
    }
    stage.addEventListener('pointermove', track);
    stage.addEventListener('pointerleave', rest);
    stage.addEventListener('pointercancel', rest);
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        enter(target, {y: 20, duration: .65});
        observer.unobserve(target);
      });
    });
    document.querySelectorAll('.showcase, .split > div, .explain, #articles .heading').forEach(el => observer.observe(el));
    return () => {
      observer.disconnect();
      visibility.disconnect();
      stage.removeEventListener('pointermove', track);
      stage.removeEventListener('pointerleave', rest);
      stage.removeEventListener('pointercancel', rest);
      seed.onclick = () => cycleCards(1);
      gsap.killTweensOf([seed, byId('sheen'), ...drops]);
      gsap.set([seed, byId('sheen'), ...drops], {clearProps:'transform'});
    };
  }
  motion.hidden = false;
  motion.onclick = () => setMotion(root.dataset.motion === 'off');
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  setMotion(!reduced.matches, true);
})();
