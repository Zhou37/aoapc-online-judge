// AOAPC OJ 数据与脚本校验工具：node validate.js
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (inline.length !== 2) throw new Error('期望 2 个内联脚本，实际 ' + inline.length);
const dataSrc = inline[0], appSrc = inline[1];
try { new Function(dataSrc); } catch (e) { throw new Error('数据脚本语法错误: ' + e.message); }
try { new Function(appSrc); } catch (e) { throw new Error('应用脚本语法错误: ' + e.message); }
let problems = [];
eval(dataSrc.replace('const problems = [];', 'problems = [];'));
if (problems.length !== 30) throw new Error('题目数量 = ' + problems.length + '（预期 30）');
const ids = new Set(), chapters = new Set();
let tcTotal = 0, sampleTotal = 0;
for (const p of problems) {
  if (ids.has(p.id)) throw new Error('重复 id ' + p.id); ids.add(p.id);
  for (const f of ['id','code','title','book','chapter','chapterTitle','chapterId','type','knowledge','description','input','output','limits']) {
    if (!p[f]) throw new Error('缺少字段 ' + f + ' @ ' + p.id);
  }
  if (p.tags.length < 1) throw new Error('缺少标签 @ ' + p.id);
  if (p.samples.length < 2) throw new Error('样例不足 2 组 @ ' + p.id);
  if (p.testcases.length < 5) throw new Error('测试点不足 5 个 @ ' + p.id);
  for (const t of p.testcases) if (!('input' in t) || !('expected_output' in t)) throw new Error('测试点字段缺失 @ ' + p.id);
  tcTotal += p.testcases.length; sampleTotal += p.samples.length; chapters.add(p.chapterId);
}
console.log('OK：30 题 / ' + tcTotal + ' 测试点 / ' + sampleTotal + ' 样例 / ' + chapters.size + ' 章节');
console.log('数据与脚本校验全部通过 ✅');
