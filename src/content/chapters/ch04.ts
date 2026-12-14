import type { Chapter } from '../types';

/** 第 04 章 · 运算符全家桶 */
export const ch04: Chapter = {
  id: '04',
  title: '运算符全家桶',
  subtitle: '算术、逻辑、缩位与移位',
  blocks: [
    { k: 'p', t: '用第 03 章的四位向量试试同一个符号。`x & y` 逐位接四只与门，`&x` 把四位接到一只多输入与门，`x && y` 判断两个数是不是都非零。先预测结果有几位，再算数值。' },
    {
      k: 'table',
      head: ['类别', '运算符', '说明'],
      rows: [
        ['算术', '`+  -  *  /  %`', '无符号运算（本教程子集）'],
        ['按位', '`&  |  ^  ~`', '逐位运算，位宽取两侧较宽者'],
        ['逻辑', '`&&  ||  !`', '整体看待，非零即真，结果 1 位'],
        ['缩位', '`&a  |a  ^a  ~&a`', '把所有位折叠成 1 位，如 `^d` 是奇偶校验'],
        ['移位', '`<<  >>`', '逻辑移位，右移补 0'],
        ['比较', '`==  !=  <  <=  >  >=`', '结果 1 位；`===` 逐位比较含 x/z'],
        ['条件', '`cond ? a : b`', '三目选择，组合逻辑版 if'],
      ],
    },
    {
      k: 'h2',
      t: '按位 vs 逻辑 vs 缩位',
    },
    {
      k: 'code', label: '同一组输入，比较四种运算',
      code: `wire [3:0] x, y, both;
wire nonzero, all_x, parity;
assign x = 4'b1010;
assign y = 4'b0110;
assign both = x & y;      // 0010，保留对应位都为 1 的位置
assign nonzero = x && y;  // 1，两个数都非零
assign all_x = &x;        // 0，x 中有 0
assign parity = ^x;       // 0，两个 1 异或后相消`,
    },
    { k: 'lab', id: '04' },
    { k: 'p', t: '比较已知值可以用 `==`。若要判断两边是否连 `x`、`z` 都逐位相同，用 `===`。例如 `1\'bx == 1\'bx` 得到 x，`1\'bx === 1\'bx` 得到 1。' },
    {
      k: 'h2',
      t: '位宽规则：结果装不下会怎样',
    },
    { k: 'p', t: '第 02 章用两根线表示本位和与进位。扩展到八位加法，255 + 1 就需要第九位。本站仿真器先按操作数位宽计算，再赋给左侧。显式补零可以确保加法本身就有九位。' },
    {
      k: 'code', label: '先补零，再把和拆成进位与低八位',
      code: `wire [7:0] a, b, s8;
wire [8:0] s9;
wire c;
assign a = 8'hFF;
assign b = 8'h01;
assign s8 = a + b;                   // 只留低八位，得到 00
assign s9 = {1'b0, a} + {1'b0, b};  // 9'h100
assign c = s9[8];                   // 进位为 1`,
    },
    {
      k: 'h2',
      t: '移位：左乘右除',
    },
    { k: 'p', t: '`4\'b1011 >> 2` 得到 `0010`，左边补 0，右边两位丢弃。无符号数右移两位相当于除以 4 后向下取整。左移一位相当于乘 2 后保留原位宽，`4\'b1001 << 1` 只剩 `0010`。练习 2 改变移位量，练习 3 用 `^d` 检查 1 的个数是奇数还是偶数。' },
  ],
  exercises: [
    {
      id: '1',
      title: '带进位的 8 位加法器',
      desc: '实现 8 位加法器 `adder8`：输出 8 位和 `s` 与进位 `cout`。当 `a + b` 超过 255 时 `cout` 为 1。**注意**：在本站仿真器里要先把操作数拓宽到 9 位再相加，否则进位会丢失。',
      hints: [
        '`{1\'b0, a}` 把 8 位数变成 9 位（高位补 0）。',
        '`assign {cout, s} = {1\'b0, a} + {1\'b0, b};` —— 拼接的左侧一共 9 位，正好接住 9 位加法结果。',
      ],
      starter: `module adder8 (
  input  [7:0] a,
  input  [7:0] b,
  output [7:0] s,
  output       cout
);

  // TODO: 9 位加法，把结果拆成 cout 和 s

endmodule`,
      testbench: `module tb;
  reg [7:0] a, b;
  wire [7:0] s;
  wire cout;
  adder8 dut (.a(a), .b(b), .s(s), .cout(cout));

  reg [31:0] pass = 0;
  initial begin
    a = 8'd12;  b = 8'd34;  #10;
    if ({cout, s} === 9'd46) pass = pass + 1; else $display("FAIL 12+34 c=%b s=%d", cout, s);
    a = 8'hFF;  b = 8'h01;  #10;
    if ({cout, s} === 9'd256) pass = pass + 1; else $display("FAIL FF+01 c=%b s=%h", cout, s);
    a = 8'h7F;  b = 8'h01;  #10;
    if ({cout, s} === 9'd128) pass = pass + 1; else $display("FAIL 7F+01 c=%b s=%h", cout, s);
    a = 8'd200; b = 8'd100; #10;
    if ({cout, s} === 9'd300) pass = pass + 1; else $display("FAIL 200+100 c=%b s=%d", cout, s);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module adder8 (
  input  [7:0] a,
  input  [7:0] b,
  output [7:0] s,
  output       cout
);

  assign {cout, s} = {1'b0, a} + {1'b0, b};

endmodule`,
      explain: [
        { line: 2, text: '8 位输入 `a`。' },
        { line: 3, text: '8 位输入 `b`。' },
        { line: 4, text: '8 位和 `s`。' },
        { line: 5, text: '进位 `cout`。' },
        { line: 8, text: '**关键**：用 `{1\'b0, a}` 把操作数拓宽到 9 位再相加，结果 9 位；左边 `{cout, s}` 正好接住，最高位是进位。若不拓宽，加法按 8 位截断、进位丢失。' },
      ],
    },
    {
      id: '2',
      title: '移位器',
      desc: '实现 4 位逻辑右移器 `shifter`：`y = a >> amt`，`amt` 是 2 位移位量（0–3）。右移高位补 0，移出位丢弃。',
      hints: ['移位量可以是变量：`a >> amt`。', '右移补 0 是逻辑移位的定义，`>>` 本身就够。'],
      starter: `module shifter (
  input  [3:0] a,
  input  [1:0] amt,
  output [3:0] y
);

  // TODO: y = a 右移 amt 位

endmodule`,
      testbench: `module tb;
  reg [3:0] a;
  reg [1:0] amt;
  wire [3:0] y;
  shifter dut (.a(a), .amt(amt), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 4'hF;
    amt = 2'd0; #10;
    if (y === 4'hF) pass = pass + 1; else $display("FAIL F>>0 got=%h", y);
    amt = 2'd1; #10;
    if (y === 4'h7) pass = pass + 1; else $display("FAIL F>>1 got=%h", y);
    amt = 2'd2; #10;
    if (y === 4'h3) pass = pass + 1; else $display("FAIL F>>2 got=%h", y);
    amt = 2'd3; #10;
    if (y === 4'h1) pass = pass + 1; else $display("FAIL F>>3 got=%h", y);

    a = 4'h8;
    amt = 2'd3; #10;
    if (y === 4'h1) pass = pass + 1; else $display("FAIL 8>>3 got=%h", y);
    a = 4'hA;
    amt = 2'd1; #10;
    if (y === 4'h5) pass = pass + 1; else $display("FAIL A>>1 got=%h", y);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module shifter (
  input  [3:0] a,
  input  [1:0] amt,
  output [3:0] y
);

  assign y = a >> amt;

endmodule`,
      explain: [
        { line: 3, text: '移位量 `amt`（0–3），可以是变量。' },
        { line: 7, text: '右移 amt 位：高位补 0、移出位丢弃。如 F=1111 右移 1 位得 0111。' },
      ],
    },
    {
      id: '3',
      title: '奇偶校验位',
      desc: '实现奇偶发生器 `parity`：输出 `p` 等于 8 位数据 `d` 的**缩位异或** `^d`——即 `d` 中 1 的个数为奇数时 `p=1`。这是串行通信里最经典的检错手段，一行缩位运算就能实现。',
      hints: ['缩位异或写作 `^d`（单个 `^` 后面直接跟向量）。', '先手算 `8\'hA5 = 1010_0101` 里 1 的个数：4 个 → 偶数 → p=0。'],
      starter: `module parity (
  input  [7:0] d,
  output       p
);

  // TODO: p = d 的缩位异或

endmodule`,
      testbench: `module tb;
  reg [7:0] d;
  wire p;
  parity dut (.d(d), .p(p));

  reg [31:0] pass = 0;
  initial begin
    d = 8'h00; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL 00 got=%b", p);
    d = 8'hFF; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL FF got=%b", p);
    d = 8'hA5; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL A5 got=%b", p);
    d = 8'h0F; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL 0F got=%b", p);
    d = 8'h01; #10;
    if (p === 1'b1) pass = pass + 1; else $display("FAIL 01 got=%b", p);
    d = 8'h81; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL 81 got=%b", p);
    d = 8'h03; #10;
    if (p === 1'b0) pass = pass + 1; else $display("FAIL 03 got=%b", p);
    d = 8'h07; #10;
    if (p === 1'b1) pass = pass + 1; else $display("FAIL 07 got=%b", p);

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module parity (
  input  [7:0] d,
  output       p
);

  assign p = ^d;

endmodule`,
      explain: [
        { line: 2, text: '8 位数据 `d`。' },
        { line: 6, text: '**缩位异或** `^d` 把 8 位折叠成 1 位：d 中 1 的个数为奇数时 p=1，偶数时 p=0。如 A5=10100101 有 4 个 1，p=0。' },
      ],
    },
  ],
  quiz: [
    {
      q: '8 位加法器为什么要先把操作数拓宽到 9 位？',
      options: ['否则进位会被按 8 位截断而丢失', '语法强制要求', '能让和变大'],
      answer: 0,
      explain: '8 位相加最多 255+255=510，需要 9 位才能装下进位；{1\'b0,a} 显式拓宽。',
    },
    {
      q: '^d（缩位异或）的结果位宽是？',
      options: ['1 位', '与 d 相同', '8 位'],
      answer: 0,
      explain: '缩位运算把整个向量折叠成 1 位，常用于奇偶校验。',
    },
    {
      q: '4\'b1111 >> 2 的结果是？',
      options: ['0011', '1100', '0111'],
      answer: 0,
      explain: '右移 2 位，高位补 0、低 2 位丢弃：1111 → 0011。',
    },
    {
      q: '按位与 & 和逻辑与 && 的区别是？',
      options: ['& 逐位运算得向量，&& 整体看待得 1 位布尔', '两者完全相同', '&& 逐位，& 整体'],
      answer: 0,
      explain: '如 4\'b1010 & 4\'b1100 = 1000；而 4\'b1010 && 4\'b1100 = 1（非零即真）。',
    },
  ],
};
