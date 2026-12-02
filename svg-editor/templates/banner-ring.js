// Banner template: big number + ring (percentage). One file = one slide.
// Edit the text below and press Ctrl+Enter. Keys in the preview: L zh/en, E entrance style, M graphic style,
// O order, D dark, R replay, S save PNG, G save GIF. Text that is too long gets a dashed box and a note.
// Styles: enter = rise | fade | wipe | type | slide | zoom | blur; motif (ring) = ring | gauge | waffle;
// order = info (by importance) | layout (top to bottom). The canvas is always 1920 x 1080.
// href / target: where a click on this slide goes in the carousel (_blank new window, _self same window).
// still: image shown when the animation cannot play (save it with S at the end of the animation).
(window.CAROUSEL_SLIDES = window.CAROUSEL_SLIDES || []).push({
  id: 'sample-ring', kit: 'banner', layout: 'number',
  href: '', target: '_blank',
  still: { zh: '', en: '' },
  style: { enter: 'rise', motif: 'ring', order: 'info', theme: 'light' },
  logo: { d: 'M18,0a18,18 0 1,0 0.01,0ZM18,7a11,11 0 1,1 -0.01,0ZM12,12h12v12h-12Z', w: 36, h: 36 },
  zh: {
    title: '2025 論文人均值 2.98 篇，連續四年同類第 1 名（範例）',
    kicker: '2025　論文成果（範例）',
    hero: 2.98, decimals: 2, unit: '篇', label: '論文人均值',
    main: '連續四年同類第 1 名',
    sub: '頂尖期刊比例 67%　全體第 3 名',
    motif: { type: 'ring', value: 67 },
  },
  en: {
    title: '2.98 papers per faculty member in 2025, No. 1 in its group for 4 years (sample)',
    kicker: '2025　Publications (sample)',
    hero: 2.98, decimals: 2, unit: '', label: 'papers\nper faculty',
    main: 'No. 1 in its group for 4 years',
    sub: 'Top journals: 67% · No. 3 overall',
    motif: { type: 'ring', value: 67 },
  },
});
