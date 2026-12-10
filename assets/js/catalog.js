window.PORTAL_GAMES = [
  {
    id: 'beer-pour',
    rank: 1,
    hot: true,
    category: 'タイミング系',
    title: '黄金比率ビール注ぎ',
    tag: 'タイミング ぴったり',
    description: '泡が引いたあとの液面を目標ライン手前 -5.0%〜0.0% に止めよう。',
    url: './games/beer-pour/index.html',
    streakKey: 'beer_pour_best_streak_v1',
    streakUnit: '連続',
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
    tag: 'タイミング 爽快',
    description: '赤いゾーンに入った瞬間に一刀両断。連続成功で倍率が伸びる。',
    url: './games/just-slash/index.html',
    streakKey: 'just_slash_best_streak_v1',
    streakUnit: '連続',
    thumbBg: 'linear-gradient(135deg, #ffe4e6 0%, #f43f5e 100%)',
    thumbFg: '#4c0519',
    glyph: '⚔️'
  },
  {
    id: 'chicken-dice',
    rank: 2,
    hot: true,
    category: 'ギャンブル',
    title: 'チキンダイス',
    tag: '目標値〜-3を狙う3Dチキンレース・ダイス',
    description: '持ち金100からスタート！3Dダイスを振り、目標値〜-3の範囲で止めろ。ぴったり勝利で超高配当＆連続ゾロ目ボーナス！',
    url: './games/chicken-dice/index.html',
    streakKey: 'chicken_dice_best_streak_v1',
    streakUnit: '円',
    thumbBg: '#1a140e',
    thumbFg: '#fbbf24',
    glyph: '🎲'
  },
  {
    id: 'animal-slide-5x5',
    rank: 4,
    hot: true,
    category: 'パズル',
    title: '5×5 どうぶつスライド',
    tag: 'パズル',
    description: 'ピースを揃えると1枚の動物イラスト（またはUPした1枚の絵）が完成する5×5スライドパズル！',
    url: './games/animal-slide-5x5/index.html',
    streakKey: 'animal_slide_5x5_best_streak_v1',
    streakUnit: '秒',
    thumbBg: '#1a140e',
    thumbFg: '#fbbf24',
    glyph: '🐾'
  },
  {
    id: '2048puzzle',
    rank: 5,
    hot: true,
    category: 'パズル',
    title: '2048パズル',
    tag: 'パズル',
    description: '上下左右スライド・矢印・WASDで同じ数字を合体！数字が増えるほどタイルが濃く染まる4×4パズル。',
    url: './games/2048puzzle/index.html',
    streakKey: '2048puzzle_best_streak_v1',
    streakUnit: '点',
    thumbBg: '#1a140e',
    thumbFg: '#fbbf24',
    glyph: '🔢'
  },
  {
    id: 'swing-hero',
    rank: 6,
    hot: true,
    category: 'アクション',
    title: 'SWING HERO',
    tag: '最寄りの回転軸にひもを絡ませ振子スウィング＆大ジャンプ！',
    description: '押している間は最寄りの回転軸にひもを絡ませて振子スウィング！離した瞬間の勢いで飛び、ゴールゲートやボーナスリングを突破しろ！',
    url: './games/swing-hero/index.html',
    streakKey: 'swing_hero_best_streak_v1',
    streakUnit: 'm',
    thumbBg: '#14100c',
    thumbFg: '#fbbf24',
    glyph: '🕸️'
  }
];

window.PortalCatalog = {
  getAllGames() {
    return (window.PORTAL_GAMES || []).map((g) => ({
      ...g,
      url: g.url || `./games/${g.id}/index.html`,
      streakKey: g.streakKey || `${g.id.replace(/[^a-zA-Z0-9]/g, '_')}_best_streak_v1`,
      streakUnit: g.streakUnit || g.unit || '連続'
    }));
  },
  getSortedGames() {
    return this.getAllGames().sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  },
  getGameById(id) {
    return this.getAllGames().find((g) => g.id === id) || null;
  },
  getRankBadge(game) {
    if (game.hot) return { text: '🔥HOT！', type: 'hot' };
    if (game.rank === 1) return { text: '🏆人気1位', type: 'rank-1' };
    if (game.rank === 2) return { text: '2位', type: 'rank-2' };
    if (game.rank === 3) return { text: '3位', type: 'rank-3' };
    return { text: `${game.rank}位`, type: 'rank-other' };
  }
};

// 既存コード互換用エイリアス
window.PortalRank = {
  getSortedGames: () => window.PortalCatalog.getSortedGames(),
  getRankBadge: (game) => window.PortalCatalog.getRankBadge(game)
};
