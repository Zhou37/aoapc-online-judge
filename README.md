# AOAPC OJ · 算法竞赛经典题库（原型版）

基于《算法竞赛入门经典（第2版）》（紫书）第 1~5 章 40 道与《算法竞赛入门经典 · 训练指南》（蓝书）第 1~3 章 30 道，共 **120 道**例题/习题的**本地单文件在线评测网站**原型。

- 可调节面板：侧栏宽度（180~450px）、描述/编辑区占比（20%~80%）、评测区高度（100~400px）均可鼠标拖拽调整并持久化
- 左侧目录：书籍手风琴展开/收起章节（状态持久化），点击书籍/章节实时切换右侧视图，选中项高亮
- 深蓝配色：深蓝 #0a1628 背景 + 深蓝 #4a7db5 强调 + 深绿 #2d7d46 点缀，动态极光背景
- 零依赖部署：直接双击 `index.html` 即可在浏览器中打开（仅代码编辑器需联网加载 CodeMirror CDN）
- 双模式评测：**运行**（手动输入自定义数据，查看模拟输出）与**提交**（自动跑 5 个测试点并判定）
- 哈希判定：对代码计算 SHA-256 并与“参考实现”比对，哈希一致全部通过，不一致则确定性失败（演示更真实）
- 前端模拟评测：内置每道题 5 个测试点（数据范围覆盖边界值），逐点比对输出并统计通过数
- 状态持久化：通过状态与代码均存入 localStorage，刷新不丢失

## 快速开始

1. 双击 `aoapc_oj/index.html`，或浏览器打开 `file:///F:/NOIP_NOI/aoapc_oj/index.html`
2. 首页选择书籍 → 章节 → 题目
3. 在代码编辑区编写 C++ 代码，点击 **▶ 运行代码** 查看 5 个测试点评测结果
4. 支持：明暗主题切换、全局搜索、类型/知识点筛选、代码补全与片段（输入 `fori` 后按 Tab 或从补全列表选择）

> 注意：原型阶段浏览器无法真正执行 C++，评测为**模拟通过/编译检查**（详见《扩展指南》评测引擎替换）。打开测试点卡片可粘贴程序真实输出进行**手动比对**（已实现空格/换行归一化）。

## 功能清单

| 模块 | 说明 |
| --- | --- |
| 首页 | 两本书封面占位卡片 + 章节进度 |
| 书籍页 | 章节卡片（例题/习题数、已解决进度） |
| 题目列表 | 题号 + 名称 + 类型徽标 + ⚪/✅ 状态；例题/习题筛选、知识点多选筛选、搜索 |
| 题目详情 | 来源面包屑、描述、输入/输出格式、2 组样例（可复制）、数据范围、彩色标签 |
| 代码编辑 | CodeMirror 5（CDN），C++ 语法高亮、行号、4 空格缩进、关键字补全、代码片段（fori/forj/wscan/sortv/ll） |
| 评测 | ▶ 运行（自定义输入模拟输出）+ 📤 提交（5 个测试点自动判定）；🔖 标记为正确（设定 SHA-256 参考实现）；卡片 + 进度条动画 + 运行时间（1~900ms）；评测区可拖拽高度/一键折叠；限时 1s、内存 50MB 展示 |
| 状态栏 | 当前题号、代码行数、全局已解决数 |

## 目录结构

```
aoapc_oj/
├── index.html          # ★ 最终产品：单文件 OJ（HTML+CSS+JS 全部内联）
├── README.md           # 本说明
├── build.ps1           # 从 src/ 片段重新拼接 index.html
├── validate.js         # 数据/脚本完整性校验：node validate.js
├── .gitignore
└── src/                # 构建源码（可编辑后运行 build.ps1 重新生成）
    ├── _head.html      # HTML 骨架 + 全部 CSS + 顶栏/侧边栏/主区结构
    ├── _mid.html       # 数据脚本闭合 + 应用脚本开始
    ├── _tail.html      # 应用脚本闭合 + </body></html>
    ├── _data_1.js … _data_6.js   # 30+40 道题数据（每文件约 5~10 题，problems.push(...)）
    └── _app_1.js … _app_3.js     # 应用逻辑（路由/视图/编辑器/评测）
```

## 扩展指南（面向后续 650+ 题）

1. **加题**：在 `src/_data_*.js` 中追加 `problems.push({...})`，字段见下；或直接编辑 `index.html` 内的 `problems` 数组。
   字段：`id / seq / code / title / book / bookTitle / chapter / chapterId / chapterTitle / type(例题|习题|训练) / knowledge / tags[] / description / input / output / samples[] / limits / timeLimit / memoryLimit / correctHash / testcases[]`。
   新增题的 `id` 建议使用 `c4-x / c5-x / t1-x / t2-x / t3-x` 命名空间，避免与既有 30 题冲突。
2. **加章节/书籍**：题目对象自带书籍与章节字段，前端自动聚合为 书籍 → 章节 → 题目 多级分类。
3. **扩展测试点**：`testcases` 数组长度自由（5 → 20），评测区网格自动自适应；验证脚本检查 ≥5。
4. **替换评测引擎**：将 `index.html` 中 `JudgeEngine.judge(code, testcase)` 替换为真实实现（如 WebAssembly GCC：编译 → 运行 → 对拍），`compareOutput` 的空白归一化比对逻辑可直接复用。
5. **数据外置**：后续可改为加载 `problems.json`（`fetch` 或把 JSON 写入第二个 `<script>`），现有视图代码无需改动。

## 构建与校验

```powershell
cd aoapc_oj
# 若提示“禁止运行脚本”，先执行：Set-ExecutionPolicy -Scope Process Bypass -Force
pwsh -File build.ps1     # 修改 src/ 后重新拼接
node validate.js         # 校验 120 题 / 测试点 / SHA-256 对拍 / 脚本语法
```

## Git 提交信息建议

- 初始提交：`feat(oj): AOAPC OJ 原型版 —— 30 道题 + CodeMirror 编辑器 + 前端模拟评测`
- 后续扩展：`feat(oj): 新增第N章题目（+N 题，累计 M 题）`、`feat(judge): 接入 WebAssembly GCC 评测引擎`
