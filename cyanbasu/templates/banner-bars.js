// Banner template: big number + two bars (before / after). One file = one slide.
// Keys in the preview: L zh/en, E entrance style, M graphic style, O order, D dark, R replay, S PNG, G GIF.
// motif (bars) = bars | line | dots; set from / to to the two numbers being compared.
(window.CAROUSEL_SLIDES = window.CAROUSEL_SLIDES || []).push({
  id: 'sample-bars', kit: 'banner', layout: 'number',
  href: '', target: '_blank',
  still: { zh: '', en: '' },
  style: { enter: 'rise', motif: 'bars', order: 'info', theme: 'light' },
  logo: { d: 'M18,0a18,18 0 1,0 0.01,0ZM18,7a11,11 0 1,1 -0.01,0ZM12,12h12v12h-12Z', w: 36, h: 36 },
  zh: {
    title: '2025 專利申請 86 件，同類第 2 名（範例）',
    kicker: '2025　專利申請（範例）',
    hero: 86, decimals: 0, unit: '件', label: '專利累計申請',
    main: '申請件數同類第 2 名',
    sub: '獲證件數由 49 件成長至 83 件',
    motif: { type: 'bars', from: 49, to: 83 },
  },
  en: {
    title: '86 patent applications in 2025, No. 2 in its group (sample)',
    kicker: '2025　Patents (sample)',
    hero: 86, decimals: 0, unit: '', label: 'patent\napplications',
    main: 'No. 2 in its group',
    sub: 'Patents granted: up from 49 to 83',
    motif: { type: 'bars', from: 49, to: 83 },
  },
});
