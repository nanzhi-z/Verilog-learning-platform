# Learn Verilog 技术文档

课程、仿真和练习判分都在浏览器中完成。快速运行和第 08 章的触发器实验见 [README](./README.md)。

## 1. 项目概览

| 维度 | 说明 |
| --- | --- |
| 课程规模 | 28 章（00–27）· 74 道练习 · 四站进阶 |
| 仿真器 | 纯 TypeScript 实现的 Verilog 教学子集，Web Worker 执行事件驱动仿真 |
| 正式练习 | 使用固定测试台判分，按顺序解锁练习 |
| 自由实验 | 依据原始输入生成独立测试台，可编辑时序、比较输出，不计分 |
| 阅读 | 所有章节开放，含随堂微实验、可运行示例、术语与自测 |
| 存储 | 浏览器本地保存进度与练习草稿，支持 JSON 备份 |
| 构建产物 | 静态站点 `dist/`，前端使用 HashRouter |

### 四站内容

| 站 | 文件 | 章节 | 题数 | 主题 |
| --- | --- | --- | --- | --- |
| 第一站 · 语言基础 | `src/content/basics.ts` | 00–07 | 22 | 模块/端口/运算符/组合逻辑 |
| 第二站 · 时序与状态机 | `src/content/sequential.ts` | 08–15 | 25 | 时钟/寄存器/状态机/计数器 |
| 第三站 · 工程实践 | `src/content/practice.ts` | 16–22 | 21 | ALU/FIFO/UART/SPI/交通灯/售货机等综合设计 |
| 第四站 · 实际应用挑战 | `src/content/apps.ts` | 23–27 | 6 | DDS/曼彻斯特编码/CRC/VGA/FIR |

每章正文与练习放在 `src/content/chapters/chNN.ts`（一章一文件），各站文件只负责组装。

### 助学素材覆盖

| 素材 | 覆盖范围 | 数据来源 |
| --- | --- | --- |
| 随堂微实验、章末自测 | 全部 28 章 | `ChapterLab.tsx` 与各章的 `quiz` |
| 改写并运行 | 配有演示测试台的完整模块 | `examplePlan.ts` 按模块匹配，跳过零散片段 |
| 参考答案讲解、自由实验、虚拟外设 | 全部 74 题 | `explain`、`solution`、`testbench`、`Board.tsx` |
| 真值表、分步引导 | 各 11 题 | `truthTable`、`steps` |
| 交互式参考电路、实物接线示意 | 7 题 | `circuit` 与 `CircuitLab.tsx` |
| 预期波形文字说明 | 6 题 | `expectedWave`，其余题同样可以运行后比较波形 |
| 多种写法对照 | 1 题 | `alternatives` |

## 2. 技术栈与常用命令

项目使用 React 18、React Router 6、Vite 5、TypeScript 5（strict）与 Vitest 2。编辑器基于 CodeMirror 6，通过 `@uiw/react-codemirror` 接入。JetBrains Mono 的拉丁字符子集由 `@fontsource` 自托管，中文由系统字体显示。

在含 `package.json` 的目录中运行下列命令。开发服务器与预览服务器分别占用独立终端。

```bash
npm install
npm run dev         # 开发，默认 http://localhost:5173/
npm test            # Vitest 全量测试
npm run test:watch  # 监听改动，开发时可选
npm run build       # tsc --noEmit && vite build
npm run preview     # 预览 dist/，默认 http://localhost:4173/
```

## 3. 目录结构

