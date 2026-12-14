import type { Chapter } from '../types';

/** 第 06 章 · always @(*) */
export const ch06: Chapter = {
  id: '06',
  title: 'always @(*)',
  subtitle: '行为级描述组合电路',
  blocks: [
    { k: 'p', t: '把上一章的二选一选择器换一种写法。输入 `s` 为 1 时取 `b`，为 0 时取 `a`。这两种确定的输入必须都有对应输出。' },
    { k: 'h2', t: '从三目运算到 if/else' },
    {
      k: 'code', label: '与第 05 章的 s ? b : a 对照',
      code: `module mux21b (input s, a, b, output reg y);
  always @(*) begin
    if (s) y = b;   // s=1，对应问号后面的 b
    else   y = a;   // s=0，对应冒号后面的 a
  end
endmodule`,
    },
    { k: 'p', t: '第 02 章用 `initial` 安排一次输入序列。这里的 `always @(*)` 会在块读取的输入变化时重新计算。`@(*)` 让工具自动找出这些信号，包括条件里的 `s`。' },
    { k: 'h2', t: '过程赋值与阻塞赋值' },
    { k: 'p', t: '`y` 在过程块中赋值，所以端口写成 `output reg y`。两条路径都给出新值，电路不需要记忆。块内用阻塞赋值 `=`，同一个块的下一行就能读到新值。' },
    {
      k: 'code',
      code: `reg tmp, y;  // 片段中 a、b、en 是输入
always @(*) begin
  // 两行合起来等价于 y = (a ^ b) & en
  tmp = a ^ b;
  y   = tmp & en;
end`,
    },
    { k: 'p', t: '`a=1、b=0、en=1` 时，第一行算出 `tmp=1`，下一行马上读到它，得到 `y=1`。前后两步都在本次组合计算中完成。' },
    { k: 'lab', id: '06' },
    {
      k: 'h2',
      t: 'case：多路分支',
    },
    { k: 'p', t: '第 05 章的四选一用了两个选择位。八选一需要三位，`sel=3` 就取 `d[3]`。用 `case` 把对应关系逐行列出来。' },
    {
      k: 'code',
      label: '8:1 选择器',
      code: `module mux8 (
  input  [2:0] sel,
  input  [7:0] d,      // 8 路 1 位输入打成包
  output reg    y
);
  always @(*) begin
    case (sel)
      3'd0:    y = d[0];
      3'd1:    y = d[1];
      3'd2:    y = d[2];
      3'd3:    y = d[3];
      3'd4:    y = d[4];
      3'd5:    y = d[5];
      3'd6:    y = d[6];
      default: y = d[7];
    endcase
  end
endmodule`,
    },
    {
      k: 'note', tone: 'warn',
      title: '把最后一条赋值删掉会怎样？',
      t: '当 `sel=7` 时，前七个分支都不匹配。这里用 `default` 选 `d[7]`。如果删掉它又没有预先给 `y` 赋值，`y` 就会沿用旧值。下一章专门检查这种遗漏。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: 'always 版与门',
      desc: '用 `always @(*)` 重新实现与门：模块 `and2b`，`y = a & b`。体会与 `assign` 版本的差异——输出要声明成 `output reg`。',
      hints: ['`output reg y;`，因为 y 在过程块里赋值。', '块内写 `y = a & b;`（阻塞赋值）。'],
      starter: `module and2b (
  input  a,
  input  b,
  output reg y
);

  always @(*) begin
    // TODO: y = a & b
  end

endmodule`,
      testbench: `module tb;
  reg a, b;
  wire y;
  and2b dut (.a(a), .b(b), .y(y));

  reg [31:0] i;
  reg [31:0] pass = 0;
  initial begin
    for (i = 0; i < 4; i = i + 1) begin
      a = i[1]; b = i[0];
      #10;
      if (y === (a & b)) pass = pass + 1;
      else $display("FAIL a=%b b=%b y=%b", a, b, y);
    end

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module and2b (
  input  a,
  input  b,
  output reg y
);

  always @(*) begin
    y = a & b;
  end

endmodule`,
      explain: [
        { line: 4, text: '输出声明为 `reg`，因为它在 always 块里被赋值（reg 不代表一定是寄存器）。' },
        { line: 7, text: '`always @(*)`：组合逻辑块，输入一变化块就重新执行。' },
        { line: 8, text: '**阻塞赋值** `=` 立即生效，综合后就是与门，和 assign 版电路完全相同。' },
      ],
    },
    {
      id: '2',
      title: 'if/else 版选择器',
      desc: '用 `always @(*)` + `if/else` 实现 2:1 选择器 `mux21b`：`s=1` 选 `b`，`s=0` 选 `a`。与第 05 章的条件运算符版本对比，代码风格不同、电路完全相同。',
      hints: ['块内：`if (s) y = b; else y = a;`', '两条分支都要给 y 赋值，否则会产生锁存器。'],
      starter: `module mux21b (
  input  s,
  input  a,
  input  b,
  output reg y
);

  always @(*) begin
    // TODO: s=1 → y=b，s=0 → y=a
  end

endmodule`,
      testbench: `module tb;
  reg s, a, b;
  wire y;
  mux21b dut (.s(s), .a(a), .b(b), .y(y));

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
      solution: `module mux21b (
  input  s,
  input  a,
  input  b,
  output reg y
);

  always @(*) begin
    if (s) y = b;
    else   y = a;
  end

endmodule`,
      explain: [
        { line: 9, text: 's 为真时选 b。' },
        { line: 10, text: 'else 分支选 a；**两条分支都必须给 y 赋值**，否则未覆盖的情况会保持原值、综合出锁存器。' },
      ],
    },
    {
      id: '3',
      title: 'case 版 8:1 选择器',
      desc: '用 `case` 实现 8:1 选择器 `mux8`：3 位选择信号 `sel`，从打包的 8 路输入 `d[7:0]` 中选出一位送到 `y`（`sel=k` 时输出 `d[k]`）。',
      hints: [
        '`case (sel)` 里用 `3\'d0`、`3\'d1`… 作标号，`default` 兜底（或者写成 `default: y = d[7];`）。',
        '每条分支都是 `y = d[k];`。',
      ],
      starter: `module mux8 (
  input  [2:0] sel,
  input  [7:0] d,
  output reg   y
);

  always @(*) begin
    // TODO: case (sel) 选出 d 的某一位
  end

endmodule`,
      testbench: `module tb;
  reg [2:0] sel;
  reg [7:0] d;
  wire y;
  mux8 dut (.sel(sel), .d(d), .y(y));

  reg [31:0] i;
  reg [31:0] pass = 0;
  initial begin
    d = 8'b1011_0010;
    for (i = 0; i < 8; i = i + 1) begin
      sel = i;
      #10;
      if (y === d[i]) pass = pass + 1;
      else $display("FAIL sel=%d y=%b", sel, y);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module mux8 (
  input  [2:0] sel,
  input  [7:0] d,
  output reg   y
);

  always @(*) begin
    case (sel)
      3'd0:    y = d[0];
      3'd1:    y = d[1];
      3'd2:    y = d[2];
      3'd3:    y = d[3];
      3'd4:    y = d[4];
      3'd5:    y = d[5];
      3'd6:    y = d[6];
      default: y = d[7];
    endcase
  end

endmodule`,
      explain: [
        { line: 8, text: '`case (sel)` 按 sel 的值多路分支。' },
        { line: 9, text: 'sel=0 时输出 d[0]，其余分支类似。' },
        { line: 16, text: '`default` 兜底未列出的情况，避免遗漏产生锁存器。' },
      ],
    },
  ],
  quiz: [
    {
      q: '组合逻辑 always 块的敏感列表应该写？',
      options: ['@(*)', '@(a)', '@(posedge clk)'],
      answer: 0,
      explain: '@(*) 自动包含右边用到的所有信号，组合逻辑永远用它，避免漏写导致不刷新。',
    },
    {
      q: '在 always 块里被赋值的信号必须声明为？',
      options: ['reg', 'wire', 'input'],
      answer: 0,
      explain: 'reg 只表示被过程赋值驱动；@(*) + 阻塞赋值仍综合为组合逻辑。',
    },
    {
      q: '组合 always 块里应该用哪种赋值？',
      options: ['阻塞赋值 =', '非阻塞赋值 <=', 'continuous assign'],
      answer: 0,
      explain: '组合逻辑用 =，语句立即生效；非阻塞 <= 留给时序逻辑。',
    },
    {
      q: 'if 语句没有 else、且未给输出赋默认值，会综合出什么？',
      options: ['锁存器', '与门', '纯组合逻辑'],
      answer: 0,
      explain: '输出在某些输入组合下保持原值，综合器会插入锁存器，这通常是 bug。',
    },
  ],
};
