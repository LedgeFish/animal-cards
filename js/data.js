/* ============================================================
   猜猜我是谁 · 数据层
   把 data/animals.js（ANIMAL_DB）与 data/traits.js（ANIMAL_TRAITS）
   展开成页面要用的结构。改数据只需要改 data/ 下的两个文件。
   ============================================================ */
(function (App) {
  'use strict';

  const DB = window.ANIMAL_DB;
  if (!DB) {
    document.body.innerHTML = '<p style="padding:40px;font:16px sans-serif">数据文件 data/animals.js 没有加载成功，请确认它和 index.html 在同一目录。</p>';
    return;
  }

  /* ---------------- 物种 / 分类 / 首页分组 ---------------- */

  /** 一个物种长什么样只由它自己决定：有 icon 就用图标（带自己的底色），否则 emoji */
  function paint(key, a) {
    return {
      id: key,
      name: a.name,
      summary: a.summary,
      emoji: a.emoji,
      photo: a.photo || null,
      icon: a.icon || null,
      tone: a.tone || null
    };
  }

  /** 把 DB 展开成渲染用的分类数组 */
  const CATS = Object.entries(DB.categories).map(([id, c]) => ({
    id,
    name: c.name,
    emoji: c.emoji,
    tilt: c.tilt,
    animals: c.animals.map(key => paint(key, DB.animals[key]))
  }));

  const GROUPS = DB.groups;

  /** 全量物种（去重后的 59 只），小游戏从这个池子抽题 */
  const ALL = Object.entries(DB.animals).map(([key, a]) => paint(key, a));

  /* ---------------- 特征库（猜题用） ---------------- */
  const TR = window.ANIMAL_TRAITS || { traits: {}, yes: {} };
  const TRAITS = TR.traits || {};
  const YES = TR.yes || {};
  const TRAIT_IDS = Object.keys(TRAITS);
  const hasT = (id, t) => (YES[id] || []).indexOf(t) > -1;
  const byId = id => ALL.find(a => a.id === id);
  const catsOf = id => CATS.filter(c => c.animals.some(a => a.id === id));
  /** 每个特征在全站的出现率：提示按它分档（≥30% 算「共同点」，<30% 算「特点」） */
  const FREQ = {};
  TRAIT_IDS.forEach(t => {
    FREQ[t] = ALL.length ? ALL.filter(a => hasT(a.id, t)).length / ALL.length : 0;
  });

  const HAB_IDS = ['forest', 'grass', 'ocean', 'polar', 'fresh'];
  const KIND_IDS = ['mammal', 'bird', 'fish', 'insect', 'reptile', 'amphibian', 'invertebrate'];
  const catName = (id, pool) => {
    const c = catsOf(id).find(x => pool.indexOf(x.id) > -1);
    return c ? c.name : '';
  };

  Object.assign(App, {
    DB, CATS, GROUPS, ALL,
    TRAITS, YES, TRAIT_IDS, hasT, byId, catsOf,
    FREQ, HAB_IDS, KIND_IDS, catName
  });
})(window.App = window.App || {});