```text
learn-verilog/
├── src/
│   ├── main.tsx / App.tsx        # 挂载、字体、HashRouter、路由懒加载
│   ├── index.css / reading.css    # 基础样式、主题、首页与阅读布局
│   ├── progress.ts               # 学习记录、判题快照、进度导入导出
│   ├── scrollMemory.ts / useTitle.ts
│   ├── pages/
│   │   ├── Home.tsx / ReadPage.tsx
│   │   ├── ExercisePage.tsx / workshop.css
│   │   └── Notebook.tsx / Cheatsheet.tsx / SearchPage.tsx
│   ├── lab/
│   │   ├── stimulus.ts           # 识别课程端口、提取激励、重建测试台、查找差异
│   │   ├── edits.ts              # 跳变编辑与有界撤销、重做
│   │   └── useExperiment.ts      # 调度仿真、选择比较基准、正式判题
│   ├── components/
│   │   ├── Header.tsx / md.tsx / QuizView.tsx
│   │   ├── ChapterLab.tsx        # 先猜再试的随堂实验
│   │   ├── ExampleRunner.tsx / examplePlan.ts / LiveExample.tsx
│   │   ├── EditorPane.tsx / StimulusEditor.tsx
│   │   ├── Waveform.tsx / waveTools.ts / waveCanvas.ts / wave.css
│   │   ├── CircuitLab.tsx / circuitLogic.ts / GateDiagram.tsx
│   │   ├── Board.tsx / TruthTableView.tsx / PinDiagram.tsx
│   │   ├── StepsGuide.tsx / SolutionView.tsx / AlternativesView.tsx
│   │   └── verilogHighlight.tsx / verilogComplete.ts / hoverDocs.ts / commentToggle.ts
│   ├── content/
│   │   ├── types.ts / index.ts   # 内容模型与索引
│   │   ├── chapters/chNN.ts      # 每章正文、练习与自测
│   │   └── basics.ts / sequential.ts / practice.ts / apps.ts
│   └── sim/
│       ├── lexer.ts / ast.ts / parser.ts
│       ├── elaborate.ts / interpreter.ts / scheduler.ts / values.ts
│       └── index.ts / worker.ts / transport.ts / client.ts
└── start-dev.bat / start-preview.bat / wait-and-open.ps1
```

## 4. 页面与实验流程

### 4.1 路由与访问权限

`App.tsx` 用 HashRouter 分发路由。下表省略网址中的 `#`。`ReKey` 在路径变化时重建对应页面，正式练习和自由实验共用路径，`Workshop` 按模式与解锁状态重新挂载。

| 路径 | 用途 |
| --- | --- |
| `/` | 首页、四站课程、进度备份 |
| `/read/:cid` | 阅读。`?section=2` 跳到第 2 小节，`?block=0` 定位并标出第一个正文块 |
| `/ex/:cid/:eid` | 正式练习。未解锁时提供自由实验入口 |
| `/ex/:cid/:eid?lab=1` | 自由实验。未解锁时只开放参考电路 |
| `/notebook` | 错题本、收藏与笔记 |
| `/cheatsheet` | 语法速查 |
| `/search?q=posedge` | 带关键词的全站搜索 |

### 4.2 首页与阅读

首页的二输入与门可以直接操作。「继续阅读」使用最近一次阅读的章节和小节，「去练习」指向第一道未通过的练习。首页列出所有章节，每章均可查阅正文、进入实验和参加自测。

在章节的 `blocks` 中用 `{ k: 'lab', id: '章节号' }` 把随堂微实验放在相关概念讲完的位置。`ReadPage.tsx` 按顺序呈现 `ChapterLab`，搜索页也会索引实验标题和问题。每章至少有一个实验。第 01 章另有 `nor`，可切换输入并对照与非门、或非门及或门。第 08 章另有 `reset`，用于比较同步与异步复位。微实验不计分。

`md.tsx` 的 `BlockView` 渲染段落、标题、列表、代码、提示框与表格。代码块支持语法着色和复制，浏览器拒绝剪贴板权限时选中代码供手动复制。正文内带虚线的术语可点击展开释义。

`ExampleRunner` 仅为匹配 `examplePlan.ts` 的完整模块提供「改写并运行」。展开时才加载 `LiveExample`，首次打开原始示例自动运行。学生可查看测试台，保留模块名和端口后修改实现，按 `Ctrl/⌘ + Enter` 重新运行。演示不判分，草稿只保留在当前阅读页，同一时间只能运行一个正文示例。

`QuizView` 根据章节号与题干生成固定的选项排列。保存和判分使用原始选项下标，旧存档可继续使用。自测支持即时反馈和整组重做。

### 4.3 编辑器与正式判分

`ExercisePage.tsx` 负责展示题目、逐条提示、分步说明、参考答案、编辑器和结果。宽屏可拖动分隔条或用左右方向键调整题目栏宽度（30%–62%），也可收起题目。窄屏改为纵向排列。结果面板可切换波形和控制台，放大后按 `Esc` 恢复。

