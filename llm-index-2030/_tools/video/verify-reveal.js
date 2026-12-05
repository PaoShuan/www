const { chromium } = require('playwright-core');
const path = require('path');
const PAGE = 'file:///' + path.resolve(__dirname, '../../index.html').replace(/\\/g, '/');

(async () => {
  const b = await chromium.launch({
    executablePath: 'C://Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(PAGE, { waitUntil: 'load' });
  await p.waitForTimeout(700);

  // 挑一个靠下的 .r 作为样本
  const pick = await p.evaluate(() => {
    const els = [...document.querySelectorAll('.r')];
    const idx = Math.min(4, els.length - 1);
    els[idx].scrollIntoView({ block: 'center' });
    return { idx, total: els.length, text: (els[idx].textContent || '').trim().slice(0, 18) };
  });
  await p.waitForTimeout(1000);
  const first = await p.evaluate(i => document.querySelectorAll('.r')[i].classList.contains('in'), pick.idx);

  // 滚回顶部，让它离开视口
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(900);
  const away = await p.evaluate(i => document.querySelectorAll('.r')[i].classList.contains('in'), pick.idx);

  // 再滚回去
  await p.evaluate(i => document.querySelectorAll('.r')[i].scrollIntoView({ block: 'center' }), pick.idx);
  await p.waitForTimeout(1000);
  const back = await p.evaluate(i => document.querySelectorAll('.r')[i].classList.contains('in'), pick.idx);

  // 计数器：进入 → 读数；离开 → 归零；回来 → 重新计数
  await p.evaluate(() => document.getElementById('userCnt').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(2600);
  const cntIn = await p.evaluate(() => document.getElementById('userCnt').textContent.trim());
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(800);
  const cntAway = await p.evaluate(() => document.getElementById('userCnt').textContent.trim());
  await p.evaluate(() => document.getElementById('userCnt').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(400);
  const cntMid = await p.evaluate(() => document.getElementById('userCnt').textContent.trim());

  // 台阶柱子高度
  await p.evaluate(() => document.querySelector('.stairs').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(1800);
  const barIn = await p.evaluate(() => {
    const b = document.querySelector('.st i');
    return b ? b.style.height : 'none';
  });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(900);
  const barAway = await p.evaluate(() => {
    const b = document.querySelector('.st i');
    return b ? b.style.height : 'none';
  });

  console.log('样本 .r 序号', pick.idx, '/', pick.total, '文字:', pick.text);
  console.log('1) 滚入后 .in      :', first, first ? '✓' : '✗');
  console.log('2) 滚走后 .in      :', away, away === false ? '✓ 已复位' : '✗ 没复位');
  console.log('3) 再滚回 .in      :', back, back ? '✓ 重播' : '✗ 不重播');
  console.log('计数器 进入:', cntIn, '| 离开:', cntAway, '| 回来 0.4s:', cntMid);
  console.log('台阶高度 进入:', barIn, '| 离开:', barAway);
  await b.close();
})();
