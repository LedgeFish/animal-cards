# DESIGN.md —「猜猜我是谁」卡片原型

> 设计输入：项目内 `概念设计.md`（配色 #FFF9EC / #FFC53D / #4CAF50 / #4FA8E8、字号 24–40sp、触控 ≥72dp、零文字门槛）。
> 本文件是**初版**视觉规范（配色 / 字号 / 卡片结构部分仍然适用）。
> 之后新增了「小游戏中心」（8选1 / 惊喜卡片·刮卡 / 你抽卡它来猜），旧的 `.card--quiz` 问号卡弹窗已移除；
> 当前的文件结构、数据与玩法说明以 `README.md` 为准。

---

## 1. Visual Theme & Atmosphere

**气质**：奶油糖果色 · 木质积木 · 可触摸的纸卡。

**关键词**：温暖、圆润、有厚度、低刺激、像玩具。

**一句话定调**：把一盒动物卡片倒在奶油色的木桌上，孩子伸手就能翻。

**氛围做法**：
- 底不是纯白，是奶油纸色（`--cream`），带极淡的圆点点阵，像手工纸；
- 三团缓慢漂浮的柔光（黄 / 绿 / 蓝），只做 `transform` 位移，不加 `filter: blur`；
- 卡片有真实厚度感（分层阴影 + 1px 描边），不是扁平色块；
- 所有圆角 ≥ 16px，没有直角（对孩子太"硬"）。

---

## 2. Color Palette & Roles

```css
:root {
  /* 底色 */
  --cream:        #FFF9EC;   /* rgb(255,249,236) 页面底 */
  --paper:        #FFFFFF;   /* rgb(255,255,255) 卡片正面 */
  --paper-warm:   #FFF3D8;   /* rgb(255,243,216) 次级面板 */
  --line:         #EADFC8;   /* rgb(234,223,200) 描边/分割线 */

  /* 主色 */
  --sun:          #FFC53D;   /* rgb(255,197,61)  高亮、进度、奖励 */
  --sun-deep:     #E8A33D;   /* rgb(232,163,61)  按钮按下、描边加重 */
  --grass:        #4CAF50;   /* rgb(76,175,80)   正确、自然 */
  --sky:          #4FA8E8;   /* rgb(79,168,232)  水与天空、次级按钮 */
  --coral:        #FF8A3D;   /* rgb(255,138,61)  主按钮 */

  /* 文字 */
  --ink:          #2B2B2B;   /* rgb(43,43,43)    标题/正文 */
  --ink-2:        #6B6257;   /* rgb(107,98,87)   次要文字 */
  --ink-3:        #9A9086;   /* rgb(154,144,134) 提示、占位 */

  /* 卡背 */
  --teal:         #2F6E5B;   /* rgb(47,110,91)   卡背统一"未知"色 */
  --teal-2:       #24574A;   /* rgb(36,87,74)    卡背暗部 */
}
```

**用色规则**：一屏最多 3 个主色；颜色永远配图形或文字，不用颜色单独表达对错。

---

## 3. Typography Rules

**字体族**（中文字族在前，英文兜底）：

```css
--font-display: "ZCOOL KuaiLe", "KaiTi", "STKaiti", "Kaiti SC", "Microsoft YaHei", sans-serif;
--font-body: "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
```

> 站酷快乐体需本地安装或在 `assets/fonts/` 放 ttf 后用 `@font-face` 接入；未安装时自动落到系统楷体，气质仍然圆润。禁止只写英文字体让系统回退。

| 层级 | 字号（桌面 / 移动） | 行高 | 字重 | 用途 |
|---|---|---|---|---|
| Hero H1 | 44 / 32 px | 1.25 | 700 | 「今天想认识谁？」 |
| 类别名 | 36 / 28 px | 1.3 | 700 | 森林 / 草原 |
| 动物名 | 30 / 24 px | 1.3 | 700 | 卡片正面 |
| 正文 | 17 / 16 px | 1.75 | 400 | 简述、提示 |
| 按钮 | 20 / 18 px | 1.2 | 700 | 主按钮、选项 |
| 标签 | 14 / 13 px | 1.4 | 600 | 徽章、计数 |

中文专属：`letter-spacing: .02em`，正文行高 ≥ 1.7，正文字号 ≥ 16px。

---

## 4. 数据源：data/animals.js（window.ANIMAL_DB）

- nimals: 物种唯一记录（name / summary / emoji / icon? / photo?）
- categories: 分类记录（name / emoji / tilt / art / tone? / animals: [id]）
- groups: 首页分组（eyebrow / title / hint / cats: [分类 id]）
- 卡片的内容与外观都由「物种」决定（icon / tone / emoji）；分类只决定它在哪一页出现。