`EditorPane` 使用 CodeMirror 的 Verilog 模式、补全、关键字悬停提示和 `Ctrl/⌘ + /` 注释切换。隐藏注释仅改变显示。默认高度 355px，拖动底部把手或按上下方向键可调整，键盘每次调整 40px，调节范围受 240px 下限及视口高度的 80% 约束。

正式练习按「运行仿真」或 `Ctrl/⌘ + Enter` 提交。`useExperiment` 将设计和内置测试台分别传给 `runSim`。判分同时检查以下条件。

- 仿真正常结束，错误列表为空。
- 控制台没有包含 `FAIL` 的行。
- 控制台至少有一行包含 `ALL TESTS PASSED`。

运行结果交给 `recordAttempt(id, source, passed)`，通过时另调用 `complete`。取消或离开页面会使旧请求失效。编辑后旧结果标为待重新运行。波形对照与判分独立，即使切换到上次输出作为基准，仍用原测试台判分。

### 4.4 自由实验与输入时序

打开 `/#/ex/08/1?lab=1` 可以复现实验。保持周期 10，把 `d` 的首个下降沿从 `t=6` 拖到 `t=4`。两次采样首次不同的时刻为 `t=5`，当前 `q=0`，原始 `q=1`。这也是 `src/lab/lab.test.ts` 中的回归场景。

1. `describeBench` 读取课程维护的 `tb` 模块。它把与实例直连的顶层 `reg` 归为输入、`wire` 归为输出，并保留辅助模块、实例和参数覆盖。
2. 初次打开实验时用参考答案运行原测试台。`fromReference` 提取各输入的变化点、结束时间和 `clk` 半周期。同一时刻只保留最后一个输入值。
3. `StimulusEditor` 支持拖动或微调非初始变化点、点击单比特翻转、从游标 A 取时刻、精确写入、删除跳变、修改周期和时长。`0x` 加有效十六进制数字优先按十六进制解析，四态二进制可用 `0b` 前缀消除歧义。位宽不足时左补零，超宽时拒绝写入。`edits.ts` 最多保留 20 步撤销，可重做。每步只复制修改过的轨道与点，历史中不包含仿真结果。
4. `bench` 按时间排序输入变化并生成独立测试台。时钟和其他输入都只在 `t < duration` 时产生跳变。结束时刻只读最后的稳定值，以免时钟跳变与 `$finish` 竞争。周期变化不会等比例移动其他输入。若变化恰逢时钟上升沿，使用非阻塞赋值，让设计先采样旧输入。
5. 默认在停止调整输入约 210ms 后运行。可关闭自动运行，手动点「运行实验」。编辑代码本身不触发自动提交。自由实验不会调用 `recordAttempt` 或 `complete`。

| 比较方案 | 当前结果 | 对照结果 |
| --- | --- | --- |
| 参考电路 · 修改前后 | 参考答案 + 编辑后的输入 | 参考答案 + 原测试台 |
| 我的代码 · 对照参考答案 | 学生代码 + 编辑后的输入 | 参考答案 + 同一组输入 |
| 我的代码 · 修改前后 | 学生代码 + 编辑后的输入 | 同一份学生代码 + 原始输入 |
| 下次运行与本次输出对比 | 下一次运行的输出 | 本次有效输出，优先于上述基准 |

最后两种「我的代码」方案仅在该题解锁后开放。对照仿真按顺序执行，不累计多轮历史。切换正式练习和自由实验会重新初始化实验输入与比较记录。

### 4.5 波形对比与虚拟外设

