// AOAPC OJ 数据与脚本校验工具：node validate.js
const fs = require('fs');
const crypto = require('crypto');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (inline.length !== 2) throw new Error('期望 2 个内联脚本，实际 ' + inline.length);
const dataSrc = inline[0], appSrc = inline[1];
try { new Function(dataSrc); } catch (e) { throw new Error('数据脚本语法错误: ' + e.message); }
try { new Function(appSrc); } catch (e) { throw new Error('应用脚本语法错误: ' + e.message); }

/* SHA-256 向量校验：从应用脚本提取纯 JS 实现并与 node crypto 对拍 */
const m = appSrc.match(/\/\*@sha256-start\*\/([\s\S]*?)\/\*@sha256-end\*\//);
if (!m) throw new Error('找不到 sha256hex 实现');
const sha256hex = new Function('return (function () { ' + m[1] + ' return sha256hex; })();')();
const ref = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
for (const t of ['', 'abc', '中文测试 hello 123', 'a'.repeat(1000), 'for (int i = 0; i < n; i++) {\n    cout << i;\n}']) {
  if (sha256hex(t) !== ref(t)) throw new Error('SHA-256 向量不匹配: ' + JSON.stringify(t.slice(0, 20)));
}
console.log('SHA-256 实现与标准库对拍通过 ✅');

let problems = [];
eval(dataSrc.replace('const problems = [];', 'problems = [];'));
if (problems.length !== 204) throw new Error('题目数量 = ' + problems.length + '（预期 204）');
problems.forEach(p => { if (!('correctHash' in p)) p.correctHash = ''; });
const ids = new Set(), chapters = new Set(), books = new Set();
let tcTotal = 0, sampleTotal = 0;
for (const p of problems) {
  if (ids.has(p.id)) throw new Error('重复 id ' + p.id); ids.add(p.id);
  for (const f of ['id','code','title','book','bookTitle','chapter','chapterTitle','chapterId','type','knowledge','description','input','output','limits','correctHash']) {
    if (!(f in p)) throw new Error('缺少字段 ' + f + ' @ ' + p.id);
  }
  if (typeof p.correctHash !== 'string') throw new Error('correctHash 非字符串 @ ' + p.id);
  if (p.tags.length < 1) throw new Error('缺少标签 @ ' + p.id);
  if (p.samples.length < 2) throw new Error('样例不足 2 组 @ ' + p.id);
  if (p.testcases.length < 5) throw new Error('测试点不足 5 个 @ ' + p.id);
  for (const t of p.testcases) if (!('input' in t) || !('expected_output' in t)) throw new Error('测试点字段缺失 @ ' + p.id);
  tcTotal += p.testcases.length; sampleTotal += p.samples.length; chapters.add(p.chapterId); books.add(p.book);
}
if (books.size !== 2) throw new Error('书籍数 = ' + books.size);
if (chapters.size !== 15) throw new Error('章节数 = ' + chapters.size + '（预期 15）');
const perCh = {};
for (const p of problems) perCh[p.chapterId] = (perCh[p.chapterId] || 0) + 1;
const expectPerCh = { 'aoapc2-c1': 10, 'aoapc2-c2': 10, 'aoapc2-c3': 10, 'aoapc2-c4': 15, 'aoapc2-c5': 9, 'aoapc2-c6': 14, 'aoapc2-c7': 11, 'aoapc2-c8': 11, 'aoapc2-c9': 54, 'tiac-c1': 10, 'tiac-c2': 10, 'tiac-c3': 10, 'tiac-c4': 10, 'tiac-c5': 10, 'tiac-c6': 10 };
for (const [k, v] of Object.entries(expectPerCh)) {
  if (perCh[k] !== v) throw new Error('章节 ' + k + ' 题目数 = ' + perCh[k] + '（预期 ' + v + '）');
}
const newIds = ['c4-1','c4-15','c5-1','c5-9','c6-1','c6-14','c7-1','c7-11','c8-1','c8-11','c9-1','c9-54','t1-1','t1-10','t2-1','t2-10','t3-1','t3-10','t4-1','t4-10','t5-1','t5-10','t6-1','t6-10'];
for (const id of newIds) if (!ids.has(id)) throw new Error('缺少新题 ' + id);
console.log('OK：204 题 / ' + tcTotal + ' 测试点 / ' + sampleTotal + ' 样例 / ' + chapters.size + ' 章节 / ' + books.size + ' 本书');
console.log('章节分布：' + Object.entries(perCh).map(([k, v]) => k + '=' + v).join(' '));
console.log('数据与脚本校验全部通过 ✅');
