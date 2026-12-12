<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>BEER POUR // 黄金比率ビール注ぎ</title>
<script src="https://cdn.tailwindcss.com"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+1p:wght@500;700;900&family=JetBrains+Mono:wght@600;800&display=swap" rel="stylesheet">
<script src="../../assets/js/catalog.js"></script>
<link rel="stylesheet" href="../../assets/game-shell.css">
<script src="../../assets/game-shell.js"></script>
<style>
/* ==========================================================================
BEER POUR GAME-SPECIFIC STYLES
========================================================================== */
:root,
:root[data-theme="dark"] {
  --surface-stage: #1f1812;
  --label-target: #fcd34d;
  --val-target: #fbbf24;
  --label-sub: #e7e5e4;
  --val-current: #fef3c7;
  --reset-link: #fbbf24;
  --beer-gold: #f59e0b;
  --foam-white: #fffbeb;
}

:root[data-theme="light"],
html.light {
  --surface-stage: #16100b;
  --label-target: #92400e;
  --val-target: #b45309;
  --label-sub: #0f172a;
  --val-current: #0f172a;
  --reset-link: #92400e;
  --beer-gold: #f59e0b;
  --foam-white: #fffbeb;
}

.mono-fixed {
  font-family: 'JetBrains Mono', monospace;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Fixed-Height Top Status Header (76px) to Guarantee Zero Layout Shift */
.stat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  width: 100%;
  height: 76px;
}

.stat-card {
  height: 76px;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.verdict-panel {
  background: var(--surface-card);
  border: 1px solid var(--border-card);
  color: var(--text-secondary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

#gameCanvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: pointer;
}

/* Fullscreen Confetti & Gold Coin Overlay Canvas */
#celebrationCanvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 60;
}

/* Fullscreen Dopamine Flash Overlay */
#flashOverlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 55;
  opacity: 0;
  background: radial-gradient(circle at center, rgba(255, 255, 255, 0.95) 0%, rgba(253, 224, 71, 0.75) 55%, rgba(16, 185, 129, 0.45) 100%);
  transition: opacity 0.45s ease-out;
}

/* Tactile Pour Button */
.pour-btn {
  background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
  color: #180f05;
  box-shadow:
    0 5px 0 #92400e,
    0 10px 20px rgba(217, 119, 6, 0.3),
    inset 0 1px 1px rgba(255, 255, 255, 0.65);
  transition: transform 0.06s ease, box-shadow 0.06s ease, filter 0.1s ease;
  touch-action: none;
}

.pour-btn:hover:not(:disabled) {
  filter: brightness(1.06);
}