- `Waveform.tsx` 管理信号选择、双游标、步进和播放。默认显示练习输入输出，点「信号」可检索内部节点。总线可按位展开，支持二、十、十六进制。未知与高阻用 X 和 Z 区分。
- `waveCanvas.ts` 只绘制可见行和时间窗口。信号名称和游标读数留在固定列。缩放范围 1×–1024×，点击倍率可复位。密集变化会汇集到同一像素列，放大后查看细节。
- `waveTools.ts` 通过二分查找读取游标时刻的最终值。`differences` 合并两条变化序列，对照限于两次运行的共同时间范围。在自由实验里，比较输入修改前后时也展示发生变化的输入对照行。首处差异定位只看同名输出。点击「首处输出差异」或「首个输出变化」可定位。参考答案差异用红色，输入改动或上次输出对比用黄色。
- 点击或拖动定位游标 A，`Shift + 单击` 放置 B。启用双游标可查看两点读数和时间差。聚焦波形后用左右方向键单步，`Home / End` 跳到两端，按住 `Shift` 操作 B。播放按上升沿、下降沿或信号变化推进，复用已有数据。
- `Board.tsx` 按章节和题号映射仿真信号，跟随游标 A 读取当前结果。每题都有逻辑指示灯，部分题还显示状态、FIFO 队列、PWM 亮度、串行接口、数码管、交通灯、VGA 扫描行或采样曲线。

### 4.6 参考电路与接线

`CircuitLab` 读取练习自带的 `circuit` 拓扑，用 `circuitLogic.ts` 计算引脚和内部节点，`GateDiagram` 绘制 SVG。点击输入、选择关联真值表行或给 D 触发器「打一拍」可观察变化。`PinDiagram` 展开时按每个输入、输出绘制开关、下拉、时钟源、限流电阻和 LED 示意。题目区的接线图可手动拨动开关，独立于输入时序编辑器。虚拟外设区使用同一图形，只读显示游标 A 所在时刻的实际仿真数据。

### 4.7 定位、搜索与错题本

- `scrollMemory.ts` 在捕获站内链接点击、`popstate` 和 `pagehide` 时按路径记录滚动位置。`useScrollRestore` 先恢复位置，显式的小节或搜索定位优先。
- `SearchPage` 索引章节、正文块、练习标题、描述和提示。按不区分大小写的子串匹配，多个词需全部命中。按类型和标题命中加权，同分保持课程顺序，最多展示 60 条。正文结果定位到对应块，未解锁练习进入自由实验。
- `Notebook` 汇总自动收录与手动收藏，可筛选最近未通过的题目。两版代码并排显示，按共同前缀和后缀标出中间改动区间。笔记停止输入 0.6 秒、失焦或离开页面时保存。

### 4.8 主题与布局

`index.css` 保留基础颜色、字体和通用组件样式。`Header` 引入 `reading.css`，在 `html[data-theme]` 上切换深浅模式，初始优先使用浏览器中的选择，其次参考系统配色。正文宽屏侧栏目录在 1120px 及以下改为横向滚动。练习布局见 `pages/workshop.css`，波形、电路和外设等组件单独维护样式。

## 5. 课程内容模型（content/）

### 5.1 类型定义（types.ts）

```ts
interface Exercise {
  id: string;          // 题号 '1'、'2'…
  title: string;       // 中文标题
  desc: string;        // 题目描述（支持 `code` 与 **bold**）
  hints: string[];     // 按顺序展示的提示
  starter: string;     // 初始代码（含 TODO，不是答案）
  testbench: string;   // 正式判分使用的内置测试台
  solution: string;    // 参考答案（需通过自家 testbench）
  explain?: ExplainLine[];   // 参考答案逐行讲解（1-based 行号）
  truthTable?: TruthTable;   // 预期真值表 / 输入输出约定
  expectedWave?: string;     // 关键波形的文字说明
  steps?: GuideStep[];       // 分步引导
  alternatives?: Alternative[]; // 同一电路的多种写法
  circuit?: Circuit;         // 门级电路示意
}
interface Chapter { id: string; title: string; subtitle: string; blocks: Block[]; exercises: Exercise[]; quiz?: QuizQ[] }
interface Stage { id: string; title: string; tagline: string; desc: string; chapters: Chapter[] }
```

正文的 `Block` 为带判别的联合：`p / h2 / h3 / code{label, code} / ul{items} / ol{items} / note{tone, title, t} / table{head, rows}`。

### 5.2 内容校验与新增练习

`content.test.ts` 校验章节数量、所有参考答案均通过测试台、讲解行号对应非空代码行、初始代码含 TODO 且与答案不同。增加练习时还需检查 `Board.tsx` 的端口映射和自由实验的默认输入回放。需要门电路和真值表联动时，让电路输入节点名与表头一致。

### 5.3 测试台约定

