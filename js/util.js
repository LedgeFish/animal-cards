/* ============================================================
   猜猜我是谁 · 通用工具（window.App）
   音效 / 放大查看 / 语音朗读 / 轻提示 / 粒子 / 数组随机
   所有页面模块共用一个命名空间 App，文件顺序：
     data/animals.js → data/traits.js → js/util.js → js/data.js
     → js/cards.js → js/games.js → js/main.js
   ============================================================ */
(function (App) {
  'use strict';

  /* ---------------- DOM 与环境 ---------------- */
  const $ = s => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;

  /* ---------------- 音效 ---------------- */
  let actx = null, soundOn = true;
  /** 合成一个短音：频率 / 时长 / 波形 / 音量，用指数衰减避免爆音 */
  function beep(freq = 520, dur = .08, type = 'sine', gain = .06) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gain, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* 静默失败 */ }
  }
  const sfx = {
    flip: () => beep(560, .07, 'triangle'),
    right: () => { beep(660, .1); setTimeout(() => beep(880, .14), 90); },
    wrong: () => beep(200, .16, 'sawtooth', .04),
    tap: () => beep(440, .05, 'sine', .04)
  };

  /* ---------------- 放大查看 ---------------- */
  const lb = $('#lightbox'), lbImg = $('#lightboxImg'), lbCap = $('#lightboxCap');
  /** 打开大图：写入图片与名字、锁定页面滚动、淡入 */
  function openLightbox(src, name) {
    lbImg.src = src;
    lbImg.alt = `${name}的大图`;
    lbCap.textContent = name;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    document.body.style.overflow = 'hidden';
    sfx.tap();
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(() => { lb.hidden = true; lbImg.src = ''; }, reduced ? 0 : 260);
  }
  lb.addEventListener('click', closeLightbox);
  $('#lightboxClose').addEventListener('click', closeLightbox);

  /* ---------------- 语音朗读 ---------------- */
  let speakingBtn = null;
  const TTS_RATE = 1;      // 朗读语速（1 = 正常速度）

  /* 音色优选顺序：先找系统里的自然/神经网络音色，再退回自带的三个 SAPI 音色 */
  const VOICE_ORDER = [
    /Xiaoxiao/i, /Xiaoyi/i, /Yunxi/i, /Yunyang/i, /Yunjian/i,
    /Natural/i, /Online/i,
    /Yaoyao/i, /Huihui/i
  ];
  let voiceCache = null;
  /** 从系统音色里按优先级挑一个（自然音色 > 在线音色 > 亲子音色 > 默认） */
  function pickVoice() {
    if (voiceCache) return voiceCache;
    if (!('speechSynthesis' in window)) return null;
    const zh = speechSynthesis.getVoices().filter(v => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) || /Chinese/i.test(v.name));
    if (!zh.length) return null;
    for (const re of VOICE_ORDER) {
      const hit = zh.find(v => re.test(v.name));
      if (hit) { voiceCache = hit; return hit; }
    }
    voiceCache = zh.find(v => v.default) || zh[0];
    return voiceCache;
  }
  // 调试用：控制台执行 __ttsInfo() 可看到当前选中的音色
  window.__ttsInfo = () => {
    const v = pickVoice();
    return { voice: v ? v.name : '(系统默认)', lang: v ? v.lang : '', local: v ? v.localService : null, rate: TTS_RATE, pitch: 1 };
  };
  // 调试用：控制台执行 __ttsTry() 会依次用本机每个中文音色读同一句，方便挑音色
  window.__ttsTry = () => {
    const list = speechSynthesis.getVoices().filter(v => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) || /Chinese/i.test(v.name));
    let i = 0;
    const next = () => {
      if (i >= list.length) { console.log('试听结束'); return; }
      const v = list[i++];
      const u = new SpeechSynthesisUtterance('大熊猫。中国特有的国宝，几乎只吃竹子。');
      u.voice = v; u.lang = 'zh-CN'; u.rate = TTS_RATE; u.pitch = 1;
      u.onend = next; u.onerror = next;
      console.log(`试听 ${i}/${list.length}：${v.name}`);
      speechSynthesis.speak(u);
    };
    next();
  };

  /* 语音引擎预热：首次交互即唤醒，避免第一次点朗读要干等 */
  let speechWarmed = false;
  if ('speechSynthesis' in window) {
    speechSynthesis.getVoices();                 // 页面加载即开始加载音色列表
    speechSynthesis.onvoiceschanged = () => { voiceCache = null; pickVoice(); };
  }
  function warmSpeech() {
    if (!('speechSynthesis' in window)) return;
    try { speechSynthesis.resume(); } catch (e) {}
    if (speechWarmed) return;
    speechWarmed = true;
    if (!speechSynthesis.getVoices().length) {
      // 只有音色还没就绪时才用一句静音唤醒引擎，避免占用语音队列
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    document.addEventListener(ev, warmSpeech, { once: true, passive: true }));

  /** 朗读一句话：可重复点击停止，起播前先 resume，避免 Chrome 挂起 */
  function speak(text, btn) {
    if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读'); return; }
    if (speakingBtn === btn) { stopSpeak(); return; }
    if (speakingBtn) stopSpeak();   // 只有正在朗读时才打断，避免空 cancel 引起起播延迟
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = TTS_RATE;
    u.pitch = 1;
    const v = pickVoice();
    if (v) u.voice = v;
    speakingBtn = btn || null;
    if (btn) btn.classList.add('is-speaking');
    try { speechSynthesis.resume(); } catch (e) {}
    u.onend = u.onerror = () => {
      if (btn) btn.classList.remove('is-speaking');
      if (speakingBtn === btn) speakingBtn = null;
    };
    speechSynthesis.speak(u);
  }
  function stopSpeak() {
    if ('speechSynthesis' in window && speechSynthesis.speaking) speechSynthesis.cancel();
    if (speakingBtn) speakingBtn.classList.remove('is-speaking');
    speakingBtn = null;
  }

  /* ---------------- 轻提示 ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 1900);
  }

  /* ---------------- 粒子 ---------------- */
  function burst(el) {
    if (reduced) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      s.textContent = ['✨', '⭐', '🌟'][i % 3];
      s.style.left = (r.left + r.width / 2) + 'px';
      s.style.top = (r.top + r.height / 2) + 'px';
      const ang = Math.PI * 2 * i / 7, d = 60 + Math.random() * 40;
      s.style.setProperty('--tx', Math.cos(ang) * d + 'px');
      s.style.setProperty('--ty', Math.sin(ang) * d + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  /* ---------------- 数组随机 ---------------- */
  const shuffle = arr => arr.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const pickN = (arr, n) => {
    const rest = arr.slice(), out = [];
    while (rest.length && out.length < n) out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    return out;
  };
  const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ---------------- 声音开关 ---------------- */
  function toggleSound() { soundOn = !soundOn; return soundOn; }

  Object.assign(App, {
    $, reduced, canHover, beep, sfx, toggleSound,
    toast, burst, openLightbox, closeLightbox, lightboxOpen: () => !lb.hidden,
    speak, stopSpeak, shuffle, pickN, pickOne
  });
})(window.App = window.App || {});
