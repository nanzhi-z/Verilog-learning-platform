import type { Chapter } from '../types';

/** 第 05 章 · assign：组合逻辑之道 */
export const ch05: Chapter = {
  id: '05',
  title: 'assign：组合逻辑之道',
  subtitle: '数据流建模',
  blocks: [
    {
      k: 'p',
      t: '**组合逻辑**的输出只取决于当前输入。沿用第 01 章的读线方法，本章用连续赋值 `assign` 写出每根线和输入之间的关系。右侧信号变化时，左侧的值随之更新。',
    },
    {
      k: 'code', label: '把第 01 章的代入法用在 assign 上',
      code: `assign y = (a & b) | c; // 与门的结果送入或门
assign w = ~y;          // 代入 y，得到 w = ~((a & b) | c)`,
    },
    { k: 'h2', t: '条件运算符与二选一' },
    { k: 'p', t: '第 02 章用 `en ? a : 1\'bz` 在数据和高阻之间切换。把两条支路改成数据 `b` 和 `a`，就得到**数据选择器**。对于 0、1 输入，它也可以写成 `(~s & a) | (s & b)`。' },
    {
      k: 'code', label: '二选一 · 运行后只改 s，观察 y 跟随谁',
      code: `module mux21 (input s, a, b, output y);
  assign y = s ? b : a; // s=1 取 b，s=0 取 a
endmodule`,
    },
    { k: 'lab', id: '05' },
    { k: 'h2', t: '三个二选一组成四选一' },
    {
      k: 'code', label: '低位选组内数据，高位选组',
      code: `wire low, high;
assign low  = s[0] ? b : a;   // 第 0 组
assign high = s[0] ? d : c;   // 第 1 组
assign y    = s[1] ? high : low;`,
    },
    { k: 'p', t: '当 `s=10` 时，低位 0 使 `low=a、high=c`，高位 1 选中 `high`，所以 `y=c`。把两根内部线代回最后一行，就是练习 2 的嵌套写法。' },
    {
      k: 'h2',
      t: '优先级结构：assign 链',
    },
    { k: 'p', t: '当几个请求同时有效时，如何规定高位优先？把最重要的条件放在最外层，未命中时才沿另一条分支继续选。' },
    {
      k: 'code',
      label: '优先编码器（优先级 3 > 2 > 1 > 0）',
      code: `assign valid = |req;    // 缩位或：有任何一个请求
assign idx   = req[3] ? 2'd3
             : req[2] ? 2'd2
             : req[1] ? 2'd1
             :         2'd0;`,
    },
    { k: 'p', t: '`req=0110` 有两位为 1，最高的一位在位置 2，所以 `valid=1、idx=2`。`0001` 和 `0000` 都给出 `idx=0`，只有前者的 `valid=1`。' },
    {
      k: 'note', tone: 'warn',
      title: '一个结果由一条路径选出',
      t: '本课用一个驱动源给每根线赋值。两条 `assign` 同时驱动同一根线不会产生优先级，本站仿真器也不模拟完整的多驱动解析。',
    },
    {
      k: 'p',
      t: 'assign（数据流建模）适合简洁的布尔/选择关系；下一章的 `always @(*)` 则适合带过程感的复杂逻辑（case 分支、多步计算）。两者描述的都是组合逻辑，风格可以按需选择。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: '2:1 多路选择器',
      desc: '实现 2:1 选择器 `mux21`：`s=1` 时 `y=b`，否则 `y=a`。测试平台遍历全部 8 种 `(s,a,b)` 组合。',
      hints: ['条件运算符：`s ? b : a`。', '`assign y = s ? b : a;`'],
      starter: `module mux21 (
  input  s,
  input  a,
  input  b,
  output y
);

  // TODO: s=1 时选 b，s=0 时选 a

endmodule`,
      testbench: `module tb;
  reg s, a, b;
  wire y;
  mux21 dut (.s(s), .a(a), .b(b), .y(y));

  reg [31:0] i;
  reg exp;
  reg [31:0] pass = 0;
  initial begin
    for (i = 0; i < 8; i = i + 1) begin
      s = i[2]; a = i[1]; b = i[0];
      #10;
      exp = s ? b : a;
      if (y === exp) pass = pass + 1;
      else $display("FAIL s=%b a=%b b=%b y=%b", s, a, b, y);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module mux21 (
  input  s,
  input  a,
  input  b,
  output y
);

  assign y = s ? b : a;

endmodule`,
      explain: [
        { line: 2, text: '选择信号 `s`。' },
        { line: 3, text: '数据输入 `a`（s=0 时被选中）。' },
        { line: 4, text: '数据输入 `b`（s=1 时被选中）。' },
        { line: 8, text: '**条件运算符**：s=1 选 b，s=0 选 a；这就是一个二选一多路选择器。' },
      ],
      steps: [
        {
          title: '确定选择逻辑',
          text: 's 为 1 时输出 b，为 0 时输出 a，正好对应三目运算符 `s ? b : a`。',
        },
        {
          title: '用 assign 驱动输出',
          text: '写 `assign y = s ? b : a;`，综合后得到一个 2:1 MUX。',
          code: 'assign y = s ? b : a;',
        },
      ],
      truthTable: {
        caption: '2:1 多路选择器',
        head: ['s', 'a', 'b', 'y'],
        rows: [
          ['0', '0', '0', '0'],
          ['0', '1', '0', '1'],
          ['0', '0', '1', '0'],
          ['0', '1', '1', '1'],
          ['1', '0', '0', '0'],
          ['1', '1', '0', '0'],
          ['1', '0', '1', '1'],
          ['1', '1', '1', '1'],
        ],
      },
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'b', kind: 'in', x: 0, y: 2 },
          { id: 's', kind: 'in', x: 0, y: 4 },
          { id: 'm', kind: 'mux', x: 1, y: 1, inputs: ['a', 'b', 's'] },
          { id: 'y', kind: 'out', x: 2, y: 1, inputs: ['m'] },
        ],
        note: 'MUX 有两个数据输入（a、b）和一个选择端 s，s 决定把哪一路接到输出。',
      },
    },
    {
      id: '2',
      title: '4:1 多路选择器',
      desc: '实现 4:1 选择器 `mux41`：2 位选择信号 `s` 从 `a`/`b`/`c`/`d` 中挑一个送到 `y`（`s=0` 选 `a`，`s=1` 选 `b`，`s=2` 选 `c`，`s=3` 选 `d`）。用嵌套条件运算符实现。',
      hints: [
        '`s[1]` 决定前两路还是后两路，`s[0]` 再细分。',
        '`assign y = s[1] ? (s[0] ? d : c) : (s[0] ? b : a);`',
      ],
      starter: `module mux41 (
  input  [1:0] s,
  input  [3:0] a,
  input  [3:0] b,
  input  [3:0] c,
  input  [3:0] d,
  output [3:0] y
);

  // TODO: 按 s 从四路输入中选择

endmodule`,
      testbench: `module tb;
  reg [1:0] s;
  reg [3:0] a, b, c, d;
  wire [3:0] y;
  mux41 dut (.s(s), .a(a), .b(b), .c(c), .d(d), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 4'h1; b = 4'h2; c = 4'h4; d = 4'h8;
    s = 2'd0; #10;
    if (y === 4'h1) pass = pass + 1; else $display("FAIL s=0 got=%h", y);
    s = 2'd1; #10;
    if (y === 4'h2) pass = pass + 1; else $display("FAIL s=1 got=%h", y);
    s = 2'd2; #10;
    if (y === 4'h4) pass = pass + 1; else $display("FAIL s=2 got=%h", y);
    s = 2'd3; #10;
    if (y === 4'h8) pass = pass + 1; else $display("FAIL s=3 got=%h", y);

    a = 4'hF; b = 4'hE; c = 4'hD; d = 4'hC;
    s = 2'd0; #10;
    if (y === 4'hF) pass = pass + 1; else $display("FAIL s=0b got=%h", y);
    s = 2'd3; #10;
    if (y === 4'hC) pass = pass + 1; else $display("FAIL s=3b got=%h", y);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module mux41 (
  input  [1:0] s,
  input  [3:0] a,
  input  [3:0] b,
  input  [3:0] c,
  input  [3:0] d,
  output [3:0] y
);

  assign y = s[1] ? (s[0] ? d : c) : (s[0] ? b : a);

endmodule`,
      explain: [
        { line: 2, text: '2 位选择信号 `s`。' },
        { line: 10, text: '**嵌套条件**：s[1] 先决定前两路（a,b）还是后两路（c,d），s[0] 再细分；s=0选a、1选b、2选c、3选d。' },
      ],
    },
    {
      id: '3',
      title: '优先编码器',
      desc: '实现 4 位优先编码器 `penc`：输入请求向量 `req`，输出最高位请求的编号 `idx`（`req[3]` 优先级最高），以及 `valid`（有无任何请求）。要求只用 `assign` 与条件运算符。',
      hints: [
        '`valid = |req;`（缩位或）。',
        '`idx` 用条件链：`req[3] ? 3 : req[2] ? 2 : req[1] ? 1 : 0`。',
        '多个请求同时到来时，`idx` 只指向优先级最高的那一位。',
      ],
      starter: `module penc (
  input  [3:0] req,
  output [1:0] idx,
  output       valid
);

  // TODO: valid = 有请求；idx = 最高位请求的编号

endmodule`,
      testbench: `module tb;
  reg [3:0] req;
  wire [1:0] idx;
  wire valid;
  penc dut (.req(req), .idx(idx), .valid(valid));

  reg [31:0] pass = 0;
  initial begin
    req = 4'b0000; #10;
    if (valid === 1'b0 && idx === 2'd0) pass = pass + 1;
    else $display("FAIL 0000 v=%b i=%b", valid, idx);
    req = 4'b0001; #10;
    if (valid === 1'b1 && idx === 2'd0) pass = pass + 1;
    else $display("FAIL 0001 v=%b i=%b", valid, idx);
    req = 4'b0010; #10;
    if (valid === 1'b1 && idx === 2'd1) pass = pass + 1;
    else $display("FAIL 0010 v=%b i=%b", valid, idx);
    req = 4'b0011; #10;
    if (valid === 1'b1 && idx === 2'd1) pass = pass + 1;
    else $display("FAIL 0011 v=%b i=%b", valid, idx);
    req = 4'b0100; #10;
    if (valid === 1'b1 && idx === 2'd2) pass = pass + 1;
    else $display("FAIL 0100 v=%b i=%b", valid, idx);
    req = 4'b0110; #10;
    if (valid === 1'b1 && idx === 2'd2) pass = pass + 1;
    else $display("FAIL 0110 v=%b i=%b", valid, idx);
    req = 4'b1000; #10;
    if (valid === 1'b1 && idx === 2'd3) pass = pass + 1;
    else $display("FAIL 1000 v=%b i=%b", valid, idx);
    req = 4'b1111; #10;
    if (valid === 1'b1 && idx === 2'd3) pass = pass + 1;
    else $display("FAIL 1111 v=%b i=%b", valid, idx);
    req = 4'b1101; #10;
    if (valid === 1'b1 && idx === 2'd3) pass = pass + 1;
    else $display("FAIL 1101 v=%b i=%b", valid, idx);

    if (pass == 9) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module penc (
  input  [3:0] req,
  output [1:0] idx,
  output       valid
);

  assign valid = |req;
  assign idx = req[3] ? 2'd3
            : req[2] ? 2'd2
            : req[1] ? 2'd1
            :         2'd0;

endmodule`,
      explain: [
        { line: 2, text: '请求向量 `req`。' },
        { line: 3, text: '输出请求编号 `idx`。' },
        { line: 4, text: '有效标志 `valid`。' },
        { line: 7, text: '`valid = |req` 缩位或：有任何请求时为 1。' },
        { line: 8, text: '**条件链从最高位 req[3] 开始**：多个请求同时到来时，只指向优先级最高的那一位。' },
      ],
    },
  ],
  quiz: [
    {
      q: '2:1 MUX 的条件表达式 `s ? b : a`，s=0 时输出？',
      options: ['a', 'b', '0'],
      answer: 0,
      explain: '三目运算符冒号前是条件为真，s=0 为假，取 a。',
    },
    {
      q: '4:1 MUX 用 2 位选择信号，最多可选几路？',
      options: ['4 路', '2 路', '8 路'],
      answer: 0,
      explain: 'n 位选择信号可寻址 2^n 路，2 位 = 4 路。',
    },
    {
      q: '优先编码器 req=4\'b0110 时，idx 指向？',
      options: ['2（req[2]）', '1（req[1]）', '3'],
      answer: 0,
      explain: 'req[2]、req[1] 同时为 1，最高位 req[2] 优先，idx=2。',
    },
    {
      q: '组合逻辑电路的输出取决于？',
      options: ['仅当前输入', '历史状态', '时钟'],
      answer: 0,
      explain: '组合逻辑没有记忆，输出只由当前输入决定，assign 描述的就是组合逻辑。',
    },
  ],
};
