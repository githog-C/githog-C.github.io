// cb-kit-banner.js — banner 版型引擎（p5.js 2.x）
// 一則投影片＝一個內容檔（slide，見 slides/），內容檔只放文字、數字、連結與樣式選擇；本檔只管「怎麼畫」。
// 改一則只要改那一則的內容檔；改版型才動本檔。本檔不含任何單位名稱、標誌或數字，可公開。
//
// 內容檔的格式（一個檔一則）：
//   (window.CAROUSEL_SLIDES = window.CAROUSEL_SLIDES || []).push({
//     id: '2026-sci', kit: 'banner', layout: 'number',        // number（大數字＋右側圖形）| stamp（大字章＋名稱＋排名列）
//     href: 'https://…', target: '_blank',                     // 點投影片前往的網址；_blank 另開、_self 原地開
//     still: { zh: '/…/a.png', en: '/…/a-en.png' },           // 播不了時顯示的最後一格圖片
//     logo: { d: 'M…', w: 58.88, h: 37.4 },                    // 左上標誌（SVG 路徑，evenodd 填色），可省略
//     style: { enter: 'rise', motif: 'ring', order: 'info', theme: 'light' },
//     zh: { title, kicker, hero, decimals, unit, label, main, sub, motif: { type: 'ring', value: 67 } },
//     en: { …同上…, copy: { eyebrow, title, lead } },           // copy：掛載模式跟著換的網頁文字
//   });
//   stamp 版面的語言欄位：{ title, kicker, stamp, name, tag, bottom }
//
// 單獨預覽：先載入 p5、本檔、內容檔，再呼叫 CAROUSEL_KITS.banner.preview()。
// 預覽按鍵：空白鍵 暫停、R 重播、L 中英切換、D 深淺色、E 換進場樣式、M 換圖形樣式、O 換出現順序、
//          1–9 換第幾則、S 存 PNG、G 存 GIF。
(function () {
  'use strict';
  const DEF = {
    size: [1920, 1080],
    fps: 30,               // 預設以畫格計時，GIF 輸出才會每格一致；輪播裡播放器改用實際時間（params.clock = 'wall'）
    hold: 4.0,             // 單獨預覽時動畫跑完後停留秒數
    minHold: 1.5,          // 指定 within（固定秒數）時，最後一格至少停這麼久
    font: 'Noto Sans TC, Microsoft JhengHei, PingFang TC, sans-serif',
    themes: {
      light: { bg: '#fff8f8', ink: '#241814', red: '#e80010', blue: '#1074b8', rule: '#b4b4b8', track: '#f0e4e4' },
      dark:  { bg: '#241814', ink: '#fff8f8', red: '#ff3341', blue: '#4c94c8', rule: '#585050', track: '#3a2c28' },
    },
    // 出現順序（每一段 [開始秒數, 長度]）
    // info（預設）照資訊層級：
    //   層級 0 框架：標誌、藍線（很快，只是開場）
    //   層級 1 出處：眉標（這是哪一項成果）
    //   層級 2 主角：大數字，數完才出單位與說明（stamp 版面：大字章、名稱）
    //   層級 3 排名：灰線分隔後出主標（stamp 版面：排名列）
    //   層級 4 補充：副標與右側佐證圖形一起出（圖形畫的就是副標的數字）；stamp 版面的標語最後
    //   原則：同一層級一起出、上一層級出完下一層級才開始；裝飾線跟著它分隔的資訊出，不搶在前面。
    // layout：第一版，大致由上往下（右側圖形在單位之前、標語在排名之前），留著比較用。
    orders: {
      info:   { eye: [0.0, 0.6], rule: [0.15, 0.7], kicker: [0.35, 0.6], hero: [0.8, 1.2], unit: [1.7, 0.5],
                rule2: [2.1, 0.5], main: [2.2, 0.6], sub: [2.8, 0.6], motif: [2.8, 1.2], tag: [3.0, 0.6] },
      layout: { eye: [0.0, 0.7], kicker: [0.3, 0.7], rule: [0.6, 0.9], hero: [1.0, 1.4], unit: [1.8, 0.6],
                motif: [1.6, 1.8], tag: [2.2, 0.6], rule2: [2.4, 0.7], main: [2.7, 0.7], sub: [3.1, 0.6] },
    },
  };

  // 可選樣式：同一版面、同一時間點，只換出場方式（第一個是預設）
  const STYLES = {
    enter: {
      rise:  '淡入上浮（原版）',
      fade:  '純淡入',
      wipe:  '由左往右擦出',
      type:  '打字機（逐字出現＋紅色游標）',
      slide: '由側邊滑入',
      zoom:  '由小放大',
      blur:  '由模糊變清楚',
    },
    motif: {
      ring:  { ring: '圓環百分比（原版）', gauge: '半圓儀表', waffle: '百格點陣' },
      bars:  { bars: '長條比較（原版）', line: '折線成長', dots: '點數累加' },
      tower: { tower: '逐層蓋高（原版）', outline: '外框描線', stack: '樓層落下堆疊' },
    },
    order: { info: '照資訊層級（預設）', layout: '第一版（由上往下）' },
  };

  // ── 字數上限（2026-12-02 實測後訂）────────────────────────────────────────────
  // 1. 畫布一律 1920×1080，播放器整張等比縮放，所以「突出版面」只會發生在畫布裡面：字太長時會自動縮小字級，
  //    字級就和其他則不一致。上限＝不必縮字的最長長度；縮到 minScale 以下視為超過，要改寫。
  // 2. 字寬實測（粗體，每 1 個字級）：中文全形 1.00；數字 0.59；英文大寫平均 0.68、小寫 0.55、一般英文句子 0.49；
  //    三種常見中文字型差不到 3%。「字數」用中文全形計，半形英數兩個算一個字；英文以一般句子計。
  // 3. number 版面各欄位（字級、字距、可用寬度都是畫布上的 px）：
  //      眉標 kicker  40px／字距 4／寬 1160 → 中文 26 字、英文約 44 字元
  //      主標 main    76px／字距 2／寬 1320 → 中文 16 字、英文約 30 字元
  //      副標 sub     44px／字距 2／寬 1320 → 中文 28 字、英文約 50 字元
  //      說明 label   48px／字距 2／寬  560 → 中文每行 11 字、英文每行約 19 字元，最多 2 行（\n 分行）
  //      大數字 hero 300px：數字加單位或說明之後，右側圖形至少要留 motifMin 寬
  //    stamp 版面字級由框高決定、字距撐滿框寬，上限是「框高字級下排得下」的字數：
  //      眉標 20 字、名稱 6 字、標語 16 字、排名列 17 字（中文全形；英文約 36、11、29、31 字元）
  // 4. 手機上的實際字級（畫布縮放比例）：寬 320 是 0.165、360 是 0.186、390 是 0.202、平板直 768 是 0.388、
  //    筆電 1366 是 0.707、1920 寬是 0.996。副標 44px 在手機只剩 7–9px，所以重要的排名放主標，副標放補充。
  // 5. 掛載模式跟著換的網頁文字（copy）：上限是「換到這一則時，掛載區不會比第一則高」，否則下方內容會跳動。
  //    實測 320–2560 寬共 11 種尺寸，最緊的是寬 768–1024 的上下排版：eyebrow ≤ 32、title ≤ 30、lead ≤ 200 字元。
  const LIMITS = {
    minScale: 0.8,
    fields: {
      kicker: { size: 40, spacing: 4, maxW: 1160, name: '眉標' },
      main:   { size: 76, spacing: 2, maxW: 1320, name: '主標' },
      sub:    { size: 44, spacing: 2, maxW: 1320, name: '副標' },
      label:  { size: 48, spacing: 2, maxW: 560, lines: 2, name: '說明' },
    },
    motifMin: 216,
    copy: { eyebrow: 32, title: 30, lead: 200 },
  };

  // number 版面（內容留在 x 300–1620、y 170–910；四邊留給網頁的頁首、箭頭與圓點）
  // 對齊：左緣一律 x0、右緣一律 x1（含右側圖形）；大數字字級固定 300。
  const L = { x0: 300, x1: 1620, logoY: 212, ruleY: 282, heroY: 604, rule2Y: 668, mainY: 778, subY: 858,
              heroRef: '2.98', heroMin: 300, heroMax: 300, gutter: 110, capRatio: 0.72, labelMax: 560 };
  // stamp 版面（座標由原圖量得）
  const R = { logo: [200, 222, 310, 290], redLine: [200, 332, 311], blueLine: [334, 1718, 310], kicker: [964, 238, 1712, 274],
              stamp: [270, 384, 562, 682], name: [616, 406, 1650, 566], tag: [616, 608, 1650, 670], grey: [256, 1664, 720],
              bottom: [270, 758, 1650, 834] };

  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeOutBack = (x) => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const linear = (x) => x;
  const animEnd = (T) => Math.max(...Object.values(T).map(([s, d]) => s + d));
  const firstKey = (o) => Object.keys(o)[0];
  const say = (m) => { if (typeof console !== 'undefined') console.warn('[cb-kit-banner] ' + m); };

  // p：p5 實例；def：內容檔；params：{ lang, theme, enter, motif, order, within, clock, loop, check, standalone, list }
  //   within：這一則在輪播停留的秒數。動畫照比例加快，保證在 within − minHold 秒內播完、最後一格至少停 minHold 秒，
  //           輪播換下一則時不會切在動畫中間。不給就照原速、停 hold 秒。
  //   clock：'wall' 用實際時間（電腦慢、掉格時動畫照樣準時播完）；預設 'frame' 用畫格（GIF 輸出用）。
  // 回傳在 p.slide：seek、restart、duration、animEnd、stillTime、title、copy、report、style
  function sketch(p, def, params = {}) {
    let S = def, lang = params.lang === 'en' ? 'en' : 'zh';
    const pick = (o, k, list, dflt) => (list[o[k]] !== undefined ? o[k] : dflt);
    const st0 = S.style || {};
    let theme = DEF.themes[params.theme] ? params.theme : DEF.themes[st0.theme] ? st0.theme : 'light';
    let enter = pick(params, 'enter', STYLES.enter, pick(st0, 'enter', STYLES.enter, 'rise'));
    let motifPick = params.motif || st0.motif || '';
    let order = pick(params, 'order', DEF.orders, pick(st0, 'order', DEF.orders, 'info'));
    const loopIt = params.loop !== false;
    const standalone = !!params.standalone;
    const showCheck = params.check === true || params.check === '1' || (standalone && params.check !== '0' && params.check !== false);
    let f0 = 0, m0 = 0, logoPath = null, paused = false, G = null, layoutFor = '', report = [];
    const within = +params.within > 0 ? +params.within : 0;
    const wall = params.clock === 'wall';
    let T, span, k;
    function timeline() {
      T = DEF.orders[order]; span = animEnd(T);
      k = within ? Math.min(1, (within - DEF.minHold) / span) : 1;
      if (k < 0.35) { say('within ' + within + ' 秒太短，動畫至少要 ' + (span * 0.35 + DEF.minHold).toFixed(1) + ' 秒'); k = 0.35; }
      slide.duration = within ? Math.max(within, span * k + DEF.minHold) : span * k + DEF.hold;
      slide.animEnd = span * k; slide.stillTime = span * k + 0.2;
    }
    const now = () => wall ? (p.millis() - m0) / 1000 : (p.frameCount - f0) / DEF.fps;
    const prog = (key, ease = easeOutCubic) => { const [s, d] = T[key]; return ease(p.constrain((now() - s * k) / (d * k), 0, 1)); };
    const TX = () => S[lang] || S.zh || S.en;

    const slide = {
      get id() { return S.id; },
      get title() { return TX().title || ''; },
      get copy() { return TX().copy || null; },
      get report() { return report; },
      get style() { return { enter, motif: motifStyle(TX().motif), order, theme, speed: +k.toFixed(2) }; },
      seek(sec) { f0 = p.frameCount - Math.round(sec * DEF.fps); m0 = p.millis() - sec * 1000; p.redraw(); },
      restart() { f0 = p.frameCount; m0 = p.millis(); paused = false; p.loop(); },
    };
    timeline();
    p.slide = slide;

    function motifStyle(M) {
      if (!M) return '';
      const list = STYLES.motif[M.type] || {};
      return list[motifPick] ? motifPick : firstKey(list);
    }
    function makeLogo() { logoPath = S.logo && S.logo.d ? new Path2D(S.logo.d) : null; }

    p.setup = () => {
      p.createCanvas(DEF.size[0], DEF.size[1]);   // 一律 1920×1080；放進任何框都由播放器整張等比縮放
      p.pixelDensity(1);
      p.frameRate(DEF.fps);
      makeLogo();
      f0 = p.frameCount; m0 = p.millis();
    };

    // 放不下就等比縮小字級。字距是固定 px、不跟字級縮放，要先扣掉再算比例
    function fit(str, size, maxW) {
      const w = p.textWidth(str); if (w <= maxW) return;
      const sp = (parseFloat(p.drawingContext.letterSpacing) || 0) * [...str].length;
      p.textSize(size * Math.max(1, maxW - sp) / Math.max(1, w - sp));
    }
    function setText(size, col, align, alpha = 1, spacing = '0px') {
      p.noStroke();
      const c = p.color(col); c.setAlpha(255 * alpha); p.fill(c);
      p.textFont(DEF.font); p.textStyle(p.BOLD); p.textSize(size); p.textAlign(align, p.BASELINE);
      p.drawingContext.letterSpacing = spacing;
    }
    function drawLogo(x, y, w, h, e, col) {
      if (!logoPath) return;
      const s = w / (S.logo.w || 1);   // 依寬度縮放（與原版一致），h 只用來決定張開的中心
      p.push(); p.translate(x, y + h / 2 * (1 - e)); p.scale(s, s * Math.max(e, 0.001));
      p.drawingContext.fillStyle = col; p.drawingContext.fill(logoPath, 'evenodd'); p.pop();
    }

    // ── 進場樣式：k 是時間段名稱，box 是文字外框 [x0, y0, x1, y1]，draw(alpha, dx, dy) 畫在原位 ──
    // base：rise 樣式的位移（各元素各自的方向與距離）、slide 樣式的方向（dir：-1 由左、1 由右）
    function reveal(key, box, base, chars, draw) {
      const tl = prog(key, linear);
      if (tl <= 0) return;
      const t = easeOutCubic(tl), ctx = p.drawingContext, [x0, y0, x1, y1] = box, pad = 24;
      let a = 1, dx = 0, dy = 0, caret = -1;
      ctx.save();
      const clip = (w) => { ctx.beginPath(); ctx.rect(x0 - pad, y0 - pad, Math.max(0, w), (y1 - y0) + 2 * pad); ctx.clip(); };
      switch (enter) {
        case 'fade': a = t; break;
        case 'wipe': clip((x1 - x0 + 2 * pad) * t); break;
        case 'type': {
          const n = Math.max(1, chars), shown = Math.min(n, Math.ceil(tl * n - 1e-6));
          const w = (x1 - x0) * shown / n; clip(w + pad);
          if (tl < 1) caret = x0 + w + 6;
          break;
        }
        case 'slide': a = Math.min(1, t * 1.6); dx = (base.dir || -1) * 140 * (1 - t); break;
        case 'zoom': {
          a = t; const s = 0.7 + 0.3 * easeOutBack(tl), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); break;
        }
        case 'blur': a = t; ctx.filter = 'blur(' + (14 * (1 - t)).toFixed(1) + 'px)'; break;   // 不支援 filter 的瀏覽器只剩淡入
        default: {   // rise：原版
          a = t; const e = base.ease ? prog(key, base.ease) : t;
          dx = (base.dx || 0) * (1 - e); dy = (base.dy || 0) * (1 - e);
        }
      }
      draw(a, dx, dy);
      ctx.restore();
      if (caret >= 0) { p.noStroke(); p.fill(DEF.themes[theme].red); p.rect(caret, y0, 6, y1 - y0); }
    }
    function drawText(key, str, x, y, size, col, align, spacing, maxW, base = {}) {
      setText(size, col, align, 1, spacing);
      if (maxW) fit(str, size, maxW);
      const full = base.full || str;            // 計數中的大數字：外框與字數以最後的數字為準
      const w = p.textWidth(full), sz = p.textSize();
      const bx0 = align === p.RIGHT ? x - w : align === p.CENTER ? x - w / 2 : x;
      reveal(key, [bx0, y - sz * 0.92, bx0 + w, y + sz * 0.2], base, [...full].length, (a, dx, dy) => {
        const c = p.color(col); c.setAlpha(255 * a); p.fill(c);
        p.text(str, x + dx, y + dy);
      });
    }

    // ── 字數檢查：量每個欄位在設計字級下的寬度（console 一定提示；單獨預覽時畫框列出）──
    function measure(str, size, spacing) {
      p.textFont(DEF.font); p.textStyle(p.BOLD); p.textSize(size);
      p.drawingContext.letterSpacing = spacing + 'px';
      const w = p.textWidth(str); p.drawingContext.letterSpacing = '0px'; return w;
    }
    function check(P) {
      const out = [], add = (field, name, need, max, box) => {
        const scale = need > 0 ? Math.min(1, max / need) : 1;
        out.push({ field, name, need: Math.round(need), max: Math.round(max), scale: +scale.toFixed(2),
                   status: scale >= 1 ? 'ok' : scale >= LIMITS.minScale ? 'shrink' : 'over', box });
      };
      if (S.layout === 'stamp') {
        [['kicker', '眉標', P.kicker], ['name', '名稱', P.name], ['tag', '標語', P.tag], ['bottom', '排名列', P.bottom]].forEach(([f, n, s]) => {
          const b = R[f], m = boxMetrics(s || '', b[1], b[3]);
          add(f, n, m.w, b[2] - b[0], b);
        });
      } else {
        const F = LIMITS.fields;
        add('kicker', F.kicker.name, measure(P.kicker, F.kicker.size, F.kicker.spacing), F.kicker.maxW, [L.x1 - F.kicker.maxW, L.logoY - 40, L.x1, L.logoY + 20]);
        add('main', F.main.name, measure(P.main, F.main.size, F.main.spacing), F.main.maxW, [L.x0, L.mainY - 76, L.x1, L.mainY + 20]);
        add('sub', F.sub.name, measure(P.sub, F.sub.size, F.sub.spacing), F.sub.maxW, [L.x0, L.subY - 44, L.x1, L.subY + 12]);
        const lines = (P.label || '').split('\n');
        lines.forEach((t, i) => add('label' + (i + 1), F.label.name + '第 ' + (i + 1) + ' 行', measure(t, F.label.size, F.label.spacing), F.label.maxW, null));
        if (lines.length > F.label.lines) add('labelLines', '說明行數', lines.length, F.label.lines, null);
        const g = layout(P);
        add('motif', '右側圖形寬度', LIMITS.motifMin, Math.max(0, g.box.x1 - g.box.x0), [g.box.x0, g.box.y0, g.box.x1, g.box.y1]);
      }
      if (P.copy) Object.keys(LIMITS.copy).forEach((c) => {
        add('copy.' + c, '網頁文字 ' + c + '（字元）', (P.copy[c] || '').length, LIMITS.copy[c], null);
        const last = out[out.length - 1]; if (last.status !== 'ok') last.status = 'over';   // 網頁文字會換行、不會縮字：超過就是超過
      });
      const bad = out.filter((r) => r.status !== 'ok');
      if (bad.length) say(S.id + '（' + lang + '）字數超過上限：' +
        bad.map((r) => r.name + ' ' + r.need + '／' + r.max + (r.status === 'over' ? '（要改寫）' : '（會縮到 ' + Math.round(r.scale * 100) + '%）')).join('；'));
      return out;
    }

    // 量字寬，算出大數字字級與右側圖形的範圍
    function layout(P) {
      p.textFont(DEF.font); p.textStyle(p.BOLD);
      p.drawingContext.letterSpacing = '0px';
      p.textSize(L.heroMin);
      const hs = (P.prefix || '') + (+P.hero).toFixed(P.decimals || 0);
      const ref = p.textWidth(L.heroRef), own = p.textWidth(hs);
      const heroSize = p.constrain(L.heroMin * ref / own, L.heroMin, L.heroMax);
      p.textSize(heroSize); const numW = p.textWidth(hs);
      p.textSize(130); const unitW = p.textWidth(P.unit || '');
      p.textSize(48); p.drawingContext.letterSpacing = '2px';
      const labelW = Math.min(Math.max(...(P.label || '').split('\n').map((t) => p.textWidth(t))), L.labelMax) + 6;
      p.drawingContext.letterSpacing = '0px';
      const blockEnd = L.x0 + numW + 36 + Math.max(unitW, labelW);
      return { heroSize, numW, box: { x0: blockEnd + L.gutter, x1: L.x1, y0: L.heroY - heroSize * L.capRatio, y1: L.heroY } };
    }

    p.draw = () => {
      if (loopIt && now() > slide.duration) { f0 = p.frameCount; m0 = p.millis(); }
      const C = DEF.themes[theme], P = TX(), key = S.id + '/' + lang;
      if (layoutFor !== key) { G = S.layout === 'stamp' ? null : layout(P); report = check(P); layoutFor = key; }
      if (S.layout === 'stamp') drawStamp(C, P); else drawNumber(C, P);
      if (showCheck) drawCheck();
    };

    function drawNumber(C, P) {
      p.background(C.bg);
      drawLogo(L.x0, L.logoY - 33, 104, 66, prog('eye'), C.red);                        // 1. 標誌張開
      drawText('kicker', P.kicker, L.x1, L.logoY + 14, 40, C.blue, p.RIGHT, '4px', L.x1 - L.x0 - 160, { dx: 30, dir: 1 });   // 2. 眉標
      p.stroke(C.blue); p.strokeWeight(4); p.noFill();                                    // 3. 藍線
      p.line(L.x0, L.ruleY, L.x0 + (L.x1 - L.x0) * prog('rule'), L.ruleY);
      p.noStroke();
      const h = prog('hero'), full = (P.prefix || '') + (+P.hero).toFixed(P.decimals || 0);   // 4. 大數字由 0 數上去（排名 count: false 只淡入）
      const hs = (P.prefix || '') + (P.hero * (P.count === false ? 1 : h)).toFixed(P.decimals || 0);
      drawText('hero', hs, L.x0, L.heroY, G.heroSize, C.red, p.LEFT, '0px', 0, { dy: 40, full });
      const ux = L.x0 + G.numW + 36;                                                      // 5. 單位與說明
      if (P.unit) drawText('unit', P.unit, ux, L.heroY - 92, 130, C.ink, p.LEFT, '0px', 0, { dy: 20, ease: easeOutBack });
      const lines = (P.label || '').split('\n');
      lines.forEach((t, i) => drawText('unit', t, ux + 6, L.heroY - 12 - (lines.length - 1 - i) * 62, 48, C.blue, p.LEFT, '2px', L.labelMax));
      if (P.motif) drawMotif(P.motif, C, prog('motif'));                                 // 6. 右側圖形
      p.stroke(C.rule); p.strokeWeight(2);                                                // 7. 灰線
      p.line(L.x0, L.rule2Y, L.x0 + (L.x1 - L.x0) * prog('rule2'), L.rule2Y);
      p.noStroke();
      drawText('main', P.main, L.x0, L.mainY, 76, C.ink, p.LEFT, '2px', L.x1 - L.x0, { dy: 30 });   // 8. 主標與副標
      drawText('sub', P.sub, L.x0, L.subY, 44, C.blue, p.LEFT, '2px', L.x1 - L.x0, { dy: 20 });
    }

    function drawCheck() {
      const bad = report.filter((r) => r.status !== 'ok');
      if (!bad.length) return;
      const ctx = p.drawingContext;
      ctx.save(); ctx.setLineDash([14, 10]); ctx.letterSpacing = '0px';
      bad.forEach((r) => { if (r.box) { p.noFill(); p.stroke(r.status === 'over' ? '#e80010' : '#f0a000'); p.strokeWeight(4); p.rect(r.box[0], r.box[1], r.box[2] - r.box[0], r.box[3] - r.box[1]); } });
      ctx.restore();
      p.noStroke(); p.textFont(DEF.font); p.textStyle(p.BOLD); p.textSize(26); p.textAlign(p.LEFT, p.BASELINE);
      const msg = bad.map((r) => r.name + (r.status === 'over' ? ' 超過，要改寫' : ' 會縮到 ' + Math.round(r.scale * 100) + '%') + '（' + r.need + '／' + r.max + '）');
      const y0 = 1080 - 20 - msg.length * 34;
      p.fill(255, 255, 255, 225); p.rect(16, y0 - 34, 1100, msg.length * 34 + 22);
      msg.forEach((m, i) => { p.fill(bad[i].status === 'over' ? '#e80010' : '#b06e00'); p.text('字數檢查：' + m, 30, y0 + i * 34); });
    }

    // 依框放字：字級由框高決定（量實際字形外框），字距撐到框寬；放不下就縮小、垂直置中
    function boxMetrics(str, y0, y1) {
      const ctx = p.drawingContext;
      p.textFont(DEF.font); p.textStyle(p.BOLD); p.textAlign(p.LEFT, p.BASELINE); ctx.letterSpacing = '0px';
      p.textSize(100);
      let m = ctx.measureText(str);
      const size = 100 * (y1 - y0) / Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
      p.textSize(size); m = ctx.measureText(str);
      return { size, m, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight };
    }
    function boxText(str, x0, y0, x1, y1, col, key, base = {}, opt = {}) {
      if (!str) return;
      const ctx = p.drawingContext;
      let { size, m, w } = boxMetrics(str, y0, y1);
      if (w > x1 - x0) { size *= (x1 - x0) / w; p.textSize(size); m = ctx.measureText(str); w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; }
      const chars = [...str].length, align = opt.align || 'left';
      const spacing = align === 'left' && chars > 1 ? Math.max(0, ((x1 - x0) - w) / (chars - 1)) : 0;
      const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, top = y0 + ((y1 - y0) - h) / 2;
      const x = align === 'right' ? x1 - w + m.actualBoundingBoxLeft : align === 'center' ? x0 + ((x1 - x0) - w) / 2 + m.actualBoundingBoxLeft : x0 + m.actualBoundingBoxLeft;
      const paint = (a, dx, dy) => {
        p.textSize(size); ctx.letterSpacing = spacing + 'px';
        const c = p.color(col); c.setAlpha(255 * a); p.fill(c); p.noStroke();
        p.text(str, x + dx, top + m.actualBoundingBoxAscent + dy);
        ctx.letterSpacing = '0px';
      };
      if (key) reveal(key, [x0, y0, x1, y1], base, chars, paint); else paint(opt.alpha == null ? 1 : opt.alpha, 0, 0);
    }

    function drawStamp(C, P) {
      p.background(C.bg);
      const [lx0, ly0, lx1, ly1] = R.logo;
      drawLogo(lx0, ly0, lx1 - lx0, ly1 - ly0, prog('eye'), C.red);
      const r = prog('rule');   // 紅短線＋藍長線由左畫到右
      p.noStroke(); p.fill(C.red); p.rect(R.redLine[0], R.redLine[2] - 1.5, (R.redLine[1] - R.redLine[0]) * Math.min(1, r * 3), 3);
      p.fill(C.blue); p.rect(R.blueLine[0], R.blueLine[2] - 2, (R.blueLine[1] - R.blueLine[0]) * Math.max(0, (r - 0.15) / 0.85), 4);
      boxText(P.kicker, R.kicker[0], R.kicker[1], R.kicker[2], R.kicker[3], C.blue, 'kicker', { dx: 30, dir: 1 });
      // 大字章：放大落下（各樣式都保留）
      const h = prog('hero', easeOutBack), [sx0, sy0, sx1, sy1] = R.stamp, sc = 1.35 - 0.35 * h;
      p.push(); p.translate((sx0 + sx1) / 2, (sy0 + sy1) / 2); p.scale(sc); p.translate(-(sx0 + sx1) / 2, -(sy0 + sy1) / 2);
      boxText(P.stamp, sx0, sy0, sx1, sy1, C.red, null, {}, { align: 'center', alpha: Math.min(1, prog('hero') * 2) }); p.pop();
      boxText(P.name, R.name[0], R.name[1], R.name[2], R.name[3], C.ink, 'unit', { dx: 40 });
      p.fill(C.rule); p.rect(R.grey[0], R.grey[2] - 1, (R.grey[1] - R.grey[0]) * prog('rule2'), 2);
      boxText(P.bottom, R.bottom[0], R.bottom[1], R.bottom[2], R.bottom[3], C.ink, 'main', { dy: 24 });
      boxText(P.tag, R.tag[0], R.tag[1], R.tag[2], R.tag[3], C.blue, 'tag', { dy: 16 });
    }

    // 右側圖形：一律靠右對齊 x1，上緣對齊大數字頂端，底部落在大數字基線
    function drawMotif(M, C, q) {
      const B = G.box, H = B.y1 - B.y0, W = B.x1 - B.x0, st = motifStyle(M);
      if (M.type === 'ring') {
        if (st === 'gauge') {
          const sw = 26, Rr = Math.max(20, Math.min(H - sw / 2, W / 2 - sw / 2)), cx = B.x1 - Rr - sw / 2, cy = B.y1 - 4;
          p.noFill(); p.strokeCap(p.SQUARE);
          p.stroke(C.track); p.strokeWeight(sw); p.arc(cx, cy, Rr * 2, Rr * 2, p.PI, p.TWO_PI);
          p.stroke(C.red); if (q > 0) p.arc(cx, cy, Rr * 2, Rr * 2, p.PI, p.PI + p.PI * (M.value / 100) * q);
          const ang = p.PI + p.PI * (M.value / 100) * q, nl = Rr - sw * 1.2;
          p.stroke(C.ink); p.strokeWeight(6); p.strokeCap(p.ROUND); p.line(cx, cy, cx + Math.cos(ang) * nl, cy + Math.sin(ang) * nl);
          p.noStroke(); p.fill(C.ink); p.circle(cx, cy, 18);
          const room = H - Rr - sw / 2 - 18;   // 百分比放在半圓上方，不和指針重疊
          setText(Math.round(Math.max(36, Math.min(room * 0.95, Rr * 0.8))), C.ink, p.CENTER, q); p.text(Math.round(M.value * q) + '%', cx, cy - Rr - sw / 2 - 16);
        } else if (st === 'waffle') {
          const side = Math.min(H, W), cell = side / 10, gap = Math.max(3, cell * 0.16), x0 = B.x1 - side, y0 = B.y1 - side;
          const n = Math.round(M.value * q);
          p.noStroke();
          for (let i = 0; i < 100; i++) {
            const col = i % 10, row = 9 - Math.floor(i / 10);
            p.fill(i < n ? C.red : C.track);
            p.rect(x0 + col * cell + gap / 2, y0 + row * cell + gap / 2, cell - gap, cell - gap, 3);
          }
        } else {
          const sw = 26, Rr = Math.min(H, W) / 2 - sw / 2, cx = B.x1 - Rr - sw / 2, cy = B.y0 + H / 2;
          p.noFill(); p.strokeCap(p.SQUARE);
          p.stroke(C.track); p.strokeWeight(sw); p.circle(cx, cy, Rr * 2);
          p.stroke(C.red);
          if (q > 0) p.arc(cx, cy, Rr * 2, Rr * 2, -p.HALF_PI, -p.HALF_PI + p.TWO_PI * (M.value / 100) * q);
          setText(Math.round(Rr * 0.62), C.ink, p.CENTER, q); p.text(Math.round(M.value * q) + '%', cx, cy + Rr * 0.22);
        }
      } else if (M.type === 'bars') {
        const w = Math.min(W, 560), x0 = B.x1 - w;
        const top = B.y0 + 60, maxH = B.y1 - top;   // 留 60 給數字標籤
        if (st === 'line') {
          const pts = [M.from, M.to].map((v, i) => ({ v, x: x0 + w * (i ? 0.86 : 0.14), y: B.y1 - maxH * (v / M.to) }));
          const t = p.constrain(q * 1.3, 0, 1), lt = p.constrain((t - 0.15) / 0.85, 0, 1);
          p.stroke(C.rule); p.strokeWeight(2);
          pts.forEach((pt) => p.line(pt.x, B.y1, pt.x, pt.y));
          p.stroke(C.red); p.strokeWeight(10); p.strokeCap(p.ROUND);
          if (lt > 0) p.line(pts[0].x, pts[0].y, p.lerp(pts[0].x, pts[1].x, easeOutCubic(lt)), p.lerp(pts[0].y, pts[1].y, easeOutCubic(lt)));
          p.noStroke();
          pts.forEach((pt, i) => {
            const r = i ? p.constrain((lt - 0.85) / 0.15, 0, 1) : p.constrain(t / 0.15, 0, 1);
            p.fill(i ? C.red : C.rule); p.circle(pt.x, pt.y, 30 * r);
            setText(56, i ? C.red : C.ink, p.CENTER, r); p.text(pt.v, pt.x, pt.y - 30);
          });
        } else if (st === 'dots') {
          let cols = 10, cell = 0;   // 欄數自動挑：讓點陣盡量填滿框
          for (let c = 6; c <= 40; c++) { const s = Math.min(maxH / Math.ceil(M.to / c), w / c); if (s > cell) { cell = s; cols = c; } }
          const gx0 = B.x1 - cols * cell, n = Math.round(M.to * p.constrain(q * 1.15, 0, 1));
          p.noStroke();
          for (let i = 0; i < M.to; i++) {
            const col = i % cols, row = Math.floor(i / cols);
            p.fill(i < n ? (i < M.from ? C.rule : C.red) : C.track);
            p.circle(gx0 + col * cell + cell / 2, B.y1 - row * cell - cell / 2, cell * 0.72);
          }
          setText(56, n > M.from ? C.red : C.ink, p.RIGHT, Math.min(1, q * 3)); p.text(n, B.x1, B.y0 + 48);
        } else {
          const bw = Math.min(w * 0.3, 150), gap = w - 2 * bw - w * 0.16, bx = (i) => x0 + w * 0.08 + i * (bw + gap);
          [M.from, M.to].forEach((v, i) => {
            const r = p.constrain(q * 1.6 - i * 0.5, 0, 1), hgt = maxH * (v / M.to) * easeOutCubic(r);
            p.noStroke(); p.fill(i === 0 ? C.rule : C.red); p.rect(bx(i), B.y1 - hgt, bw, hgt);
            setText(56, i === 0 ? C.ink : C.red, p.CENTER, r); p.text(v, bx(i) + bw / 2, B.y1 - hgt - 16);
          });
        }
        p.stroke(C.ink); p.strokeWeight(3); p.line(x0, B.y1, x0 + w, B.y1); p.noStroke();
      } else if (M.type === 'tower') {
        const w = W, x0 = B.x0, beamH = 16, beamGap = 14, tx = x0 + 40, tw = w - 80;
        const fh = (H - beamH - beamGap) / M.floors, bodyTop = B.y1 - M.floors * fh, cols = Math.max(4, Math.round(tw / 70));
        const floor = (y, alpha = 1) => {
          const c = p.color(C.blue); c.setAlpha(255 * alpha);
          p.noFill(); p.stroke(c); p.strokeWeight(3); p.rect(tx, y, tw, fh - 6);
          for (let c2 = 1; c2 < cols; c2++) p.line(tx + tw * c2 / cols, y + 4, tx + tw * c2 / cols, y + fh - 10);
        };
        if (st === 'outline') {
          const o = p.constrain(q / 0.55, 0, 1), per = 2 * (tw + (B.y1 - bodyTop)), len = per * easeOutCubic(o);
          const pts = [[tx, B.y1], [tx, bodyTop], [tx + tw, bodyTop], [tx + tw, B.y1]];
          p.noFill(); p.stroke(C.blue); p.strokeWeight(4);
          let left = len;
          for (let i = 0; i < 3 && left > 0; i++) {
            const [ax, ay] = pts[i], [bx, by] = pts[i + 1], seg = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / seg);
            p.line(ax, ay, ax + (bx - ax) * f, ay + (by - ay) * f); left -= seg;
          }
          const fl = p.constrain((q - 0.5) / 0.3, 0, 1);
          for (let i = 0; i < M.floors; i++) floor(B.y1 - (i + 1) * fh, fl);
        } else if (st === 'stack') {
          const u = p.constrain(q * 1.25, 0, 1) * M.floors;
          for (let i = 0; i < M.floors; i++) {
            const r = p.constrain(u - i, 0, 1); if (r <= 0) break;
            floor(B.y1 - (i + 1) * fh - 140 * (1 - easeOutBack(r)), Math.min(1, r * 2));
          }
        } else {
          const shown = M.floors * p.constrain(q * 1.25, 0, 1);
          for (let i = 0; i < Math.floor(shown); i++) floor(B.y1 - (i + 1) * fh);
        }
        const beam = p.constrain((q - 0.8) / 0.2, 0, 1);   // 上梁：紅色大梁最後落下
        if (beam > 0) { p.noStroke(); p.fill(C.red); p.rect(tx, B.y0 - 90 * (1 - easeOutCubic(beam)), tw, beamH); }
        p.stroke(C.ink); p.strokeWeight(3); p.line(x0, B.y1, x0 + w, B.y1); p.noStroke();
      }
    }

    p.keyPressed = () => {
      if (!standalone) return;                          // 輪播裡的按鍵歸播放器
      const key = p.key, cycle = (list, cur) => { const ks = Object.keys(list); return ks[(ks.indexOf(cur) + 1) % ks.length]; };
      const list = params.list || [];
      if (key === ' ') { paused = !paused; if (paused) p.noLoop(); else p.loop(); }
      else if (key === 'r' || key === 'R') slide.restart();
      else if (key === 'l' || key === 'L') { lang = lang === 'zh' ? 'en' : 'zh'; slide.restart(); }
      else if (key === 'd' || key === 'D') theme = theme === 'light' ? 'dark' : 'light';
      else if (key === 'e' || key === 'E') { enter = cycle(STYLES.enter, enter); slide.restart(); say('進場：' + enter); }
      else if (key === 'o' || key === 'O') { order = cycle(DEF.orders, order); timeline(); slide.restart(); say('順序：' + order); }
      else if (key === 'm' || key === 'M') { const M = TX().motif; if (M) { motifPick = cycle(STYLES.motif[M.type], motifStyle(M)); slide.restart(); say('圖形：' + motifPick); } }
      else if (/^[1-9]$/.test(key) && list[+key - 1]) { S = list[+key - 1]; makeLogo(); slide.restart(); }
      else if (key === 's' || key === 'S') p.saveCanvas(`${S.id}_${lang}_${enter}`, 'png');
      else if (key === 'g' || key === 'G') { slide.restart(); p.saveGif(`${S.id}_${lang}_${enter}`, slide.duration); }
      return false;
    };
  }

  sketch.STYLES = STYLES;
  sketch.LIMITS = LIMITS;
  sketch.DEF = DEF;
  // 單獨預覽：放最後一則（或 opts.id），網址參數 lang、theme、enter、motif、order、within、check 可覆寫
  sketch.preview = function (opts = {}) {
    const list = window.CAROUSEL_SLIDES || [];
    const def = (opts.id && list.find((s) => s.id === opts.id)) || list[list.length - 1];
    if (!def || typeof p5 === 'undefined') { say('沒有內容檔或沒有 p5'); return null; }
    const q = new URLSearchParams(location.search), g = (k) => q.get(k) || undefined;
    const params = Object.assign({ lang: g('lang'), theme: g('theme'), enter: g('enter'), motif: g('motif'), order: g('order'),
      within: g('within'), clock: g('clock'), check: g('check') }, opts, { standalone: true, list });
    return new p5((p) => sketch(p, def, params), opts.host);
  };
  (window.CAROUSEL_KITS = window.CAROUSEL_KITS || {}).banner = sketch;
})();
