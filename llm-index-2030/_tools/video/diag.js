/* 诊断：分段看速度与相位是否稳定 */
const fs = require('fs');
const path = require('path');
const B = JSON.parse(fs.readFileSync(path.join(__dirname, 'beats.json'), 'utf8'));
const P = B.period;
const on = B.onsets;

console.log('全局 BPM', B.bpm, '周期', P);
console.log('\n每 10 秒窗口：局部最佳速度 / 最佳相位 / 该相位下的起音命中数');
console.log(' 起点   局部BPM   相位(s)   命中/拍数   命中强度均值');

for (let s = 0; s + 10 <= B.dur; s += 10) {
  const seg = on.filter(o => o.t >= s && o.t < s + 10);
  // 局部速度：起音间隔直方图，找最常见的间隔
  const ivs = [];
  for (let i = 1; i < seg.length; i++) ivs.push(seg[i].t - seg[i - 1].t);
  // 用候选周期打分：起音落在周期整数倍上的程度
  let bestBpm = 0, bestSc = -1, bestPh = 0;
  for (let bpm = 80; bpm <= 180; bpm += 0.5) {
    const per = 60 / bpm;
    for (let p = 0; p < 24; p++) {
      const ph = p * per / 24;
      let sc = 0;
      for (const o of seg) {
        const k = (o.t - s - ph) / per;
        const d = Math.abs(k - Math.round(k)) * per;   // 到最近网格线的距离（秒）
        if (d < 0.035) sc += o.s * (1 - d / 0.035);
      }
      if (sc > bestSc) { bestSc = sc; bestBpm = bpm; bestPh = ph; }
    }
  }
  const per = 60 / bestBpm;
  let hit = 0, hs = 0, nb = 0;
  for (let t = s + bestPh; t < s + 10; t += per) {
    nb++;
    const near = seg.filter(o => Math.abs(o.t - t) < 0.035);
    if (near.length) { hit++; hs += Math.max(...near.map(o => o.s)); }
  }
  console.log(String(s).padStart(5), String(bestBpm).padStart(8), bestPh.toFixed(3).padStart(9),
    (hit + '/' + nb).padStart(11), (hit ? hs / hit : 0).toFixed(2).padStart(13));
}

console.log('\n前 3 秒的起音（时间 / 强度）：');
on.filter(o => o.t < 3).forEach(o => console.log('  ', o.t.toFixed(3), o.s));
console.log('\n55–58 秒的起音：');
on.filter(o => o.t >= 55 && o.t < 58).forEach(o => console.log('  ', o.t.toFixed(3), o.s));
