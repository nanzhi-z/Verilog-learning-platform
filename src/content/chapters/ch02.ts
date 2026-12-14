import type { Chapter } from '../types';

/** 第 02 章 · wire 与 reg */
export const ch02: Chapter = {
  id: '02',
  title: 'wire 与 reg',
  subtitle: '两种赋值世界：持续驱动与过程赋值',
  blocks: [
    { k: 'p', t: '第 01 章里，非门的输出接到 `wire n1`。如果用一段代码在 `t=10` 把信号改成 1，应该怎样声明它？先看**谁给它赋值**。' },
    { k: 'h2', t: '看驱动方式，选 wire 或 reg' },
    {
      k: 'table',
      head: ['', 'wire', 'reg'],
      rows: [
        ['谁来赋值', '`assign` 持续赋值 / 模块输出', '`initial`、`always` 过程赋值'],
        ['语义', '永远等于右边表达式（持续驱动）', '在特定时刻被「写入」一次'],
        ['硬件对应', '组合逻辑 / 导线', '综合后可能是寄存器，也可能只是组合逻辑'],
        ['仿真初态', '无驱动时为 z（高阻）', '未初始化时为 x，赋值后保留到下次更新'],
      ],
    },
    {
      k: 'code',
      label: '同一件事的两种写法',
      code: `// 写法一：wire + assign（持续驱动）
wire   y1;
assign y1 = a & b;

// 写法二：reg + always（过程赋值）
reg y2;
always @(*) y2 = a & b;    // 星号表示「右边用到的信号一变就重算」`,
    },
    { k: 'p', t: '两种写法都能实现与门。先认识 `always @(*)` 的作用就够了，输入变化时它重新算一遍。第 06 章再用它写分支。本章先用 `assign` 串联几根线。' },
    { k: 'h2', t: '练习 1 · 把全加器拆成两步' },
    { k: 'p', t: '一列二进制竖式要加三个一位数。`a`、`b` 是本列数字，`cin` 是低一列送来的进位。三者最多相加得 3，二进制写成 11。左边的 `cout` 送往高一列，右边的 `s` 留在本列。' },
    { k: 'p', t: '先算 `a + b`。恰有一个输入为 1 时，本位和 `p` 为 1，这就是**异或** `a ^ b`。两者都是 1 时会直接进位，所以 `g = a & b`。再把 `cin` 加到 `p` 上，本位再做一次异或，`p` 和 `cin` 同时为 1 时也会进位。' },
    {
      k: 'code', label: '两次求和，两条进位路径',
      code: `module fulladd (input a, b, cin, output s, cout);
  wire p, g;
  assign p = a ^ b;            // 只加 a、b 时的本位和
  assign g = a & b;            // a 和 b 自己产生的进位
  assign s = p ^ cin;          // 再加上低位送来的 cin
  assign cout = g | (p & cin); // 直接产生或从低位传来
endmodule`,
    },
    { k: 'p', t: '试算 `1 + 0 + 1`。先得到 `p=1、g=0`，再得到 `s=0、cout=1`。输出读作二进制 10，正好等于十进制 2。第 13 章会把这里的 `cout` 接到下一列的 `cin`。' },
    { k: 'lab', id: '02' },
    {
      k: 'h2',
      t: 'initial 块与仿真时间',
    },
    {
      k: 'p',
      t: '`initial` 块只在仿真开始时执行一次，主要用在测试平台里。块内的语句按顺序执行，`#数字` 表示「等待 N 个时间单位」——这是你操纵仿真时间的手柄。',
    },
    { k: 'p', t: '读 `1\'b0` 时从左到右看，`1` 是一位，`b` 是二进制，最后的 `0` 是值。`begin` 和 `end` 把多条语句合在同一个过程里。' },
    {
      k: 'code',
      label: '时间轴上的信号',
      code: `reg pulse;
initial begin
  pulse = 1'b0;   // t = 0
  #10 pulse = 1'b1;   // t = 10 时变 1
  #20 pulse = 1'b0;   // t = 30 时变 0
end`,
    },
    { k: 'p', t: '等待时间从上一条语句结束时算起，第二次跳变在 `10 + 20 = 30`。练习 2 要从 t=30 走到 t=45，应该再等 15 个时间单位。' },
    {
      k: 'h2',
      t: '高阻态 z 与三态门',
    },
    { k: 'p', t: '回忆第 00 章的 `z`。让 `en` 决定这根线是否由本模块驱动。`条件 ? 选择一 : 选择二` 在条件为 1 时取前者，为 0 时取后者。' },
    {
      k: 'code', label: '练习 3 · 输出高阻时，线路不再由本模块驱动',
      code: `module tribuf (input en, a, output y);
  assign y = en ? a : 1'bz;  // en=1 传递 a，en=0 让出线路
endmodule`,
    },
    { k: 'p', t: '测试平台用 `===` 检查 `z`，第 07 章会解释原因。下一章先把这根一位的线扩成多位总线。' },
  ],
  exercises: [
    {
      id: '1',
      title: '全加器',
      desc: '实现一位全加器 `fulladd`：输入 `a`、`b`、`cin`（低位进位），输出和 `s` 与进位 `cout`。要求先算中间信号 `p = a ^ b`（传递进位）、`g = a & b`（产生进位），再用它们表达结果——体会 wire 命名中间结果的好处。',
      hints: [
        '`s = a ^ b ^ cin`。',
        '`cout = g | (p & cin)`，其中 `g = a & b`，`p = a ^ b`。',
        '用两条 `assign` 分别写出 `s` 和 `cout`。用 `a=b=1、cin=0` 检查是否漏掉 `g`。',
      ],
      starter: `module fulladd (
  input  a,
  input  b,
  input  cin,
  output s,
  output cout
);

  // TODO: 声明 wire p, g;
  // TODO: p = a 异或 b（本位和不含进位），g = a 与 b（直接进位）
  // TODO: s = p 异或 cin，cout = g 或 (p 与 cin)

endmodule`,
      testbench: `module tb;
  reg a, b, cin;
  wire s, cout;
  fulladd dut (.a(a), .b(b), .cin(cin), .s(s), .cout(cout));

  reg [31:0] i;
  reg [1:0] exp_sum;
  reg [31:0] pass = 0;
  initial begin
    for (i = 0; i < 8; i = i + 1) begin
      a = i[2]; b = i[1]; cin = i[0];
      #10;
      exp_sum = {1'b0, a} + {1'b0, b} + {1'b0, cin};
      if ({cout, s} === exp_sum)
        pass = pass + 1;
      else
        $display("FAIL a=%b b=%b cin=%b cout=%b s=%b", a, b, cin, cout, s);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module fulladd (
  input  a,
  input  b,
  input  cin,
  output s,
  output cout
);

  wire p, g;

  assign p = a ^ b;
  assign g = a & b;
  assign s = p ^ cin;
  assign cout = g | (p & cin);

endmodule`,
      explain: [
        { line: 9, text: '声明两根内部线：`p`（半加和/propagate）、`g`（直接进位/generate）。' },
        { line: 11, text: '`p = a ^ b`：a、b 的异或，即不含进位的半加和。' },
        { line: 12, text: '`g = a & b`：a、b 都为 1 时直接产生的进位。' },
        { line: 13, text: '最终和 `s = p ^ cin`：半加和再与低位进位异或。' },
        { line: 14, text: '`cout = g | (p & cin)`：进位要么直接产生（g），要么由 p 传递（p&cin）。' },
        { line: 16, text: '模块结束。' },
      ],
      steps: [
        {
          title: '先算半加和与直接进位',
          text: '声明 `wire p, g`，用两个 assign 算出 `p = a ^ b`、`g = a & b`。',
          code: 'wire p, g;\nassign p = a ^ b;\nassign g = a & b;',
        },
        {
          title: '再算最终和 s',
          text: '把半加和 p 与低位进位 cin 再异或，得到 `s = p ^ cin`。',
          code: 'assign s = p ^ cin;',
        },
        {
          title: '最后算进位 cout',
          text: '两个来源取或：a、b 直接产生 g，或 p 把 cin 传递上来：`cout = g | (p & cin)`。',
          code: 'assign cout = g | (p & cin);',
        },
      ],
      truthTable: {
        caption: '全加器（cout 为进位、s 为本位和）',
        head: ['a', 'b', 'cin', 'cout', 's'],
        rows: [
          ['0', '0', '0', '0', '0'],
          ['0', '0', '1', '0', '1'],
          ['0', '1', '0', '0', '1'],
          ['0', '1', '1', '1', '0'],
          ['1', '0', '0', '0', '1'],
          ['1', '0', '1', '1', '0'],
          ['1', '1', '0', '1', '0'],
          ['1', '1', '1', '1', '1'],
        ],
      },
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'b', kind: 'in', x: 0, y: 1 },
          { id: 'cin', kind: 'in', x: 0, y: 4 },
          { id: 'x1', kind: 'xor', x: 1, y: 0, inputs: ['a', 'b'] },
          { id: 'a1', kind: 'and', x: 1, y: 2, inputs: ['a', 'b'] },
          { id: 'x2', kind: 'xor', x: 2, y: 0, inputs: ['x1', 'cin'] },
          { id: 's', kind: 'out', x: 3, y: 0, inputs: ['x2'] },
          { id: 'a2', kind: 'and', x: 2, y: 3, inputs: ['x1', 'cin'] },
          { id: 'o1', kind: 'or', x: 3, y: 3, inputs: ['a1', 'a2'] },
          { id: 'cout', kind: 'out', x: 4, y: 3, inputs: ['o1'] },
        ],
        note: '全加器 = 两级异或求 s，两个与门 + 一个或门求进位 cout。',
      },
    },
    {
      id: '2',
      title: '波形发生器',
      desc: '编写模块 `siggen`：用 `initial` 块和 `#` 延迟，让输出 `y` 按下面的时间表变化：t=0 时 0，t=10 时 1，t=30 时 0，t=45 时 1，t=70 时 0。测试平台会在 5 个时间点采样核对，帮你建立「仿真时间轴」的直觉。',
      hints: [
        '两次变化之间的间隔用 `#` 累计：从 t=10 到 t=30 要写 `#20`。',
        '时间表：0→(10)→1→(20)→0→(15)→1→(25)→0。',
        '`y` 要声明成 `output reg`，因为它在过程块里赋值。',
      ],
      starter: `module siggen (
  output reg y
);

  initial begin
    // TODO: 按时间表驱动 y
    // t=0   y=0
    // t=10  y=1
    // t=30  y=0
    // t=45  y=1
    // t=70  y=0
  end

endmodule`,
      testbench: `module tb;
  wire y;
  siggen dut (.y(y));

  reg [31:0] pass = 0;
  initial begin
    #5;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL t=5  y=%b", y);
    #10;   // t = 15
    if (y === 1'b1) pass = pass + 1; else $display("FAIL t=15 y=%b", y);
    #20;   // t = 35
    if (y === 1'b0) pass = pass + 1; else $display("FAIL t=35 y=%b", y);
    #15;   // t = 50
    if (y === 1'b1) pass = pass + 1; else $display("FAIL t=50 y=%b", y);
    #25;   // t = 75
    if (y === 1'b0) pass = pass + 1; else $display("FAIL t=75 y=%b", y);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module siggen (
  output reg y
);

  initial begin
    y = 1'b0;      // t = 0
    #10 y = 1'b1;  // t = 10
    #20 y = 1'b0;  // t = 30
    #15 y = 1'b1;  // t = 45
    #25 y = 1'b0;  // t = 70
  end

endmodule`,
      explain: [
        { line: 2, text: '`y` 声明为 `output reg`，因为它在 initial 过程块里被赋值。' },
        { line: 5, text: 'initial 块在仿真开始时执行一次。' },
        { line: 6, text: 't=0 时先把 y 置为 0。' },
        { line: 7, text: '`#10` 等待 10 个时间单位，t=10 时 y 变 1。' },
        { line: 8, text: '`#20` 累计到 t=30，y 变 0。' },
        { line: 9, text: '`#15` 累计到 t=45，y 变 1。' },
        { line: 10, text: '`#25` 累计到 t=70，y 变 0。注意 `#` 是相对上一条的累计延迟。' },
      ],
    },
    {
      id: '3',
      title: '三态缓冲器',
      desc: '实现三态缓冲器 `tribuf`：`en=1` 时 `y` 跟随 `a`；`en=0` 时 `y` 输出高阻 z（把总线让出来）。测试平台用 `===` 检查 z 值——只有三态输出能通过。',
      hints: [
        '条件运算符：`en ? a : 1\'bz`。',
        '`assign y = en ? a : 1\'bz;`',
      ],
      starter: `module tribuf (
  input  en,
  input  a,
  output y
);

  // TODO: en 为 1 时 y=a；为 0 时 y=z

endmodule`,
      testbench: `module tb;
  reg en, a;
  wire y;
  tribuf dut (.en(en), .a(a), .y(y));

  reg [31:0] pass = 0;
  initial begin
    en = 0; a = 0; #10;
    if (y === 1'bz) pass = pass + 1; else $display("FAIL en=0 a=0 y=%b", y);
    en = 0; a = 1; #10;
    if (y === 1'bz) pass = pass + 1; else $display("FAIL en=0 a=1 y=%b", y);
    en = 1; a = 0; #10;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL en=1 a=0 y=%b", y);
    en = 1; a = 1; #10;
    if (y === 1'b1) pass = pass + 1; else $display("FAIL en=1 a=1 y=%b", y);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module tribuf (
  input  en,
  input  a,
  output y
);

  assign y = en ? a : 1'bz;

endmodule`,
      explain: [
        { line: 2, text: '使能端 `en`。' },
        { line: 3, text: '数据输入 `a`。' },
        { line: 7, text: '**三态门**：en=1 时 y 跟随 a；en=0 时输出高阻 `z`，把总线让给别的驱动者。' },
      ],
    },
  ],
  quiz: [
    {
      q: '全加器中，进位 cout 在什么情况下为 1？',
      options: ['a、b 都为 1，或半加和 p 与 cin 都为 1', '只要 a 为 1', '只有 cin 为 1'],
      answer: 0,
      explain: 'cout = g | (p & cin)，即 a、b 直接产生进位，或 p 把 cin 传递上来。',
    },
    {
      q: '在 initial 块里，连续两条 `#10 a=1; #20 a=0;`，a 变 0 的时刻是？',
      options: ['t=20', 't=30', 't=10'],
      answer: 1,
      explain: '# 是相对上一条的累计延迟，10+20=30。',
    },
    {
      q: '三态缓冲器 en=0 时输出什么？',
      options: ['高阻 z', '0', '保持 a 的值'],
      answer: 0,
      explain: 'en=0 时输出 z（高阻），把总线让出，这是总线复用的基础。',
    },
    {
      q: '为什么把复杂电路拆成多个 wire 命名中间结果？',
      options: ['电路结构更清晰、便于推理与复用', '能让仿真更快', '语法上必须这样写'],
      answer: 0,
      explain: '命名中间结果（如 p、g）让电路结构一目了然，避免一个难以理解的大表达式。',
    },
  ],
};
