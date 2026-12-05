/* 5 秒验证片段渲染器
   链路：节拍(beats.json) -> 分镜计划 -> 虚拟时钟驱动页面 -> 逐帧截图 -> 后期镜头 -> 混音编码
   关键设计：
   1. 屏蔽 IntersectionObserver，所有揭示由渲染器按时间/位置显式触发（确定性）
   2. 虚拟时钟：暂停全部 CSS 动画/过渡，每帧手动推进 1/fps
   3. 镜头运动在后期用 ffmpeg 做（页面有 position:fixed 元素，页面内 transform 会破坏楔子）
*/
const { chromium } = require('playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FF = require('ffmpeg-static');
const B = JSON.parse(fs.readFileSync(path.join(__dirname, 'beats.json'), 'utf8'));
const PAGE = 'file:///' + path.resolve(__dirname, '../../index.html').replace(/\\/g, '/');
const AUDIO = path.resolve(__dirname, '../../assets/audio/MONTAGEM-PARA-SLAP.mp3');

const FPS = 30;
const DUR = 5.0;
const NF = Math.round(DUR * FPS);
const OUT_W = 1920, OUT_H = 1080, DPR = 1.25;
const SRC_W = Math.round(OUT_W * DPR), SRC_H = Math.round(OUT_H * DPR);
const PAPER = '0xEDE6D6';

const RAW = path.join(__dirname, 'frames-raw');
const OUT = path.join(__dirname, 'frames-out');
for (const d of [RAW, OUT]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }

/* ---------- 工具 ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const easeOut = u => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
// 确定性伪随机（-1..1）
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

/* ---------- 拍点 ---------- */
const beats = B.beats.filter(t => t < DUR + 0.5);
const b = i => beats[i];
console.log('拍点:', beats.map(t => t.toFixed(3)).join(' '));

/* ---------- 计划（依赖页面几何，measure 后填充） ---------- */
const PLAN = {
  scroll: null,          // {t0, t1, y1}
  forced: [],            // {t, sel}  封面元素按拍点揭示
  impacts: [],           // {t, amp, rot}
  flashes: [],           // {t, color, amp, decay}
  cam: null
};

/* 卡拍揭示的元素（选择器固定，时间在 buildPlan 里按拍点填） */
const FORCED = [
  { beat: 0, sel: '#cover h1 .slam:nth-child(1)' },   // 指数
  { beat: 1, sel: '#cover h1 .slam:nth-child(2)' },   // EXPONENTIAL
  { beat: 2, sel: '#cover .eyebrow' },
  { beat: 2, sel: '#cover .sub' },
  { beat: 3, sel: '#cover .scroll' }
];

function buildPlan(geo) {
  const vh = geo.vh;
  PLAN.forced = FORCED.map(f => ({ t: b(f.beat), sel: f.sel }));
  // 滚动：b3 起滚，冲到 a2 中段
  PLAN.scroll = { t0: b(3), t1: DUR, y1: geo.a2.top + vh * 0.32 };
  // 冲击：每个强拍给一次，幅度不同
  PLAN.impacts = [
    { t: b(0), amp: 20, rot: 0.9 },
    { t: b(1), amp: 11, rot: -0.5 },
    { t: b(2), amp: 7, rot: 0.3 },
    { t: b(5), amp: 9, rot: -0.35 },
    { t: b(8), amp: 24, rot: 1.1 },
    { t: b(10), amp: 12, rot: -0.6 }
  ];
  // 闪白/闪红
  PLAN.flashes = [
    { t: b(0), color: '#EDE6D6', amp: 0.55, decay: 0.10 },
    { t: b(8), color: '#D9281C', amp: 0.75, decay: 0.14 }
  ];
  // 镜头：封面缓推 -> 滚动时拉回 -> b8 推近
  PLAN.cam = t => {
    let zoom = 1.0;
    if (t < b(3)) zoom = 1.0 + 0.06 * smooth(t / b(3));
    else zoom = 1.06 - 0.06 * smooth((t - b(3)) / 0.9);
    // 冲击带来的额外推近
    for (const im of PLAN.impacts) {
      if (t >= im.t) zoom += (im.amp / 20) * 0.07 * Math.exp(-(t - im.t) / 0.16);
    }
    return { zoom, cx: 0.5, cy: 0.5 };
  };
}

function scrollAt(t) {
  const s = PLAN.scroll;
  if (t <= s.t0) return 0;
  return s.y1 * smooth((t - s.t0) / (s.t1 - s.t0));
}

/* 镜头：返回裁剪框与旋转角 */
function camera(t) {
  const c = PLAN.cam(t);
  let dx = 0, dy = 0, rot = 0;
  PLAN.impacts.forEach((im, i) => {
    if (t < im.t) return;
    const e = Math.exp(-(t - im.t) / 0.085);
    dx += im.amp * e * hash(i * 2 + 1);
    dy += im.amp * e * hash(i * 2 + 2);
    rot += im.rot * e;
  });
  const w = SRC_W / c.zoom, h = SRC_H / c.zoom;
  const maxX = (SRC_W - w) / 2, maxY = (SRC_H - h) / 2;
  const x = clamp(c.cx * SRC_W - w / 2 + dx, -maxX, maxX);
  const y = clamp(c.cy * SRC_H - h / 2 + dy, -maxY, maxY);
  return { w: Math.round(w), h: Math.round(h), x: Math.round(x), y: Math.round(y), rot };
}

function flashAt(t) {
  let best = { op: 0, color: '#D9281C' };
  for (const f of PLAN.flashes) {
    if (t < f.t) continue;
    const op = f.amp * Math.exp(-(t - f.t) / f.decay);
    if (op > best.op) best = { op, color: f.color };
  }
  return best;
}

/* ---------- 页面内注入 ---------- */
const INIT = () => {
  // 屏蔽 IO：所有揭示改由渲染器驱动
  window.IntersectionObserver = function () {
    this.observe = function () {}; this.unobserve = function () {};
    this.disconnect = function () {}; this.takeRecords = function () { return []; };
  };
};

const SETUP = (forcedAll) => {
  const snd = document.getElementById('snd');
  if (snd) snd.style.display = 'none';
  const bgm = document.getElementById('bgm');
  if (bgm) bgm.removeAttribute('src');

  // 标记"按拍点揭示"的元素，通用视口规则跳过它们
  forcedAll.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => el.setAttribute('data-forced', '1'));
  });

  const fl = document.createElement('div');
  fl.id = '__flash';
  fl.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;opacity:0';
  document.body.appendChild(fl);

  // 虚拟时钟（注意：Web Animations 的 currentTime / endTime 单位是毫秒）
  const seen = new WeakMap();
  let gen = 0;
  window.__cut = () => { gen++; };
  window.__step = (dt) => {
    const ms = dt * 1000;
    document.getAnimations().forEach(a => {
      let st = seen.get(a);
      if (!st || st.gen !== gen) { st = { gen, t: 0 }; seen.set(a, st); a.pause(); }
      if (a.playState !== 'paused') a.pause();
      st.t += ms;
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      if (isFinite(end) && st.t >= end) { try { a.finish(); } catch (e) {} }
      else { try { a.currentTime = st.t; } catch (e) {} }
    });
  };

  // 揭示：forced 立即揭示，其余按进入视口触发
  window.__reveal = (vh, forced) => {
    forced.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.classList.add('in'));
    });
    document.querySelectorAll('.r, .slam').forEach(el => {
      if (el.classList.contains('in')) return;
      if (el.hasAttribute('data-forced')) return;      // 卡拍元素只由 forced 触发
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.86 && r.bottom > 0) el.classList.add('in');
    });
    document.querySelectorAll('.band').forEach(el => {
      if (el.classList.contains('on')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.82 && r.bottom > 0) el.classList.add('on');
    });
  };

  // 柱状图：进入视口后按 90ms 阶梯起跳
  const st = { t0: null };
  window.__stairs = (t, vh) => {
    const box = document.getElementById('stairs');
    if (!box) return;
    if (st.t0 === null) {
      const r = box.getBoundingClientRect();
      if (r.top < vh * 0.8 && r.bottom > 0) st.t0 = t; else return;
    }
    box.querySelectorAll('.st i').forEach((bar, i) => {
      if (bar.dataset.done) return;
      if (t >= st.t0 + i * 0.09) { bar.style.height = bar.dataset.h + '%'; bar.dataset.done = '1'; }
    });
  };

  // 计数器：进入视口后 2.2 秒滚完
  const cn = { t0: null };
  window.__count = (t, vh) => {
    const el = document.getElementById('userCnt');
    if (!el) return;
    if (cn.t0 === null) {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) cn.t0 = t; else return;
    }
    const p = clamp((t - cn.t0) / 2.2, 0, 1);
    el.textContent = Math.round(1e8 * (1 - Math.pow(1 - p, 4))).toLocaleString('en-US');
  };

  window.__flash = (op, color) => {
    const f = document.getElementById('__flash');
    f.style.background = color; f.style.opacity = String(op);
  };

  const geo = { vh: window.innerHeight, vw: window.innerWidth, docH: document.documentElement.scrollHeight };
  ['cover', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { const r = el.getBoundingClientRect(); geo[id] = { top: Math.round(r.top + window.scrollY), h: Math.round(r.height) }; }
  });
  return geo;
};

