(function () {
'use strict';

/* ==================== 工具函数 ==================== */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
const sleep = (ms) => new Promise(function (r) { setTimeout(r, ms); });
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
}

/* ==================== 书籍 / 章节 / 题目 索引 ==================== */
/* 扩展点 1：新书/新章节只需在 problems 中追加题目，此处自动聚合 */
const BOOKS = [
  { id: 'aoapc2', title: '算法竞赛入门经典（第2版）', short: '入门经典', author: '刘汝佳', color: '#4a7db5', color2: '#5a8dc5', blurb: '紫书 · 语言基础与算法入门，覆盖第 1~8 章共 60 道例题与习题。' },
  { id: 'tiac', title: '算法竞赛入门经典 · 训练指南', short: '训练指南', author: '刘汝佳', color: '#2d7d46', color2: '#3aa05c', blurb: '蓝书 · 算法进阶与实战训练，覆盖第 1~6 章共 60 道例题与习题。' }
];
function bookOf(id) { return BOOKS.find(function (b) { return b.id === id; }) || BOOKS[0]; }

function buildChapters() {
  const m = new Map();
  problems.forEach(function (p) {
    const key = p.book + '|' + p.chapter;
    if (!m.has(key)) m.set(key, { id: p.chapterId, book: p.book, num: p.chapter, title: p.chapterTitle, problems: [] });
    m.get(key).problems.push(p);
  });
  const arr = Array.from(m.values());
  arr.forEach(function (c) { c.problems.sort(function (a, b) { return a.seq - b.seq; }); });
  return arr;
}
/* 兼容旧数据：未带 correctHash 字段的题目补空字符串占位 */
problems.forEach(function (p) { if (!('correctHash' in p)) p.correctHash = ''; });
const CHAPTERS = buildChapters();
function chapterOf(id) { return CHAPTERS.find(function (c) { return c.id === id; }); }
function problemOf(id) { return problems.find(function (p) { return p.id === id; }); }
function problemsOfBook(bid) { return problems.filter(function (p) { return p.book === bid; }); }

/* ==================== 本地状态（localStorage） ==================== */
/* 扩展点 2：状态按题目 id 存储，页面刷新后自动恢复 */
const K_STATUS = 'aoapc_status_v1';
const K_CODE = 'aoapc_code_';
const K_THEME = 'aoapc_theme';
let solvedMap = {};
try { solvedMap = JSON.parse(localStorage.getItem(K_STATUS) || '{}'); } catch (e) { solvedMap = {}; }
function saveSolved() { localStorage.setItem(K_STATUS, JSON.stringify(solvedMap)); }
function isSolved(id) { return !!solvedMap[id]; }
function setSolved(id, v) { solvedMap[id] = v ? 1 : 0; saveSolved(); }
function solvedCount() { return Object.keys(solvedMap).filter(function (k) { return solvedMap[k] && problemOf(k); }).length; }
function getCode(id) { try { return localStorage.getItem(K_CODE + id) || ''; } catch (e) { return ''; } }
function setCode(id, code) { try { localStorage.setItem(K_CODE + id, code); } catch (e) {} }

/* ==================== 明暗主题 ==================== */
let theme = (function () { try { return localStorage.getItem(K_THEME) || 'dark'; } catch (e) { return 'dark'; } })();
function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = $('#themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  try { localStorage.setItem(K_THEME, theme); } catch (e) {}
  if (window.editor) window.editor.setOption('theme', theme === 'dark' ? 'aoapc-dark' : 'eclipse');
}

/* ==================== 哈希路由 ==================== */
const routes = [
  { re: /^#\/$/, fn: viewHome },
  { re: /^#\/book\/([^\/]+)\/?$/, fn: viewBook },
  { re: /^#\/chapter\/([^\/]+)\/?$/, fn: viewChapter },
  { re: /^#\/problem\/([^\/]+)\/?$/, fn: viewProblem }
];
let current = { kind: 'home' };
function router() {
  const h = location.hash || '#/';
  for (let i = 0; i < routes.length; i++) {
    const mm = h.match(routes[i].re);
    if (mm) { routes[i].fn(mm); animateIn(); return; }
  }
  viewHome(null);
  animateIn();
}
/* 视图切换淡入 */
function animateIn() {
  const els = [$('#view'), $('#pdescPanel')];
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    if (!el || el.classList.contains('hidden')) continue;
    el.classList.remove('page-anim');
    void el.offsetWidth;
    el.classList.add('page-anim');
  }
}
function go(hash) { location.hash = hash; }

function showProblemPanel() {
  $('#view').classList.add('hidden');
  $('#problemPanel').classList.remove('hidden');
}
function hideProblemPanel() {
  $('#problemPanel').classList.add('hidden');
  $('#view').classList.remove('hidden');
}

/* ==================== 侧边栏（书籍手风琴 + 章节目录树） ==================== */
/* 书籍展开状态持久化：aoapc_expanded_books */
const K_EXPANDED = 'aoapc_expanded_books';
let expandedBooks = [];
try {
  const v = JSON.parse(localStorage.getItem(K_EXPANDED) || '[]');
  if (Array.isArray(v)) expandedBooks = v.filter(function (x) { return typeof x === 'string'; });
} catch (e) { expandedBooks = []; }
function saveExpanded() { try { localStorage.setItem(K_EXPANDED, JSON.stringify(expandedBooks)); } catch (e) {} }
/* 当前路由对应的书籍 */
function currentBookId() {
  if (current && current.kind === 'problem' && current.problem) return current.problem.book;
  if (current && current.kind === 'chapter') { const c = chapterOf(current.chapterId); if (c) return c.book; }
  if (current && current.kind === 'book') return current.bookId;
  return expandedBooks.length ? expandedBooks[0] : BOOKS[0].id;
}
let suppressAutoExpand = false;
function renderSidebar() {
  /* 自动保证当前书籍展开（手风琴）；用户主动折叠时跳过 */
  if (!suppressAutoExpand) {
    const ab = currentBookId();
    if (expandedBooks.indexOf(ab) < 0) { expandedBooks = [ab]; saveExpanded(); }
  }
  suppressAutoExpand = false;
  $('#sideBooks').innerHTML = BOOKS.map(function (b) {
    const list = problemsOfBook(b.id);
    const done = list.filter(function (p) { return isSolved(p.id); }).length;
    const expanded = expandedBooks.indexOf(b.id) >= 0;
    const chs = CHAPTERS.filter(function (c) { return c.book === b.id; });
    return '<div class="side-book-block' + (expanded ? ' open' : '') + '">' +
      '<div class="side-book-head' + (b.id === currentBookId() ? ' active' : '') + '" data-book="' + b.id + '" title="点击展开/收起章节">' +
      '<span class="side-book-name">' + esc(b.title) + '</span>' +
      '<span class="side-book-count">' + done + '/' + list.length + '</span>' +
      '<span class="side-book-arrow">▶</span>' +
      '</div>' +
      '<div class="side-book-chapters' + (expanded ? ' open' : '') + '">' +
      (chs.map(function (c) {
        const cd = c.problems.filter(function (p) { return isSolved(p.id); }).length;
        let active = false;
        if (current && current.kind === 'chapter' && current.chapterId === c.id) active = true;
        if (current && current.kind === 'problem' && current.problem && current.problem.chapterId === c.id) active = true;
        return '<a class="side-ch' + (active ? ' active' : '') + '" data-nav="#/chapter/' + c.id + '"><span>第' + c.num + '章 ' + esc(c.title) + '</span><em>' + cd + '/' + c.problems.length + '</em></a>';
      }).join('') || '<div class="side-empty">暂无题目</div>') +
      '</div></div>';
  }).join('');
}
/* 点击书籍标题：手风琴展开/折叠 + 切换到该书章节目录视图 */
function toggleBook(id) {
  const wasExpanded = expandedBooks.indexOf(id) >= 0;
  expandedBooks = wasExpanded ? [] : [id];
  saveExpanded();
  suppressAutoExpand = wasExpanded; /* 折叠时阻止路由后的自动展开 */
  renderSidebar();
  go('#/book/' + id);
}

/* ==================== 首页：书籍导航 ==================== */
function viewHome() {
  current = { kind: 'home' };
  hideProblemPanel();
  const total = problems.length;
  const done = solvedCount();
  $('#view').innerHTML =
    '<div class="page">' +
    '  <div class="page-head glass">' +
    '    <div class="page-title">欢迎来到 AOAPC OJ</div>' +
    '    <div class="page-sub">基于《算法竞赛入门经典（第2版）》与《算法竞赛入门经典 · 训练指南》的本地刷题平台 · 原型版（当前收录 ' + total + ' 题）</div>' +
    '    <div class="stats-line">累计已解决 <b>' + done + '</b> / ' + total + ' 题</div>' +
    '  </div>' +
    '  <div class="book-grid">' + BOOKS.map(bookCardHtml).join('') + '</div>' +
    '</div>';
  renderSidebar('aoapc2');
}

function bookCardHtml(b) {
  const list = problemsOfBook(b.id);
  const done = list.filter(function (p) { return isSolved(p.id); }).length;
  const pct = list.length ? Math.round(done / list.length * 100) : 0;
  return '<div class="book-card glass" data-nav="#/book/' + b.id + '">' +
    '<div class="book-cover" style="background:linear-gradient(135deg,' + b.color + ',' + b.color2 + ')">' +
    '  <div class="book-cover-title">' + esc(b.title) + '</div>' +
    '  <div class="book-cover-author">' + esc(b.author) + '</div>' +
    '</div>' +
    '<div class="book-meta">' +
    '  <div class="book-name">' + esc(b.title) + '</div>' +
    '  <div class="book-blurb">' + esc(b.blurb) + '</div>' +
    '  <div class="book-progress"><span><b>' + done + '</b> / ' + list.length + ' 已解决</span><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
    '  <button class="btn primary sm">进入题库 →</button>' +
    '</div></div>';
}

/* ==================== 书籍页：章节卡片 ==================== */
function viewBook(mm) {
  const b = bookOf(mm[1]);
  current = { kind: 'book', bookId: b.id };
  hideProblemPanel();
  const chs = CHAPTERS.filter(function (c) { return c.book === b.id; });
  if (chs.length === 0) {
    $('#view').innerHTML =
      '<div class="page"><div class="page-head glass"><div class="page-title">' + esc(b.title) + '</div>' +
      '<div class="page-sub">' + esc(b.blurb) + '</div></div>' +
      '<div class="glass" style="padding:60px;text-align:center;color:var(--text-3)">📚 本书题库正在建设中，敬请期待后续阶段扩展（目标 650+ 题）。</div></div>';
    renderSidebar(b.id);
    return;
  }
  const list = problemsOfBook(b.id);
  const done = list.filter(function (p) { return isSolved(p.id); }).length;
  $('#view').innerHTML =
    '<div class="page">' +
    '  <div class="page-head glass">' +
    '    <div class="page-title">' + esc(b.title) + '</div>' +
    '    <div class="page-sub">' + esc(b.blurb) + '</div>' +
    '    <div class="stats-line">本册已解决 <b>' + done + '</b> / ' + list.length + ' 题 · 共 ' + chs.length + ' 个章节</div>' +
    '  </div>' +
    '  <div class="ch-grid">' + chs.map(chapterCardHtml).join('') + '</div>' +
    '</div>';
  renderSidebar(b.id);
}

function chapterCardHtml(c) {
  const done = c.problems.filter(function (p) { return isSolved(p.id); }).length;
  const ex = c.problems.filter(function (p) { return p.type === '例题'; }).length;
  const hw = c.problems.length - ex;
  const pct = Math.round(done / c.problems.length * 100);
  return '<div class="ch-card glass" data-nav="#/chapter/' + c.id + '">' +
    '<div class="ch-num">第 ' + c.num + ' 章</div>' +
    '<div class="ch-title">' + esc(c.title) + '</div>' +
    '<div class="ch-count">例题 ' + ex + ' 道 · 习题 ' + hw + ' 道 · 已解决 ' + done + '/' + c.problems.length + '</div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
    '</div>';
}

/* ==================== 题目列表页（筛选 + 搜索） ==================== */
const filters = { type: 'all', knowledge: new Set(), q: '' };

function viewChapter(mm) {
  const ch = chapterOf(mm[1]);
  if (!ch) { go('#/'); return; }
  filters.type = 'all'; filters.knowledge = new Set(); filters.q = '';
  current = { kind: 'chapter', chapterId: ch.id };
  hideProblemPanel();
  $('#view').innerHTML =
    '<div class="page chapter-page">' +
    '  <div class="page-head glass">' +
    '    <div class="crumb"><a data-nav="#/">首页</a> <span>›</span> <a data-nav="#/book/' + ch.book + '">' + esc(bookOf(ch.book).title) + '</a> <span>›</span> <span>第' + ch.num + '章 ' + esc(ch.title) + '</span></div>' +
    '    <div class="page-title" style="margin-top:8px">第 ' + ch.num + ' 章 · ' + esc(ch.title) + '</div>' +
    '    <div class="stats-line">共 ' + ch.problems.length + ' 题 · 已解决 <b>' + ch.problems.filter(function (p) { return isSolved(p.id); }).length + '</b></div>' +
    '  </div>' +
    '  <div class="filter-bar glass">' +
    '    <select id="fType"><option value="all">全部类型</option><option value="例题">仅例题</option><option value="习题">仅习题</option></select>' +
    '    <div class="know-wrap"><button class="know-btn" id="fKnowBtn">知识点筛选 ▾</button><div class="know-panel" id="fKnowPanel"></div></div>' +
    '    <input id="fSearch" placeholder="搜索题号 / 题目名称…">' +
    '    <span style="margin-left:auto;font-size:12px;color:var(--text-3)" id="fCount"></span>' +
    '  </div>' +
    '  <div class="p-list glass" id="pList"></div>' +
    '</div>';
  renderSidebar(ch.book);
  buildKnowPanel(ch);
  bindChapterEvents(ch);
  applyFilters(ch);
}

function buildKnowPanel(ch) {
  const tags = [];
  ch.problems.forEach(function (p) { p.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); });
  tags.sort();
  $('#fKnowPanel').innerHTML = tags.map(function (t) {
    return '<label><input type="checkbox" value="' + esc(t) + '"> ' + esc(t) + '</label>';
  }).join('') + '<button class="know-clear" id="fKnowClear">清除筛选</button>';
}

function applyFilters(ch) {
  const q = filters.q.toLowerCase();
  const rows = ch.problems.filter(function (p) {
    if (filters.type !== 'all' && p.type !== filters.type) return false;
    if (filters.knowledge.size > 0 && !p.tags.some(function (t) { return filters.knowledge.has(t); })) return false;
    if (q && p.title.toLowerCase().indexOf(q) < 0 && p.code.indexOf(q) < 0 && p.id.indexOf(q) < 0) return false;
    return true;
  });
  $('#pList').innerHTML = rows.length
    ? rows.map(function (p) {
        const st = isSolved(p.id);
        return '<a class="p-row" data-nav="#/problem/' + p.id + '">' +
          '<span class="p-status">' + (st ? '✅' : '⚪') + '</span>' +
          '<span class="p-code ' + (p.type === '例题' ? 'ex' : 'hw') + '">' + esc(p.code) + '</span>' +
          '<span class="p-name">' + esc(p.title) + '</span>' +
          '<span class="p-tags">' + p.tags.map(function (t) { return '<i class="tag">' + esc(t) + '</i>'; }).join('') + '</span>' +
          '</a>';
      }).join('')
    : '<div class="list-empty">没有符合条件的题目</div>';
  const cnt = $('#fCount');
  if (cnt) cnt.textContent = '显示 ' + rows.length + ' / ' + ch.problems.length + ' 题';
}

function bindChapterEvents(ch) {
  const typeSel = $('#fType');
  const searchInput = $('#fSearch');
  typeSel.value = filters.type;
  searchInput.value = filters.q;
  typeSel.addEventListener('change', function () { filters.type = typeSel.value; applyFilters(ch); });
  searchInput.addEventListener('input', function () { filters.q = searchInput.value.trim(); applyFilters(ch); });
  const kBtn = $('#fKnowBtn');
  const kPanel = $('#fKnowPanel');
  kBtn.addEventListener('click', function (e) { e.stopPropagation(); kPanel.classList.toggle('open'); });
  kPanel.addEventListener('change', function () {
    filters.knowledge = new Set($$('#fKnowPanel input:checked').map(function (i) { return i.value; }));
    applyFilters(ch);
  });
  const clearBtn = $('#fKnowClear');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    $$('#fKnowPanel input').forEach(function (i) { i.checked = false; });
    filters.knowledge = new Set();
    applyFilters(ch);
  });
  if (bindChapterEvents._close) document.removeEventListener('click', bindChapterEvents._close);
  bindChapterEvents._close = function (e) {
    const panel = document.getElementById('fKnowPanel');
    if (panel && !e.target.closest('.know-wrap')) panel.classList.remove('open');
  };
  document.addEventListener('click', bindChapterEvents._close);
}
