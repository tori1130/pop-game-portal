window.PORTAL_GAMES = [
  {
    id: 'beer-pour',
    title: '黄金比率ビール注ぎ',
    genre: 'タイミング',
    description: '泡が引いたあとの液面をライン手前にピタリと止めろ。',
    url: './games/beer-pour/index.html',
    accent: '#d97706',
    thumbBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
    thumbSvg: `
      <svg viewBox="0 0 240 150" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="82" y="24" width="76" height="104" rx="12" fill="#ffffff" stroke="#b45309" stroke-width="4"/>
        <path d="M158 46 h14 a12 12 0 0 1 12 12 v28 a12 12 0 0 1 -12 12 h-14" fill="none" stroke="#b45309" stroke-width="5"/>
        <rect x="86" y="62" width="68" height="62" rx="8" fill="#f59e0b"/>
        <rect x="86" y="46" width="68" height="20" rx="6" fill="#fffbeb"/>
        <line x1="74" y1="58" x2="166" y2="58" stroke="#ef4444" stroke-width="3" stroke-dasharray="6 4"/>
      </svg>
    `
  },
  {
    id: 'just-slash',
    title: '極限ジャスト居合斬り',
    genre: 'ヒットストップ',
    description: '赤いゾーンに入った瞬間に一刀両断。連続成功で倍率アップ。',
    url: './games/just-slash/index.html',
    accent: '#e11d48',
    thumbBg: 'linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)',
    thumbSvg: `
      <svg viewBox="0 0 240 150" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="54" y="24" width="38" height="102" rx="6" fill="rgba(225,29,72,0.18)" stroke="#e11d48" stroke-width="2.5"/>
        <circle cx="73" cy="75" r="16" fill="#f59e0b"/>
        <line x1="36" y1="118" x2="198" y2="30" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
        <line x1="42" y1="122" x2="204" y2="34" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `
  },
  {
    id: 'chicken-dice',
    title: '倍プッシュ・ダイス',
    genre: 'チキンレース',
    description: '目標値に近づけるほど配当上昇。1が出たら没収。',
    url: './games/chicken-dice/index.html',
    accent: '#0284c7',
    thumbBg: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
    thumbSvg: `
      <svg viewBox="0 0 240 150" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <rect x="78" y="33" width="84" height="84" rx="18" fill="#ffffff" stroke="#0284c7" stroke-width="4"/>
        <circle cx="100" cy="55" r="6" fill="#0f172a"/>
        <circle cx="140" cy="55" r="6" fill="#0f172a"/>
        <circle cx="120" cy="75" r="7" fill="#e11d48"/>
        <circle cx="100" cy="95" r="6" fill="#0f172a"/>
        <circle cx="140" cy="95" r="6" fill="#0f172a"/>
      </svg>
    `
  }
];
