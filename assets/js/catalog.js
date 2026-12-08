window.PORTAL_GAMES = [
  {
    id: 'beer-pour',
    title: '黄金比率ビール注ぎ',
    badge: 'DOPAMINE',
    tag: 'タイミング / 泡物理',
    description: '泡が引いたあとの液面を目標ライン手前 -5.0%〜0.0% に止めろ。超過は即アウト。',
    url: './games/beer-pour/index.html',
    shareUrl: 'https://pop-game-portal.pages.dev/games/beer-pour/',
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.16)',
    glyph: '🍺'
  },
  {
    id: 'just-slash',
    title: '極限ジャスト居合斬り',
    badge: 'HITSTOP',
    tag: '反射神経 / 倍率インフレ',
    description: '赤い判定ゾーンに入った瞬間に一刀両断。連続ジャストで倍率と斬撃が暴走する。',
    url: './games/just-slash/index.html',
    shareUrl: 'https://pop-game-portal.pages.dev/games/just-slash/',
    accent: '#f43f5e',
    accentSoft: 'rgba(244, 63, 94, 0.16)',
    glyph: '⚔️'
  },
  {
    id: 'chicken-dice',
    title: '倍プッシュ・ダイス',
    badge: 'HIGH RISK',
    tag: 'チキンレース / 確率',
    description: '目標値に近づけるほど配当アップ。ただし 1 が出たら全額没収、ピタリで10倍。',
    url: './games/chicken-dice/index.html',
    shareUrl: 'https://pop-game-portal.pages.dev/games/chicken-dice/',
    accent: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    glyph: '🎲'
  }
];

window.PortalShare = {
  buildTweetUrl(game, customText) {
    const text = customText || `【${game.title}】で遊んでるぜ！ #POPGAMEPORTAL`;
    const targetUrl = game.shareUrl || window.location.href;
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(targetUrl)}`;
  }
};
