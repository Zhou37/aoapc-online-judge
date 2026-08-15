/* ==================== 题目详情页 ==================== */
let editor = null;
const FRAMEWORK = `#include <bits/stdc++.h>
using namespace std;

int main() {
    
    return 0;
}`;

function viewProblem(mm) {
  const p = problemOf(mm[1]);
  if (!p) { go('#/'); return; }
  current = { kind: 'problem', problemId: p.id, problem: p };
  showProblemPanel();
  $('#pdescPanel').innerHTML = problemDescHtml(p);
  renderJudgeArea(p);
  renderSidebar(p.book);
  ensureEditor(p);
  updateHashState();
  updateNavButtons(p);
  recordRecent(p.id);
  updateStatusBar();
}

function problemDescHtml(p) {
  const b = bookOf(p.book);
  const ch = chapterOf(p.chapterId);
  const solved = isSolved(p.id);
  const paras = p.description.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  const hues = ['#4a7db5', '#5a8dc5', '#2d7d46', '#3aa05c', '#7fb069', '#8ab8e8'];
  const tags = p.tags.map(function (t, i) {
    const c = hues[i % hues.length];
    return '<i class="tag" style="background:' + c + '1a;color:' + c + '">' + esc(t) + '</i>';
  }).join('');
  const samples = p.samples.map(function (s, i) {
    return '<div class="sample">' +
      '<div class="sample-col"><div class="sample-head"><span>样例输入 ' + (i + 1) + '</span><button class="copy-btn" data-copy="si' + i + '">复制</button></div>' +
      '<pre class="code-block" id="si' + i + '">' + esc(s.input === '' ? '(无输入)' : s.input) + '</pre></div>' +
      '<div class="sample-col"><div class="sample-head"><span>样例输出 ' + (i + 1) + '</span><button class="copy-btn" data-copy="so' + i + '">复制</button></div>' +
      '<pre class="code-block" id="so' + i + '">' + esc(s.output) + '</pre></div>' +
      '</div>';
  }).join('');
  return '<div class="desc-card glass">' +
    '<div class="crumb"><a data-nav="#/">首页</a> <span>›</span> <a data-nav="#/book/' + p.book + '">' + esc(b.short) + '</a> <span>›</span> <a data-nav="#/chapter/' + p.chapterId + '">第' + ch.num + '章</a> <span>›</span> <span class="crumb-cur">' + esc(p.code) + '</span></div>' +
    '<div class="p-title-row"><span class="p-title">' + esc(p.title) + '</span>' + starsHtml(p.difficulty) + '<span class="badge ' + (p.type === '例题' ? 'ex' : 'hw') + '">' + esc(p.type) + '</span><span class="badge ' + (solved ? 'solved' : 'unsolved') + '">' + (solved ? '✅ 已解决' : '⚪ 未开始') + '</span></div>' +
    '<div class="sec"><h3>📖 题目描述</h3>' + paras.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>' +
    '<div class="sec"><h3>⌨️ 输入格式</h3><p>' + esc(p.input) + '</p></div>' +
    '<div class="sec"><h3>🖥️ 输出格式</h3><p>' + esc(p.output) + '</p></div>' +
    '<div class="sec"><h3>📊 样例</h3>' + samples + '</div>' +
    '<div class="sec"><h3>📏 数据范围与约定</h3><div class="limits-box">' + esc(p.limits) + '</div></div>' +
    '<div class="sec"><h3>🏷️ 知识点标签</h3><div class="p-tags">' + tags + '</div></div>' +
    '<div class="sec"><h3>⚙️ 题目来源</h3><div class="kv">' +
    '<b>所属书籍</b><span>' + esc(b.title) + '</span>' +
    '<b>所属章节</b><span>第 ' + ch.num + ' 章 · ' + esc(ch.title) + '</span>' +
    '<b>题目编号</b><span>' + esc(p.code) + '</span>' +
    '<b>类型</b><span>' + esc(p.type) + '</span>' +
    '<b>时间限制</b><span>' + (p.timeLimit || 1) + ' s（前端模拟）</span>' +
    '<b>内存限制</b><span>' + (p.memoryLimit || 50) + ' MB（前端模拟）</span>' +
    '</div></div>' +
    '</div>';
}

/* ==================== CodeMirror 编辑器 ==================== */
const CXX_WORDS = ['int','char','float','double','bool','void','long','short','unsigned','signed','const','static','auto','struct','class','vector','map','set','queue','stack','pair','string','sort','return','if','else','for','while','do','break','continue','switch','case','default','using','namespace','include','main','scanf','printf','cin','cout','endl','true','false','nullptr','size_t','typedef','template','new','delete','push_back','pop_back','begin','end','size','first','second','min','max','abs','pow','sqrt','memset','memcpy','getline','stringstream','priority_queue','lower_bound','upper_bound','swap','reverse','fill','iota','accumulate'];

