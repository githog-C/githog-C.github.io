// Banner template: big number + building that rises floor by floor. One file = one slide.
// Keys in the preview: L zh/en, E entrance style, M graphic style, O order, D dark, R replay, S PNG, G GIF.
// motif (tower) = tower | outline | stack; floors = number of floors drawn.
(window.CAROUSEL_SLIDES = window.CAROUSEL_SLIDES || []).push({
  id: 'sample-tower', kit: 'banner', layout: 'number',
  href: '', target: '_blank',
  still: { zh: '', en: '' },
  style: { enter: 'rise', motif: 'tower', order: 'info', theme: 'light' },
  logo: { d: 'M18,0a18,18 0 1,0 0.01,0ZM18,7a11,11 0 1,1 -0.01,0ZM12,12h12v12h-12Z', w: 36, h: 36 },
  zh: {
    title: '投入 32 億新建大樓，預計 2027 年完工（範例）',
    kicker: '新建大樓（範例）',
    hero: 32, decimals: 0, unit: '億', label: '投入新建',
    main: '13,968 坪',
    sub: '2026 上梁　預計 2027 年完工',
    motif: { type: 'tower', floors: 9 },
  },
  en: {
    title: 'A 3.2-billion new building, scheduled for completion in 2027 (sample)',
    kicker: 'New building (sample)',
    hero: 3.2, decimals: 1, unit: '', label: 'billion\ninvested',
    main: '46,175 m²',
    sub: 'Topping-out 2026 · Completion 2027',
    motif: { type: 'tower', floors: 9 },
  },
});
