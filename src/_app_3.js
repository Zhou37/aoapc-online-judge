/* ==================== 评测（前端模拟） ==================== */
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

/* ---- 测试点卡片渲染（支持 5~20 个测试点，数量自适应网格） ---- */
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
async function runJudge() {
  if (judging || !current || current.kind !== 'problem') return;
  const p = current.problem;
  if (!editor) return;
  const code = editor.getValue();
  setCode(p.id, code);
  if (!code.trim()) { toast('请先在编辑器中编写代码'); return; }
  judging = true;
  const btn = $('#runBtn');
  btn.disabled = true;
  btn.innerHTML = '⏳ 评测中…';
  const tcs = p.testcases || [];
  const compileOk = checkCompile(code);
  let passed = 0;
  $('#judgeProgress').style.width = '0%';
  for (let i = 0; i < tcs.length; i++) {
    const card = tcCard(i);
    if (!card) continue;
    setTcState(card, 'running', null);
    const bar = card.querySelector('.tc-bar i');
    if (bar) bar.style.width = '0%';
    let res;
    if (!compileOk) {
      await sleep(60 + Math.random() * 160);
      res = { ok: false, time: Math.max(1, Math.round(Math.random() * 40)), detail: '编译错误（模拟）' };
    } else {
      res = await JudgeEngine.judge(code, tcs[i]);
    }
    /* 逐条比对输出：真实引擎接入后，res.actual 为程序真实输出 */
    const ok = res.ok && compareOutput(res.actual == null ? tcs[i].expected_output : res.actual, tcs[i].expected_output);
    if (ok) passed++;
    setTcState(card, ok ? 'pass' : 'fail', res.time, res.detail || '');
    if (bar) bar.style.width = '100%';
    $('#judgeProgress').style.width = Math.round(((i + 1) / tcs.length) * 100) + '%';
    await sleep(120);
  }
  const all = tcs.length > 0 && passed === tcs.length;
  if (all && !isSolved(p.id)) {
    setSolved(p.id, true);
    toast('🎉 全部测试点通过！题目已标记为已解决');
    renderSidebar(p.book);
  } else if (!compileOk) {
    toast('⚠️ 编译失败（模拟）：请检查是否缺少 main 函数或存在括号不配对');
  } else if (passed < tcs.length) {
    toast('部分测试点未通过，请检查输出格式');
  }
  btn.disabled = false;
  btn.innerHTML = '▶ 运行代码';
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
    left.innerHTML = 'AOAPC OJ · 原型版（30 题）';
    right.innerHTML = '已解决 ' + done + '/' + total;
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
  document.getElementById('runBtn').addEventListener('click', runJudge);
  document.getElementById('resetBtn').addEventListener('click', function () {
    if (!editor) return;
    editor.setValue(FRAMEWORK);
    editor.focus();
    toast('已重置为初始代码框架');
    updateStatusBar();
  });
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
  if (typeof CodeMirror !== 'undefined') {
    CodeMirror.commands.autocomplete = function (cm) { cm.showHint({ hint: cxxHint }); };
  }
  window.addEventListener('hashchange', router);
  window.addEventListener('resize', function () { if (editor) editor.refresh(); });
}

function init() {
  applyTheme();
  bindGlobal();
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
