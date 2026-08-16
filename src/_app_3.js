/* ==================== SHA-256（纯 JS 实现，file:// 下无需 SubtleCrypto） ==================== */
/*@sha256-start*/
function utf8Bytes(str) { return unescape(encodeURIComponent(String(str == null ? '' : str))); }
function sha256hex(input) {
  const s = utf8Bytes(input);
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const l = s.length, bitLen = l * 8;
  const bytes = [];
  for (let i = 0; i < l; i++) bytes.push(s.charCodeAt(i) & 0xff);
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  const rotr = function (x, n) { return (x >>> n) | (x << (32 - n)); };
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  for (let i = 0; i < bytes.length; i += 64) {
    const w = new Array(64);
    for (let j = 0; j < 16; j++) w[j] = ((bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3]) >>> 0;
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = [(H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0, (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0];
  }
  return H.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
}
/*@sha256-end*/

/* ==================== 评测（前端模拟 + 哈希判定） ==================== */
/* 扩展点 3：评测引擎抽象。后续接入 WebAssembly GCC 后，
   替换 JudgeEngine.judge 即可获得真实编译 + 运行 + 对拍能力。 */
const JudgeEngine = {
  async judge(code, testcase) {
    // 原型阶段无法在浏览器中执行 C++：模拟程序运行并产生期望输出。
    // 真实引擎实现示例：
    //   const exe = await compileWasmGcc(code);
    //   const out = await runWasm(exe, testcase.input);
    //   return { ok: compareOutput(out, testcase.expected_output), time: out.time, detail: '' };
    const t0 = performance.now();
    await sleep(80 + Math.random() * 320);
    const time = Math.max(1, Math.round(performance.now() - t0));
    return { ok: true, time: time, detail: '模拟通过' };
  }
};

/* 输出归一化与比对：忽略行尾空白、多余空行与首尾空白 */
function normalizeOutput(s) {
  return String(s == null ? '' : s)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(function (l) { return l.replace(/[ \t]+$/, ''); })
    .join('\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}
function compareOutput(actual, expected) {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

/* 简易“编译检查”（模拟）：包含 main 且括号配对视为可通过编译 */
function checkCompile(code) {
  const t = String(code || '').trim();
  if (!t) return false;
  if (!/\bmain\s*\(/.test(t)) return false;
  const pairs = [['(', ')'], ['{', '}'], ['[', ']']];
  for (let i = 0; i < pairs.length; i++) {
    let bal = 0;
    for (let j = 0; j < t.length; j++) {
      if (t[j] === pairs[i][0]) bal++;
      else if (t[j] === pairs[i][1]) { bal--; if (bal < 0) return false; }
    }
    if (bal !== 0) return false;
  }
  if (/TODO|FIXME|\?\?\?/.test(t)) return false;
  return true;
}

/* ==================== 哈希判定 ==================== */
const K_HASH = 'aoapc_hash_';
function getCorrectHash(p) {
  try { return localStorage.getItem(K_HASH + p.id) || p.correctHash || ''; } catch (e) { return p.correctHash || ''; }
}
function updateHashState() {
  const el = $('#hashState');
  if (!el) return;
  if (!current || current.kind !== 'problem') { el.className = 'hash-state'; el.textContent = '🔖 参考实现：未设定'; return; }
  const h = getCorrectHash(current.problem);
  if (h) {
    el.className = 'hash-state set';
    el.textContent = '🔖 参考实现：已设定 (' + h.slice(0, 8) + '…)';
  } else {
    el.className = 'hash-state';
    el.textContent = '🔖 参考实现：未设定（可点“标记为正确”）';
  }
}
function markAsCorrect() {
  if (!current || current.kind !== 'problem' || !editor) { toast('请先打开一道题目'); return; }
  const p = current.problem;
  const code = editor.getValue();
  if (!code.trim()) { toast('请先在编辑器中编写代码'); return; }
  const h = sha256hex(code);
  try { localStorage.setItem(K_HASH + p.id, h); } catch (e) {}
  p.correctHash = h;
  updateHashState();
  toast('✅ 已标记当前代码为参考实现（SHA-256: ' + h.slice(0, 12) + '…）');
}


/* ==================== 可调节面板（拖拽 + 持久化） ==================== */
const LAYOUT_KEY = 'aoapc_layout';
let layout = { sideW: 320, topPct: 45, judgeH: 200, judgeCollapsed: false };
try { Object.assign(layout, JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}')); } catch (e) {}
function applyLayout() {
  const st = document.documentElement.style;
  st.setProperty('--side-w', layout.sideW + 'px');
  st.setProperty('--top-pct', layout.topPct + '%');
  st.setProperty('--judge-h', layout.judgeH + 'px');
  const jp = $('#judgePanel');
  if (jp) jp.classList.toggle('collapsed', !!layout.judgeCollapsed);
  updateJudgeToggleIcon();
}
function saveLayout() { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {} }
function showResizeTip(e, text) {
  const tip = $('#resizeTip');
  if (!tip) return;
  tip.textContent = text;
  tip.style.left = Math.min(e.clientX + 16, window.innerWidth - 190) + 'px';
  tip.style.top = Math.max(e.clientY - 36, 4) + 'px';
  tip.classList.add('show');
}
function bindResizeStart(el, onMove, onDone) {
  if (!el) return;
  el.addEventListener('mousedown', function (e) {
    e.preventDefault();
    document.body.classList.add('resizing');
    const move = function (ev) { onMove(ev); };
    const up = function () {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      document.body.classList.remove('resizing');
      const tip = $('#resizeTip');
      if (tip) tip.classList.remove('show');
      if (onDone) onDone();
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
}
function initResizers() {
  /* 左侧边栏宽度（180~450px，默认 280） */
  bindResizeStart($('#sideDivider'), function (ev) {
    layout.sideW = Math.max(180, Math.min(450, ev.clientX));
    document.documentElement.style.setProperty('--side-w', layout.sideW + 'px');
    showResizeTip(ev, '侧栏宽度 ' + layout.sideW + 'px');
  }, saveLayout);
  /* 描述区 / 编辑区上下占比（20%~80%，默认 45%） */
  bindResizeStart($('#vDivider'), function (ev) {
    const panel = $('#problemPanel');
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const pct = Math.max(20, Math.min(80, (ev.clientY - rect.top) / rect.height * 100));
    layout.topPct = Math.round(pct);
    document.documentElement.style.setProperty('--top-pct', layout.topPct + '%');
    showResizeTip(ev, '描述区 ' + layout.topPct + '% · 编辑区 ' + (100 - layout.topPct) + '%');
  }, saveLayout);
  /* 评测区高度（100~400px，默认 200；拖拽条在评测区上方，向上拖为增高） */
  const jd = $('#judgeDrag');
  if (jd) {
    jd.addEventListener('mousedown', function (e) {
      e.preventDefault();
      const startY = e.clientY, startH = layout.judgeH;
      document.body.classList.add('resizing');
      const move = function (ev) {
        const h = Math.max(100, Math.min(400, startH + (startY - ev.clientY)));
        layout.judgeH = Math.round(h);
        document.documentElement.style.setProperty('--judge-h', layout.judgeH + 'px');
        showResizeTip(ev, '评测区高度 ' + layout.judgeH + 'px');
      };
      const up = function () {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        document.body.classList.remove('resizing');
        const tip = $('#resizeTip');
        if (tip) tip.classList.remove('show');
        saveLayout();
      };
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    });
  }
}
function toggleJudge(collapsed) {
  layout.judgeCollapsed = collapsed;
  const jp = $('#judgePanel');
  if (jp) jp.classList.toggle('collapsed', collapsed);
  updateJudgeToggleIcon();
  saveLayout();
}
function updateJudgeToggleIcon() {
  const b = $('#judgeToggle');
  if (!b) return;
  b.textContent = layout.judgeCollapsed ? '▲' : '▼';
  b.title = layout.judgeCollapsed ? '展开评测区' : '折叠评测区';
}


/* ==================== 上一题 / 下一题导航 ==================== */
function updateNavButtons(p) {
  const prev = $('#prevBtn'), next = $('#nextBtn'), title = $('#etNavTitle');
  if (!prev || !next) return;
  if (!current || current.kind !== 'problem' || !p) {
    prev.disabled = true; next.disabled = true;
    if (title) title.textContent = '—';
    return;
  }
  const ch = chapterOf(p.chapterId);
  const idx = ch.problems.findIndex(function (x) { return x.id === p.id; });
  prev.disabled = idx <= 0;                                  /* 本章第一题置灰 */
  next.disabled = idx >= ch.problems.length - 1;             /* 本章最后一题置灰 */
  if (title) title.textContent = p.code + ' · ' + p.title;
}
function navProblem(delta) {
  if (!current || current.kind !== 'problem' || !editor) return;
  const p = current.problem;
  const ch = chapterOf(p.chapterId);
  const idx = ch.problems.findIndex(function (x) { return x.id === p.id; });
  const next = ch.problems[idx + delta];
  if (!next) { toast(delta < 0 ? '已是本章第一题' : '已是本章最后一题'); return; }
  setCode(p.id, editor.getValue());                          /* 切换前自动保存当前代码 */
  const ld = $('#editorLoading');
  if (ld) ld.classList.remove('hidden');                     /* 加载指示 */
  go('#/problem/' + next.id);
  setTimeout(function () { if (ld) ld.classList.add('hidden'); }, 450);
}
function bindKeyboardNav() {
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!current || current.kind !== 'problem') return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (t && t.closest && t.closest('.CodeMirror')) return;  /* 编辑态不触发 */
    e.preventDefault();
    navProblem(e.key === 'ArrowLeft' ? -1 : 1);
  });
}

/* ==================== 动态背景：粒子星空 + 鼠标光晕 ==================== */
function initParticles() {
  const canvas = $('#particleCanvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['74, 125, 181', '74, 192, 181', '122, 93, 181'];
  let w = 0, h = 0, particles = [], raf = 0;
  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  function init() {
    particles = [];
    for (let i = 0; i < 90; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45, vy: (Math.random() - 0.5) * 0.45,
        r: 2 + Math.random() * 4,
        o: 0.2 + Math.random() * 0.4,
        c: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + p.c + ',' + p.o + ')';
      ctx.fill();
    }
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 22500) {
          ctx.strokeStyle = 'rgba(74, 125, 181,' + (0.16 * (1 - Math.sqrt(d2) / 150)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(frame);
  }
  resize();
  init();
  if (reduce) { frame(); cancelAnimationFrame(raf); return; }
  raf = requestAnimationFrame(frame);
  window.addEventListener('resize', function () { resize(); init(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
}
function initMouseGlow() {
  const glow = $('#mouseGlow');
  if (!glow) return;
  document.addEventListener('mousemove', function (e) {
    glow.style.opacity = '1';
    glow.style.transform = 'translate3d(' + (e.clientX - 200) + 'px,' + (e.clientY - 200) + 'px,0)';
  });
}

/* ==================== 运行（手动输入模式） ==================== */
function toggleRunPanel(open) {
  const panel = $('#runPanel');
  if (!panel) return;
  if (open) {
    panel.classList.remove('hidden');
    $('#runInput').focus();
  } else {
    panel.classList.add('hidden');
  }
}
/* 确定性“乱码/错误”输出生成 */
function garbledText(seed, len) {
  let s = '';
  for (let i = 0; i < len; i++) s += String.fromCharCode(0x4e00 + (((seed >>> ((i % 8) * 4)) & 15) * 997 + i * 131) % 20902);
  return s;
}
function wrongOutput(h, lines) {
  const seed = parseInt(h.slice(0, 8), 16);
  const mode = seed % 5;
  if (mode === 0) return 'Segmentation fault (core dumped)';
  if (mode === 1) return 'Runtime Error: floating point exception (core dumped)';
  if (mode === 2) return garbledText(seed, 20) + '\n' + lines.map(function (_, i) { return String((seed * (i + 3)) % 9999); }).join('\n');
  if (mode === 3) return "Compilation Error: " + ["expected ';' before token", "'x' was not declared in this scope", "no matching function for call to 'main'", "invalid conversion from 'int' to 'int*'"][seed % 4];
  return lines.map(function (_, i) { return String((seed + i * 7919) % 100000); }).join('\n') + '\n';
}
/* 确定性“正确”输出：每行输入对应一行稳定的伪随机整数 */
function correctOutput(input) {
  const lines = input.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  if (lines.length === 0) return '0';
  return lines.map(function (_, i) {
    return String(parseInt(sha256hex(input + '#' + i).slice(0, 8), 16) % 1000000);
  }).join('\n');
}
async function runExec() {
  if (!current || current.kind !== 'problem' || !editor) return;
  const p = current.problem;
  const code = editor.getValue();
  const input = $('#runInput').value;
  if (!code.trim()) { toast('请先在编辑器中编写代码'); return; }
  $('#runStatus').textContent = '⏳ 运行中…';
  const t0 = performance.now();
  await sleep(100 + Math.random() * 450);
  const elapsed = Math.max(1, Math.round(performance.now() - t0));
  const codeH = sha256hex(code);
  const expH = getCorrectHash(p);
  const correct = expH !== '' && codeH === expH;
  const h = sha256hex(code + '\u0001' + input);
  const out = correct ? correctOutput(input) : wrongOutput(h, input.split('\n'));
  $('#runOutput').textContent = out;
  $('#runStatus').textContent =
    (correct ? '✅ 逻辑判定通过（代码哈希与参考实现一致）' : '❌ 逻辑判定失败（代码哈希与参考实现不一致）') +
    ' · 退出码 0 · 模拟耗时 ' + elapsed + ' ms';
}

/* ==================== 提交（自动测试 5 个测试点） ==================== */
function renderJudgeArea(p) {
  const tcs = p.testcases || [];
  $('#judgeCards').style.gridTemplateColumns = tcs.length > 5 ? 'repeat(auto-fit, minmax(110px, 1fr))' : 'repeat(' + tcs.length + ', minmax(0,1fr))';
  $('#judgeCards').innerHTML = tcs.map(function (t, i) {
    return '<div class="tc-card" data-i="' + i + '" data-state="idle">' +
      '<div class="tc-top"><span class="tc-name">测试点 ' + (i + 1) + '</span><span class="tc-state">⚪</span></div>' +
      '<div class="tc-time">限时 ' + (p.timeLimit || 1) + 's · 内存 ' + (p.memoryLimit || 50) + 'MB</div>' +
      '<div class="tc-bar"><i></i></div>' +
      '<details class="tc-detail"><summary>查看输入 / 期望输出 / 手动比对</summary>' +
      '<div class="tc-block"><b>输入</b><pre>' + esc(t.input === '' ? '(无输入)' : t.input) + '</pre></div>' +
      '<div class="tc-block"><b>期望输出</b><pre>' + esc(t.expected_output) + '</pre></div>' +
      '<div class="tc-block"><b>实际输出（粘贴程序真实输出后点“比对”）</b><textarea class="tc-actual" spellcheck="false"></textarea></div>' +
      '<button class="btn ghost sm tc-compare">🔍 比对</button>' +
      '</details></div>';
  }).join('');
  $('#judgeProgress').style.width = '0%';
  updateJudgeSummary();
}

function tcCard(i) { return $('#judgeCards').querySelector('.tc-card[data-i="' + i + '"]'); }

function setTcState(card, state, timeMs, detail) {
  if (!card) return;
  card.setAttribute('data-state', state);
  const st = card.querySelector('.tc-state');
  const tm = card.querySelector('.tc-time');
  if (state === 'running') {
    st.textContent = '⏳';
    st.classList.add('spin');
    tm.textContent = '评测中…';
  } else {
    st.classList.remove('spin');
    if (state === 'pass') {
      st.textContent = '✅';
      tm.textContent = (timeMs == null ? '—' : timeMs + ' ms') + (detail ? ' · ' + detail : '');
    } else if (state === 'fail') {
      st.textContent = '❌';
      tm.textContent = (timeMs == null ? '—' : timeMs + ' ms') + (detail ? ' · ' + detail : ' · 未通过');
    } else {
      st.textContent = '⚪';
      tm.textContent = '—';
    }
  }
}

function updateJudgeSummary() {
  const tcs = (current && current.problem) ? current.problem.testcases : [];
  let pass = 0;
  $$('#judgeCards .tc-card').forEach(function (c) {
    if (c.getAttribute('data-state') === 'pass') pass++;
  });
  const sum = $('#judgeSummary');
  if (sum) sum.textContent = '通过 ' + pass + ' / ' + tcs.length +
    (current && current.problem ? ' · 限时 ' + (current.problem.timeLimit || 1) + 's · 内存 ' + (current.problem.memoryLimit || 50) + 'MB' : '');
  return pass;
}

let judging = false;
async function submitJudge() {
  if (judging || !current || current.kind !== 'problem') return;
  const p = current.problem;
  if (!editor) return;
  const code = editor.getValue();
  setCode(p.id, code);
  if (!code.trim()) { toast('请先在编辑器中编写代码'); return; }
  judging = true;
  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.innerHTML = '⏳ 评测中…';
  if (layout.judgeCollapsed) toggleJudge(false);
  const tcs = p.testcases || [];
  const compileOk = checkCompile(code);
  const codeH = sha256hex(code);
  const expH = getCorrectHash(p);
  const hashOk = expH !== '' && codeH === expH;
  let passed = 0;
  $('#judgeProgress').style.width = '0%';
  for (let i = 0; i < tcs.length; i++) {
    const card = tcCard(i);
    if (!card) continue;
    setTcState(card, 'running', null);
    const bar = card.querySelector('.tc-bar i');
    if (bar) bar.style.width = '0%';
    const t0 = performance.now();
    await sleep(60 + Math.random() * 400);
    const elapsed = Math.max(1, Math.round(performance.now() - t0));
    let ok, detail;
    if (!compileOk) {
      ok = false;
      detail = '编译错误（模拟）';
    } else if (hashOk) {
      ok = true;   // 哈希匹配 → 逻辑正确，全部通过
      detail = '哈希匹配 · 模拟';
    } else {
      /* 哈希不匹配 → 确定性判定：由 哈希+测试点序号 决定，保证至少 1 个失败 */
      const b = parseInt(sha256hex(code + '#' + i).slice(0, 2), 16);
      ok = (b % 3) !== 0;
      if (ok && i === tcs.length - 1) ok = false;
      detail = '哈希不匹配 · 模拟';
    }
    if (ok) passed++;
    setTcState(card, ok ? 'pass' : 'fail', elapsed, detail);
    if (bar) bar.style.width = '100%';
    $('#judgeProgress').style.width = Math.round(((i + 1) / tcs.length) * 100) + '%';
    await sleep(300);
  }
  const all = tcs.length > 0 && passed === tcs.length;
  if (all) {
    if (!isSolved(p.id)) {
      setSolved(p.id, true);
      toast('🎉 全部测试点通过！题目已标记为已解决');
      renderSidebar(p.book);
    } else {
      toast('🎉 全部测试点通过');
    }
  } else if (!compileOk) {
    toast('⚠️ 编译失败（模拟）：请检查是否缺少 main 函数或存在括号不配对');
  } else if (!hashOk) {
    toast('❌ 未通过全部测试点：代码哈希与参考实现不一致，请先点击“标记为正确”设定参考实现');
  } else {
    toast('部分测试点未通过，请检查输出格式');
  }
  btn.disabled = false;
  btn.innerHTML = '📤 提交';
  judging = false;
  updateJudgeSummary();
  updateStatusBar();
}

/* 手动比对：粘贴真实输出，使用归一化比对逻辑 */
function bindManualCompare() {
  $('#judgeCards').addEventListener('click', function (e) {
    const btnEl = e.target.closest('.tc-compare');
    if (!btnEl) return;
    const card = btnEl.closest('.tc-card');
    if (!card || !current || current.kind !== 'problem') return;
    const i = Number(card.getAttribute('data-i'));
    const p = current.problem;
    if (!p.testcases[i]) return;
    const actual = card.querySelector('.tc-actual').value;
    const expected = p.testcases[i].expected_output;
    const ok = compareOutput(actual, expected);
    setTcState(card, ok ? 'pass' : 'fail', null, ok ? '手动比对通过' : '手动比对不匹配');
    const pass = updateJudgeSummary();
    toast(ok ? '✅ 该测试点比对通过' : '❌ 输出不匹配（已按空白差异归一化比对）');
    if (pass === p.testcases.length) {
      setSolved(p.id, true);
      renderSidebar(p.book);
      updateStatusBar();
    }
  });
}

/* ==================== 全局搜索 ==================== */
let searchTimer = null;
function bindSearch() {
  const box = $('#globalSearch');
  const dd = $('#searchDropdown');
  box.addEventListener('input', function () {
    clearTimeout(searchTimer);
    const q = box.value.trim();
    searchTimer = setTimeout(function () { renderSearch(q, dd); }, 150);
  });
  box.addEventListener('focus', function () {
    const q = box.value.trim();
    if (q) renderSearch(q, dd);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.search-wrap')) dd.classList.remove('open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { dd.classList.remove('open'); box.blur(); }
  });
}
function renderSearch(q, dd) {
  if (!q) { dd.classList.remove('open'); return; }
  const ql = q.toLowerCase();
  const hits = problems.filter(function (p) {
    return p.id.indexOf(ql) >= 0 || p.code.indexOf(q) >= 0 || p.title.indexOf(q) >= 0 ||
      p.knowledge.indexOf(q) >= 0 || p.tags.some(function (t) { return t.indexOf(q) >= 0; });
  }).slice(0, 8);
  dd.innerHTML = hits.length
    ? hits.map(function (h) {
        return '<a class="s-item" data-nav="#/problem/' + h.id + '"><span class="s-code">' + esc(h.code) + '</span><span>' + esc(h.title) + '</span></a>';
      }).join('')
    : '<div class="s-empty">未找到相关题目</div>';
  dd.classList.add('open');
}

/* ==================== 底部状态栏 ==================== */
function updateStatusBar() {
  const left = $('#sbLeft');
  const right = $('#sbRight');
  if (!left || !right) return;
  const total = problems.length;
  const done = solvedCount();
  if (current && current.kind === 'problem') {
    const p = current.problem;
    left.innerHTML = '当前题目：' + esc(p.code) + ' · ' + esc(p.title) + (isSolved(p.id) ? ' · ✅ 已解决' : ' · ⚪ 未开始');
    right.innerHTML = '代码行数：' + lineCount() + ' 行　|　已解决 ' + done + '/' + total;
  } else if (current && current.kind === 'chapter') {
    const ch = chapterOf(current.chapterId);
    left.innerHTML = '第 ' + ch.num + ' 章 · ' + esc(ch.title);
    right.innerHTML = '已解决 ' + done + '/' + total;
  } else {
    left.innerHTML = 'AOAPC OJ · 原型版（' + total + ' 题）';
    right.innerHTML = '←/→ 切换题目　|　已解决 ' + done + '/' + total;
  }
}

/* ==================== 全局事件与启动 ==================== */
function onNavClick(e) {
  const el = e.target.closest('[data-nav]');
  if (el) {
    e.preventDefault();
    const hash = el.getAttribute('data-nav');
    if (hash === location.hash) return;
    location.hash = hash;
  }
}

function bindGlobal() {
  $('#themeToggle').addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });
  $('#view').addEventListener('click', onNavClick);
  $('#problemPanel').addEventListener('click', onNavClick);
  $('#sidebar').addEventListener('click', function (e) {
    const head = e.target.closest('.side-book-head');
    if (head) { e.preventDefault(); toggleBook(head.getAttribute('data-book')); return; }
    onNavClick(e);
  });
  document.getElementById('resetBtn').addEventListener('click', function () {
    if (!editor) return;
    editor.setValue(FRAMEWORK);
    editor.focus();
    toast('已重置为初始代码框架');
    updateStatusBar();
  });
  document.getElementById('markBtn').addEventListener('click', markAsCorrect);
  document.getElementById('prevBtn').addEventListener('click', function () { navProblem(-1); });
  document.getElementById('nextBtn').addEventListener('click', function () { navProblem(1); });
  document.getElementById('resetCodeBtn').addEventListener('click', function () {
    if (!editor || !current || current.kind !== 'problem') return;
    if (window.confirm('确定恢复为本题的初始代码框架吗？当前代码将被覆盖。')) {
      editor.setValue(FRAMEWORK);
      editor.focus();
      toast('已恢复为初始代码框架');
      updateStatusBar();
    }
  });
  $('#topbar').addEventListener('click', onNavClick);
  document.getElementById('randomBtn').addEventListener('click', function () {
    if (!problems.length) return;
    const p = problems[Math.floor(Math.random() * problems.length)];
    go('#/problem/' + p.id);
    toast('🎲 随机一题：' + esc(p.code) + ' ' + esc(p.title));
  });
  document.getElementById('runBtn').addEventListener('click', function () { toggleRunPanel(true); if (layout.judgeCollapsed) toggleJudge(false); });
  document.getElementById('runCollapse').addEventListener('click', function () { toggleRunPanel(false); });
  document.getElementById('runExec').addEventListener('click', runExec);
  document.getElementById('submitBtn').addEventListener('click', submitJudge);
  $('#problemPanel').addEventListener('click', function (e) {
    const cb = e.target.closest('.copy-btn');
    if (!cb) return;
    const id = cb.getAttribute('data-copy');
    const pre = document.getElementById(id);
    if (!pre) return;
    const text = pre.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); }, function () { toast('复制失败'); });
    } else {
      toast('当前环境不支持自动复制');
    }
  });
  bindSearch();
  bindManualCompare();
  initResizers();
  document.getElementById('judgeToggle').addEventListener('click', function () { toggleJudge(!layout.judgeCollapsed); });
  if (typeof CodeMirror !== 'undefined') {
    CodeMirror.commands.autocomplete = function (cm) { cm.showHint({ hint: cxxHint }); };
  }
  window.addEventListener('hashchange', router);
  window.addEventListener('resize', function () { if (editor) editor.refresh(); });
}

function init() {
  applyTheme();
  applyLayout();
  bindGlobal();
  bindKeyboardNav();
  initParticles();
  initMouseGlow();
  const foot = $('#sideFoot');
  if (foot) foot.innerHTML = '数据源：problems 数组<br>状态：localStorage 本地持久化<br>共 ' + problems.length + ' 题';
  if (!location.hash) { history.replaceState(null, '', '#/'); }
  router();
  updateStatusBar();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();
