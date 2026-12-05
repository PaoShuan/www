/* 验证：1) 每帧运动量  2) 运动峰值与拍点的对齐程度  3) 音画是否等长 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const FF = require('ffmpeg-static');
const B = JSON.parse(fs.readFileSync(path.join(__dirname, 'beats.json'), 'utf8'));

const W = 160, H = 90, FPS = 30;
const raw = execFileSync(FF, ['-v', 'error', '-i', path.join(__dirname, 'test5s.mp4'),
  '-vf', `scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
const n = Math.floor(raw.length / (W * H));
const motion = [0];
for (let i = 1; i < n; i++) {
  let s = 0;
  const a = (i - 1) * W * H, b = i * W * H;
  for (let p = 0; p < W * H; p++) s += Math.abs(raw[a + p] - raw[b + p]);
  motion.push(s / (W * H));
}

const DUR = n / FPS;
const beats = B.beats.filter(t => t < DUR);
console.log(`帧数 ${n}  时长 ${DUR.toFixed(2)}s  平均运动量 ${(motion.reduce((a, b) => a + b, 0) / n).toFixed(2)}`);

/* 每个拍点前后 ±2 帧内的运动量峰值，对比拍点 */
console.log('\n拍点    拍点前2帧  拍点帧  拍点后1帧  拍点后2帧   峰值/基线');
const base = motion.reduce((a, b) => a + b, 0) / n;
const rows = [];
beats.forEach(bt => {
  const f = Math.round(bt * FPS);
  if (f < 2 || f + 2 >= n) return;
  const w = [motion[f - 2], motion[f], motion[f + 1], motion[f + 2]];
  const peak = Math.max(...w);
  rows.push({ bt, f, w, peak, ratio: peak / base });
  console.log(bt.toFixed(3).padStart(6), String(f).padStart(7),
    w.map(v => v.toFixed(1).padStart(8)).join(' '), (peak / base).toFixed(2).padStart(10));
});

const strong = rows.filter(r => r.ratio > 1.6);
console.log(`\n明显卡在拍点上的运动峰值：${strong.length}/${rows.length}`);

/* 全局运动峰值 top 8 */
const idx = motion.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).slice(0, 8);
console.log('\n运动量最高的 8 帧：');
idx.forEach(o => {
  const t = o.i / FPS;
  const near = beats.reduce((best, bt) => Math.abs(bt - t) < Math.abs(best - t) ? bt : best, 999);
  console.log(`  帧 ${String(o.i).padStart(3)}  t=${t.toFixed(3)}  运动量 ${o.v.toFixed(1)}  最近拍点 ${near.toFixed(3)}  偏差 ${((t - near) * 1000).toFixed(0)}ms`);
});

/* 音画时长 */
const { spawnSync } = require('child_process');
const r = spawnSync(FF, ['-hide_banner', '-i', path.join(__dirname, 'test5s.mp4')], { encoding: 'utf8' });
const txt = (r.stdout || '') + (r.stderr || '');
const dm = txt.match(/Duration: (\d+):(\d+):([\d.]+)/);
if (dm) console.log(`\n容器时长 ${dm[1]}:${dm[2]}:${dm[3]}`);
const v = txt.match(/Stream #0:\d+.*Video:.*?(\d+) fps/);
const a = txt.match(/Stream #0:\d+.*Audio: (\w+).*?(\d+) Hz/);
console.log('视频', v ? v[1] + ' fps' : '?', ' 音频', a ? `${a[1]} ${a[2]}Hz` : '?');
