# 「猜猜我是谁」卡片原型

儿童自然认知网页的可交互原型：**翻卡片认识动物**。纯静态三件套，双击 `index.html` 即可打开。

## 怎么打开

- **直接双击** `index.html`（Chrome / Edge / Safari 新版）
- 无需安装、无需服务器、无需联网


## 文件结构

```
（根目录即部署目录）
  index.html            页面骨架（首页 / 类别页 / 小游戏层 / 大图查看 / toast）
  styles.css            基础样式：配色、顶栏、卡片、首页、类别页、大图、朗读
  games.css             小游戏样式：游戏中心 + 三个游戏（按 .games / .arena / .scratch / .oracle 分节）
  js/
    util.js             window.App 命名空间 + 通用工具（音效 / 朗读 / 大图 / toast / 粒子）
    data.js             数据层：把 animals.js / traits.js 展开成 CATS・ALL・特征频率
    cards.js            卡片工厂 + 首页分组 + 类别页
    games.js            小游戏中心 + 8选1 / 惊喜卡片刮卡 / 你抽卡它来猜
    main.js             启动：事件绑定、Esc、?demo= 演示直达
  data/
    animals.js          59 个物种 + 15 个分类 + 首页分组
    traits.js           25 条特征 + 每只动物「有」哪些特征
  assets/
    photos/             59 张实拍写真
    silhouettes/        59 个剪影（按类别分子目录）
    favicon.svg         站点图标
```

脚本按 `util → data → cards → games → main` 的顺序加载，全部是普通 `<script>` 标签（没有构建步骤，`file://` 双击也能跑）。
`window.App` 是唯一的跨文件命名空间：每个文件是一个 IIFE，需要什么就从 `App` 里解构，需要暴露的新 API 也挂回 `App`。

## 数据文件（唯一数据源）

所有动物与分类都在 `data/animals.js` 里，页面只读这一份：

```js
window.ANIMAL_DB = {
  animals: {
    shark: { name: '鲨鱼', summary: '牙齿一排排，鼻子很灵。', emoji: '🦈',
             icon: 'assets/silhouettes/fish/shark.svg', tone: ['#1E6F8C', '#2E93AC'] },
    panda: { name: '大熊猫', summary: '中国特有，几乎只吃竹子。',
             emoji: '🐼', photo: 'assets/photos/panda.jpg' },
    // …共 59 个物种，每个物种一条
  },
  categories: {
    ocean: { name: '海洋', emoji: '🌊', tilt: -4, animals: ['dolphin', 'whale', 'shark', /* … */] },
    fish:  { name: '鱼类', emoji: '🐟', tilt: 4, animals: ['carp', 'goldfish', 'puffer', 'shark', /* … */] },
    // …共 15 个分类：栖息地 5 / 种类 7 / 繁殖 3
  },
  groups: [/* 首页三组分类 */]
};
```

## 特征库（猜题用）

`data/traits.js` 是第二个数据文件，专供「猜猜我是谁」：

```js
window.ANIMAL_TRAITS = {
  traits: { fur: { label: '有毛', ask: '它身上有像猫狗那样的毛吗？' }, /* …25 个特征 */ },
  yes: { panda: ['fur', 'four_legs', 'eat_plant', 'big', 'pattern', 'climb'], /* …59 只 */ }
};
```

- 每只动物只列“有”的特征，没列的就是“没有”，因此判断题永远有确定答案。
- 提示**不另存**，由数据自动推出：**大类**（所属种类 + 栖息地）、**共同点**（出现率 ≥30% 的特征）、**特点**（出现率 <30% 的特征）、**独有**（该物种的 `summary` 一句话）。改特征库，提示语跟着变，不会两处打架。
- `fur` 只算哺乳动物那种毛发，蚂蚁、蜜蜂等昆虫的细毛（刚毛）不计入，否则「有毛吗」会自相矛盾。
- 特征同时驱动「它来猜」：每次挑**能把候选切成最均匀两半**的那个特征提问，最多 7 问。

要点：

- **一个物种一条记录**。鲨鱼同时出现在「海洋 / 鱼类 / 卵生类」，三处都只是引用 `shark` 这个 id —— 改一次名字或简介，三处一起变（已实测）。
- **分类只存 id 列表**，不重复存名字/图片，所以不会出现“改了海洋忘了鱼类”。
- `art: 'icon'` 的分类用 `icon` 画正面（白色单色 + `tone` 底色），`art: 'emoji'` 的分类仍用 emoji。
- 新增动物：在 `animals` 加一条，再把 id 塞进对应 `categories.*.animals`。
- 新增分类：在 `categories` 加一条，再把 id 加进某个 `groups[*].cats`。

> 为什么是 `.js` 而不是 `.json`：本项目要能**双击 index.html 直接打开**，而在 `file://` 下 `fetch('animals.json')` 会被浏览器 CORS 拦截。所以用 `window.ANIMAL_DB = {...}` 的写法，内容仍然是纯数据，`<script>` 加载不受限制。如果以后改成跑本地服务器，可以一行改成 `fetch('./animals.json')`。
## 资源目录

图片资源按**类型**各占一个文件夹，不再按用途混放：