## 4b. Component Stylings

**卡片是唯一的结构单元**：所有卡片共用一套 DOM，只靠修饰符区分内容，新增卡片只需加数据。

`html
<article class="card card--animal">
  <div class="card__inner">
    <div class="card__face card__face--front">…</div>
    <div class="card__face card__face--back">…</div>
  </div>
</article>
`

| 修饰符 | 用途 | 正面 | 背面 |
|---|---|---|---|
| .card--category | 类别卡 | 图标 + 类别名 | 问号 + “正在打开…” + 进度条 |
| .card--animal | 动物卡 | 卡通 + 名字 + 提示 | 写真 + 名字 + 朗读键 + 一句话简介 |
| .card--quiz | 惊喜卡 | 问号 + “点一下卡片” | 写真缩略（**不显示名字**） |

`css
.card { width: 220px; height: 300px; perspective: 1200px; cursor: pointer; }
.card__inner { position: relative; width: 100%; height: 100%;
               transform-style: preserve-3d; transition: transform .6s var(--ease); }
.card.is-flipped .card__inner { transform: rotateY(180deg); }
.card__face { position: absolute; inset: 0; border-radius: 26px;
              backface-visibility: hidden; overflow: hidden;
              border: 3px solid var(--paper-warm); background: var(--paper); }
.card__face--back { transform: rotateY(180deg); border-color: var(--teal-2); }

/* 写真区：有 photo 用实拍图，没有则退回 emoji 占位 */
.card__img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.card__photo { position: absolute; inset: 8px; border-radius: 18px; overflow: hidden; }
.card__photo::after {                      /* 底部渐变，压住名字 */
  content: "; position: absolute; inset: auto 0 0; height: 96px;
  background: linear-gradient(to top, rgba(30,24,18,.55), transparent);
}

/* 一句话简介：只在卡片底部弹出，不挡主体 */
.card__info {
  position: absolute; left: 8px; right: 8px; bottom: 8px;
  padding: 9px 12px; border-radius: 14px; background: rgba(255,255,255,.97);
  font-size: 13px; line-height: 1.5; color: var(--ink-2);
  opacity: 0; transform: translateY(10px); pointer-events: none;
  transition: opacity .22s ease, transform .22s var(--ease);
}
.card:hover .card__info { opacity: 1; transform: none; }

/* 朗读键 */
.card__icon--play { position: absolute; top: 10px; right: 10px;
  width: 44px; height: 44px; border-radius: 50%; }
.card__icon--play.is-speaking { background: var(--sun); }

/* 正面图标体系：白色图形 + 分类底色；无专属图标的物种用 emoji 转白色剪影 */
.card__glyph { width: 104px; height: 104px; object-fit: contain; }
.card__glyph--emoji { font-size: 88px; filter: brightness(0) invert(1); }
.card--cat-fish .card__face--front { background: linear-gradient(160deg, #1E6F8C, #2E93AC); }
.card--cat-fish .card__name { color: #fff; }

/* 放大镜（卡背左上）与大图查看层 */
.card__icon--zoom { top: 10px; left: 10px; }
.lightbox { position: fixed; inset: 0; background: rgba(26,20,15,.88); display: grid; place-items: center; }
.lightbox__img { max-width: min(92vw, 680px); max-height: 78vh; border-radius: 20px; }

/* 顶栏胶囊 / 选项按钮 */
.chip { height: 46px; border-radius: 999px; border: 2px solid var(--line); }
.chip:hover { border-color: var(--sun); transform: translateY(-2px); }
.chip:focus-visible { outline: 3px solid var(--sky); outline-offset: 3px; }

.option { min-height: 72px; border-radius: 20px; border: 3px solid var(--line); }
.option.is-right { border-color: var(--grass); background: #EAF7EA; }
.option.is-wrong { border-color: var(--coral); background: #FFF0E6; }

/* 惊喜卡片右侧「换一张」 */
.quiz__refresh { width: 56px; height: 56px; border-radius: 50%;
                 border: 2px solid var(--line); background: var(--paper); }
.quiz__refresh:hover { transform: rotate(90deg) scale(1.08); border-color: var(--sun); }

/* 布局约束 */
/* 1. 惊喜卡片：三栏网格，卡片居中，刷新键居中于右侧空白 */
.quiz__row { display: grid; grid-template-columns: 1fr auto 1fr; }
/* 2. 类别卡背面：纵向流式（问号 / 文案 / 进度条），进度条不做绝对定位，避免窄屏压字 */
.card--category .card__face--back { justify-content: center; gap: 12px; padding: 20px 16px; }

/* 首页三组分类：向下滚动逐组浮现，卡片在进入视口时才渲染 */
.group { opacity: 0; transform: translateY(38px);
         transition: opacity .62s var(--ease), transform .62s var(--ease); }
.group.is-in { opacity: 1; transform: none; }
.group__eyebrow { font-size: 12px; letter-spacing: .22em; color: var(--ink-3); }
.group__title { font-family: var(--font-display); font-size: 30px; }
`