/* ---------- 主流程 ---------- */
(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  });
  const ctx = await browser.newContext({
    viewport: { width: OUT_W, height: OUT_H }, deviceScaleFactor: DPR
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });

  await page.addInitScript(INIT);
  await page.goto(PAGE, { waitUntil: 'load' });
  await page.waitForTimeout(400);

  const geo = await page.evaluate(SETUP, FORCED.map(f => f.sel));
  buildPlan(geo);
  console.log('几何:', JSON.stringify({ vh: geo.vh, vw: geo.vw, docH: geo.docH, cover: geo.cover, a1: geo.a1, a2: geo.a2 }));
  console.log('滚动目标 y1 =', PLAN.scroll.y1);

  const t0 = Date.now();
  let msDrive = 0, msShot = 0, msPost = 0;
  for (let i = 0; i < NF; i++) {
    const t = i / FPS;
    const y = Math.round(scrollAt(t));
    const forced = PLAN.forced.filter(f => f.t <= t + 1e-6).map(f => f.sel);
    const fl = flashAt(t);

    let s = Date.now();
    await page.evaluate(([yy, tt, vh, forcedSel, fop, fcol]) => {
      window.scrollTo(0, yy);
      return new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__reveal(vh, forcedSel);
        window.__stairs(tt, vh);
        window.__count(tt, vh);
        window.__flash(fop, fcol);
        res();
      })));
    }, [y, t, geo.vh, forced, fl.op, fl.color]);

    await page.evaluate(dt => window.__step(dt), i === 0 ? 0 : 1 / FPS);
    msDrive += Date.now() - s;

    s = Date.now();
    const raw = path.join(RAW, 'f' + String(i).padStart(4, '0') + '.png');
    await page.screenshot({ path: raw });
    msShot += Date.now() - s;

    // 后期镜头
    s = Date.now();
    const c = camera(t);
    const out = path.join(OUT, 'f' + String(i).padStart(4, '0') + '.png');
    const vf = [];
    if (Math.abs(c.rot) > 0.002) vf.push(`rotate=${(c.rot * Math.PI / 180).toFixed(5)}:c=${PAPER}`);
    vf.push(`crop=${c.w}:${c.h}:${c.x}:${c.y}`);
    vf.push(`scale=${OUT_W}:${OUT_H}:flags=lanczos`);
    execFileSync(FF, ['-v', 'error', '-y', '-i', raw, '-vf', vf.join(','), out]);
    msPost += Date.now() - s;

    if (i % 30 === 0) {
      const diag = await page.evaluate(() => ({
        inCount: document.querySelectorAll('.r.in, .slam.in').length,
        total: document.querySelectorAll('.r, .slam').length,
        anims: document.getAnimations().length,
        coverClip: getComputedStyle(document.querySelector('#cover h1 .slam')).clipPath,
        coverOp: getComputedStyle(document.querySelector('#cover .eyebrow')).opacity
      }));
      console.log(`  帧 ${i}/${NF}  t=${t.toFixed(2)}  y=${y}  zoom=${(SRC_W / c.w).toFixed(3)}  rot=${c.rot.toFixed(2)}` +
        `  | 揭示 ${diag.inCount}/${diag.total}  动画 ${diag.anims}  指数clip=${diag.coverClip}  eyebrow不透明度=${diag.coverOp}`);
    }
  }
  console.log(`渲染完成 ${NF} 帧，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s` +
    `  （驱动 ${(msDrive / 1000).toFixed(1)}s / 截图 ${(msShot / 1000).toFixed(1)}s / 后期 ${(msPost / 1000).toFixed(1)}s）`);
  if (errs.length) console.log('页面报错:', errs.join(' | ')); else console.log('页面无报错');

  await browser.close();

  /* ---------- 混音编码 ---------- */
  const mp4 = path.join(__dirname, 'test5s.mp4');
  execFileSync(FF, ['-v', 'error', '-y',
    '-framerate', String(FPS), '-i', path.join(OUT, 'f%04d.png'),
    '-ss', '0', '-t', String(DUR), '-i', AUDIO,
    '-filter:a', `afade=t=in:st=0:d=0.02,afade=t=out:st=${DUR - 0.18}:d=0.18`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', mp4]);
  console.log('输出:', mp4, (fs.statSync(mp4).size / 1048576).toFixed(2) + ' MB');
})();