.pour-btn.pouring,
.pour-btn:active:not(:disabled) {
  transform: translateY(4px);
  box-shadow:
    0 1px 0 #92400e,
    0 4px 10px rgba(251, 191, 36, 0.45);
  background: linear-gradient(180deg, #fde047 0%, #f59e0b 100%);
}

.pour-btn:disabled {
  background: #241c15;
  box-shadow: 0 4px 0 #0d0906;
  color: #78716c;
  cursor: not-allowed;
}

/* Over-the-top Jackpot Rainbow Glow & Bounce Animation */
@keyframes jackpotBounce {
  0% { transform: scale(0.75) translateY(18px); opacity: 0; }
  45% { transform: scale(1.06) translateY(-4px); opacity: 1; }
  70% { transform: scale(0.98) translateY(2px); }
  100% { transform: scale(1) translateY(0); opacity: 1; }
}

@keyframes rainbowBorderGlow {
  0% {
    border-color: #fde047;
    box-shadow: 0 0 24px rgba(253, 224, 71, 0.65), inset 0 0 16px rgba(253, 224, 71, 0.25);
  }
  33% {
    border-color: #34d399;
    box-shadow: 0 0 28px rgba(52, 211, 153, 0.75), inset 0 0 18px rgba(52, 211, 153, 0.25);
  }
  66% {
    border-color: #38bdf8;
    box-shadow: 0 0 28px rgba(56, 189, 248, 0.75), inset 0 0 18px rgba(56, 189, 248, 0.25);
  }
  100% {
    border-color: #fde047;
    box-shadow: 0 0 24px rgba(253, 224, 71, 0.65), inset 0 0 16px rgba(253, 224, 71, 0.25);
  }
}

@keyframes stampSlam {
  0% { transform: scale(2.8) rotate(-18deg); opacity: 0; }
  70% { transform: scale(0.92) rotate(-6deg); opacity: 1; }
  100% { transform: scale(1) rotate(-8deg); opacity: 1; }
}

@keyframes comboBurstSlam {
  0% { transform: scale(3.4) rotate(8deg); opacity: 0; filter: brightness(2.2); }
  55% { transform: scale(0.9) rotate(-3deg); opacity: 1; filter: brightness(1.3); }
  75% { transform: scale(1.08) rotate(2deg); opacity: 1; }
  100% { transform: scale(1) rotate(-2deg); opacity: 1; filter: brightness(1); }
}

@keyframes comboFirePulse {
  0%, 100% {
    box-shadow: 0 0 28px rgba(251, 191, 36, 0.9), 0 0 55px rgba(244, 63, 94, 0.75);
  }
  50% {
    box-shadow: 0 0 42px rgba(253, 224, 71, 1), 0 0 80px rgba(249, 115, 22, 0.95);
  }
}

.jackpot-card {
  animation:
    jackpotBounce 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards,
    rainbowBorderGlow 1.4s linear infinite;
  border-width: 2px;
  background: linear-gradient(145deg, rgba(6, 78, 59, 0.92), rgba(20, 83, 45, 0.95));
}

.jackpot-stamp {
  animation: stampSlam 0.38s cubic-bezier(0.17, 0.89, 0.32, 1.28) forwards;
}

.combo-banner-anim {
  animation:
    comboBurstSlam 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards,
    comboFirePulse 0.85s ease-in-out infinite;
}

@keyframes failDroop {
  0% { transform: scale(1.35) translateY(-16px) rotate(6deg); opacity: 0; }
  45% { transform: scale(0.96) translateY(8px) rotate(-4deg); opacity: 1; }
  75% { transform: scale(1.02) translateY(4px) rotate(-2deg); opacity: 1; }
  100% { transform: scale(1) translateY(10px) rotate(-3deg); opacity: 1; }
}

.failed-stamp-anim {
  animation: failDroop 0.55s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
}

@keyframes failShake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-7px); }
  40% { transform: translateX(7px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}

.fail-card {
  animation: failShake 0.32s ease-in-out;
}
</style>
</head>
<body class="flex flex-col min-h-screen">

<!-- Fullscreen Flash & Celebration Layers -->
<div id="flashOverlay"></div>
<canvas id="celebrationCanvas"></canvas>

<!-- Main Single-Column Focused Stage (ヘッダー・広告余白・次のゲームボタンは game-shell.js が自動生成) -->
<main class="w-full max-w-[440px] mx-auto flex flex-col gap-2.5 px-4 pb-20 z-10">

<!-- Fixed-Height 76px 2-Card Telemetry (Zero Layout Shift) -->
<div class="stat-grid">
<!-- Card 1: Target Line -->
<div class="stat-card">
<span class="text-[11px] font-extrabold leading-none mb-1.5" style="color: var(--label-target);">目標ライン（-5.0%以内）</span>
<span id="targetPercentDisplay" class="mono-fixed text-2xl font-extrabold leading-none" style="color: var(--val-target);">
75.0%
</span>
</div>

<!-- Card 2: Current Liquid / Foam -->
<div class="stat-card">
<span class="text-[11px] font-extrabold leading-none mb-1.5" style="color: var(--label-sub);">液体 / 泡</span>
<div id="currentPercentDisplay" class="mono-fixed text-lg sm:text-xl font-extrabold leading-none" style="color: var(--val-current);">
0.0% / 0.0%
</div>
</div>
</div>

<!-- Beer Mug Canvas Container -->
<div id="canvasWrapper" class="relative w-full h-[350px] sm:h-[380px] rounded-3xl bg-[#16100b] border border-amber-500/20 shadow-2xl overflow-hidden">
<canvas id="gameCanvas"></canvas>

<!-- Clean Floating Status Label -->
<div id="stageBadge" class="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-black/75 border border-amber-400/25 text-amber-200 text-xs font-bold px-3.5 py-1 rounded-full whitespace-nowrap">
長押しで注ぐ（超過は即アウト）
</div>

<!-- Dramatic Stamp & Consecutive Combo Overlay on Victory -->
<div id="jackpotStampOverlay" class="hidden pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-3">
<div id="comboCalloutBadge" class="hidden combo-banner-anim px-6 py-2 rounded-2xl border-4 border-white bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400 text-white font-black text-3xl sm:text-4xl tracking-wider whitespace-nowrap drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]">
🔥 2連続‼️ 🔥
</div>

<div id="mainJackpotStamp" class="jackpot-stamp px-4 py-2 rounded-2xl border-4 border-amber-300 bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 text-stone-950 font-black text-xl sm:text-2xl tracking-wider whitespace-nowrap shadow-[0_0_35px_rgba(253,224,71,0.95)]">
GODLIKE JACKPOT!
</div>
</div>

<!-- Gloomy FAILED Stamp Overlay on Loss -->
<div id="failedStampOverlay" class="hidden pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3">
<div id="mainFailedStamp" class="failed-stamp-anim px-6 py-2.5 rounded-2xl border-4 border-rose-400/80 bg-gradient-to-b from-slate-800 via-rose-950 to-stone-950 text-rose-200 font-black text-3xl sm:text-4xl tracking-widest whitespace-nowrap shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
FAILED…
</div>
</div>
</div>

<!-- Primary Action Button -->
<div class="w-full">
<button id="btnPour" class="pour-btn w-full h-[56px] rounded-2xl font-black text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer">
<span>🍺</span>
<span id="pourBtnText">長押しでビールを注ぐ</span>
</button>

<button id="btnNextCup" class="hidden w-full h-[56px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-base tracking-wider shadow-lg shadow-emerald-500/25 cursor-pointer transition flex items-center justify-center gap-2">
<span>次の杯へ（おかわり）</span>
<span>➔</span>
</button>
</div>

<!-- Verdict Panel -->
<section id="verdictCard" class="verdict-panel rounded-2xl p-4 transition-colors duration-200">
<div class="flex items-center justify-between mb-2">
<div class="flex items-center gap-2">
<span id="verdictRank" class="px-2.5 py-0.5 rounded-lg text-xs font-black bg-slate-200 dark:bg-stone-800 text-slate-900 dark:text-stone-300">
READY
</span>
<span id="verdictSummaryNum" class="mono-fixed text-sm font-extrabold" style="color: var(--text-muted);">
泡消え後に判定
</span>
</div>
<button id="btnQuickReset" class="text-xs font-extrabold cursor-pointer hover:underline" style="color: var(--reset-link);">
ライン変更
</button>
</div>

<p id="verdictComment" class="text-sm sm:text-base leading-relaxed font-extrabold" style="color: var(--text-primary);">
泡消え後の液面を <span class="text-emerald-700 dark:text-emerald-400">-5.0% 〜 0.0%</span> に止めろ。
</p>
</section>

</main>

<script>
(() => {
'use strict';

// 共通シェル初期化（固定ヘッダー・テーマ引継ぎ・音声引継ぎ・次のゲームボタン）
const shell = window.PopGameShell.init({ streakKey: 'beer_pour_best_streak_v1', streakUnit: '連続' });

const GOD_PRAISE = [
"【神降臨・伝説達成】誤差1.0%未満！？泡の消える量まで完全に支配する神の指先！人類の宝だ！！",
"【宇宙一の天才】完璧すぎる黄金比率！！鳥肌が止まらない！！今すぐ全店舗のサーバー任せるわ！！",
"【人間国宝認定】ミリ単位の空間把握能力が異常すぎる！！最高の芸術作品をありがとう！！"
];

const PRAISE_COMMENTS = [
"【最高の一杯！！】うますぎる！！泡が引いた瞬間にピタッと収まる完璧な見極め、センスの塊！！",
"【天才かよ！！】ナイスストップ！！超えたら即死の極限プレッシャーで攻め切った度胸がカッコよすぎ！！",
"【神業職人！！】バッチリ合格圏内！！泡と液体の比率計算が神がかってる、マジでお見事！！"
];

const ROAST_INSTANT_OUT = [
"【即アウト・F判定】ライン超えてんだよ！0.1%でもオーバーしたら失格って日本語読めるか！？",
"【欲豚・即死】欲張ってライン突破とか一番ダサい負け方！引き際もわからん奴に注ぐ資格なし！",
"【即失格】泡が消える計算すらできないド素人！オーバーした時点で価値ゼロのゴミだわ！"
];

const ROAST_SPILL = [
"【大惨事・即アウト】ジョッキから溢れてんじゃねーか！テーブルびしょびしょだぞ、今すぐ拭け！",
"【泡爆弾・即死】モコモコ溢れさせて何してんの！？サーバーの扱いも知らない素人は帰れ！",
"【決壊・最低評価】容量オーバーで大洪水！欲張りすぎて自滅する哀れな末路だな！"
];

const ROAST_SHORT = [
"【チキン野郎】ビビりすぎ！目標ラインまでスカスカじゃねーか！ケチくさい注ぎ方すんな！",
"【日和見すぎ】安全圏の遥か手前で止めて満足か？度胸ゼロの腰抜けにはお似合いの量だな！",
"【泡だけ詐欺】泡が消えたら全然足りてないぞ！目測ガバガバすぎて話にならん！"
];

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

class BeerAudio {
constructor() {
this.ctx = null;
this.muted = shell.isMuted();
this.pourGain = null;
this.pourFilter = null;
this.fizzGain = null;
this.active = false;

window.addEventListener('pop:mutechange', (e) => {
this.muted = e.detail.muted;
if (this.muted) {
this.setPouring(false);
this.setFizz(0);
}
});
}

init() {
if (this.ctx) {
if (this.ctx.state === 'suspended') this.ctx.resume();
return;
}
try {
const AudioCtx = window.AudioContext || window.webkitAudioContext;
this.ctx = new AudioCtx();

const len = this.ctx.sampleRate * 2;
const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
const data = buf.getChannelData(0);
let b0 = 0, b1 = 0, b2 = 0;
for (let i = 0; i < len; i++) {
const w = Math.random() * 2 - 1;
b0 = 0.997 * b0 + w * 0.04;
b1 = 0.985 * b1 + w * 0.08;
b2 = 0.950 * b2 + w * 0.14;
data[i] = (b0 + b1 + b2 + w * 0.18) * 0.16;
}

const src = this.ctx.createBufferSource();
src.buffer = buf;
src.loop = true;

this.pourFilter = this.ctx.createBiquadFilter();
this.pourFilter.type = 'bandpass';
this.pourFilter.frequency.value = 520;
this.pourFilter.Q.value = 2.4;

this.pourGain = this.ctx.createGain();
this.pourGain.gain.value = 0;

src.connect(this.pourFilter);
this.pourFilter.connect(this.pourGain);
this.pourGain.connect(this.ctx.destination);
src.start();

const fizzSrc = this.ctx.createBufferSource();
fizzSrc.buffer = buf;
fizzSrc.loop = true;
const fizzFilter = this.ctx.createBiquadFilter();
fizzFilter.type = 'highpass';
fizzFilter.frequency.value = 2800;
this.fizzGain = this.ctx.createGain();
this.fizzGain.gain.value = 0;

fizzSrc.connect(fizzFilter);
fizzFilter.connect(this.fizzGain);
this.fizzGain.connect(this.ctx.destination);
fizzSrc.start();
} catch (e) {}
}

setPouring(isPouring, ratio = 0) {
if (this.muted) isPouring = false;
if (!this.ctx || !this.pourGain) return;
const now = this.ctx.currentTime;
if (isPouring) {
if (!this.active) {
this.pourGain.gain.setTargetAtTime(0.42, now, 0.02);
this.active = true;
}
this.pourFilter.frequency.setTargetAtTime(480 + ratio * 950, now, 0.04);
} else if (this.active) {
this.pourGain.gain.setTargetAtTime(0, now, 0.03);
this.active = false;
}
}

setFizz(foamRatio) {
if (!this.ctx || !this.fizzGain) return;
const now = this.ctx.currentTime;
const targetVol = this.muted ? 0 : Math.min(0.14, foamRatio * 0.35);
this.fizzGain.gain.setTargetAtTime(targetVol, now, 0.08);
}

playJackpotFanfare(godTier = false, comboCount = 1) {
if (this.muted || !this.ctx) return;
const now = this.ctx.currentTime;
const pitchMult = Math.pow(2, Math.min(7, Math.max(0, comboCount - 1)) / 12);

const sub = this.ctx.createOscillator();
const subGain = this.ctx.createGain();
sub.type = 'sine';
sub.frequency.setValueAtTime(165, now);
sub.frequency.exponentialRampToValueAtTime(34, now + 0.58);
subGain.gain.setValueAtTime(0.55, now);
subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
sub.connect(subGain);
subGain.connect(this.ctx.destination);
sub.start(now);
sub.stop(now + 0.66);

const coinHits = godTier ? 12 : 9;
for (let i = 0; i < coinHits; i++) {
const t = now + i * 0.036;
const cOsc1 = this.ctx.createOscillator();
const cOsc2 = this.ctx.createOscillator();
const cGain = this.ctx.createGain();

cOsc1.type = 'sine';
cOsc2.type = 'triangle';
const f1 = 987.77 * pitchMult;
const f2 = 1318.51 * pitchMult;
cOsc1.frequency.setValueAtTime(f1, t);
cOsc1.frequency.setValueAtTime(f2, t + 0.018);
cOsc2.frequency.setValueAtTime(f2 * 1.5, t + 0.018);

const isFinalRing = i === coinHits - 1;
const decay = isFinalRing ? 0.55 : 0.09;
cGain.gain.setValueAtTime(0.001, t);
cGain.gain.linearRampToValueAtTime(isFinalRing ? 0.24 : 0.13, t + 0.005);
cGain.gain.exponentialRampToValueAtTime(0.0008, t + decay);

cOsc1.connect(cGain);
cOsc2.connect(cGain);
cGain.connect(this.ctx.destination);
cOsc1.start(t);
cOsc2.start(t);
cOsc1.stop(t + decay + 0.02);
cOsc2.stop(t + decay + 0.02);
}

const arpNotes = godTier
? [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0]
: [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];

arpNotes.forEach((baseFreq, idx) => {
const t = now + 0.08 + idx * 0.048;
const freq = baseFreq * pitchMult;

const osc = this.ctx.createOscillator();
const subHarm = this.ctx.createOscillator();
const gain = this.ctx.createGain();

osc.type = 'triangle';
subHarm.type = 'sine';
osc.frequency.setValueAtTime(freq, t);
subHarm.frequency.setValueAtTime(freq * 2, t);

gain.gain.setValueAtTime(0.001, t);
gain.gain.linearRampToValueAtTime(0.22, t + 0.012);
gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.62);

osc.connect(gain);
subHarm.connect(gain);
gain.connect(this.ctx.destination);
osc.start(t);
subHarm.start(t);
osc.stop(t + 0.65);
subHarm.stop(t + 0.65);
});

if (comboCount >= 2) {
const chordTime = now + 0.36;
[1046.5, 1318.51, 1567.98, 1975.53, 2349.32].forEach((f) => {
const osc = this.ctx.createOscillator();
const g = this.ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(f * pitchMult, chordTime);
g.gain.setValueAtTime(0.001, chordTime);
g.gain.linearRampToValueAtTime(0.11, chordTime + 0.02);
g.gain.exponentialRampToValueAtTime(0.0005, chordTime + 0.85);
osc.connect(g);
g.connect(this.ctx.destination);
osc.start(chordTime);
osc.stop(chordTime + 0.88);
});
}
}

playFail() {
if (this.muted || !this.ctx) return;
const t = this.ctx.currentTime;
[145, 137].forEach(f => {
const osc = this.ctx.createOscillator();
const g = this.ctx.createGain();
osc.type = 'sawtooth';
osc.frequency.setValueAtTime(f, t);
osc.frequency.linearRampToValueAtTime(f * 0.72, t + 0.42);
g.gain.setValueAtTime(0.15, t);
g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
osc.connect(g);
g.connect(this.ctx.destination);
osc.start(t);
osc.stop(t + 0.46);
});
}
}

const audio = new BeerAudio();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const celebCanvas = document.getElementById('celebrationCanvas');
const celebCtx = celebCanvas.getContext('2d');

let cw = 400;
let ch = 360;

function resizeCanvases() {
const rect = document.getElementById('canvasWrapper').getBoundingClientRect();
const dpr = Math.min(window.devicePixelRatio || 1, 2);
cw = rect.width;
ch = rect.height;
canvas.width = cw * dpr;
canvas.height = ch * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

celebCanvas.width = window.innerWidth * dpr;
celebCanvas.height = window.innerHeight * dpr;
celebCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvases);
resizeCanvases();

const state = {
phase: 'READY',
targetPct: 75.0,
liquidPct: 0.0,
foamPct: 0.0,
overflowed: false,
streamOpening: 0.0,
droplets: [],
bubbles: [],
spillDrops: [],
puddleW: 0,
wavePhase: 0,
waveAmp: 0,
comboCount: 0,
victoryActive: false,
victoryGodTier: false,
victoryTimer: 0,
sunburstAngle: 0,
cameraZoom: 1.0,
cameraShake: 0,
shockwaves: [],
confetti: [],
goldCoins: [],
failActive: false,
failTimer: 0,
failDrops: []
};

function getMugMetrics() {
const tableY = ch - 26;
const mugH = Math.min(245, ch * 0.68);
const mugTopY = tableY - mugH;
const halfW = Math.min(80, cw * 0.21);
const centerX = cw * 0.5 - 12;
const tapY = Math.max(18, mugTopY - 46);
return { centerX, tableY, mugTopY, mugH, halfW, tapY };
}

function setStageBadge(text, mode = 'normal') {
const el = document.getElementById('stageBadge');
el.textContent = text;
if (mode === 'settling') {
el.className = 'pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black px-3.5 py-1 rounded-full whitespace-nowrap animate-pulse';
} else if (mode === 'out') {
el.className = 'pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-rose-600 text-white text-xs font-black px-3.5 py-1 rounded-full whitespace-nowrap';
} else if (mode === 'win') {
el.className = 'pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-emerald-400 text-stone-950 text-xs font-black px-4 py-1 rounded-full whitespace-nowrap shadow-lg';
} else {
el.className = 'pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-black/75 border border-amber-400/25 text-amber-200 text-xs font-bold px-3.5 py-1 rounded-full whitespace-nowrap';
}
}

function generateNewRound() {
state.targetPct = Math.round((25 + Math.random() * 61) * 10) / 10;
state.phase = 'READY';
state.liquidPct = 0.0;
state.foamPct = 0.0;
state.overflowed = false;
state.streamOpening = 0.0;
state.droplets = [];
state.bubbles = [];
state.spillDrops = [];
state.puddleW = 0;
state.waveAmp = 0;

state.victoryActive = false;
state.victoryGodTier = false;
state.victoryTimer = 0;
state.cameraZoom = 1.0;
state.cameraShake = 0;
state.shockwaves = [];
state.confetti = [];
state.goldCoins = [];
state.failActive = false;
state.failTimer = 0;
state.failDrops = [];

document.getElementById('jackpotStampOverlay').classList.add('hidden');
document.getElementById('comboCalloutBadge').classList.add('hidden');
document.getElementById('failedStampOverlay').classList.add('hidden');
document.getElementById('flashOverlay').style.opacity = '0';

audio.setPouring(false);
audio.setFizz(0);

document.getElementById('targetPercentDisplay').textContent = `${state.targetPct.toFixed(1)}%`;
updateLiveReadout();
setStageBadge('長押しで注ぐ（超過は即アウト）', 'normal');

const btnPour = document.getElementById('btnPour');
btnPour.disabled = false;
btnPour.classList.remove('pouring', 'hidden');
document.getElementById('pourBtnText').textContent = '長押しでビールを注ぐ';
document.getElementById('btnNextCup').classList.add('hidden');

const card = document.getElementById('verdictCard');
card.className = 'verdict-panel rounded-2xl p-4 transition-colors duration-200';
document.getElementById('verdictRank').className = 'px-2.5 py-0.5 rounded-lg text-xs font-black bg-slate-200 dark:bg-stone-800 text-slate-900 dark:text-stone-300';
document.getElementById('verdictRank').textContent = 'READY';
const sumEl = document.getElementById('verdictSummaryNum');
sumEl.textContent = '泡消え後に判定';
sumEl.className = 'mono-fixed text-sm font-extrabold';
sumEl.style.color = 'var(--text-muted)';

document.getElementById('verdictComment').style.color = 'var(--text-primary)';
document.getElementById('verdictComment').innerHTML = `
泡消え後の液面を <span class="text-emerald-700 dark:text-emerald-400">-5.0% 〜 0.0%</span> に止めろ。
`;
}

function updateLiveReadout() {
const el = document.getElementById('currentPercentDisplay');
if (state.overflowed) {
el.innerHTML = `<span class="text-rose-600 dark:text-rose-400">OVERFLOW</span>`;
} else {
el.textContent = `${state.liquidPct.toFixed(1)}% / ${state.foamPct.toFixed(1)}%`;
}
}

function triggerGloomyFailEffect() {
state.failActive = true;
state.failTimer = 0;
state.failDrops = [];
for (let i = 0; i < 18; i++) {
state.failDrops.push({
x: Math.random() * cw,
y: -10 - Math.random() * 140,
vy: 90 + Math.random() * 85,
len: 10 + Math.random() * 10,
alpha: 0.35 + Math.random() * 0.35
});
}
const failOverlay = document.getElementById('failedStampOverlay');
const failStamp = document.getElementById('mainFailedStamp');
failOverlay.classList.remove('hidden');
failStamp.classList.remove('failed-stamp-anim');
void failStamp.offsetWidth;
failStamp.classList.add('failed-stamp-anim');
}

function triggerDopamineVictory(godTier, comboCount) {
state.victoryActive = true;
state.victoryGodTier = godTier;
state.victoryTimer = 0;
const streakBoost = Math.min(4, Math.max(0, comboCount - 1));
state.cameraZoom = 1.13 + streakBoost * 0.025;
state.cameraShake = (godTier ? 16 : 11) + streakBoost * 3.5;

const flash = document.getElementById('flashOverlay');
flash.style.transition = 'none';
flash.style.opacity = godTier || comboCount >= 2 ? '0.95' : '0.75';
requestAnimationFrame(() => {
requestAnimationFrame(() => {
flash.style.transition = 'opacity 0.6s ease-out';
flash.style.opacity = '0';
});
});

const stampWrap = document.getElementById('jackpotStampOverlay');
const stampText = document.getElementById('mainJackpotStamp');
const comboBadge = document.getElementById('comboCalloutBadge');

stampText.textContent = godTier ? '👑 GODLIKE JACKPOT!!' : '✨ PERFECT POUR!!';

if (comboCount >= 2) {
comboBadge.textContent = `🔥 ${comboCount}連続‼️ 🔥`;
comboBadge.classList.remove('hidden');
comboBadge.classList.remove('combo-banner-anim');
void comboBadge.offsetWidth;
comboBadge.classList.add('combo-banner-anim');
} else {
comboBadge.classList.add('hidden');
}

stampWrap.classList.remove('hidden');

const m = getMugMetrics();
const mugCenterY = m.mugTopY + m.mugH * 0.5;
const ringColors = ['#fde047', '#34d399', '#38bdf8', '#f472b6', '#fb923c', '#ffffff'];
const ringTotal = (godTier ? 5 : 3) + Math.min(4, streakBoost);
for (let i = 0; i < ringTotal; i++) {
state.shockwaves.push({
x: m.centerX,
y: mugCenterY,
r: 12 + i * 15,
speed: 320 + i * 95,
alpha: 1.0,
color: ringColors[i % ringColors.length],
width: 5.5 - i * 0.45
});
}

const vw = window.innerWidth;
const vh = window.innerHeight;
const rect = document.getElementById('canvasWrapper').getBoundingClientRect();
const originX = rect.left + m.centerX;
const originY = rect.top + mugCenterY;

const palette = ['#fde047', '#f59e0b', '#10b981', '#38bdf8', '#f43f5e', '#c084fc', '#ffffff'];
const confettiCount = (godTier ? 260 : 210) + streakBoost * 45;

for (let i = 0; i < confettiCount; i++) {
const fromBottom = i % 3 === 0;
const sx = fromBottom ? Math.random() * vw : originX + (Math.random() - 0.5) * 60;
const sy = fromBottom ? vh + 10 : originY + (Math.random() - 0.5) * 40;
const angle = fromBottom
? -Math.PI * 0.5 + (Math.random() - 0.5) * 0.85
: Math.random() * Math.PI * 2;
const speed = fromBottom
? 560 + Math.random() * 520
: 220 + Math.random() * 640;

state.confetti.push({
x: sx,
y: sy,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed,
w: 7 + Math.random() * 7,
h: 4 + Math.random() * 5,
color: palette[Math.floor(Math.random() * palette.length)],
rot: Math.random() * Math.PI * 2,
vRot: (Math.random() - 0.5) * 14,
wobble: Math.random() * 10
});
}

const coinCount = (godTier ? 48 : 32) + streakBoost * 12;
for (let i = 0; i < coinCount; i++) {
const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.45;
const speed = 340 + Math.random() * 500;
state.goldCoins.push({
x: originX + (Math.random() - 0.5) * 50,
y: originY,
vx: Math.cos(angle) * speed,
vy: Math.sin(angle) * speed,
r: 8 + Math.random() * 4,
spin: Math.random() * Math.PI * 2,
vSpin: 10 + Math.random() * 10
});
}
}

function startPouring() {
if (state.phase !== 'READY') return;
audio.init();
state.phase = 'POURING';
setStageBadge('注水中… 泡が引く分を見極めて離せ！', 'normal');
document.getElementById('btnPour').classList.add('pouring');
document.getElementById('pourBtnText').textContent = '注水中… 離してストップ！';
}

function stopPouring() {
if (state.phase !== 'POURING') return;
state.phase = 'SETTLING';
audio.setPouring(false);
setStageBadge('⏳ 泡が消えるのを待機中…', 'settling');

const btnPour = document.getElementById('btnPour');
btnPour.classList.remove('pouring');
btnPour.disabled = true;
document.getElementById('pourBtnText').textContent = '泡落ち着き待ち…';
}

const btnPour = document.getElementById('btnPour');
shell.preventMagnifierOnHold(btnPour);
shell.preventMagnifierOnHold(canvas);

btnPour.addEventListener('pointerdown', (e) => {
e.preventDefault();
startPouring();
});
window.addEventListener('pointerup', () => {
if (state.phase === 'POURING') stopPouring();
});
window.addEventListener('pointercancel', () => {
if (state.phase === 'POURING') stopPouring();
});

canvas.addEventListener('pointerdown', (e) => {
e.preventDefault();
if (state.phase === 'READY') startPouring();
});

window.addEventListener('keydown', (e) => {
if (e.code === 'Space' && !e.repeat) {
e.preventDefault();
if (state.phase === 'READY') startPouring();
else if (state.phase === 'FINISHED') generateNewRound();
}
});
window.addEventListener('keyup', (e) => {
if (e.code === 'Space' && state.phase === 'POURING') {
e.preventDefault();
stopPouring();
}
});

document.getElementById('btnNextCup').addEventListener('click', generateNewRound);
document.getElementById('btnQuickReset').addEventListener('click', generateNewRound);

function updateSimulation(dt) {
const m = getMugMetrics();
state.wavePhase += dt * 10;

if (state.phase === 'POURING') {
state.streamOpening = Math.min(1, state.streamOpening + dt * 15);
const totalPct = state.liquidPct + state.foamPct;
audio.setPouring(true, Math.min(1, totalPct / 100));

state.droplets.push({
x: m.centerX + (Math.random() - 0.5) * 3,
y: m.tapY + 12,
vy: 310 + Math.random() * 40,
liqVol: 25.0 * dt,
foamVol: 8.5 * dt
});
} else {
state.streamOpening = Math.max(0, state.streamOpening - dt * 18);
}

const totalTopY = m.tableY - (Math.min(100, state.liquidPct + state.foamPct) / 100) * m.mugH;
for (let i = state.droplets.length - 1; i >= 0; i--) {
const d = state.droplets[i];
d.vy += 960 * dt;
d.y += d.vy * dt;

if (d.y >= totalTopY) {
state.liquidPct += d.liqVol;
state.foamPct += d.foamVol;
state.waveAmp = Math.min(4.8, state.waveAmp + 0.45);

if (state.liquidPct > 3 && Math.random() < 0.75) {
state.bubbles.push({
x: m.centerX + (Math.random() - 0.5) * (m.halfW * 1.7),
y: m.tableY - 8 - Math.random() * ((state.liquidPct / 100) * m.mugH * 0.7),
vy: -45 - Math.random() * 55,
r: 1.3 + Math.random() * 1.8
});
}
state.droplets.splice(i, 1);
}
}

const bubbleSpawnChance = state.victoryActive ? 0.95 : 0.45;
if (state.liquidPct > 4 && Math.random() < bubbleSpawnChance) {
state.bubbles.push({
x: m.centerX + (Math.random() - 0.5) * (m.halfW * 1.75),
y: m.tableY - 6,
vy: (state.victoryActive ? -85 : -38) - Math.random() * 55,
r: (state.victoryActive ? 1.8 : 1.2) + Math.random() * 2.0
});
}

if (state.foamPct > 0.01) {
const settleRate = state.phase === 'SETTLING'
? Math.max(4.5, state.foamPct * 2.8)
: state.foamPct * 0.45;
const settled = Math.min(state.foamPct, settleRate * dt);
state.foamPct -= settled;
state.liquidPct += settled * 0.45;
audio.setFizz(state.foamPct / 30);
} else {
audio.setFizz(0);
if (state.phase === 'SETTLING' && state.droplets.length === 0) {
state.foamPct = 0;
}
}

if (state.liquidPct + state.foamPct > 100.2) {
state.overflowed = true;
const excess = (state.liquidPct + state.foamPct) - 100.0;
state.foamPct = Math.max(0, 100.0 - state.liquidPct);
if (state.liquidPct > 100.0) state.liquidPct = 100.0;

state.puddleW = Math.min(cw * 0.9, state.puddleW + excess * 18 + dt * 50);
[-1, 1].forEach(side => {
if (Math.random() < 0.7) {
state.spillDrops.push({
x: m.centerX + side * (m.halfW + 2),
y: m.mugTopY + 2,
vx: side * (25 + Math.random() * 45),
vy: -8 + Math.random() * 15,
r: 3 + Math.random() * 3,
isFoam: Math.random() < 0.75
});
}
});

if (state.phase === 'POURING') {
audio.setPouring(false);
audio.setFizz(0);
evaluateResult();
}
}

const liquidTopY = m.tableY - (Math.min(100, state.liquidPct) / 100) * m.mugH;
for (let i = state.bubbles.length - 1; i >= 0; i--) {
const b = state.bubbles[i];
b.y += b.vy * dt;
b.x += Math.sin(state.wavePhase + i) * 8 * dt;
if (b.y <= liquidTopY + 2) {
state.bubbles.splice(i, 1);
}
}

for (let i = state.spillDrops.length - 1; i >= 0; i--) {
const s = state.spillDrops[i];
s.vy += 850 * dt;
s.x += s.vx * dt;
s.y += s.vy * dt;
if (s.y >= m.tableY) {
state.puddleW = Math.min(cw * 0.9, state.puddleW + 4);
state.spillDrops.splice(i, 1);
}
}

state.waveAmp *= Math.pow(0.08, dt);
updateLiveReadout();

if (state.phase === 'SETTLING' && state.droplets.length === 0 && state.foamPct <= 0.05) {
state.foamPct = 0;
audio.setFizz(0);
evaluateResult();
}

if (state.victoryActive) {
state.victoryTimer += dt;
state.sunburstAngle += dt * (state.victoryGodTier ? 1.6 : 1.1);
state.cameraZoom = 1.0 + (state.cameraZoom - 1.0) * Math.pow(0.06, dt);
state.cameraShake = Math.max(0, state.cameraShake - dt * 32);
}

if (state.failActive) {
state.failTimer += dt;
for (const fd of state.failDrops) {
fd.y += fd.vy * dt;
fd.x += Math.sin(state.failTimer * 2 + fd.y * 0.03) * 10 * dt;
if (fd.y > ch + 15) {
fd.y = -15;
fd.x = Math.random() * cw;
}
}
}

for (let i = state.shockwaves.length - 1; i >= 0; i--) {
const sw = state.shockwaves[i];
sw.r += sw.speed * dt;
sw.alpha -= 1.25 * dt;
if (sw.alpha <= 0) state.shockwaves.splice(i, 1);
}

const vh = window.innerHeight;
for (let i = state.confetti.length - 1; i >= 0; i--) {
const c = state.confetti[i];
c.vy += 680 * dt;
c.vx *= Math.pow(0.45, dt);
c.wobble += dt * 9;
c.x += (c.vx + Math.sin(c.wobble) * 55) * dt;
c.y += c.vy * dt;
c.rot += c.vRot * dt;
if (c.y > vh + 30) state.confetti.splice(i, 1);
}

for (let i = state.goldCoins.length - 1; i >= 0; i--) {
const g = state.goldCoins[i];
g.vy += 860 * dt;
g.x += g.vx * dt;
g.y += g.vy * dt;
g.spin += g.vSpin * dt;
if (g.y > vh + 30) state.goldCoins.splice(i, 1);
}
}

function evaluateResult() {
state.phase = 'FINISHED';
audio.setPouring(false);
audio.setFizz(0);

const finalPct = Math.round(state.liquidPct * 10) / 10;
const diff = Math.round((finalPct - state.targetPct) * 10) / 10;

const isOverLine = diff > 0 || state.overflowed;
const isUnderPass = !isOverLine && diff >= -5.0;
const isGodTier = isUnderPass && diff >= -1.0;

document.getElementById('btnPour').classList.add('hidden');
document.getElementById('btnNextCup').classList.remove('hidden');

const card = document.getElementById('verdictCard');
const rankEl = document.getElementById('verdictRank');
const sumEl = document.getElementById('verdictSummaryNum');
const commentEl = document.getElementById('verdictComment');

card.classList.remove('jackpot-card', 'fail-card');
void card.offsetWidth;

const diffStr = diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`;
const resultLabel = state.overflowed ? 'OVERFLOW' : `${finalPct.toFixed(1)}%（差 ${diffStr}）`;

if (isUnderPass) {
state.comboCount += 1;
shell.updateStreak(state.comboCount);
shell.vibrateSuccess(isGodTier || state.comboCount >= 3);
audio.playJackpotFanfare(isGodTier, state.comboCount);
triggerDopamineVictory(isGodTier, state.comboCount);

if (state.comboCount >= 2) {
setStageBadge(`🔥 ${state.comboCount}連続成功‼️ ${isGodTier ? 'GODLIKE!!' : 'PERFECT!!'}`, 'win');
} else {
setStageBadge(isGodTier ? '👑 GODLIKE JACKPOT!!' : '✨ PERFECT POUR!!', 'win');
}

card.className = 'jackpot-card rounded-2xl p-4';
rankEl.className = 'px-2.5 py-0.5 rounded-lg text-xs font-black bg-amber-300 text-stone-950 shadow';
const streakSuffix = state.comboCount >= 2 ? ` 🔥${state.comboCount}連続‼️` : '';
rankEl.textContent = (isGodTier ? '👑 GOD // Sランク' : '✨ JACKPOT // Aランク') + streakSuffix;
sumEl.className = 'mono-fixed text-sm font-extrabold text-amber-200';
sumEl.style.color = '#fde68a';
sumEl.textContent = resultLabel;
commentEl.style.color = '#ffffff';
commentEl.className = 'text-base sm:text-lg leading-relaxed font-black';

const streakPrefix = state.comboCount >= 2 ? `【🔥怒涛の${state.comboCount}連続成功‼️】` : '';
commentEl.textContent = streakPrefix + (isGodTier ? pickRandom(GOD_PRAISE) : pickRandom(PRAISE_COMMENTS));
} else {
const brokenStreak = state.comboCount;
state.comboCount = 0;
shell.updateStreak(0);

audio.playFail();
triggerGloomyFailEffect();
setStageBadge(isOverLine ? '💥 ライン超過・即アウト！' : '💀 不足・失格！', 'out');

card.className = 'fail-card bg-rose-950/90 border-2 border-rose-500 rounded-2xl p-4';
rankEl.className = 'px-2.5 py-0.5 rounded-lg text-xs font-black bg-rose-500 text-white';
rankEl.textContent = brokenStreak >= 2 ? `💀 ${brokenStreak}連続でストップ…` : '💀 FAILED // F判定';
sumEl.className = 'mono-fixed text-sm font-extrabold text-rose-200';
sumEl.style.color = '#fecdd3';
sumEl.textContent = resultLabel;
commentEl.style.color = '#ffe4e6';
commentEl.className = 'text-base sm:text-lg leading-relaxed font-extrabold';

if (state.overflowed) {
commentEl.textContent = pickRandom(ROAST_SPILL);
} else if (isOverLine) {
commentEl.textContent = pickRandom(ROAST_INSTANT_OUT);
} else {
commentEl.textContent = pickRandom(ROAST_SHORT);
}
}
}

function renderCanvas() {
ctx.clearRect(0, 0, cw, ch);
const m = getMugMetrics();
const mugCenterY = m.mugTopY + m.mugH * 0.5;

ctx.save();

if (state.victoryActive) {
const sx = (Math.random() - 0.5) * state.cameraShake;
const sy = (Math.random() - 0.5) * state.cameraShake;
ctx.translate(m.centerX + sx, mugCenterY + sy);
ctx.scale(state.cameraZoom, state.cameraZoom);
ctx.translate(-m.centerX, -mugCenterY);

drawSunburstRays(m.centerX, mugCenterY);
}

const tableGrad = ctx.createLinearGradient(0, m.tableY, 0, ch);
tableGrad.addColorStop(0, '#291d14');
tableGrad.addColorStop(1, '#110d09');
ctx.fillStyle = tableGrad;
ctx.fillRect(0, m.tableY, cw, ch - m.tableY);

ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(0, m.tableY);
ctx.lineTo(cw, m.tableY);
ctx.stroke();

if (state.puddleW > 1) {
ctx.fillStyle = 'rgba(254, 243, 199, 0.42)';
ctx.beginPath();
ctx.ellipse(m.centerX, m.tableY + 3, state.puddleW * 0.5, 5, 0, 0, Math.PI * 2);
ctx.fill();
}

drawBeerTap(m);

const totalTopY = m.tableY - (Math.min(100, state.liquidPct + state.foamPct) / 100) * m.mugH;
if (state.streamOpening > 0.02) {
const sw = 8 * state.streamOpening;
const sg = ctx.createLinearGradient(m.centerX - sw, 0, m.centerX + sw, 0);
sg.addColorStop(0, 'rgba(245, 158, 11, 0.6)');
sg.addColorStop(0.5, 'rgba(254, 240, 138, 0.95)');
sg.addColorStop(1, 'rgba(217, 119, 6, 0.7)');
ctx.fillStyle = sg;
ctx.fillRect(m.centerX - sw * 0.5, m.tapY + 10, sw, Math.max(0, totalTopY - (m.tapY + 10)));
}

for (const d of state.droplets) {
ctx.fillStyle = '#fde047';
ctx.beginPath();
ctx.ellipse(d.x, d.y, 3.5, 6.5, 0, 0, Math.PI * 2);
ctx.fill();
}

ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
ctx.lineWidth = 10;
ctx.lineCap = 'round';
ctx.beginPath();
ctx.arc(m.centerX + m.halfW, m.mugTopY + m.mugH * 0.52, m.mugH * 0.27, -Math.PI * 0.46, Math.PI * 0.46);
ctx.stroke();

ctx.save();
ctx.beginPath();
ctx.roundRect(m.centerX - m.halfW + 3, m.mugTopY, (m.halfW - 3) * 2, m.mugH - 4, [0, 0, 14, 14]);
ctx.clip();

const liqRatio = Math.min(1.0, state.liquidPct / 100);
const totalRatio = Math.min(1.0, (state.liquidPct + state.foamPct) / 100);
const liqSurfY = m.tableY - 4 - liqRatio * (m.mugH - 4);
const foamTopY = m.tableY - 4 - totalRatio * (m.mugH - 4);

if (liqRatio > 0.001) {
const beerGrad = ctx.createLinearGradient(0, liqSurfY, 0, m.tableY);
beerGrad.addColorStop(0, state.victoryActive ? '#fde047' : '#fbbf24');
beerGrad.addColorStop(0.55, '#f59e0b');
beerGrad.addColorStop(1, '#b45309');

ctx.fillStyle = beerGrad;
ctx.beginPath();
ctx.moveTo(m.centerX - m.halfW, m.tableY);
const steps = 28;
for (let i = 0; i <= steps; i++) {
const t = i / steps;
const wx = (m.centerX - m.halfW) + t * (m.halfW * 2);
const wave = Math.sin(t * Math.PI * 3 + state.wavePhase) * state.waveAmp;
ctx.lineTo(wx, liqSurfY + wave);
}
ctx.lineTo(m.centerX + m.halfW, m.tableY);
ctx.closePath();
ctx.fill();

ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
for (const b of state.bubbles) {
ctx.beginPath();
ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
ctx.fill();
}
}

if (state.foamPct > 0.05) {
const foamGrad = ctx.createLinearGradient(0, foamTopY, 0, liqSurfY + 4);
foamGrad.addColorStop(0, '#ffffff');
foamGrad.addColorStop(0.75, '#fef3c7');
foamGrad.addColorStop(1, '#fde68a');

ctx.fillStyle = foamGrad;
ctx.beginPath();
ctx.moveTo(m.centerX - m.halfW, liqSurfY + 4);
const steps = 28;
for (let i = 0; i <= steps; i++) {
const t = i / steps;
const wx = (m.centerX - m.halfW) + t * (m.halfW * 2);
const wave = Math.sin(t * Math.PI * 3 + state.wavePhase * 1.2) * (state.waveAmp * 0.7);
ctx.lineTo(wx, foamTopY + wave);
}
ctx.lineTo(m.centerX + m.halfW, liqSurfY + 4);
ctx.closePath();
ctx.fill();

ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
ctx.lineWidth = 1.8;
ctx.beginPath();
ctx.moveTo(m.centerX - m.halfW, liqSurfY);
ctx.lineTo(m.centerX + m.halfW, liqSurfY);
ctx.stroke();
}
ctx.restore();

for (const s of state.spillDrops) {
ctx.fillStyle = s.isFoam ? '#fffbeb' : '#fbbf24';
ctx.beginPath();
ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
ctx.fill();
}

drawMugGlass(m);
drawTargetOverlay(m);

if (state.failActive) {
const gloomAlpha = Math.min(0.45, state.failTimer * 0.9);
ctx.fillStyle = `rgba(15, 10, 14, ${gloomAlpha})`;
ctx.fillRect(0, 0, cw, ch);

ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
ctx.lineWidth = 1.5;
ctx.lineCap = 'round';
for (const fd of state.failDrops) {
ctx.globalAlpha = fd.alpha;
ctx.beginPath();
ctx.moveTo(fd.x, fd.y);
ctx.lineTo(fd.x, fd.y + fd.len);
ctx.stroke();
}
ctx.globalAlpha = 1;
}

for (const sw of state.shockwaves) {
ctx.save();
ctx.strokeStyle = sw.color;
ctx.globalAlpha = Math.max(0, sw.alpha);
ctx.lineWidth = Math.max(1, sw.width);
ctx.beginPath();
ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
}

ctx.restore();
renderCelebrationLayer();
}

function drawSunburstRays(cx, cy) {
const rayCount = 16;
const maxDist = Math.max(cw, ch) * 1.1;
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(state.sunburstAngle);

for (let i = 0; i < rayCount; i++) {
const a1 = (i / rayCount) * Math.PI * 2;
const a2 = a1 + (Math.PI / rayCount) * 0.85;
const hue = (i * 22 + state.victoryTimer * 180) % 360;

const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, maxDist);
grad.addColorStop(0, state.victoryGodTier ? `hsla(${hue}, 95%, 65%, 0.42)` : 'rgba(253, 224, 71, 0.36)');
grad.addColorStop(1, 'rgba(253, 224, 71, 0)');

ctx.fillStyle = grad;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(Math.cos(a1) * maxDist, Math.sin(a1) * maxDist);
ctx.lineTo(Math.cos(a2) * maxDist, Math.sin(a2) * maxDist);
ctx.closePath();
ctx.fill();
}
ctx.restore();
}

function renderCelebrationLayer() {
const vw = window.innerWidth;
const vh = window.innerHeight;
celebCtx.clearRect(0, 0, vw, vh);

for (const c of state.confetti) {
celebCtx.save();
celebCtx.translate(c.x, c.y);
celebCtx.rotate(c.rot);
celebCtx.fillStyle = c.color;
celebCtx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
celebCtx.restore();
}

for (const g of state.goldCoins) {
const scaleX = Math.max(0.18, Math.abs(Math.cos(g.spin)));
celebCtx.save();
celebCtx.translate(g.x, g.y);
celebCtx.scale(scaleX, 1);

celebCtx.fillStyle = '#fbbf24';
celebCtx.beginPath();
celebCtx.arc(0, 0, g.r, 0, Math.PI * 2);
celebCtx.fill();

celebCtx.strokeStyle = '#fef08a';
celebCtx.lineWidth = 2;
celebCtx.stroke();

celebCtx.fillStyle = '#92400e';
celebCtx.fillRect(-1.5, -g.r * 0.45, 3, g.r * 0.9);
celebCtx.restore();
}
}

function drawBeerTap(m) {
const fx = m.centerX;
const fy = m.tapY;
const grad = ctx.createLinearGradient(fx - 10, 0, fx + 10, 0);
grad.addColorStop(0, '#78350f');
grad.addColorStop(0.45, '#fcd34d');
grad.addColorStop(1, '#451a03');
ctx.fillStyle = grad;
ctx.fillRect(fx - 8, 0, 16, fy + 4);

ctx.fillStyle = '#d97706';
ctx.beginPath();
ctx.roundRect(fx - 13, fy, 26, 9, 3);
ctx.fill();
}

function drawMugGlass(m) {
ctx.fillStyle = 'rgba(254, 243, 199, 0.15)';
ctx.beginPath();
ctx.roundRect(m.centerX - m.halfW, m.tableY - 12, m.halfW * 2, 12, [0, 0, 14, 14]);
ctx.fill();

ctx.strokeStyle = state.victoryActive ? '#fde047' : 'rgba(254, 243, 199, 0.65)';
ctx.lineWidth = state.victoryActive ? 3.5 : 3;
ctx.beginPath();
ctx.moveTo(m.centerX - m.halfW, m.mugTopY);
ctx.lineTo(m.centerX - m.halfW, m.tableY - 12);
ctx.quadraticCurveTo(m.centerX - m.halfW, m.tableY, m.centerX - m.halfW + 12, m.tableY);
ctx.lineTo(m.centerX + m.halfW - 12, m.tableY);
ctx.quadraticCurveTo(m.centerX + m.halfW, m.tableY, m.centerX + m.halfW, m.tableY - 12);
ctx.lineTo(m.centerX + m.halfW, m.mugTopY);
ctx.stroke();

ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
ctx.fillRect(m.centerX - m.halfW + 9, m.mugTopY + 10, 6, m.mugH - 28);
}

function drawTargetOverlay(m) {
ctx.font = '700 10px "JetBrains Mono", monospace';
ctx.textAlign = 'right';
ctx.textBaseline = 'middle';
[25, 50, 75, 100].forEach(pct => {
const y = m.tableY - 4 - (pct / 100) * (m.mugH - 4);
const lx = m.centerX - m.halfW;
ctx.strokeStyle = 'rgba(254, 243, 199, 0.32)';
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(lx - 6, y);
ctx.lineTo(lx + 4, y);
ctx.stroke();
ctx.fillStyle = 'rgba(254, 243, 199, 0.6)';
ctx.fillText(`${pct}%`, lx - 9, y);
});

const tRatio = state.targetPct / 100;
const targetY = m.tableY - 4 - tRatio * (m.mugH - 4);
const safeBotY = m.tableY - 4 - (Math.max(0, state.targetPct - 5) / 100) * (m.mugH - 4);

ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
ctx.fillRect(m.centerX - m.halfW + 3, targetY, (m.halfW - 3) * 2, safeBotY - targetY);

ctx.save();
ctx.strokeStyle = '#f43f5e';
ctx.lineWidth = 2.5;
ctx.setLineDash([6, 4]);
ctx.beginPath();
ctx.moveTo(m.centerX - m.halfW - 6, targetY);
ctx.lineTo(m.centerX + m.halfW + 20, targetY);
ctx.stroke();
ctx.restore();

const tagX = m.centerX + m.halfW + 22;
ctx.fillStyle = '#f43f5e';
ctx.beginPath();
ctx.roundRect(tagX, targetY - 11, 62, 22, 6);
ctx.fill();

ctx.beginPath();
ctx.moveTo(tagX, targetY - 5);
ctx.lineTo(tagX - 5, targetY);
ctx.lineTo(tagX, targetY + 5);
ctx.closePath();
ctx.fill();

ctx.fillStyle = '#ffffff';
ctx.font = '800 11px "JetBrains Mono", monospace';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(`${state.targetPct.toFixed(1)}%`, tagX + 31, targetY + 0.5);
}

let lastTime = performance.now();
function loop(now) {
const dt = Math.min(0.05, (now - lastTime) / 1000);
lastTime = now;
updateSimulation(dt);
renderCanvas();
requestAnimationFrame(loop);
}

window.onload = () => {
resizeCanvases();
generateNewRound();
requestAnimationFrame(loop);
};
})();
</script>
</body>
</html>
