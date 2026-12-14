import type { Chapter } from '../types';

/** 第 16 章 · ALU 与数据通路 */
export const ch16: Chapter = {
  id: '16',
  title: 'ALU 与数据通路',
  subtitle: '运算器的骨架：op 选择行为，标志位记录结果',
  blocks: [
    { k: 'p', t: '第 07 章用 `case` 选择运算。现在把输入扩成 4 位，做一个**算术逻辑单元（ALU）**。先看运算结果，再看怎样把丢掉的进位找回来。' },
    { k: 'h2', t: '用两位操作码选择四种运算' },
    {
      k: 'code',
      label: 'ALU 的骨架',
      code: `module alu (
  input  [1:0] op,
  input  [3:0] a, b,
  output reg [3:0] y
);
  always @(*) begin
    case (op)
      2'd0:    y = a & b;   // 按位与
      2'd1:    y = a | b;   // 按位或
      2'd2:    y = a + b;   // 加（高位截断）
      default: y = a - b;   // 减
    endcase
  end
endmodule`,
    },
    { k: 'p', t: '运行上例，`op=2` 时 `9 + 7 = 1_0000`，低 4 位 `y` 恰好为 0。这里的 `default` 负责减法。如果去掉它又不为 `op=3` 赋值，`y` 就会保持旧值，回到第 07 章的锁存器问题。' },
    { k: 'h2', t: '标志位：比大小、判溢出的线索' },
    { k: 'p', t: '练习 2 用 8 位输入。减法可以写成 `a + ~b + 1`。用 `sub` 同时控制是否取反、是否加一，再用第 14 章的拼接保留第 9 位。' },
    {
      k: 'code', label: '加减法器内部 · 从同一个和读出三个标志',
      code: `wire [7:0] binv;
wire [8:0] sum;
assign binv = sub ? ~b : b;             // sub=1 时取反
assign sum  = {1'b0, a} + {1'b0, binv} + sub;
assign y    = sum[7:0];                 // 保留低 8 位
assign cout = sum[8];                   // 加法进位，减法时 1 表示无需借位
assign zero = (y == 8'd0);              // 相减为零说明两数相等
assign v    = (a[7] == binv[7]) && (y[7] != a[7]);`,
    },
    { k: 'p', t: '`v` 看符号。相加的两项同号，结果却变号，就发生了有符号溢出。`127 + 1` 得到 `1000_0000`，按补码读是 −128，所以 `v=1、cout=0`。换成 `255 + 1`，按补码读是 `−1 + 1`，结果为 0，所以 `v=0、cout=1`。' },
    { k: 'lab', id: '16' },
    { k: 'h2', t: '乘积要留几位' },
    { k: 'p', t: '练习 3 的两个输入各 4 位，最大乘积 `15 × 15 = 225`，二进制为 `1110_0001`。本课仿真器中先把两个输入各补 4 个高位 0 再乘，就能保留完整的 8 位结果。' },
  ],
  exercises: [
    {
      id: '1',
      title: '4 位 ALU',
      desc: '实现 4 位 ALU：`op=00` 按位与、`01` 按位或、`10` 加法、`11` 减法。加法结果超过 4 位时自然截断。',
      hints: [
        '组合逻辑：`always @(*)` + `case (op)`，用阻塞赋值 `=`。',
        'case 最后一支用 `default` 兜住减法。',
      ],
      starter: `module alu4 (
  input  [1:0] op,
  input  [3:0] a, b,
  output reg [3:0] y
);

  // TODO: case (op) 选择 AND / OR / ADD / SUB

endmodule`,
      testbench: `module tb;
  reg [1:0] op;
  reg [3:0] a, b;
  wire [3:0] y;
  alu4 dut(.op(op), .a(a), .b(b), .y(y));

  reg [31:0] pass = 0;
  initial begin
    op = 2'd0; a = 4'b1010; b = 4'b0110;
    #5;
    if (y === 4'b0010) pass = pass + 1; else $display("FAIL: and y=%04b", y);

    op = 2'd1;
    #5;
    if (y === 4'b1110) pass = pass + 1; else $display("FAIL: or y=%04b", y);

    op = 2'd2; a = 4'd15; b = 4'd1;
    #5;
    if (y === 4'd0) pass = pass + 1; else $display("FAIL: add wrap y=%0d", y);

    op = 2'd3; a = 4'd3; b = 4'd5;
    #5;
    if (y === 4'd14) pass = pass + 1; else $display("FAIL: sub wrap y=%0d", y);

    op = 2'd2; a = 4'd9; b = 4'd8;
    #5;
    if (y === 4'd1) pass = pass + 1; else $display("FAIL: add y=%0d", y);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module alu4 (
  input  [1:0] op,
  input  [3:0] a, b,
  output reg [3:0] y
);

  always @(*) begin
    case (op)
      2'd0:    y = a & b;
      2'd1:    y = a | b;
      2'd2:    y = a + b;
      default: y = a - b;
    endcase
  end

endmodule`,
      explain: [
        { line: 7, text: '组合逻辑用 `always @(*)` + 阻塞赋值。' },
        { line: 9, text: 'op=00 按位与。' },
        { line: 10, text: 'op=01 按位或。' },
        { line: 11, text: 'op=10 加法，超 4 位自然截断。' },
        { line: 12, text: 'default 做减法，同时兜住未列出的情况。' },
      ],
      truthTable: {
        caption: 'op 与 y 的对应',
        head: ['op', 'y', '例（a=`1010`, b=`0110`）'],
        rows: [
          ['`00`', '`a & b`', '`0010`'],
          ['`01`', '`a | b`', '`1110`'],
          ['`10`', '`a + b`（超 4 位截断）', '`15 + 1 → 0000`'],
          ['`11`', '`a - b`（超 4 位截断）', '`3 - 5 → 1110`'],
        ],
      },
      steps: [
        {
          title: '搭组合骨架',
          text: 'always @(*) + case(op) 是 ALU 的标准结构。',
          code: 'always @(*) begin\n  case (op)\n  endcase\nend',
        },
        {
          title: '填四种运算',
          text: '00 与、01 或、10 加、default 减，分别给 y 赋值。',
        },
      ],
    },
    {
      id: '2',
      title: '加减法器与标志位',
      desc: '实现 8 位加减法器 `alu8f`：`sub=0` 加法、`sub=1` 减法（提示：`a - b = a + ~b + 1`）。输出 `y[7:0]`、进位 `cout`、零标志 `zero`、有符号溢出 `v`。',
      hints: [
        '第二个操作数 b 按 sub 选择是否取反：`assign binv = sub ? ~b : b;`，然后 `{cout, y} = a + binv + sub;` 的思路——先用 9 位中间和。',
        '溢出：同号相加变号 `v = (a[7] == binv[7]) && (y[7] != a[7]);`',
        'zero 用数值比较 `==` 即可。',
      ],
      starter: `module alu8f (
  input        sub,
  input  [7:0] a, b,
  output [7:0] y,
  output       cout,
  output       zero,
  output       v
);
  wire [7:0] binv;
  wire [8:0] sum;

  // TODO: binv 按 sub 取反；sum 按位宽撑到 9 位再相加（含 +sub）
  // TODO: y / cout / zero / v

endmodule`,
      testbench: `module tb;
  reg sub;
  reg [7:0] a, b;
  wire [7:0] y;
  wire cout, zero, v;
  alu8f dut(.sub(sub), .a(a), .b(b), .y(y), .cout(cout), .zero(zero), .v(v));

  reg [31:0] pass = 0;
  initial begin
    sub = 0; a = 8'd0; b = 8'd0;
    #5;
    if (y === 8'd0 && zero == 1'b1 && v == 1'b0 && cout == 1'b0) pass = pass + 1;
    else $display("FAIL: 0+0 y=%0d z=%b", y, zero);

    a = 8'd3; b = 8'd4;
    #5;
    if (y === 8'd7 && zero == 1'b0 && v == 1'b0) pass = pass + 1;
    else $display("FAIL: 3+4 y=%0d", y);

    a = 8'h7F; b = 8'd1;
    #5;
    if (y === 8'h80 && v == 1'b1 && zero == 1'b0) pass = pass + 1;
    else $display("FAIL: 7F+1 y=%02h v=%b", y, v);

    a = 8'h50; b = 8'h30;
    #5;
    if (y === 8'h80 && v == 1'b1) pass = pass + 1;
    else $display("FAIL: 50+30 y=%02h v=%b", y, v);

    a = 8'hC0; b = 8'h40;
    #5;
    if (v == 1'b0 && cout == 1'b1) pass = pass + 1;
    else $display("FAIL: C0+40 v=%b c=%b", v, cout);

    sub = 1; a = 8'd5; b = 8'd3;
    #5;
    if (y === 8'd2 && v == 1'b0 && cout == 1'b1) pass = pass + 1;
    else $display("FAIL: 5-3 y=%0d c=%b", y, cout);

    a = 8'h80; b = 8'd1;
    #5;
    if (y === 8'h7F && v == 1'b1) pass = pass + 1;
    else $display("FAIL: 80-1 y=%02h v=%b", y, v);

    if (pass == 7) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module alu8f (
  input        sub,
  input  [7:0] a, b,
  output [7:0] y,
  output       cout,
  output       zero,
  output       v
);
  wire [7:0] binv;
  wire [8:0] sum;

  assign binv = sub ? ~b : b;
  assign sum  = {1'b0, a} + {1'b0, binv} + sub;
  assign y    = sum[7:0];
  assign cout = sum[8];
  assign zero = (y == 8'd0);
  assign v    = (a[7] == binv[7]) && (y[7] != a[7]);

endmodule`,
      explain: [
        { line: 9, text: '`binv`：减法时要把 `b` 取反（`a - b = a + ~b + 1`），先准备这一路。' },
        { line: 10, text: '`sum` 比 8 位宽一位——多出来的第 9 位专门用来"接住"进位。' },
        { line: 12, text: '`sub=1` 取反、`sub=0` 原样通过：一个三目运算完成加/减切换。' },
        { line: 13, text: '**核心**：三个操作数一起相加，`sub` 本身就是减法需要的 `+1`；两侧先零扩展到 9 位，宽度对齐后进位才不会丢。' },
        { line: 14, text: '低 8 位是结果 `y`，超出的高位自然截断。' },
        { line: 15, text: '第 9 位就是 `cout`；减法时 `cout=1` 表示"够减、没有借位"。' },
        { line: 16, text: '结果全 0 时 `zero=1`——机器判断两数相等，就是做一次减法再看这个标志。' },
        { line: 17, text: '有符号溢出：两数同号（`a[7]==binv[7]`）相加，结果却变号（`y[7]!=a[7]`）。' },
      ],
      truthTable: {
        caption: '典型用例与四个输出',
        head: ['sub', 'a', 'b', 'y', 'cout', 'zero', 'v', '说明'],
        rows: [
          ['`0`', '`00`', '`00`', '`00`', '0', '1', '0', '零标志'],
          ['`0`', '`03`', '`04`', '`07`', '0', '0', '0', '普通加法'],
          ['`0`', '`7F`', '`01`', '`80`', '0', '0', '1', '有符号溢出'],
          ['`0`', '`50`', '`30`', '`80`', '0', '0', '1', '有符号溢出'],
          ['`0`', '`C0`', '`40`', '`00`', '1', '1', '0', '无符号进位'],
          ['`1`', '`05`', '`03`', '`02`', '1', '0', '0', '够减，无借位'],
          ['`1`', '`80`', '`01`', '`7F`', '1', '0', '1', '有符号溢出'],
        ],
      },
    },
    {
      id: '3',
      title: '4 位乘法器',
      desc: '实现 4×4 无符号乘法器，输出 8 位积 `p = a * b`。在本课仿真器中，先把操作数零扩展到 8 位再相乘。',
      hints: [
        '`{4\'b0, a}` 把 a 变成 8 位，b 同理，再相乘。',
        '乘法运算符 `*` 综合后会变成硬件乘法器或移位加电路。',
      ],
      starter: `module mul4 (
  input  [3:0] a, b,
  output [7:0] p
);
  wire [7:0] ae, be;

  // TODO: 零扩展后相乘

endmodule`,
      testbench: `module tb;
  reg [3:0] a, b;
  wire [7:0] p;
  mul4 dut(.a(a), .b(b), .p(p));

  reg [31:0] pass = 0;
  initial begin
    a = 4'd12; b = 4'd13;
    #5;
    if (p === 8'd156) pass = pass + 1; else $display("FAIL: 12x13 p=%0d", p);

    a = 4'd15; b = 4'd15;
    #5;
    if (p === 8'd225) pass = pass + 1; else $display("FAIL: 15x15 p=%0d", p);

    a = 4'd0; b = 4'd7;
    #5;
    if (p === 8'd0) pass = pass + 1; else $display("FAIL: 0x7 p=%0d", p);

    a = 4'd1; b = 4'd15;
    #5;
    if (p === 8'd15) pass = pass + 1; else $display("FAIL: 1x15 p=%0d", p);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module mul4 (
  input  [3:0] a, b,
  output [7:0] p
);
  wire [7:0] ae, be;

  assign ae = {4'b0, a};
  assign be = {4'b0, b};
  assign p  = ae * be;

endmodule`,
      explain: [
        { line: 7, text: '把 a 零扩展到 8 位。' },
        { line: 8, text: '把 b 零扩展到 8 位。' },
        { line: 9, text: '相乘：4×4 最大 15×15=225，正好放进 8 位。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'ALU 中用 case 实现多种运算时，最后一支为什么推荐用 default？',
      options: ['兜住未列出的输入，避免组合逻辑产生锁存器', '让仿真更快', '语法要求'],
      answer: 0,
      explain: '组合 always 必须在所有输入下都赋值，default 是最稳妥的兜底。',
    },
    {
      q: '无符号加法的进位（carry）和有符号溢出（overflow）是一回事吗？',
      options: ['不是；carry 看最高位进位，overflow 看符号位变化', '完全相同', '只有减法才不同'],
      answer: 0,
      explain: 'carry 是无符号溢出，overflow 是同号相加变号；两者判据不同。',
    },
    {
      q: 'a - b 用加法器实现的技巧是？',
      options: ['a + ~b + 1（取反加一）', 'a + b', '~a + b'],
      answer: 0,
      explain: '减一个数等于加它的补码，即按位取反后加一。',
    },
    {
      q: '4 位乘法器为什么要把操作数先零扩展到 8 位？',
      options: ['容纳最大 225 的乘积，避免位宽不足', '为了好看', '时钟要求'],
      answer: 0,
      explain: '两个 4 位数相乘结果最多 8 位，扩展后再乘保证不丢位。',
    },
  ],
};
