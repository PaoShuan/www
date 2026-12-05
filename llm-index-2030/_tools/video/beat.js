/* 节拍分析：FLAC -> 单声道 PCM -> 频谱通量起音包络 -> 速度估计 -> 拍点网格 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const FF = require('ffmpeg-static');

const AUDIO = path.resolve(__dirname, '../../assets/audio/MONTAGEM-PARA-SLAP.mp3');
const SR = 22050, N = 1024, HOP = 256;
const FRAME_SEC = HOP / SR;

/* ---------- 1. 解码 ---------- */
const raw = execFileSync(FF, ['-v', 'error', '-i', AUDIO, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'],
  { maxBuffer: 1 << 30 });
const nSamples = raw.length >> 1;
const pcm = new Float32Array(nSamples);
for (let i = 0; i < nSamples; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;
const DUR = nSamples / SR;

/* ---------- 2. FFT ---------- */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h;
        const vr = re[b] * cr - im[b] * ci, vi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - vr; im[b] = im[a] - vi;
        re[a] += vr; im[a] += vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/* ---------- 3. 频谱通量起音包络 + 能量曲线 ---------- */
const win = new Float32Array(N);
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));

const nFrames = Math.floor((nSamples - N) / HOP) + 1;
const flux = new Float32Array(nFrames);
const rms = new Float32Array(nFrames);
const BINS = N >> 1;
let prev = new Float32Array(BINS);

for (let f = 0; f < nFrames; f++) {
  const off = f * HOP;
  const re = new Float32Array(N), im = new Float32Array(N);
  let e = 0;
  for (let i = 0; i < N; i++) {
    const s = pcm[off + i];
    e += s * s;
    re[i] = s * win[i];
  }
  rms[f] = Math.sqrt(e / N);
  fft(re, im);
  const mag = new Float32Array(BINS);
  for (let b = 0; b < BINS; b++) {
    mag[b] = Math.log(1 + 1000 * Math.hypot(re[b], im[b]));
  }
  let s = 0;
  for (let b = 0; b < BINS; b++) {
    const d = mag[b] - prev[b];
    if (d > 0) s += d;
  }
  flux[f] = s;
  prev = mag;
}

/* 归一化：减去局部均值，除以局部标准差 */
const W = Math.round(0.4 / FRAME_SEC);
const env = new Float32Array(nFrames);
for (let f = 0; f < nFrames; f++) {
  const a = Math.max(0, f - W), b = Math.min(nFrames - 1, f + W);
  let m = 0;
  for (let i = a; i <= b; i++) m += flux[i];
  m /= (b - a + 1);
  let v = 0;
  for (let i = a; i <= b; i++) v += (flux[i] - m) * (flux[i] - m);
  v = Math.sqrt(v / (b - a + 1)) || 1;
  env[f] = (flux[f] - m) / v;
}

/* ---------- 4. 起音峰值 ---------- */
const onsets = [];
const PK = Math.round(0.07 / FRAME_SEC);
for (let f = PK; f < nFrames - PK; f++) {
  if (env[f] <= 0.9) continue;
  let isMax = true;
  for (let i = f - PK; i <= f + PK; i++) if (env[i] > env[f]) { isMax = false; break; }
  if (isMax) onsets.push({ t: +(f * FRAME_SEC).toFixed(4), s: +env[f].toFixed(3) });
}

/* ---------- 5. 速度估计（自相关） ---------- */
const BPM_MIN = 70, BPM_MAX = 190;
const lagMin = Math.round(60 / BPM_MAX / FRAME_SEC);
const lagMax = Math.round(60 / BPM_MIN / FRAME_SEC);
const ac = new Float32Array(lagMax + 1);
for (let lag = lagMin; lag <= lagMax; lag++) {
  let s = 0;
  for (let f = 0; f + lag < nFrames; f++) s += env[f] * env[f + lag];
  ac[lag] = s / (nFrames - lag);
}
// 优先 85–170 BPM 区间，避开半倍/倍速歧义
let bestLag = lagMin, bestScore = -1e9;
for (let lag = lagMin; lag <= lagMax; lag++) {
  const bpm = 60 / (lag * FRAME_SEC);
  const w = (bpm >= 85 && bpm <= 170) ? 1.25 : 1.0;
  const sc = ac[lag] * w;
  if (sc > bestScore) { bestScore = sc; bestLag = lag; }
}
const BPM = 60 / (bestLag * FRAME_SEC);

