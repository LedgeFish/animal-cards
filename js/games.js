/* ============================================================
   猜猜我是谁 · 小游戏中心
   游戏清单 GAMES 驱动：加一个游戏 = 加一条 GAMES + 一个 gameXxx()
   ============================================================ */
(function (App) {
  'use strict';
  if (!window.ANIMAL_DB) return;

  const { $, reduced, sfx, beep, burst, toast, openLightbox,
          ALL, CATS, TRAITS, YES, TRAIT_IDS, hasT, byId, catsOf,
          shuffle, pickN, pickOne, FREQ, HAB_IDS, KIND_IDS, catName } = App;

  /* ============================================================
     小游戏中心
     入口：顶栏「小游戏」→ 全屏弹层（.games）
     三个游戏：8选1（gameGuessAI）/ 惊喜卡片·刮卡（gameScratch）
               / 你抽卡它来猜（gameGuessMe）
     每个游戏都会重写 gameStage.onclick，进入前先清空旧内容
     ============================================================ */
  const gamesEl = $('#games'), gamesGrid = $('#gamesGrid'), gameStage = $('#gameStage'),
        gamesTitle = $('#gamesTitle'), gamesSub = $('#gamesSub');

  const GAMES = [
    { id: 'scratch', icon: '🎁', name: '惊喜卡片', stars: 2,
      desc: '刮开叶子，猜出剪影',
      how: '卡片被 12 片叶子盖住。拖走叶子让剪影越来越清楚，再从右边 6 个名字里选出正确答案；猜对会翻出真实写真。',
      run: () => gameScratch() },
    { id: 'guess-ai', icon: '🕵️', name: '8选1', stars: 3,
      desc: '八只动物里挑一只',
      how: '八只不一样的动物，系统一条条给提示（大类 → 共同点 → 特点 → 独有）。点一张卡翻面看写真，猜对猜错都会亮出正确答案。',
      run: () => gameGuessAI() },
    { id: 'guess-me', icon: '🤖', name: '你抽卡，它来猜', stars: 4,
      desc: '抽一张藏好，它靠提问猜出来',
      how: '你从三张里抽一张记住，系统靠「它会飞吗」这类问题一步步缩小范围，最后把猜到的卡翻给你看。',
      run: () => gameGuessMe() },
    { id: 'memory', icon: '🃏', name: '记忆翻牌', stars: 3,
      desc: '翻两张配对，正在制作',
      how: '翻两张卡配对，遇到同一只动物就消掉。还在制作中。',
      soon: true }
  ];

  let hubOpen = false, currentGame = null;

  function renderGames() {
    gamesGrid.innerHTML = '';
    GAMES.slice().sort((a, b) => a.stars - b.stars).forEach(g => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'gcard' + (g.soon ? ' is-soon' : '');
      card.dataset.id = g.id;
      card.innerHTML =
        '<span class="gcard__inner">' +
          '<span class="gcard__face gcard__face--front">' +
            '<span class="gcard__icon" aria-hidden="true">' + g.icon + '</span>' +
            '<span class="gcard__name">' + g.name + '</span>' +
            '<span class="gcard__help" aria-hidden="true">?</span>' +
            '<span class="gcard__stars" aria-label="难度 ' + g.stars + ' 星">' +
              [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= g.stars ? 'on' : '') + '">★</i>').join('') +
            '</span>' +
          '</span>' +
          '<span class="gcard__face gcard__face--back">' +
            '<span class="gcard__name">' + (g.soon ? '敬请期待' : '翻开…') + '</span>' +
          '</span>' +
        '</span>' +
        '<span class="gcard__tip" role="tooltip">' + g.how + '</span>';
      const help = card.querySelector('.gcard__help');
      if (help) {
        help.addEventListener('mouseenter', () => card.classList.add('is-tipping'));
        help.addEventListener('mouseleave', () => card.classList.remove('is-tipping'));
        help.addEventListener('click', e => {           // 手机端点 ? 也能看
          e.preventDefault();
          e.stopPropagation();
          card.classList.toggle('is-tipping');
        });
      }
      card.addEventListener('click', () => {
        if (g.soon) { toast('记忆翻牌还在做，先玩别的 🃏'); return; }
        if (card.classList.contains('is-flipped')) return;
        sfx.flip();
        card.classList.add('is-flipped');   // 先翻卡
        setTimeout(() => openGame(g), reduced ? 0 : 520);   // 再进游戏
      });
      gamesGrid.appendChild(card);
    });
  }

  function openGames() {
    if (hubOpen) return;
    hubOpen = true;
    gamesEl.hidden = false;
    renderGames();
    showChooseView();
    requestAnimationFrame(() => gamesEl.classList.add('is-open'));
    document.documentElement.classList.add('is-hub');
    document.body.classList.add('is-hub');
    sfx.tap();
  }
  function closeGames() {
    if (!hubOpen) return;
    hubOpen = false;
    stopSpeak();
    gamesEl.classList.remove('is-open');
    document.documentElement.classList.remove('is-hub');
    document.body.classList.remove('is-hub');
    setTimeout(() => {
      gamesEl.hidden = true;
      gameStage.hidden = true;
      gameStage.innerHTML = '';
      currentGame = null;
    }, reduced ? 0 : 420);
  }
  function showChooseView() {
    document.querySelector('.games__body').classList.remove('is-playing');
    currentGame = null;
    gameStage.hidden = true;
    gameStage.innerHTML = '';
    gamesGrid.hidden = false;
    gamesGrid.querySelectorAll('.gcard.is-flipped').forEach(c => c.classList.remove('is-flipped'));
    gamesTitle.textContent = '小游戏';
    gamesSub.textContent = '点一张卡，翻开就开始玩';
  }
  function openGame(g) {
    document.querySelector('.games__body').classList.add('is-playing');
    currentGame = g.id;
    gamesGrid.hidden = true;
    gameStage.hidden = false;
    gameStage.innerHTML = '';
    gamesTitle.textContent = g.name;
    gamesSub.textContent = g.desc;
    sfx.tap();
    if (g.id === 'guess-ai') gameGuessAI();
    if (g.id === 'guess-me') gameGuessMe();
    if (g.id === 'scratch') gameScratch();
  }
  /** 每个游戏都自带一个「← 换游戏」头 */
  function stageHead() {
    return '<div class="stage-head">' +
      '<button class="stage-back" type="button" data-back>← 换游戏</button></div>';
  }

  /* ================= 游戏 1 · 8选1（gameGuessAI） =================
     8 张卡随机：3 张是答案的同类兄弟，另外 4 张来自不同种类；
     提示分 4 档（大类 → 共同点 → 特点 → 独有），点卡翻面看写真后判对错 */
  const CHEER_OK = ['太棒了，你认得真准！', '答对啦，眼力真好！', '就是它，你太厉害了！'];
  const CHEER_NO = ['差一点就对了，下次一定行！', '没关系，看看它长什么样吧', '记住它的样子，下一局准能中'];

  function gameGuessAI() {
    let target, eight, revealed, done;

    function round() {
      // 先定答案，再优先塞进它的同类兄弟（同类才有迷惑性），剩下的用别的动物补齐
      target = pickOne(ALL);
      const kindCat = KIND_IDS.map(id => CATS.find(c => c.id === id))
                              .find(c => c && c.animals.some(a => a.id === target.id));
      const same = kindCat
        ? pickN(kindCat.animals.filter(a => a.id !== target.id), 3)
        : [];
      const used = [target.id].concat(same.map(a => a.id));
      // 另外 4 只尽量来自别的种类，避免整屏都是同一类
      const rest = [];
      shuffle(KIND_IDS).forEach(k => {
        if (rest.length >= 4 || (kindCat && k === kindCat.id)) return;
        const c = CATS.find(x => x.id === k);
        if (!c) return;
        const cand = c.animals.filter(a => used.indexOf(a.id) < 0);
        if (cand.length) {
          const pick = pickOne(cand);
          used.push(pick.id);
          rest.push(pick);
        }
      });
      pickN(ALL.filter(a => used.indexOf(a.id) < 0), 8 - 1 - same.length - rest.length)
        .forEach(a => rest.push(a));
      eight = shuffle([target].concat(same, rest));
      revealed = 1; done = false;
      draw();
    }

    function mini(a) {
      const tone = a.tone ? 'linear-gradient(160deg,' + a.tone[0] + ',' + a.tone[1] + ')' : '#2F6E5B';
      const art = a.icon ? '<img src="' + a.icon + '" alt="">'
                         : '<span aria-hidden="true">' + a.emoji + '</span>';
      const photo = a.photo ? '<img src="' + a.photo + '" alt="' + a.name + '">' : '';
      return '<button class="mini" type="button" data-id="' + a.id + '" aria-label="选这张">' +
        '<span class="mini__inner">' +
          '<span class="mini__face mini__face--front" style="background:' + tone + '">' + art + '</span>' +
          '<span class="mini__face mini__face--back">' + photo +
            '<span class="mini__name">' + a.name + '</span></span>' +
        '</span></button>';
    }

    /** 8 选 1 的提示：先共同点、再特点、最后独有，不重复「它们都是 XX」 */
    function arenaHints(a) {
      const kind = catName(a.id, KIND_IDS);
      const hab = catName(a.id, HAB_IDS);
      const own = (YES[a.id] || []).slice();
      const common = own.filter(t => FREQ[t] >= 0.3).slice(0, 3).map(t => TRAITS[t].label);
      const rare = own.filter(t => FREQ[t] < 0.3)
                       .sort((x, y) => FREQ[x] - FREQ[y]).slice(0, 2).map(t => TRAITS[t].label);
      return [
        { lv: '大类', text: '它是一种' + (kind ? '「' + kind + '」' : '动物') +
                          (hab ? '，常住在「' + hab + '」' : '') + '。' },
        { lv: '共同点', text: common.length ? '它有这些共同点：' + common.join('、') + '。' : '它的外形很常见。' },
        { lv: '特点', text: rare.length ? '再具体一点：' + rare.join('、') + '。' : '它没有特别显眼的标记。' },
        { lv: '独有', text: '最特别的是：' + a.summary }
      ];
    }
    function hintList(n) {
      return arenaHints(target).slice(0, n).map(h =>
        '<li><b>' + h.lv + '</b>　' + h.text + '</li>').join('');
    }

    function draw() {
      gameStage.innerHTML = stageHead() +
        '<div class="arena" data-arena>' +
          '<div class="arena__side" data-l>' + eight.slice(0, 4).map(mini).join('') + '</div>' +
          '<div class="arena__mid">' +
            '<p class="arena__q">八只不一样的动物</p>' +
            '<ul class="arena__list" data-hints>' + hintList(revealed) + '</ul>' +
            '<button class="pill" type="button" data-more' + (revealed >= 4 ? ' disabled' : '') + '>再给一个提示</button>' +
          '</div>' +
          '<div class="arena__side" data-r>' + eight.slice(4).map(mini).join('') + '</div>' +
        '</div>';
    }

    function result(ok, picked) {
      const card = (a, cls) =>
        '<div class="rcard ' + cls + (ok ? ' rcard--big' : '') + '">' +
          (a.photo ? '<img src="' + a.photo + '" alt="' + a.name + '">' : '') +
          '<span class="rcard__tag">' + a.name + '</span></div>';
      gameStage.innerHTML = stageHead() +
        '<div class="result">' +
          '<div class="result__cards">' +
            (ok ? card(target, 'rcard--ok')
                : card(picked, 'rcard--bad') + card(target, 'rcard--ok')) +
          '</div>' +
          (ok ? '<p class="result__say"><span class="thumb">👍</span> ' + pickOne(CHEER_OK) + '</p>'
              : '<p class="result__say">' + pickOne(CHEER_NO) + '</p>' +
                '<p class="result__sub">正确答案是「' + target.name + '」</p>') +
          '<div class="qa__opts">' + againButtons() + '</div>' +
        '</div>';
      if (ok) sfx.right();
    }

    gameStage.onclick = e => {
      if (e.target.closest('[data-back]')) { showChooseView(); return; }
      if (e.target.closest('[data-again]')) { round(); return; }
      if (e.target.closest('[data-more]') && !done && revealed < 4) {
        revealed++;
        const list = gameStage.querySelector('[data-hints]');
        if (list) list.innerHTML = hintList(revealed);
        if (revealed >= 4) {
          const b = gameStage.querySelector('[data-more]');
          if (b) b.disabled = true;
        }
        sfx.tap();
        return;
      }
      const btn = e.target.closest('.mini');
      if (!btn || done) return;
      done = true;
      const right = gameStage.querySelector('.mini[data-id="' + target.id + '"]');
      const isRight = btn.dataset.id === target.id;

      // 不管对错，先把自己翻开看写真
      btn.classList.add('is-flipped');
      sfx.flip();

      const settle = () => {
        if (isRight) {
          btn.classList.add('is-right');
          burst(btn);
          gameStage.querySelectorAll('.mini').forEach(m => { if (m !== btn) m.classList.add('is-fade'); });
          setTimeout(() => result(true, null), reduced ? 0 : 520);
        } else {
          btn.classList.add('is-wrong');
          sfx.wrong();
          if (right) right.classList.add('is-flipped');       // 正确那张也翻面
          setTimeout(() => {
            if (right) right.classList.add('is-glow');        // 光晕照旧
            setTimeout(() => {
              if (right) { right.classList.remove('is-glow'); right.classList.add('is-right'); }
              gameStage.querySelectorAll('.mini').forEach(m => {
                if (m !== btn && m !== right) m.classList.add('is-fade');
              });
              setTimeout(() => result(false, byId(btn.dataset.id)), reduced ? 0 : 520);
            }, reduced ? 0 : 2000);
          }, reduced ? 0 : 420);
        }
      };
      setTimeout(settle, reduced ? 0 : 560);
    };

    round();
  }

  /* ================= 游戏 2 · 惊喜卡片（刮卡，gameScratch） =================
     12 片叶子盖住剪影，拖走叶子看轮廓；右边 6 个名字里选对 → 翻面看写真 */
  function gameScratch() {
    let target, done = false;

    /** 12 片叶子：越靠中间越密，尺寸更大，允许压出卡片边缘 */
    function leaves() {
      const out = [];
      // 8 片铺在椭圆内（面积均匀 → 中心权重更高），4 片压在外圈兜边
      for (let i = 0; i < 12; i++) {
        const outer = i >= 8;
        const u = Math.sqrt(Math.random());
        const t = Math.random() * Math.PI * 2;
        const rx = outer ? 50 : 40, ry = outer ? 48 : 38;
        const cx = 50 + Math.cos(t) * rx * u;
        const cy = 50 + Math.sin(t) * ry * u;
        const w = 30 + Math.random() * 18;               // 30% ~ 48%
        const h = 30 + Math.random() * 18;
        const x = Math.min(Math.max(cx - w / 2, -6), 100 - w + 6);
        const y = Math.min(Math.max(cy - h / 2, -6), 100 - h + 6);
        out.push('<button class="leaf" type="button" tabindex="-1" aria-hidden="true" data-leaf ' +
                 'style="--x:' + x + '%;--y:' + y + '%;--w:' + w + '%;--h:' + h + '%;--r:' +
                 (Math.random() * 36 - 18) + 'deg"></button>');
      }
      return out.join('');
    }

    function round() {
      target = pickOne(ALL.filter(a => a.photo && a.icon));
      const names = shuffle([target].concat(pickN(ALL.filter(a => a.id !== target.id), 5)));
      done = false;
      gameStage.innerHTML = stageHead() +
        '<div class="scratch">' +
          '<div class="scratch__stage">' +
            '<div class="scratch__box">' +
            '<article class="card scratch__card" data-card>' +
              '<div class="card__inner">' +
                '<div class="card__face card__face--front">' +
                  '<img class="scratch__icon" src="' + target.icon + '" alt="">' +
                '</div>' +
                '<div class="card__face card__face--back">' +
                  '<img class="scratch__photo" src="' + target.photo + '" alt="' + target.name + '">' +
                  '<span class="scratch__name">' + target.name + '</span>' +
                '</div>' +
              '</div>' +
            '</article>' +
            '<div class="scratch__cover" data-cover>' + leaves() + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="scratch__panel" data-panel>' +
            '<p class="scratch__tip" data-tip>拖走叶子，让剪影越来越清楚</p>' +
            '<div class="names" data-names>' + names.map(n =>
              '<button class="name-btn" type="button" data-id="' + n.id + '">' + n.name + '</button>'
            ).join('') + '</div>' +
          '</div>' +
        '</div>';
      bindLeaves();
    }

    function drop(leaf, dx, dy) {
      leaf.style.setProperty('--dx', dx + 'px');
      leaf.style.setProperty('--dy', dy + 'px');
      leaf.classList.add('is-off');
      beep(430 + Math.random() * 140, .06, 'triangle', .03);
      const cover = leaf.closest('[data-cover]');
      setTimeout(() => {
        leaf.remove();
        if (cover) cover.classList.remove('is-dragging');
      }, 380);
    }

    function bindLeaves() {
      gameStage.querySelectorAll('[data-leaf]').forEach(leaf => {
        let sx = 0, sy = 0, dx = 0, dy = 0, dragging = false;
        leaf.addEventListener('pointerdown', e => {
          if (done) return;
          dragging = true; sx = e.clientX; sy = e.clientY; dx = dy = 0;
          try { leaf.setPointerCapture(e.pointerId); } catch (err) {}
          leaf.style.transition = 'none';
          leaf.style.zIndex = 5;
          const cover = leaf.closest('[data-cover]');
          if (cover) cover.classList.add('is-dragging');   // 允许拖出卡片
        });
        leaf.addEventListener('pointermove', e => {
          if (!dragging) return;
          dx = e.clientX - sx; dy = e.clientY - sy;
          leaf.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' +
            (Math.round(dx / 6)) + 'deg)';
        });
        const finish = () => {
          if (!dragging) return;
          dragging = false;
          leaf.style.transition = '';
          leaf.style.removeProperty('transform');
          leaf.style.zIndex = '';
          if (Math.abs(dx) + Math.abs(dy) < 14) drop(leaf, 0, -60);
          else drop(leaf, dx * 2, dy * 2);
          dx = dy = 0;
        };
        leaf.addEventListener('pointerup', finish);
        leaf.addEventListener('pointercancel', finish);
      });
    }

    function solved(btn) {
      done = true;
      btn.classList.add('is-right');
      burst(btn);
      gameStage.querySelectorAll('.name-btn').forEach(b => { if (b !== btn) b.classList.add('is-gone'); });
      const cover = gameStage.querySelector('[data-cover]');
      const card = gameStage.querySelector('[data-card]');
      if (cover) cover.classList.add('is-gone');
      if (card) card.classList.add('is-flipped');
      sfx.right();
      setTimeout(() => {
        btn.classList.add('is-gone');
        const panel = gameStage.querySelector('[data-panel]');
        if (!panel) return;
        panel.innerHTML =
          '<div class="scratch__done">' +
            '<span class="scratch__thumb">👍</span>' +
            '<p class="scratch__cheer">' + pickOne(CHEER_OK) + '</p>' +
            '<div class="qa__opts">' + againButtons() + '</div>' +
          '</div>';
      }, reduced ? 0 : 760);
    }

    gameStage.onclick = e => {
      if (e.target.closest('[data-back]')) { showChooseView(); return; }
      if (e.target.closest('[data-again]')) { round(); return; }
      const btn = e.target.closest('.name-btn');
      if (!btn || done) return;
      if (btn.dataset.id === target.id) { solved(btn); return; }
      btn.classList.add('is-wrong');
      btn.disabled = true;
      sfx.wrong();
      const tip = gameStage.querySelector('[data-tip]');
      if (tip) tip.textContent = '不是它，再刮掉几片叶子看看';
    };

    round();
  }

  /* ================= 游戏 3 · 你抽卡，它来猜（gameGuessMe） =================
     抽 1 张 → 系统按信息量挑特征提问 → 只剩 1 种可能时给结论 */
  const CRY_LINES = [
    '呜呜呜，我差一点就猜对了…',
    '呜…是不是我哪里听错了？',
    '唉，这局我认输，再来一次嘛',
    '呜哇，我的逻辑被你绕晕了'
  ];
  const CRY_FACES = ['😭', '🥲', '😖', '🥺', '😢'];
  const TEASE_LINES = ['你敢耍我！', '哼，你明明在逗我玩', '你耍赖，我可记着呢'];
  function clinkSfx() {
    beep(1046, .09, 'sine', .06);
    setTimeout(() => beep(1568, .16, 'sine', .05), 70);
    setTimeout(() => beep(2093, .12, 'sine', .03), 150);
  }
  /** 碰杯：两张卡升到页面中央、同样大小，真正贴在一起撞一下，再散场 */
  function clinkSequence(elA, elB, onDone) {
    if (reduced || !elA || !elB) { onDone(); return; }
    const A = elA.getBoundingClientRect(), B = elB.getBoundingClientRect();

    const layer = document.createElement('div');
    layer.className = 'clink-layer';
    const mk = (rect, el, rot) => {
      const img = el.querySelector('img');
      const d = document.createElement('div');
      d.className = 'clink-card';
      d.style.cssText = 'left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width +
                        'px;height:' + rect.height + 'px;';
      d.style.setProperty('--rot', rot);
      if (img) d.innerHTML = '<img src="' + img.src + '" alt="">';
      layer.appendChild(d);
      return d;
    };
    const cA = mk(A, elA, '-2deg');
    const cB = mk(B, elB, '2deg');
    document.body.appendChild(layer);
    elA.classList.add('is-clinking');
    elB.classList.add('is-clinking');

    // 碰杯时的目标尺寸：可视高度的一个比例，两卡同宽
    const h = Math.round(Math.min(innerHeight * 0.42, 360));
    const w = Math.round(h * 3 / 4);
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const seam = 3;                                  // 两卡之间的间隙（撞上时归零）
    requestAnimationFrame(() => {
      cA.style.cssText += ';left:' + (cx - w - seam) + 'px;top:' + (cy - h / 2) +
                          'px;width:' + w + 'px;height:' + h + 'px;';
      cB.style.cssText += ';left:' + (cx + seam) + 'px;top:' + (cy - h / 2) +
                          'px;width:' + w + 'px;height:' + h + 'px;';
    });

    setTimeout(() => {
      // 撞上：两张卡各向中间挤 6px，同时放大一点、两侧火花
      cA.style.left = (cx - w) + 'px';
      cB.style.left = cx + 'px';
      cA.classList.add('is-impact');
      cB.classList.add('is-impact');
      clinkSfx();
      const dot = document.createElement('span');
      dot.style.cssText = 'position:fixed;left:' + cx + 'px;top:' + (cy - h / 2) +
                          'px;width:1px;height:' + h + 'px;pointer-events:none';
      document.body.appendChild(dot);
      burst(dot);
      setTimeout(() => dot.remove(), 950);
    }, 470);

    setTimeout(() => {
      layer.style.transition = 'opacity .32s ease';
      layer.style.opacity = '0';
      setTimeout(() => {
        layer.remove();
        elA.classList.remove('is-clinking');
        elB.classList.remove('is-clinking');
        onDone();
      }, 340);
    }, 1180);
  }
  const againButtons = () =>
    '<button class="pill pill--go" type="button" data-again>再来一局</button>' +
    '<button class="pill" type="button" data-back>换游戏</button>';

  function gameGuessMe() {
    const S = { trio: [], truth: null, cands: [], asked: new Map(), qcount: 0, over: false };
    const q = sel => gameStage.querySelector(sel);

    function beginDraw() {
      S.trio = pickN(ALL.filter(a => a.photo), 3);
      S.truth = null; S.cands = ALL.slice(); S.asked = new Map(); S.qcount = 0; S.over = false;
      gameStage.innerHTML = stageHead() +
        '<div class="oracle is-draw">' +
          '<aside class="oracle__left">' +
            '<p class="oracle__label">你抽到的卡</p>' +
            '<div class="slot" data-slot><span class="slot__q">?</span></div>' +
            '<p class="oracle__count" data-count>还有 <b>' + ALL.length + '</b> 种可能</p>' +
            '<div class="oracle__log" data-log></div>' +
          '</aside>' +
          '<section class="oracle__right" data-right>' +
            '<p class="oracle__say">从下面三张里抽一张，自己记住它，别告诉我 —— 我靠提问把它猜出来。</p>' +
            '<div class="draw" data-draw>' + S.trio.map((a, i) =>
              '<button class="draw__card" type="button" data-i="' + i + '" aria-label="抽第 ' + (i + 1) + ' 张卡">?</button>'
            ).join('') + '</div>' +
          '</section>' +
        '</div>';
    }

    function setCount() {
      const el = q('[data-count]');
      if (el) el.innerHTML = '还有 <b>' + S.cands.length + '</b> 种可能';
    }
    function setLog() {
      const el = q('[data-log]');
      if (!el) return;
      const items = [];
      S.asked.forEach((ans, t) => items.push('<span>' + TRAITS[t].ask.replace(/[？?]$/, '') + ' → ' + ans + '</span>'));
      el.innerHTML = items.join('');
    }

    function drawCard(i) {
      const a = S.trio[i];
      S.truth = a;
      const slot = q('[data-slot]');
      const btn = q('.draw__card[data-i="' + i + '"]');
      const others = [...gameStage.querySelectorAll('.draw__card')].filter(el => el !== btn);

      // 1) 自己翻开，露写真
      if (btn) {
        btn.classList.add('is-taken');
        btn.innerHTML = (a.photo ? '<img src="' + a.photo + '" alt="' + a.name + '">' : '') +
                        '<span class="draw__name">' + a.name + '</span>';
      }
      sfx.flip();
      setCount();

      // 2) 另外两张向下滑出
      others.forEach(o => o.classList.add('is-drop'));

      // 把卡片填进左栏（先写好，等飞行动画结束再显示）
      const fillSlot = () => {
        slot.innerHTML = (a.photo ? '<img src="' + a.photo + '" alt="' + a.name + '">' : '') +
                         '<span class="slot__name">' + a.name + '</span>' +
                         (a.photo ? '<button class="slot__zoom" type="button" data-zoom aria-label="放大查看' + a.name + '">' +
                           '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button>' : '');
        const wrap = q('.oracle');
        if (wrap) wrap.classList.remove('is-draw');
        q('[data-right]').innerHTML = '<div class="qa" data-qa></div>';
        nextQuestion();
      };

      if (reduced || !btn) { fillSlot(); return; }

      // 3) 用一张浮层卡从原位置滑到左栏，同时缩放到目标尺寸
      const from = btn.getBoundingClientRect();
      const to = slot.getBoundingClientRect();
      const fly = document.createElement('div');
      fly.className = 'fly-card';
      fly.innerHTML = a.photo ? '<img src="' + a.photo + '" alt="">' : '';
      fly.style.cssText = 'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width +
                          'px;height:' + from.height + 'px;';
      document.body.appendChild(fly);
      btn.style.visibility = 'hidden';
      requestAnimationFrame(() => {
        fly.style.left = to.left + 'px';
        fly.style.top = to.top + 'px';
        fly.style.width = to.width + 'px';
        fly.style.height = to.height + 'px';
      });
      setTimeout(() => { fly.remove(); fillSlot(); }, 640);
    }

    function nextQuestion() {
      const qa = q('[data-qa]');
      if (!qa || S.over) return;
      const n = S.cands.length;
      let best = null, bestScore = -1;
      TRAIT_IDS.forEach(t => {
        if (S.asked.has(t)) return;
        const yes = S.cands.filter(a => hasT(a.id, t)).length;
        const no = n - yes;
        if (!yes || !no) return;
        const score = Math.min(yes, no) * 1000 + n;
        if (score > bestScore) { bestScore = score; best = t; }
      });
      if (!best || S.cands.length <= 1 || S.qcount >= 9) { showVerdict(); return; }

      qa.className = 'qa';
      qa.dataset.trait = best;
      qa.innerHTML =
        '<p class="qa__q">' + TRAITS[best].ask + '</p>' +
        '<p class="qa__meta">第 ' + (S.qcount + 1) + ' 个问题</p>' +
        '<div class="qa__opts">' +
          '<button class="pill" type="button" data-a="yes">会 / 是</button>' +
          '<button class="pill" type="button" data-a="no">不会 / 不是</button>' +
          '<button class="pill" type="button" data-a="skip">不确定</button>' +
        '</div>';
    }

    function answer(kind) {
      const qa = q('[data-qa]');
      if (!qa) return;
      const t = qa.dataset.trait;
      const before = S.cands.slice();
      if (kind === 'yes') S.cands = S.cands.filter(a => hasT(a.id, t));
      if (kind === 'no') S.cands = S.cands.filter(a => !hasT(a.id, t));
      if (!S.cands.length) S.cands = before;
      S.asked.set(t, kind === 'yes' ? '是' : kind === 'no' ? '不是' : '跳过');
      S.qcount++;
      setCount(); setLog();
      nextQuestion();
    }

    /* 只剩一种可能：卡从右边进来 → 灯泡亮 → 翻面 → 报答案 */
    function showVerdict() {
      const guess = S.cands[0] || S.truth;
      q('[data-right]').innerHTML =
        '<div class="verdict">' +
          '<div class="vcard" data-vcard data-guess="' + guess.id + '">' +
            '<div class="vcard__inner">' +
              '<div class="vcard__face vcard__back"><span class="bulb" data-bulb>💡</span></div>' +
              '<div class="vcard__face vcard__front">' +
                (guess.photo ? '<img src="' + guess.photo + '" alt="' + guess.name + '">' : '') +
                '<span class="vcard__name">' + guess.name + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<p class="verdict__say" data-say>让我看看…</p>' +
          '<div class="qa__opts" data-vopts hidden>' +
            '<button class="pill pill--go" type="button" data-r="yes">猜对了</button>' +
            '<button class="pill" type="button" data-r="no">猜错了</button>' +
          '</div>' +
        '</div>';
      const vcard = q('[data-vcard]'), bulb = q('[data-bulb]'),
            say = q('[data-say]'), opts = q('[data-vopts]');
      requestAnimationFrame(() => vcard.classList.add('is-in'));
      setTimeout(() => { bulb.classList.add('is-lit'); beep(880, .1, 'triangle', .05); }, reduced ? 0 : 520);
      setTimeout(() => { vcard.classList.add('is-flipped'); sfx.flip(); }, reduced ? 40 : 920);
      setTimeout(() => {
        say.textContent = '你抽到的是 —— ' + guess.name + '！';
        opts.hidden = false;
      }, reduced ? 80 : 1580);
    }

    function settle(right) {
      if (S.over) return;
      const vcard = q('[data-vcard]');
      const guessId = vcard.dataset.guess;
      const guess = byId(guessId);
      const truth = S.truth || guess;

      // 用户点了「猜对了」，但抽的根本不是这张 —— 被耍了
      if (right && guessId !== truth.id) {
        S.over = true;
        const box = document.createElement('div');
        box.className = 'tease';
        box.innerHTML = '<div class="tease__bubble">' + pickOne(TEASE_LINES) + ' 🤨</div>';
        q('.oracle').appendChild(box);
        sfx.wrong();
        setTimeout(() => {
          box.remove();
          q('[data-say]').textContent = '你抽的明明是 ' + truth.name + ' 吧？';
          q('[data-vopts]').innerHTML = againButtons();
        }, 1500);
        return;
      }

      S.over = true;
      if (right) {
        // 猜对：两张卡到页面中央碰一下，散场后再出「再玩一次」
        const slot = q('[data-slot]');
        const vopts = q('[data-vopts]');
        if (vopts) vopts.hidden = true;
        if (q('[data-say]')) q('[data-say]').textContent = '猜对啦！';
        clinkSequence(slot, vcard, () => {
          const opts = q('[data-vopts]');
          if (q('[data-say]')) q('[data-say]').textContent = '猜对啦，就是 ' + guess.name + '！';
          if (opts) { opts.innerHTML = againButtons(); opts.hidden = false; }
        });
      } else {
        // 猜错：卡从底部滑出 → 哭脸
        vcard.classList.add('is-out');
        setTimeout(() => {
          const v = q('.verdict');
          if (!v) return;
          v.innerHTML =
            '<div class="cry">' +
              '<span class="cry__face">' + pickOne(CRY_FACES) + '</span>' +
              '<p class="cry__say">' + pickOne(CRY_LINES) + '</p>' +
              '<p class="cry__say">正确答案是 <b>' + truth.name + '</b></p>' +
              '<div class="qa__opts">' + againButtons() + '</div>' +
            '</div>';
          sfx.wrong();
        }, reduced ? 0 : 640);
      }
    }

    gameStage.onclick = e => {
      if (e.target.closest('[data-back]')) { showChooseView(); return; }
      if (e.target.closest('[data-again]')) { beginDraw(); return; }
      if (e.target.closest('[data-zoom]') && S.truth) { openLightbox(S.truth.photo, S.truth.name); return; }
      const card = e.target.closest('.draw__card');
      if (card && !S.truth) { drawCard(+card.dataset.i); return; }
      const ansBtn = e.target.closest('[data-a]');
      if (ansBtn && !S.over) {
        ansBtn.classList.add('is-picked');
        gameStage.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; });
        sfx.tap();
        setTimeout(() => answer(ansBtn.dataset.a), reduced ? 0 : 190);
        return;
      }
      const rBtn = e.target.closest('[data-r]');
      if (rBtn) settle(rBtn.dataset.r === 'yes');
    };

    beginDraw();
  }

  App.games = { GAMES, openGames, closeGames, openGame, isOpen: () => hubOpen };
})(window.App = window.App || {});
