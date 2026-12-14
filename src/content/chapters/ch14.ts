import type { Chapter } from '../types';

/** 第 14 章 · 拼接与复制 */
export const ch14: Chapter = {
  id: '14',
  title: '拼接与复制',
  subtitle: '把信号「打包」和「展开」的语法糖',
  blocks: [
    { k: 'p', t: '上一章把进位和低 4 位和写成 `{cout, s}`。这次把同样的操作用在一帧数据上，先确定每段占几位，再反过来取出其中一段。' },
    {
      k: 'h2',
      t: '拼接 { }：按左高右低排成一排',
    },
    {
      k: 'p',
      t: '`{a, b, c}` 把多个操作数首尾相接，**左边的是高位**。操作数可以是任意表达式和位选择：',
    },
    {
      k: 'code', label: '打包、拆包和保留进位',
      code: `assign frame = {wr, addr, data};  // [12] 控制、[11:8] 地址、[7:0] 数据
assign head  = frame[11:8];       // 只取回 4 位地址，不包含 wr

// a、b、sum 各 4 位，先把两个输入扩为 5 位
assign {cout, sum} = {1'b0, a} + {1'b0, b};`,
    },
    {
      k: 'p',
      t: '左值也能用拼接（上面第三行）：一次赋值把加法结果的高位分给 `cout`、低位分给 `sum`——比中间变量干净。',
    },
    { k: 'h2', t: '复制 {N{表达式}} 与符号扩展' },
    {
      k: 'p',
      t: '`{{4{a[3]}}, a}` 把 `a` 的符号位复制 4 份接在前面——**符号扩展**的标准写法。复制也常用来造常量：`{8{1\'b0}}` 就是 8 个 0。',
    },
    { k: 'p', t: '为什么补 1？按补码读，4 位 `1001` 是 `9 − 16 = −7`，8 位 `1111_1001` 是 `249 − 256 = −7`。如果补 0，`0000_1001` 就变成了正 9。' },
    { k: 'lab', id: '14' },
    {
      k: 'h2',
      t: '实战：格雷码计数器',
    },
    { k: 'p', t: '把第 10 章的计数器接到第 07 章的格雷码转换电路上。`bin` 每拍加一，组合逻辑 `g = bin ^ (bin >> 1)` 把每一位与它左边的相邻位异或，最高位与 0 异或。' },
    {
      k: 'table',
      head: ['bin', 'gray'],
      rows: [
        ['0000', '0000'],
        ['0001', '0001'],
        ['0010', '0011'],
        ['0011', '0010'],
        ['0100', '0110'],
      ],
    },
    { k: 'p', t: '看 `0011 → 0100`，二进制有三位发生变化，格雷码 `0010 → 0110` 只有一位变化。这个性质能降低相邻计数在采样时被误读的风险，跨时钟域时仍需同步处理。' },
  ],
  exercises: [
    {
      id: '1',
      title: '打包一个 13 位帧',
      desc: '实现打包器：把控制位 `wr`、地址 `addr[3:0]`、数据 `data[7:0]` 打包成 13 位总线 `frame`——wr 在最高位，data 在最低位。',
      hints: ['一句拼接：`assign frame = {wr, addr, data};`'],
      starter: `module packer (
  input         wr,
  input   [3:0] addr,
  input   [7:0] data,
  output [12:0] frame
);

  // TODO: 拼接打包

endmodule`,
      testbench: `module tb;
  reg wr;
  reg [3:0] addr;
  reg [7:0] data;
  wire [12:0] frame;
  packer dut(.wr(wr), .addr(addr), .data(data), .frame(frame));

  reg [31:0] pass = 0;
  initial begin
    wr = 1; addr = 4'b1010; data = 8'h3C; #2;
    if (frame === 13'b1_1010_0011_1100) pass = pass + 1;
    else $display("FAIL: frame=%b", frame);
    if (frame[12] === 1'b1 && frame[11:8] === 4'b1010 && frame[7:0] === 8'h3C)
      pass = pass + 1;
    else $display("FAIL: fields frame=%b", frame);

    wr = 0; addr = 4'b0011; data = 8'hFF; #2;
    if (frame === 13'b0_0011_1111_1111) pass = pass + 1;
    else $display("FAIL: frame=%b", frame);
    if (frame[12] === 1'b0 && frame[11:8] === 4'b0011 && frame[7:0] === 8'hFF)
      pass = pass + 1;
    else $display("FAIL: fields frame=%b", frame);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module packer (
  input         wr,
  input   [3:0] addr,
  input   [7:0] data,
  output [12:0] frame
);

  assign frame = {wr, addr, data};

endmodule`,
      explain: [
        { line: 2, text: '1 位控制位 wr。' },
        { line: 3, text: '4 位地址 addr。' },
        { line: 4, text: '8 位数据 data。' },
        { line: 8, text: '拼接 1+4+8=13 位，wr 在最高位 [12]，data 在低 8 位。' },
      ],
    },
    {
      id: '2',
      title: '符号扩展：4 位补码变 8 位',
      desc: '把 4 位补码数扩展成 8 位：最高位（符号位）复制 4 份填到高 4 位。例如 `1001`（-7）应变成 `1111_1001`。',
      hints: ['复制运算符：`{{4{a[3]}}, a}`——4 份符号位 + 原数。'],
      starter: `module signext (
  input  [3:0] a,
  output [7:0] y
);

  // TODO: 用复制运算符做符号扩展

endmodule`,
      testbench: `module tb;
  reg [3:0] a;
  wire [7:0] y;
  signext dut(.a(a), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 4'b0000; #2;
    if (y === 8'b0000_0000) pass = pass + 1; else $display("FAIL: y=%b", y);
    a = 4'b0111; #2;
    if (y === 8'b0000_0111) pass = pass + 1; else $display("FAIL: y=%b", y);
    a = 4'b1000; #2;
    if (y === 8'b1111_1000) pass = pass + 1; else $display("FAIL: y=%b", y);
    a = 4'b1001; #2;
    if (y === 8'b1111_1001) pass = pass + 1; else $display("FAIL: y=%b", y);
    a = 4'b1111; #2;
    if (y === 8'b1111_1111) pass = pass + 1; else $display("FAIL: y=%b", y);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module signext (
  input  [3:0] a,
  output [7:0] y
);

  assign y = {{4{a[3]}}, a};

endmodule`,
      explain: [
        { line: 6, text: '复制运算符 `{{4{a[3]}}}` 把符号位 a[3] 复制 4 份填到高 4 位；负数（如 1001）扩展为 1111_1001，正数补 0，数值不变。' },
      ],
    },
    {
      id: '3',
      title: '格雷码计数器',
      desc: '实现格雷码计数器：内部是普通的 4 位二进制计数器 `bin`，输出 `g` 是它的格雷码版本（相邻值只变一位）。`g` 是组合输出。',
      hints: [
        '二进制部分照抄计数器；组合输出 `assign g = bin ^ (bin >> 1);`',
        '右移 1 位在 Verilog 里是 `>> 1`。',
      ],
      starter: `module graycnt (
  input        clk,
  input        rst,
  output reg [3:0] bin,
  output [3:0] g
);

  // TODO: 1) bin 是同步复位的 4 位计数器
  //       2) g = bin ^ (bin >> 1)

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [3:0] bin, g;
  graycnt dut(.clk(clk), .rst(rst), .bin(bin), .g(g));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (bin === 4'd0 && g === 4'd0) pass = pass + 1;
    else $display("FAIL: reset bin=%b g=%b", bin, g);
    rst = 0;

    @(posedge clk); #1;
    if (bin === 4'd1 && g === 4'd1) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd2 && g === 4'd3) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd3 && g === 4'd2) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd4 && g === 4'd6) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd5 && g === 4'd7) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd6 && g === 4'd5) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd7 && g === 4'd4) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);
    @(posedge clk); #1;
    if (bin === 4'd8 && g === 4'd12) pass = pass + 1;
    else $display("FAIL: bin=%b g=%b", bin, g);

    if (pass == 9) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module graycnt (
  input        clk,
  input        rst,
  output reg [3:0] bin,
  output [3:0] g
);

  always @(posedge clk) begin
    if (rst)
      bin <= 4'd0;
    else
      bin <= bin + 1;
  end

  assign g = bin ^ (bin >> 1);

endmodule`,
      explain: [
        { line: 12, text: '内部是普通二进制计数器 bin。' },
        { line: 15, text: '`bin ^ (bin>>1)` 一步转格雷：每一位与它前一位异或，输出相邻值仅一位变化。' },
      ],
    },
  ],
  quiz: [
    {
      q: '拼接 {a, b, c} 中，哪个在结果的最高位？',
      options: ['a（最左边）', 'c（最右边）', 'b'],
      answer: 0,
      explain: '左高右低，最左边的表达式占最高位。',
    },
    {
      q: '复制运算符 {4{a[3]}} 的作用是？',
      options: ['把 a[3] 重复 4 份，常用于符号扩展', '把 a 乘 4', '取 a 的 4 位'],
      answer: 0,
      explain: '内层 {N{...}} 表示重复 N 次，是符号扩展和造常量的标准写法。',
    },
    {
      q: '二进制转格雷码的公式是？',
      options: ['g = bin ^ (bin >> 1)', 'g = bin + 1', 'g = ~bin'],
      answer: 0,
      explain: '每位与前一位异或即可，相邻格雷值仅一位不同。',
    },
    {
      q: '格雷码用于跨时钟域或旋转编码器的主要原因是？',
      options: ['相邻值仅一位变化，降低多位同时变化造成的误读风险', '计数更快', '更省位数'],
      answer: 0,
      explain: '普通二进制多位同时翻转时采样可能读到中间值，格雷码的相邻编码只差一位，降低了这种风险。',
    },
  ],
};
