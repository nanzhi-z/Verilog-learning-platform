import type { Chapter } from '../types';

/** 第 00 章 · 走进硬件世界 */
export const ch00: Chapter = {
  id: '00',
  title: '走进硬件世界',
  subtitle: 'Verilog 是什么，仿真又是什么',
  blocks: [
    { k: 'p', t: '把两只开关接到一盏灯上，怎样才能让它只在两只开关都闭合时亮？本章用 **硬件描述语言** Verilog 写出这段电路，再看输入变动时灯怎样响应。' },
    {
      k: 'h2',
      t: '软件程序 vs 硬件电路',
    },
    { k: 'p', t: '读一段普通的顺序程序时，你会问下一句做什么。读一张电路图时，先问每根线接到哪里。两个门可以同时工作，前一个门的输出也可以成为后一个门的输入。' },
    { k: 'p', t: '例如 `assign s = a + b;` 表示一条持续的加法关系。后面会看到，过程块内部还有语句顺序，测试平台里还有等待时间。先把描述电路和驱动测试这两件事分开。' },
    {
      k: 'h2',
      t: '仿真：不用买芯片也能验证电路',
    },
    {
      k: 'p',
      t: '真实电路通电后用示波器观察，而在本教程里，我们用**仿真器**（simulator）做同样的事。它的核心概念：',
    },
    {
      k: 'ul',
      items: [
        '**仿真时间（simulation time）**：一个虚拟的时钟，从 0 开始前进，单位是任意的「时间单位」。电路中的事件（信号变化）都发生在某个时刻。',
        '**测试平台（testbench）**：一段专门「考试」用的代码，给电路施加输入、检查输出。它不是要综合成电路的代码。',
        '**波形（waveform）**：仿真器记录下每个信号随时间的变化，画成时序图，就像数字示波器的截图。',
      ],
    },
    {
      k: 'note',
      tone: 'tip',
      title: '本站内置仿真器',
      t: '这个网站在浏览器里内置了一个迷你 Verilog 仿真器。你写的每一道练习都会即时编译、运行、判分，还能看到完整波形——不需要安装任何软件。',
    },
    {
      k: 'h2',
      t: '四值逻辑：0、1 之外还有 x 和 z',
    },
    { k: 'p', t: '仿真器用 `0` 和 `1` 表示确定的逻辑值，用 `x` 表示暂时不知道，例如尚未初始化的寄存器，用 `z` 表示高阻，例如没有驱动源的连线。本章先用 0 和 1 验证逻辑。' },
    { k: 'h2', t: '先读非门，再写与门' },
    {
      k: 'code',
      label: '一个最小的 Verilog 模块',
      code: `module inverter (a, y);
  input  a;    // 一位输入端口
  output y;    // 一位输出端口

  assign y = ~a;   // y 永远等于 a 取反 —— 这就是一个非门
endmodule`,
    },
    {
      k: 'p',
      t: '这个模块描述了一个非门：只要 `a` 变化，`y` 立刻（组合逻辑意义下）跟着取反。注意 `assign` 不是「执行一次」的赋值——它是**持续驱动**：a 变一万次，y 就跟着变一万次。',
    },
    { k: 'p', t: '再加一根输入 `b`。按位与 `&` 把两个输入接到与门，只有 `a`、`b` 同为 1 时输出才是 1。逻辑与 `&&` 则判断两个操作数是否都为真。在这里两根线各只有一位，等到第 04 章用多位数据就能看出区别。' },
    { k: 'lab', id: '00' },
    { k: 'p', t: '练习中把这两根线接入 `and2`。下一章会复用它，再把非门接在不同位置，看看什么时候灯亮。' },
  ],
  exercises: [
    {
      id: '1',
      title: '你的第一个电路：二输入与门',
      desc: '补全模块 `and2`，让它实现一个**与门**：当且仅当 `a` 与 `b` 都为 1 时，`y` 才为 1。只需一行 `assign`。运行测试平台，看它变成绿色。',
      hints: [
        'Verilog 的按位与运算符是 `&`（单与号），不是 `&&`。',
        '组合逻辑用持续赋值：`assign y = ...;`',
      ],
      starter: `module and2 (
  input  a,
  input  b,
  output y
);

  // TODO: 用 assign 让 y 等于 a 与 b 的按位与

endmodule`,
      testbench: `module tb;
  reg a, b;
  wire y;
  and2 dut (.a(a), .b(b), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 0; b = 0; #10;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL a=0 b=0 y=%b", y);
    a = 0; b = 1; #10;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL a=0 b=1 y=%b", y);
    a = 1; b = 0; #10;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL a=1 b=0 y=%b", y);
    a = 1; b = 1; #10;
    if (y === 1'b1) pass = pass + 1; else $display("FAIL a=1 b=1 y=%b", y);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module and2 (
  input  a,
  input  b,
  output y
);

  assign y = a & b;

endmodule`,
      explain: [
        { line: 1, text: '声明一个名为 `and2` 的模块，括号里列出它对外的端口。' },
        { line: 2, text: '输入端口 `a`，1 位宽。' },
        { line: 3, text: '输入端口 `b`，1 位宽。' },
        { line: 4, text: '输出端口 `y`，1 位宽。' },
        { line: 5, text: '端口列表结束。' },
        { line: 7, text: '**核心**：持续把 `y` 驱动为 `a` 和 `b` 的按位与；这一行就对应一个真实的与门。' },
        { line: 9, text: '模块声明结束。' },
      ],
      truthTable: {
        caption: '二输入与门',
        head: ['a', 'b', 'y'],
        rows: [
          ['0', '0', '0'],
          ['0', '1', '0'],
          ['1', '0', '0'],
          ['1', '1', '1'],
        ],
      },
      alternatives: [
        {
          label: 'assign（推荐）',
          note: '单门、表达式简单时用 `assign` 最简洁，是一行持续赋值。',
          code: `module and2 (
  input  a,
  input  b,
  output y
);
  assign y = a & b;
endmodule`,
        },
        {
          label: 'always @(*)',
          note: '组合逻辑也可以用 `always @(*)`；此时输出要声明为 `reg`。功能与 assign 完全相同，多语句复杂逻辑时更方便。',
          code: `module and2 (
  input  a,
  input  b,
  output reg y
);
  always @(*) begin
    y = a & b;
  end
endmodule`,
        },
      ],
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'b', kind: 'in', x: 0, y: 1 },
          { id: 'g1', kind: 'and', x: 1, y: 0, inputs: ['a', 'b'] },
          { id: 'y', kind: 'out', x: 2, y: 0, inputs: ['g1'] },
        ],
        note: '两根输入线进入一个与门，输出 y 仅在 a、b 同时为 1 时为 1。',
      },
    },
  ],
  quiz: [
    {
      q: 'Verilog 中 `assign y = a & b;` 描述的是？',
      options: ['一个先执行一次的赋值动作', '一个持续工作的与门电路', '一个时钟控制的寄存器'],
      answer: 1,
      explain: 'assign 是持续赋值，描述的是硬件电路（与门），不是执行一次的软件语句。',
    },
    {
      q: '按位与、逻辑与分别用哪个运算符？',
      options: ['& 与 &&', '&& 与 &', '| 与 &'],
      answer: 0,
      explain: '`&` 是按位与（门电路），`&&` 是逻辑与（结果为布尔真/假）。',
    },
    {
      q: 'Verilog 里的 x、z 分别表示？',
      options: ['未知 / 高阻', '0 / 1', '高电平 / 低电平'],
      answer: 0,
      explain: 'x 为未知（如未初始化），z 为高阻（无人驱动）。',
    },
  ],
};