/* ---------- 6. 拍点相位对齐（起音邻近度打分，比包络取值稳健） ---------- */
function gridScore(period, phase) {
  let s = 0;
  for (const o of onsets) {
    const k = (o.t - phase) / period;
    const d = Math.abs(k - Math.round(k)) * period;
    if (d < 0.035) s += o.s * (1 - d / 0.035);
  }
  return s;
}
// 速度精修 + 相位搜索
let BPM2 = BPM, PH2 = 0, SC2 = -1;
for (let bpm = BPM - 1.2; bpm <= BPM + 1.2; bpm += 0.02) {
  const per = 60 / bpm;
  for (let p = 0; p < 120; p++) {
    const ph = p * per / 120;
    const sc = gridScore(per, ph);
    if (sc > SC2) { SC2 = sc; BPM2 = bpm; PH2 = ph; }
  }
}
const PERIOD = 60 / BPM2;
const PHASE = PH2;
// 判断哪个半拍是强拍
const DOWN = gridScore(PERIOD, PHASE) >= gridScore(PERIOD, PHASE + PERIOD / 2) ? PHASE : PHASE + PERIOD / 2;

const beats = [];
for (let k = -2; k * PERIOD + DOWN < DUR; k++) {
  const t = DOWN + k * PERIOD;
  if (t >= 0) beats.push(+t.toFixed(4));
}
const halfBeats = [];
for (let k = -2; k * PERIOD / 2 + PHASE < DUR; k++) {
  const t = PHASE + k * PERIOD / 2;
  if (t >= 0) halfBeats.push(+t.toFixed(4));
}

/* 拍点命中统计（验证网格质量） */
let hit = 0;
for (const bt of beats) {
  if (onsets.some(o => Math.abs(o.t - bt) < 0.035)) hit++;
}

/* ---------- 7. 能量曲线（20Hz，供画面强度用） ---------- */
const E_HZ = 20, eHop = Math.round(SR / E_HZ / HOP) || 1;
const energy = [];
for (let f = 0; f < nFrames; f += eHop) {
  let m = 0, c = 0;
  for (let i = f; i < Math.min(nFrames, f + eHop); i++) { m += rms[i]; c++; }
  energy.push(+(m / c).toFixed(5));
}

/* ---------- 8. 分段诊断：每 5 秒窗口的拍点强度 ---------- */
const segs = [];
for (let s = 0; s + 5 <= DUR; s += 5) {
  let on = 0;
  for (const o of onsets) if (o.t >= s && o.t < s + 5) on++;
  let b = 0, c = 0;
  for (const bt of beats) {
    if (bt >= s && bt < s + 5) {
      const f = Math.round(bt / FRAME_SEC);
      if (f < nFrames) { b += Math.max(0, env[f]); c++; }
    }
  }
  let er = 0, ec = 0;
  for (let i = Math.round(s * E_HZ); i < Math.round((s + 5) * E_HZ) && i < energy.length; i++) { er += energy[i]; ec++; }
  segs.push({ from: s, onsets: on, beatStrength: +(b / (c || 1)).toFixed(2), rms: +(er / (ec || 1)).toFixed(4) });
}

const out = { audio: AUDIO, dur: +DUR.toFixed(3), bpm: +BPM2.toFixed(2), period: +PERIOD.toFixed(5),
  phase: +PHASE.toFixed(4), down: +DOWN.toFixed(4), hit: hit + '/' + beats.length,
  beats, halfBeats, onsets, energy, energyHz: E_HZ };
fs.writeFileSync(path.join(__dirname, 'beats.json'), JSON.stringify(out));

/* ---------- 报告 ---------- */
console.log('时长      ', out.dur, 's');
console.log('BPM       ', out.bpm, '  周期', out.period, 's');
console.log('强拍相位  ', out.down, 's   半拍相位', out.phase, 's');
console.log('拍点命中  ', out.hit, '  起音数', onsets.length);
console.log('前 12 强拍', beats.slice(0, 12).join(' '));
console.log('\n分段诊断（每 5 秒）');
console.log(' 起点  起音数  拍点强度  RMS');
segs.forEach(s => console.log(
  String(s.from).padStart(5), String(s.onsets).padStart(6), String(s.beatStrength).padStart(9), String(s.rms).padStart(8)));
