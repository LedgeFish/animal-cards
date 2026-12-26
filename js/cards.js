/* ============================================================
   猜猜我是谁 · 卡片与两个页面（首页 / 类别页）
   卡片统一 .card > .card__inner > 两个 .card__face
   差异只靠 .card--category / .card--animal 修饰符
   ============================================================ */
(function (App) {
  'use strict';
  if (!window.ANIMAL_DB) return;

  const { $, reduced, canHover, sfx, stopSpeak, openLightbox, speak, CATS, GROUPS } = App;

  /* ---------------- 卡片工厂 ---------------- */
  /** 卡片背面：类别卡=问号+进度条；动物卡=写真+名字+朗读+放大+简介；惊喜卡=写真 */
  function backMarkup(kind, item) {
    if (kind === 'category') {
      return `<span class="card__qmark" aria-hidden="true">?</span>
              <span class="card__label">正在打开…</span>
              <div class="card__bar"><i></i></div>`;
    }
    const zoomBtn = item.photo
      ? `<button class="card__icon card__icon--zoom" type="button" aria-label="放大查看${item.name}的照片">
           <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
             <circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>
           </svg>
         </button>`
      : '';
    return `<div class="card__photo">
              ${item.photo
                ? `<img class="card__img" src="${item.photo}" alt="${item.name}的真实照片"
                        loading="lazy" decoding="async">`
                : `<span class="card__big" aria-hidden="true">${item.emoji}</span>
                   <span class="card__tag">真实写真 · 敬请期待</span>`}
            </div>
            <span class="card__caption">${item.name}</span>
            <button class="card__icon card__icon--play" type="button"
                    aria-label="朗读${item.name}的介绍">🔊</button>
            ${zoomBtn}
            <p class="card__info">${item.summary}</p>`;
  }

  /** 卡片正面：类别卡=emoji；动物卡=白色图标/剪影 + 名字 */
  function frontMarkup(kind, item) {
    if (kind === 'category') {
      return `<span class="card__emoji" aria-hidden="true">${item.emoji}</span>
              <span class="card__name">${item.name}</span>
              <span class="card__hint">点我翻过来</span>`;
    }
    // 正面统一成“白色图形 + 底色”：有剪影用剪影，没有就把 emoji 压成白色
    const art = item.icon
      ? `<img class="card__glyph" src="${item.icon}" alt="" aria-hidden="true">`
      : `<span class="card__glyph card__glyph--emoji" aria-hidden="true">${item.emoji}</span>`;
    return `${art}
            <span class="card__name">${item.name}</span>
            <span class="card__hint">点我翻过来</span>`;
  }

  /**
   * 生成一张卡片
   * @param {'category'|'animal'} kind 卡片类型
   * @param {object} item 物种/分类数据（含 name、emoji、icon、photo、tone…）
   * @param {number} delay 入场动画延迟（毫秒，用于错峰）
   * @param {number} tilt 初始倾斜角度（类别卡扇形摆放用）
   */
  function createCard({ kind, item, delay = 0, tilt = 0 }) {
    const el = document.createElement('article');
    el.className = `card card--${kind}` + (kind === 'animal' ? ' card--art-icon' : '');
    el.dataset.kind = kind;
    if (item.id) el.dataset.id = item.id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-pressed', 'false');
    const label = kind === 'category' ? `打开${item.name}` : `${item.name}，点一下翻面`;
    el.setAttribute('aria-label', label);
    el.style.setProperty('--d', delay + 'ms');
    el.style.setProperty('--tilt', tilt + 'deg');
    if (item.tone) {
      el.style.setProperty('--tone-from', item.tone[0]);
      el.style.setProperty('--tone-to', item.tone[1]);
    }

    el.innerHTML = `<div class="card__inner">
        <div class="card__face card__face--front">${frontMarkup(kind, item)}</div>
        <div class="card__face card__face--back">${backMarkup(kind, item)}</div>
      </div>`;

    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    }, { passive: true });

    if (kind === 'category') {
      el.addEventListener('click', () => openCategory(el, item));
      el.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); openCategory(el, item); }
      });
      return el;
    }

    const flip = () => {
      const opened = el.classList.contains('is-flipped');
      if (opened && !canHover) {
        el.classList.toggle('is-open');
        sfx.tap();
        return;
      }
      el.classList.toggle('is-flipped');
      el.setAttribute('aria-pressed', String(!opened));
      el.classList.remove('is-open');
      sfx.flip();
      if (opened) stopSpeak();
    };
    el.addEventListener('click', e => {
      if (e.target.closest('.card__icon')) return;
      flip();
    });
    el.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); flip(); }
    });
    const play = el.querySelector('.card__icon--play');
    play.addEventListener('click', e => {
      e.stopPropagation();
      speak(`${item.name}。${item.summary}`, play);
    });
    const zoom = el.querySelector('.card__icon--zoom');
    if (zoom) {
      zoom.addEventListener('click', e => {
        e.stopPropagation();
        openLightbox(item.photo, item.name);
      });
    }
    return el;
  }

  /* ---------------- 首页：分组 + 滚动浮现 ---------------- */
  const groupsEl = $('#groups');

  function fillDeck(deck, catIds) {
    deck.innerHTML = '';
    catIds.forEach((id, i) => {
      const c = CATS.find(x => x.id === id);
      if (!c) return;
      deck.appendChild(createCard({
        kind: 'category',
        item: { id: c.id, name: c.name, emoji: c.emoji },
        delay: reduced ? 0 : i * 80,
        tilt: c.tilt
      }));
    });
  }

  function mountGroup(group) {
    const sec = document.createElement('section');
    sec.className = 'group';
    sec.dataset.group = group.id;
    sec.innerHTML = `<div class="group__head">
        <span class="group__eyebrow">${group.eyebrow}</span>
        <h2 class="group__title">${group.title}</h2>
        <p class="group__hint">${group.hint}</p>
      </div>
      <div class="deck" data-deck></div>`;
    return sec;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const sec = en.target;
      const deck = sec.querySelector('[data-deck]');
      if (!deck.childElementCount) {
        const g = GROUPS.find(x => x.id === sec.dataset.group);
        if (g) fillDeck(deck, g.cats);
      }
      sec.classList.add('is-in');
      observer.unobserve(sec);
    });
  }, { threshold: .12, rootMargin: '0px 0px -28% 0px' });

  /** 渲染首页：第一组直接挂载，其余分组等滚动进入视口再渲染 */
  function renderHome() {
    groupsEl.innerHTML = '';
    GROUPS.forEach((g, i) => {
      const sec = mountGroup(g);
      groupsEl.appendChild(sec);
      const deck = sec.querySelector('[data-deck]');
      if (i === 0) {
        fillDeck(deck, g.cats);
        sec.classList.add('is-in');
      } else {
        observer.observe(sec);
      }
    });
  }

  /* ---------------- 类别页 ---------------- */
  let busy = false;

  /** 切入类别页：写标题 / 数量、渲染网格、切换视图 */
  function enterCategory(cat) {
    $('#catTitle').textContent = cat.name;
    $('#catCount').textContent = `共 ${cat.animals.length} 张卡`;
    renderGrid(cat);
    switchView('#viewHome', '#viewCategory');
  }

  /** 点类别卡：翻卡 + 进度条动画 → 切到类别页并渲染网格 */
  function openCategory(card, cat) {
    if (busy) return;
    busy = true;
    const target = CATS.find(c => c.id === cat.id);

    card.classList.add('is-zoomed', 'is-flipped');
    const bar = card.querySelector('.card__bar i');
    if (bar) bar.style.width = '100%';
    sfx.flip();

    setTimeout(() => {
      const lb = card.querySelector('.card__label');
      if (lb) lb.textContent = '马上就好…';
    }, 500);

    setTimeout(() => {
      enterCategory(target);
      card.classList.remove('is-zoomed', 'is-flipped');
      if (bar) { bar.style.width = '0'; bar.style.transition = 'none'; }
      busy = false;
    }, reduced ? 120 : 980);
  }

  function renderGrid(cat) {
    const grid = $('#grid');
    grid.innerHTML = '';
    cat.animals.forEach((a, i) => {
      grid.appendChild(createCard({
        kind: 'animal',
        item: a,
        delay: reduced ? 0 : Math.min(i, 8) * 70
      }));
    });
  }

  function switchView(fromSel, toSel) {
    const from = $(fromSel), to = $(toSel);
    from.classList.remove('is-active');
    from.setAttribute('aria-hidden', 'true');
    to.classList.add('is-active');
    to.setAttribute('aria-hidden', 'false');
    to.style.animation = 'none'; void to.offsetWidth; to.style.animation = '';
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }

  function goHome() {
    stopSpeak();
    $('#viewHome').classList.add('is-active');
    $('#viewHome').setAttribute('aria-hidden', 'false');
    $('#viewCategory').classList.remove('is-active');
    $('#viewCategory').setAttribute('aria-hidden', 'true');
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }

  Object.assign(App, { createCard, renderHome, enterCategory, goHome });
})(window.App = window.App || {});
