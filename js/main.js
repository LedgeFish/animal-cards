/* ============================================================
   猜猜我是谁 · 启动与事件绑定
   顶栏按钮 / 键盘 Esc / 点击空白收起 / ?demo= 演示直达
   ============================================================ */
(function (App) {
  'use strict';
  if (!window.ANIMAL_DB) return;

  const { $, renderHome, goHome, enterCategory, toast, stopSpeak, CATS } = App;
  const games = App.games;

  /* 顶栏是 fixed 的：把实际高度写进 --bar-h，body 据此留出 padding-top */
  (function syncBarHeight() {
    const bar = document.querySelector('.topbar');
    if (!bar) return;
    const set = () => document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
    set();
    window.addEventListener('resize', set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(bar);
  })();

  renderHome();

  $('#brand').addEventListener('click', e => { e.preventDefault(); goHome(); });
  $('#btnBack').addEventListener('click', goHome);
  $('#btnGames').addEventListener('click', games.openGames);
  $('#gamesBackdrop').addEventListener('click', games.closeGames);
  $('#gamesClose').addEventListener('click', games.closeGames);

  $('#btnSound').addEventListener('click', e => {
    const soundOn = App.toggleSound();
    const b = e.currentTarget;
    b.setAttribute('aria-pressed', String(soundOn));
    b.innerHTML = `<span aria-hidden="true">${soundOn ? '🔊' : '🔇'}</span> 声音`;
    if (!soundOn) stopSpeak();
    toast(soundOn ? '声音已打开' : '声音已关闭');
  });

  $('#btnParent').addEventListener('click', () => toast('家长中心正在搭建，敬请期待 👨‍👩‍👧'));

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (App.lightboxOpen()) App.closeLightbox();
      else if (games.isOpen()) games.closeGames();
      else if ($('#viewCategory').classList.contains('is-active')) goHome();
    }
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.card')) {
      document.querySelectorAll('.card.is-open').forEach(c => c.classList.remove('is-open'));
    }
  });

  /* ---------------- 演示直达：?demo=forest / ?demo=games / ?demo=guess / ?demo=oracle ---------------- */
  const params = new URLSearchParams(location.search);
  const demo = params.get('demo');
  if (demo) {
    setTimeout(() => {
      if (demo === 'guess' || demo === 'oracle' || demo === 'games') {
        games.openGames();
        if (demo === 'guess') setTimeout(() => games.openGame(games.GAMES.find(g => g.id === 'guess-ai')), 460);
        if (demo === 'oracle') setTimeout(() => games.openGame(games.GAMES.find(g => g.id === 'guess-me')), 460);
      } else {
        const cat = CATS.find(c => c.id === demo);
        if (cat) {
          enterCategory(cat);
          if (params.get('flip')) {
            setTimeout(() => $('#grid').querySelector('.card')?.click(), 700);
          }
        }
      }
    }, 300);
  }
})(window.App = window.App || {});