```
assets/
  photos/                 59 张实拍写真（卡片背面）
  silhouettes/            59 个剪影（卡片正面），按类别再分子目录
    forest/ grass/ ocean/ polar/ bird/ fish/ insect/ mammal/ egg/   线描 SVG（按类别）
    solid/                实心剪影 PNG（草原那 8 只）
  CREDITS.md              每张照片的出处与授权
  credits.html            网页版「图片来源与许可」（首页页脚入口）
```

- 写真全部来自 iNaturalist 的 CC0 / CC BY 授权照片（作者与链接见 `assets/CREDITS.md` 与站内 `credits.html`）
- 数据里只写相对路径（`assets/photos/panda.jpg`、`assets/silhouettes/forest/panda.svg`），换目录只需全局替换一次前缀
- 原本 `assets/photos/`（9 张实拍）与 `assets/silhouettes/`（剪影）并存，现在照片统一进 `photos/`、剪影统一进 `silhouettes/`，`icons` 与 `forest` 已不存在
- 校验脚本会逐条检查 `photo` / `icon` 是否存在，缺一张立即报出来

## 卡片结构（统一）

所有卡片共用一套 DOM，只靠修饰符区分内容；新增动物只需在 `data/animals.js` 里加一条记录（`js/data.js` 会自动展开成 `CATS` / `ALL`）：

```html
<article class="card card--animal">
  <div class="card__inner">
    <div class="card__face card__face--front">卡通 + 名字</div>
    <div class="card__face card__face--back">写真 + 名字 + 朗读 + 简介</div>
  </div>
</article>
```

| 修饰符 | 用途 | 正面 | 背面 |
|---|---|---|---|
| `.card--category` | 类别卡 | 图标 + 类别名 | 问号 + 进度条 |
| `.card--animal` | 动物卡 | 卡通 + 名字 | 写真 + 名字 + 朗读 + 一句话简介 |
| `.card--quiz` | 惊喜卡 | 问号 | 写真缩略（不显示名字） |

## 能玩什么

1. **首页三组分类**（向下滚动逐组浮现，进入视口才渲染）：
   - 按栖息地：森林 19 / 草原 13 / 海洋 13 / 极地 9 / 淡水 10
   - 按种类：哺乳 27 / 鸟类 11 / 鱼类 6 / 昆虫 6 / 爬行 3 / 两栖 1 / 无脊椎 5
   - 按生宝宝的方式：胎生 27 / 卵生 32 / 卵胎生 1（鲨鱼）
   一个物种可同时属于多个分类（猫头鹰 ∈ 森林 + 鸟类 + 卵生；鲨鱼 ∈ 海洋 + 鱼类 + 卵胎生）。
2. **点类别卡**：翻转 + 放大 → 进度条 → 进入该类动物卡。
3. **点动物卡**：翻面看写真区（当前为占位，标注“真实写真 · 敬请期待”）。
4. **翻面后**：
   - 右上角 🔊 朗读介绍（**翻面不会自动朗读**，必须手动点；再点停止）；音色会自动挑本机最好的中文语音（优先 Natural/Online），控制台 __ttsInfo() 查看、__ttsTry() 逐个试听
   - 鼠标**悬停**，卡片**底部**弹出**一句话简介**，不遮挡画面主体
   - 左上角 🔍 放大查看高清大图（点背景或 Esc 关闭）
   - 再点卡片翻回正面
5. **小游戏中心**：顶栏 🎮 → 全屏弹层 → 游戏卡片**翻开**进入：
   - **8选1**：八只不同种类的动物（其中 3 只是答案的同类兄弟），提示分四级逐条解锁：大类 → 共同点 → 特点 → 独有。点卡翻面看写真，再判定对错
   - **你抽卡，它来猜**：三张卡抽一张记住 → 系统逐题问“它会飞吗？”→ 每问答完显示还剩多少种可能 → 最后报出答案。答反了会被识破
   - **惊喜卡片（刮卡）**：剪影卡被 12 片叶子盖住，拖走叶子让剪影越来越清楚，再从右边 6 个名字里选；猜对翻出实拍写真
   - **记忆翻牌**：占位，标“正在制作”
   - 每张游戏卡底部有 5 星难度（惊喜卡片 ★★ / 8选1 ★★★ / 记忆翻牌 ★★★ / 你抽卡它来猜 ★★★★），按星级从易到难排序
6. **声音开关**、Esc 返回、Tab / Enter 键盘操作。

## 演示直达

- `index.html?demo=forest` — 直接进入森林
- `index.html?demo=forest&flip=1` — 进入并翻开第一张
- `index.html?demo=games` — 直接打开小游戏中心
- `index.html?demo=guess` — 直接进「8选1」
- `index.html?demo=oracle` — 直接进「你抽卡，它来猜」

## 尚未实现（“敬请期待”占位）

图鉴收集、户外任务、家长中心；记忆翻牌小游戏。59 个物种的实拍写真与剪影均已就位，来源见 `assets/CREDITS.md`。

## 已知限制

- 写真与动态为占位素材
- 语音朗读依赖系统 TTS，不同系统音色不同
- 本地双击打开时不注册 Service Worker（浏览器限制）















