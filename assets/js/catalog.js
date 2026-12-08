window.PORTAL_GAMES = [
  {
    id: 'beer-pour',
    rank: 1,
    hot: true,
    category: 'タイミング系',
    title: '黄金比率ビール注ぎ',
    tag: 'タイミング / 泡物理',
    description: '泡が引いたあとの液面を目標ライン手前 -5.0%〜0.0% に止めよう。',
    url: './games/beer-pour/index.html',
    thumbBg: 'linear-gradient(135deg, #fef3c7 0%, #f59e0b 100%)',
    thumbFg: '#451a03',
    glyph: '🍺'
  },
  {
    id: 'just-slash',
    rank: 2,
    hot: true,
    category: '反射神経系',
    title: '極限ジャスト居合斬り',
    tag: 'ヒットストップ',
    description: '赤いゾーンに入った瞬間に一刀両断。連続成功で倍率が伸びる。',
    url: './games/just-slash/index.html',
    thumbBg: 'linear-gradient(135deg, #ffe4e6 0%, #f43f5e 100%)',
    thumbFg: '#4c0519',
    glyph: '⚔️'
  },
  {
    id: 'chicken-dice',
    rank: 3,
    hot: false,
    category: '確率・判断系',
    title: '倍プッシュ・ダイス',
    tag: 'チキンレース',
    description: '1が出たら没収、目標ピタリなら10倍。どこで止めるか見極めよう。',
    url: './games/chicken-dice/index.html',
    thumbBg: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 100%)',
    thumbFg: '#082f49',
    glyph: '🎲'
  }
];

window.PortalRank = {
  getSortedGames() {
    return [...(window.PORTAL_GAMES || [])].sort((a, b) => a.rank - b.rank);
  },
  getRankBadge(game) {
    if (game.hot) {
      return { text: '🔥HOT！', type: 'hot' };
    }
    if (game.rank === 1) {
      return { text: '🏆人気1位', type: 'rank-1' };
    }
    if (game.rank === 2) {
      return { text: '2位', type: 'rank-2' };
    }
    if (game.rank === 3) {
      return { text: '3位', type: 'rank-3' };
    }
    return { text: `${game.rank}位`, type: 'rank-other' };
  }
};