- 课程测试台以 `module tb` 为顶层，辅助模块放在它前面。外部输入用 `reg`，输出用 `wire`，实例连接到具名信号。自由实验依赖这种结构。
- 汇总断言结果，满足全部条件时输出 `ALL TESTS PASSED`，失败行带 `FAIL`，最后调用 `$finish`。示例见 `src/content/chapters/ch08.ts`。
- 典型同步逻辑用 `@(posedge clk); #1;` 在非阻塞更新后采样。单拍脉冲应在触发后的本拍检查，异步复位应补充两个时钟沿之间的检查。
- 检查 UART 等输出边沿时，先等待指定事件，再等待采样时钟，以免错过事件。

## 6. 进度与解锁

### 6.1 浏览器存储

`progress.ts` 用模块单例 `current` 维护进度。`useProgress` 订阅变更，`emit` 通知组件并同步写入 localStorage。若存储不可用，进度仅在内存中保留。

| 键 | 内容 |
| --- | --- |
| `lv-progress-v1` | 完成题目 `completed`、已读章节 `read`、最近阅读位置 `reading`、收藏 `starred`、笔记 `notes`、自测 `quiz`、代码快照 `attempts` |
| `lv-code-08/1` 等 | 按章和题号保存的最新练习草稿，正式练习和自由实验中的「我的代码」共享草稿 |
| `lv-editor-h`、`lv-theme` | 编辑器高度、手动选择的配色 |
| `lv-scroll:` + 路径 | 当前标签页滚动位置，存入 sessionStorage |

`rememberReading` 保存最近章节和小节编号（0 表示章首）。练习区进入视野后才登记已读。`recordAttempt` 按题保留最近一次未通过和最近一次通过的源码，并记录最近一次判分状态。失败时自动加入收藏，再次失败会更新错误版。

### 6.2 正式练习的顺序

1. 第 00 章练习默认开放。后续章节由 `chapterUnlocked` 检查上一章的全部练习是否完成。
2. 已开放章节的首题可直接提交。`unlocked` 对其他题再检查前一题是否通过。自测和阅读进度不参与判定。
3. `complete` 将题目标为完成。已通过的练习即使后来出现错误，历史完成状态仍保留。错题本按最近一次正式提交显示待订正状态。

### 6.3 备份与重置

`exportProgress` 导出 `version: 1` 的 JSON，包含进度和 `lv-code-` 草稿。`importProgress` 兼容缺少新增字段的旧备份，基本格式不符时返回 `false`。导入会替换进度并写入备份中的同名草稿。主题、编辑器高度、滚动位置、实验输入与运行结果不包含在备份中。

顶栏重置会清空进度、笔记、自测、收藏与判题快照，保留练习草稿。在编辑器点「恢复初始」会用本题初始代码覆盖草稿。

## 7. Verilog 仿真器（sim/）

教学子集的执行流程如下。

```text
设计与测试台分别解析
  → lexer.ts / parser.ts      词法、语法与 AST
  → elaborate.ts              实例树、参数、端口别名、敏感列表与顶层选择
  → interpreter.ts            表达式求值和语句执行
  → scheduler.ts              事件推进、delta 迭代和非阻塞赋值
  → SimResult                 console、waveform、errors、finished、time
```

`client.ts` 通过 `runSim(sources, opts, timeoutMs?)` 复用一个模块 Worker，以请求 ID 对应结果。`worker.ts` 在后台执行 `simulate`。`transport.ts` 将每个信号的时刻保存为 `Float64Array`，四态值每位用两比特编码，打包到 `Uint8Array`。Worker 移交数组缓冲区，主线程用 `unpack` 恢复 `Vec`。超时或调用 `cancelSim()` 会终止 Worker 并结束等待中的请求，下次运行重建。

### 7.1 四值逻辑（values.ts）

- `Bit` 取 `0`、`1`、`x` 或 `z`。`Vec` 按最低位在前存储，宽度固定。
- 按位逻辑运算将高阻当作未知处理。`===` 和 `!==` 连同 x、z 一起逐位比较。
- 同一仿真时刻可能发生多次赋值。`compactWave` 合并同一信号在同一时刻的波形记录，事件唤醒仍逐次执行。

### 7.2 宽度语义

