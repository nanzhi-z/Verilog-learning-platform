import type { Chapter } from '../types';

/** 第 03 章 · 向量、常量与字面量 */
export const ch03: Chapter = {
  id: '03',
  title: '向量、常量与字面量',
  subtitle: '从 1 根线到一束线',
  blocks: [
    { k: 'p', t: '第 02 章把进位 `cout` 和本位和 `s` 分开看。把这两根线编成一组，就能用一个两位数表示结果。**向量**就是一组按位编号的信号，`wire` 和 `reg` 都可以声明成向量。' },
    {
      k: 'code', label: '位编号从右边的 0 开始',
      code: `wire [1:0] total;   // total[1] 放进位，total[0] 放本位和
wire [7:0] data;    // data[7] 是最高位，data[0] 是最低位
wire [3:0] hi, lo;
assign hi = data[7:4];  // 取第 7、6、5、4 位，共 4 位
assign lo = data[3:0];  // 剩下的低 4 位`,
    },
    {
      k: 'h2',
      t: '数字怎么写：位宽 + 进制 + 数字',
    },
    {
      k: 'p',
      t: "硬件世界里十进制不总是主角。Verilog 字面量的完整格式是 **`宽度'进制 数值`**，进制有 `b`（二）、`h`（十六）、`d`（十）、`o`（八）：",
    },
    {
      k: 'table',
      head: ['写法', '含义', '值'],
      rows: [
        ["`4'b1010`", '4 位二进制', '10'],
        ["`8'hFF`", '8 位十六进制', '255'],
        ["`6'd42`", '6 位十进制', '42'],
        ["`4'b10x1`", '含未知位 x 的向量', '不确定值'],
        ["`32`", '不写宽度的十进制（至少 32 位）', '32'],
      ],
    },
    {
      k: 'note',
      tone: 'warn',
      title: '截断会悄悄发生',
      t: '`4\'h1F` 超出 4 位范围，高位会被截断成 `4\'hF`。写位宽时要养成「先算需要的宽度」的习惯，本教程的所有练习都会强调这一点。',
    },
    {
      k: 'h2',
      t: '拼接：把几束线捆成一束',
    },
    {
      k: 'p',
      t: '`{}` 拼接运算符把多个信号按**从左到右、从高位到低位**的顺序连成一个新向量，是从零散信号组装总线的关键工具：',
    },
    {
      k: 'code', label: '先拆后拼 · data 为 8\'hA5 时',
      code: `wire [7:0] original, swapped, partial;
assign original = {hi, lo};             // 1010_0101，恢复 A5
assign swapped  = {lo, hi};             // 0101_1010，得到 5A
assign partial  = {hi[1:0], lo, 2'b00}; // 10_0101_00，得到 94`,
    },
    { k: 'p', t: '一位十六进制数字对应四个二进制位。`A` 对应 1010，`5` 对应 0101。练习 1 按原顺序打包，练习 2 交换两个半字节。' },
    { k: 'lab', id: '03' },
    {
      k: 'h2',
      t: 'parameter：编译期常量',
    },
    { k: 'p', t: '第 01 章的 `and2` 每次只处理一对输入位。把它扩展成 `W` 对，`y[i]` 就是 `a[i] & b[i]`。`parameter` 给出模块的默认位宽，实例化时可以改。`localparam` 只在模块内部使用，不能从外部覆盖。' },
    {
      k: 'code',
      label: '参数化的与门阵列',
      code: `module andw #(
  parameter W = 8
) (
  input  [W-1:0] a, b,
  output [W-1:0] y
);
  assign y = a & b;
endmodule

// 放在上层模块中，x16、y16、z16 均为 16 位信号
andw #(.W(16)) u (.a(x16), .b(y16), .y(z16));   // 16 位版本`,
    },
    { k: 'p', t: '对比 `.W(16)` 和 `.a(x16)`。前者在 `#(...)` 里，决定实例有多宽。后者在实例名 `u` 后面，把实际信号接到端口。练习 3 的默认宽度改成 4，测试平台会再建一个 8 位实例。' },
  ],
  exercises: [
    {
      id: '1',
      title: '字节打包器',
      desc: '实现 `packer`：把两个 4 位半字节 `hi`、`lo` 拼成一个 8 位字节 `y = {hi, lo}`（`hi` 在高位）。',
      hints: ['拼接运算符：`{hi, lo}`，左边的在高位。', '`assign y = {hi, lo};`'],
      starter: `module packer (
  input  [3:0] hi,
  input  [3:0] lo,
  output [7:0] y
);

  // TODO: 把 hi、lo 拼成 8 位输出

endmodule`,
      testbench: `module tb;
  reg [3:0] hi, lo;
  wire [7:0] y;
  packer dut (.hi(hi), .lo(lo), .y(y));

  reg [31:0] pass = 0;
  initial begin
    hi = 4'hA; lo = 4'h5; #10;
    if (y === 8'hA5) pass = pass + 1; else $display("FAIL A5 got=%h", y);
    hi = 4'h0; lo = 4'hF; #10;
    if (y === 8'h0F) pass = pass + 1; else $display("FAIL 0F got=%h", y);
    hi = 4'hF; lo = 4'hF; #10;
    if (y === 8'hFF) pass = pass + 1; else $display("FAIL FF got=%h", y);
    hi = 4'h1; lo = 4'h2; #10;
    if (y === 8'h12) pass = pass + 1; else $display("FAIL 12 got=%h", y);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module packer (
  input  [3:0] hi,
  input  [3:0] lo,
  output [7:0] y
);

  assign y = {hi, lo};

endmodule`,
      explain: [
        { line: 2, text: '`hi` 是 4 位输入（将放在高半字节）。' },
        { line: 3, text: '`lo` 是 4 位输入（将放在低半字节）。' },
        { line: 7, text: '拼接运算符 `{hi, lo}` 把 hi 放在高 4 位、lo 放在低 4 位，合成 8 位；如 hi=A、lo=5 得 `A5`。' },
      ],
    },
    {
      id: '2',
      title: '半字节交换',
      desc: '实现 `nswap`：把 8 位输入 `a` 的高 4 位与低 4 位交换后输出到 `y`。用部分选择 + 拼接完成。',
      hints: ['`a[7:4]` 是高半字节，`a[3:0]` 是低半字节。', '`assign y = {a[3:0], a[7:4]};`'],
      starter: `module nswap (
  input  [7:0] a,
  output [7:0] y
);

  // TODO: 交换 a 的高低半字节

endmodule`,
      testbench: `module tb;
  reg [7:0] a;
  wire [7:0] y;
  nswap dut (.a(a), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 8'hAB; #10;
    if (y === 8'hBA) pass = pass + 1; else $display("FAIL AB got=%h", y);
    a = 8'h0F; #10;
    if (y === 8'hF0) pass = pass + 1; else $display("FAIL 0F got=%h", y);
    a = 8'h12; #10;
    if (y === 8'h21) pass = pass + 1; else $display("FAIL 12 got=%h", y);
    a = 8'h00; #10;
    if (y === 8'h00) pass = pass + 1; else $display("FAIL 00 got=%h", y);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module nswap (
  input  [7:0] a,
  output [7:0] y
);

  assign y = {a[3:0], a[7:4]};

endmodule`,
      explain: [
        { line: 2, text: '8 位输入 `a`。' },
        { line: 6, text: '部分选择取低半字节 `a[3:0]` 放高位、高半字节 `a[7:4]` 放低位，交换高低半字节；如 AB → BA。' },
      ],
    },
    {
      id: '3',
      title: '参数化与门',
      desc: '实现参数化的按位与门 `andw`：位宽由参数 `W`（默认 4）决定，`y = a & b`，对每一位分别相与。测试平台会分别用 `W=4` 和 `W=8` 实例化两个实例来验证。',
      hints: [
        '端口声明用 `[W-1:0]`，实例化时用 `#(.W(宽度))` 覆盖参数。',
        '按位与 `&` 对向量是逐位进行的，直接 `assign y = a & b;` 即可。',
        '两个实例同名模块没问题——它们共享同一个 module 定义。',
      ],
      starter: `module andw #(
  parameter W = 4
) (
  input  [W-1:0] a,
  input  [W-1:0] b,
  output [W-1:0] y
);

  // TODO: y = a 和 b 按位与

endmodule`,
      testbench: `module tb;
  reg  [3:0] a4, b4;
  wire [3:0] y4;
  reg  [7:0] a8, b8;
  wire [7:0] y8;

  andw #(.W(4)) dut4 (.a(a4), .b(b4), .y(y4));
  andw #(.W(8)) dut8 (.a(a8), .b(b8), .y(y8));

  reg [31:0] pass = 0;
  initial begin
    a4 = 4'b1010; b4 = 4'b0110; #10;
    if (y4 === 4'b0010) pass = pass + 1; else $display("FAIL 4b got=%b", y4);
    a4 = 4'b1111; b4 = 4'b1111; #10;
    if (y4 === 4'b1111) pass = pass + 1; else $display("FAIL 4b all got=%b", y4);

    a8 = 8'hF0; b8 = 8'h0F; #10;
    if (y8 === 8'h00) pass = pass + 1; else $display("FAIL 8h got=%h", y8);
    a8 = 8'hFF; b8 = 8'h3C; #10;
    if (y8 === 8'h3C) pass = pass + 1; else $display("FAIL 8h mask got=%h", y8);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module andw #(
  parameter W = 4
) (
  input  [W-1:0] a,
  input  [W-1:0] b,
  output [W-1:0] y
);

  assign y = a & b;

endmodule`,
      explain: [
        { line: 1, text: '`#(...)` 声明参数列表。' },
        { line: 2, text: '参数 `W` 默认 4，实例化时可用 `#(.W(8))` 覆盖。' },
        { line: 4, text: '端口位宽 `[W-1:0]` 随参数变化，一套代码适配任意位宽。' },
        { line: 9, text: '按位与 `&` 对向量逐位进行，一行即可处理所有位。' },
      ],
    },
  ],
  quiz: [
    {
      q: '拼接 {hi, lo} 中，哪个在高位？',
      options: ['hi（左边）', 'lo（右边）', '随机'],
      answer: 0,
      explain: '拼接结果中，左边的表达式占据高位，如 {4\'hA,4\'h5}=8\'hA5。',
    },
    {
      q: 'Verilog 向量默认（本教程）的编号方向是？',
      options: ['[N-1:0]，左边是最高位', '[0:N-1]，右边是最高位', '没有编号'],
      answer: 0,
      explain: '本教程统一 [N-1:0]，data[0] 是最低位、data[N-1] 是最高位。',
    },
    {
      q: '参数化模块的主要好处是？',
      options: ['一套代码通过参数适配不同位宽/规模', '让代码更短', '语法更简单'],
      answer: 0,
      explain: 'parameter 让模块可复用，如一个参数化与门可同时用于 4 位和 8 位。',
    },
    {
      q: '8\'hA5 中，高半字节和低半字节分别是？',
      options: ['A 和 5', '5 和 A', 'A5 和 0'],
      answer: 0,
      explain: '十六进制每位对应 4 位，A 在高 4 位、5 在低 4 位。',
    },
  ],
};