**注意**：卡片 3D 翻转的祖先元素上**不能有** ackdrop-filter / ilter / opacity < 1，否则 preserve-3d 会被压平，出现“背面文字镜像透过正面”和黑色遮挡。惊喜卡片弹窗因此只用纯色背景。

---

## 5. Layout Principles

- 8pt 栅格：间距只用 8 / 12 / 16 / 24 / 32 / 48。
- 主容器 `max-width: 1080px`，两侧留 24px。
- 首页：**扇形牌堆**（4 张卡轻微旋转 ±7°，重叠 −18px），模拟"桌上摊牌"。
- 类别页：`grid`，卡片等宽，`gap: 24px`，桌面 3 列 / 平板 2 列 / 手机 1 列。
- 卡片统一 220×300（移动端 168×230）。

---

## 6. Depth & Elevation

| 层级 | 阴影 | 用于 |
|---|---|---|
| L0 | 无 | 背景、文字 |
| L1 | `0 6px 16px -10px rgba(43,43,43,.3)` | 小胶囊、面板 |
| L2 | `0 18px 32px -18px rgba(43,43,43,.35)` | 卡片静止 |
| L3 | `0 28px 60px -24px rgba(43,43,43,.45)` | 卡片悬停 / 翻面置顶 |

阴影一律暖灰（`#2B2B2B` 的 alpha），不用纯黑；卡片不用 `filter: drop-shadow`（性能差）。

---

## 7. Animation & Interaction

**档位：L2 流畅交互**（无 GSAP，CSS + 原生 JS）。

| 动作 | 实现 | 时长 / 曲线 |
|---|---|---|
| 卡片入场 | `opacity` + `translateY(18px)`，按 60ms 递增 stagger | 420ms `cubic-bezier(.2,.8,.2,1)` |
| 翻面 | 内层 `rotateY(180deg)`，`preserve-3d` | 600ms 同上 |
| 类别进入 | 卡片 `scale(1.32)` + 进度条，然后视图淡出淡入 | 320ms + 480ms |
| 悬停抬起 | `translateY(-6px)` | 280ms |
| 指针倾斜 | `--rx/--ry` 由 pointermove 计算，rAF 节流 | 即时 |
| 答对 | 卡片 `pulse` + 6 颗星星飞出 | 700ms |
| 答错 | `shake`（±6px，3 次） | 420ms |
| 背景柔光 | 3 个 blob 各自 `translate` 漂浮 | 18–26s 循环 |

**性能红线**：只动 `transform` / `opacity`；不使用 `filter: blur()` 作用于运动元素；`backdrop-filter` 仅用于底部弹窗且 ≤ 14px；`will-change` 只在翻面期间临时加；全部动效在 `prefers-reduced-motion: reduce` 下归零。

---

## 8. Do's and Don'ts

**Do**
1. 所有颜色走 CSS 变量，零硬编码 hex。
2. 卡片整面可点，触控目标 ≥ 48px（主按钮 56px）。
3. 每个文字信息都配语音朗读（`speechSynthesis`），满足零文字门槛。
4. 答错只提示、不扣分，允许再试。
5. 动效只用位移、缩放、翻转三种。
6. 图标用 emoji（Playful 调性允许），但必须配文字或语音。
7. 中文行高 ≥ 1.7，字距 .02em。

**Don't**
1. 不用纯黑 `#000` 与纯白 `#FFF` 做大面积底色。
2. 不用高饱和荧光色、红绿对比表达对错。
3. 不做旋转、闪烁、快速循环动效。
4. 不在滚动区叠 `backdrop-filter` 大面积模糊。
5. 不用需要精确操作的手势（双击、长按、拖拽排序）。
6. 不在卡片上堆超过 3 条信息。
7. 不放任何广告、内购、外链。

---

## 9. Responsive Behavior

| 断点 | 变化 |
|---|---|
| ≥ 960px | 牌堆扇形展开；卡片 220×300；正文 17px |
| 600–959px | 牌堆 2×2；卡片 180×250 |
| < 600px | 单列；卡片 168×230；主按钮全宽；顶部胶囊收成图标 |

触摸目标 ≥ 48×48，卡片间距 ≥ 16，`viewport` 允许缩放（不禁用 `user-scalable`）。