本实现的加减等运算按两个操作数中较大的位宽求值。需要保留进位时，先用拼接扩展操作数。赋值时按目标位宽截断或零扩展，索引越界返回 `x`。比较、逻辑和归约结果为 1 位。此处是教学子集的宽度规则，复杂表达式应再用目标工具链验证。

### 7.3 支持的语言子集

| 类别 | 支持 |
| --- | --- |
| 声明 | module（ANSI/非 ANSI 端口）、wire/reg/tri、parameter/localparam、多名声明、`output reg a, b, c`、reg 初始化 `reg a = 0` |
| 实例化 | 命名端口连接、参数覆盖 `#(.N(8))`、输出端口连到信号/位选/切片/拼接 |
| 语句 | begin/end、if/else、case（含 default）、for、while、repeat、forever、阻塞 `=`/非阻塞 `<=`、`#delay`、`@(...)`、`disable` |
| 表达式 | 有/无尺寸字面量（2/8/10/16 进制，含 x/z/?）、全部一元（含 `&`/`\|`/`^` 归约）、二元算术/逻辑/移位/比较（`==` `===` 等）、三目、拼接 `{}`、重复 `{n{}}`、位选/切片、层次引用（只读）、函数调用 |
| 过程块 | initial、always（组合 `@(*)`/边沿 `@(posedge...)`/延时 `always #N`）、assign |
| 系统任务 | `$display`（%b/%d/%h/%o/%s/%t）、`$write`、`$finish`、`$time`、`$random`。忽略 `$dumpfile` 和 `$dumpvars`，波形由仿真器直接记录 |
| 函数 | function…endfunction（返回值 + 局部声明） |

当前子集不支持 signed 运算、generate、task、fork/join、多维数组和 memory、specify 块、强度模型、timescale、`$monitor` 和 `$stop`。`#` 后的数值按抽象仿真时间处理。

### 7.4 调度内核（scheduler.ts）

- initial、always 和 assign 各编译为一个 `ProcGen`，通过 `yield` 将等待边沿或延时的条件交还调度器。
- 调度器推进到最近事件，唤醒进程，在同一时刻迭代至稳定并提交非阻塞赋值。更新若又触发其他进程，仍在当前时刻继续处理。
- 每个信号维护 `changes: {t, v}[]` 增量历史（波形数据源）与 `watchers`（边沿监听）。
- 资源限制见 7.7。

### 7.5 elaborate 要点

- 未指定 `top` 时，取唯一没有被其他模块例化的模块作为顶层。
- 端口连接到父信号时做**别名**（`remapPort` 递归重指向，保证孙实例引用一致）。
- 输出端口通过 `allowProcedural` 和 `allowContinuous` 传播驱动权限。
- 组合 `always` 敏感列表由语句静态收集标识符（`sensStmt`）。
- 仅用于 elaboration 的常量与端口别名网标记为 `hidden`，不出现在波形里。

### 7.6 对外 API 与错误归属

```ts
simulate(sources: string | string[], opts?: {
  top?: string;
  maxTime?: number;
  budget?: number;
  maxChanges?: number;
  compactWave?: boolean;
}): SimResult
```

`SimResult.errors` 中每项含 `message`，并可附带 `line` 和 `source`。词法和语法错误使用各自源文件的行号及从零开始的索引，练习页中 0 为设计，1 为测试台。展开或运行阶段的错误可能缺少来源或行号。已确认来自测试台的错误不会跳入设计编辑器。

### 7.7 容量与超时

下表为每次仿真的配置。一次对照可能顺序执行多次仿真。`maxTime` 是抽象仿真时间，超时是等待 Worker 的实际时间。

| 入口 | `maxTime` | 语句预算 `budget` | 波形变化上限 `maxChanges` | `compactWave` | 超时 |
| --- | ---: | ---: | ---: | --- | --- |
| 直接调用 `simulate` 的默认值 | 20,000 | 5,000,000 | 100,000 | 关闭 | 无外部计时器 |
| 正式练习、自由实验 | 500,000 | 200,000,000 | 100,000 | 开启 | 20 秒 |
| 正文可运行示例 | 1,000 | 100,000 | 12,000 | 开启 | 5 秒 |