const SNIPPETS = {
  fori:  { label: 'for (int i = 0; i < n; i++) { … }', text: 'for (int i = 0; i < n; i++) {\n    \n}' },
  forj:  { label: 'for (int j = 0; j < m; j++) { … }', text: 'for (int j = 0; j < m; j++) {\n    \n}' },
  wscan: { label: 'while (scanf("%d", &n) == 1) { … }', text: 'while (scanf("%d", &n) == 1) {\n    \n}' },
  sortv: { label: 'sort(v.begin(), v.end())', text: 'sort(v.begin(), v.end());' },
  ll:    { label: 'long long', text: 'long long' }
};

function ensureEditor(p) {
  const ta = $('#codeEditor');
  if (!ta) return;
  if (typeof CodeMirror === 'undefined') {
    $('#editorWrap').innerHTML = '<div class="cm-fallback">⚠️ CodeMirror 未能加载（本地打开需要联网加载 CDN）。<br>请检查网络连接后刷新页面重试。</div>';
    return;
  }
  if (!editor) {
    editor = CodeMirror.fromTextArea(ta, {
      mode: 'text/x-c++src',
      lineNumbers: true,
      indentUnit: 4,
      tabSize: 4,
      indentWithTabs: false,
      lineWrapping: false,
      styleActiveLine: true,
      matchBrackets: true,
      autoCloseBrackets: true,
      theme: theme === 'dark' ? 'dracula' : 'eclipse',
      extraKeys: { 'Ctrl-Space': 'autocomplete', Tab: handleTab },
      viewportMargin: Infinity
    });
    editor.on('change', onEditorChange);
    editor.on('inputRead', onInputRead);
    editor.setSize('100%', '100%');
    window.editor = editor;
  }
  const saved = getCode(p.id) || FRAMEWORK;
  if (editor.getValue() !== saved) editor.setValue(saved);
  editor.refresh();
  updateStatusBar();
}

function onEditorChange() {
  if (!current || current.kind !== 'problem') return;
  setCode(current.problem.id, editor.getValue());
  updateStatusBar();
}

function lineCount() { return editor ? editor.lineCount() : 0; }

/* ---- 自动补全与代码片段 ---- */
function wordBeforeCursor(cm) {
  const cur = cm.getCursor();
  const line = cm.getLine(cur.line);
  let start = cur.ch;
  while (start > 0 && /[\w]/.test(line.charAt(start - 1))) start--;
  return { text: line.slice(start, cur.ch), from: { line: cur.line, ch: start } };
}

function onInputRead(cm, change) {
  if (change.origin === 'complete') return;
  const ch = change.text && change.text[0] ? change.text[0] : '';
  if (/[\w]/.test(ch)) {
    setTimeout(function () {
      if (cm.getOption('readOnly')) return;
      cm.showHint({ hint: cxxHint, completeSingle: false });
    }, 60);
  }
}

function cxxHint(cm) {
  const w = wordBeforeCursor(cm);
  const word = w.text;
  const list = [];
  for (let i = 0; i < CXX_WORDS.length; i++) {
    const kw = CXX_WORDS[i];
    if (kw !== word && kw.indexOf(word) === 0) list.push({ text: kw, displayText: kw, className: 'cm-hint-kw' });
  }
  Object.keys(SNIPPETS).forEach(function (name) {
    if (name.indexOf(word) === 0) {
      list.push({ text: name, displayText: SNIPPETS[name].label, className: 'cm-hint-sn', hint: function (cm2) { expandSnippet(cm2, name); } });
    }
  });
  return { list: list.slice(0, 40), from: w.from, to: cm.getCursor() };
}

function expandSnippet(cm, name) {
  const s = SNIPPETS[name];
  if (!s) return;
  const w = wordBeforeCursor(cm);
  cm.replaceRange(s.text, w.from, cm.getCursor());
  const nl = (s.text.match(/\n/g) || []).length;
  if (nl >= 1) cm.setCursor({ line: w.from.line + nl - 1, ch: 4 });
  cm.focus();
}

function handleTab(cm) {
  const w = wordBeforeCursor(cm);
  if (w.text && SNIPPETS[w.text]) { expandSnippet(cm, w.text); return; }
  if (cm.somethingSelected()) { cm.execCommand('indentMore'); return; }
  cm.replaceSelection('    ', 'end');
}