- `scheduler.ts` 还限制新增波形记录的累计位数为 3,000,000。32 位总线每次新增记录消耗 32 位。隐藏信号只影响显示，不能降低已记录的数据量。
- 同一时刻的 delta 迭代上限为 10,000。待提交的非阻塞赋值队列最多 100,000 项，同批缓存最多 3,000,000 位。控制台限制为 1,000 行和 131,072 个字符。
- 模块展开最多 4,096 个实例、128 层嵌套。信号累计位宽上限为 1,000,000 位，计入内部端口和展开时生成的临时连线。
- `parser.ts` 限制显式字面量位宽为 4,096。`interpreter.ts` 限制声明、切片、拼接和复制结果的位宽为 65,536。
- `StimulusEditor` 接受 2–200 的偶数时钟周期。含时钟时，结束时间上限取 10,000 个周期与 500,000 中较小者。无时钟时上限为 100,000。输入框最多 34 个字符，含可选前缀。即使时长合法，也可能先触发波形容量限制。

遇到超限先缩短实验、检查循环的退出条件和组合反馈，或减少循环中的打印。

## 8. 测试

```bash
npm test
npm test -- src/lab/lab.test.ts
npm test -- src/components/waveTools.test.ts src/components/teachingLabs.test.ts
npm run build
```

| 套件 | 主要验证内容 |
| --- | --- |
| `src/sim/sim.test.ts` | 四值逻辑、宽度、组合与时序过程、非阻塞赋值、实例、函数与系统任务 |
| `src/content/content.test.ts` | 课程完整性、参考答案通过、讲解行号、初始代码 |
| `src/lab/lab.test.ts` | 全部练习的原始激励回放、跨采样沿编辑、撤销与重做、结束边界、万周期传输、错误来源与容量保护 |
| `src/components/waveTools.test.ts` | 游标读数、前后边沿、差异区间、四态与宽总线显示 |
| `src/components/examplePlan.test.ts` | 演示模块筛选及输入输出变化 |
| `src/components/teachingLabs.test.ts` | 时序编辑器与随堂实验渲染、电路与真值表一致、触发器采样解释、接线图与外设端口映射 |

Vitest 在 Node 环境运行。浏览器回归可按 README 操作第 08 章实验，再检查窄屏导航、双游标、模式切换、取消仿真与进度恢复。

## 9. 已知限制与注意事项

1. 仿真器只实现第 7.3 节所列教学子集。仿真和判分用于帮助理解课程，无法验证完整的 Verilog 语义、硬件资源、物理时序或亚稳态。
2. 自由实验回放外部输入序列。若原测试台会根据输出调整下一步激励，修改输入后并不会重新执行那套判断。默认周期提取依赖名为 `clk` 的规则方波。
3. 首处差异只检查两个结果共同覆盖的时间内的同名输出。若时长不同，对比至较短实验结束前的最后一个整数时刻。波形全程一致仍需通过正式测试台，差异也未必对应测试台检查的采样点。压缩波形无法展示同一时刻的所有中间值。
4. 参考门图由课程预先绘制，不会把学生代码自动综合为电路。接线图覆盖带门图的 7 道题的单比特端口。实际板卡的管脚、电平和 LED 极性以对应原理图为准。虚拟外设按课程约定的信号名和编码读取，改名后部分显示可能缺失。
5. 学习记录按浏览器来源隔离。清除站点数据、更换设备或切换开发与预览端口会影响可见进度。需要迁移时先导出备份。搜索范围不含测试台和参考答案。
6. 课程索引和内容由前端加载。客户端判分适合自学，不能用作防篡改的考试系统。

## 10. 部署

运行 `npm run build` 生成 `dist/`。将目录内容发布到静态站点根目录，例如 Nginx、Netlify 或 Vercel。HashRouter 使用 URL 片段，无需服务端重写页面路由。若部署到 GitHub Pages 仓库子路径，请按实际路径设置 Vite 的 `base` 后再构建。

本地可用 `npm run preview` 或双击 `start-preview.bat` 查看构建产物。预览脚本只在缺少 `dist/index.html` 时主动构建。源码变更后先重新构建。请通过 HTTP 服务访问，`file://` 会影响绝对资源路径和模块脚本加载。
