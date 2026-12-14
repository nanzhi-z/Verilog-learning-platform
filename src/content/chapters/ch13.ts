import type { Chapter } from '../types';

/** 第 13 章 · 参数化与层次化设计 */
export const ch13: Chapter = {
  id: '13',
  title: '参数化与层次化设计',
  subtitle: '写一次，处处使用：参数与结构化搭建',
  blocks: [
    { k: 'p', t: '第 03 章用 `parameter` 指定位宽。现在用它改造第 10 章的计数器，看看同一个模块怎样同时做出两种计数范围。' },
    { k: 'h2', t: '参数决定位宽，端口连接信号' },
    {
      k: 'code',
      label: '参数化计数器',
      code: `module cnt #(parameter W = 8) (
  input            clk,
  input            rst,
  output reg [W-1:0] q
);
  always @(posedge clk) begin
    if (rst) q <= 0;
    else     q <= q + 1;
  end
endmodule`,
    },
    { k: 'p', t: '在父模块内声明 `wire [5:0] q6;`，再写 `cnt #(.W(6)) u6 (.clk(clk), .rst(rst), .q(q6));`。前一对括号设置位宽，后一对连接端口。省略参数时按 8 位运行，练习 1 则使用 6 位，数到 63 就回到 0。' },
    { k: 'p', t: '第 12 章的 `localparam IDLE` 只在模块内部定义状态编码，外部不能像覆盖 `W` 那样改动它。' },
    { k: 'lab', id: '13' },
    {
      k: 'h2',
      t: '结构化设计：把模块当积木',
    },
    { k: 'p', t: '第 01 章用 `n1`、`n2` 把门连起来。这里复用第 02 章的 `fulladd`，让每一位的进位输出接到高一位的进位输入。' },
    {
      k: 'code',
      label: 'adder4 = 4 × fulladd',
      code: `module adder4 (
  input  [3:0] a, b,
  input        cin,
  output [3:0] s,
  output       cout
);
  wire c1, c2, c3;
  fulladd u0(.a(a[0]), .b(b[0]), .cin(cin), .s(s[0]), .cout(c1));  // 最低位接外部 cin
  fulladd u1(.a(a[1]), .b(b[1]), .cin(c1),  .s(s[1]), .cout(c2));  // 接 u0 的进位 c1
  fulladd u2(.a(a[2]), .b(b[2]), .cin(c2),  .s(s[2]), .cout(c3));  // 接 u1 的进位 c2
  fulladd u3(.a(a[3]), .b(b[3]), .cin(c3),  .s(s[3]), .cout(cout));  // 最高位送出 cout
endmodule`,
    },
    { k: 'p', t: '整个电路实现 `{cout, s} = a + b + cin`。运行示例，`t=0` 时 `0111 + 1000 = 0_1111`。`t=5` 把 `cin` 置 1，最低位产生进位，`c1、c2、c3` 依次把 1 传上去，最终得到 `1_0000`。四个实例都是组合逻辑，无需等四拍。' },
    {
      k: 'h2',
      t: '函数：组合逻辑的数学表达',
    },
    { k: 'p', t: '另一个任务是数出 8 位输入里有几个 1。下面在新模块中定义一个**函数**，把一次计算的结果返回给调用处。这里的 `cnt` 是函数名，与前面的计数器模块各自独立。' },
    {
      k: 'code',
      label: 'popcount 函数',
      code: `function [3:0] cnt;
  input [7:0] v;
  reg [31:0] i;
  begin
    cnt = 0;
    for (i = 0; i < 8; i = i + 1)
      if (v[i]) cnt = cnt + 1;
  end
endfunction

assign n = cnt(d);   // 像调用数学函数一样使用`,
    },
    { k: 'p', t: '输入 `1010_0101` 时，循环检查 8 位，在第 0、2、5、7 位各加一，返回 `cnt=4`。`cnt = 0` 在每次计算前清零，后续用阻塞赋值立即累加。函数中没有时钟或延时，这 8 次检查在仿真中不消耗时间。' },
  ],
  exercises: [
    {
      id: '1',
      title: '参数化计数器',
      desc: '实现参数化计数器 `cnt #(parameter W = 8)`：W 位、同步复位、每个时钟沿加一。测试平台会用 `#(.W(6))` 实例化它——一个 6 位计数器应当数到 63 后回绕到 0。',
      hints: [
        '模块头：`module cnt #(parameter W = 8) (input clk, input rst, output reg [W-1:0] q);`',
        '例化时 `#(.W(6))` 覆盖参数，模块内部的位宽全部跟随变化。',
      ],
      starter: `module cnt #(
  parameter W = 8
) (
  input            clk,
  input            rst,
  output reg [W-1:0] q
);

  // TODO: 同步复位；否则加一

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [5:0] q;
  cnt #(.W(6)) dut(.clk(clk), .rst(rst), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (q === 6'd0) pass = pass + 1; else $display("FAIL: reset q=%0d", q);
    rst = 0;

    for (i = 0; i < 32; i = i + 1) @(posedge clk);
    #1;
    if (q === 6'd32) pass = pass + 1; else $display("FAIL: q=%0d", q);

    for (i = 0; i < 31; i = i + 1) @(posedge clk);
    #1;
    if (q === 6'd63) pass = pass + 1; else $display("FAIL: q=%0d", q);

    @(posedge clk); #1;
    if (q === 6'd0) pass = pass + 1; else $display("FAIL: wrap q=%0d", q);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module cnt #(
  parameter W = 8
) (
  input            clk,
  input            rst,
  output reg [W-1:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 0;
    else
      q <= q + 1;
  end

endmodule`,
      explain: [
        { line: 2, text: '参数 W 默认 8，可被 `#(.W(6))` 覆盖。' },
        { line: 6, text: 'q 的位宽 `[W-1:0]` 随参数伸缩。' },
        { line: 11, text: '`q <= 0` 自动按 W 位宽取 0，无需写死。' },
        { line: 13, text: '加一，数到 2^W−1 后靠位宽截断回 0。' },
      ],
    },
    {
      id: '2',
      title: '行波进位加法器：积木搭建',
      desc: '用 4 个现成的 `fulladd` 模块搭出 4 位加法器 `adder4`。`fulladd` 已给出，你只需在 `adder4` 里完成 4 行实例化和进位链。',
      hints: [
        '三根中间进位线：`wire c1, c2, c3;`',
        '实例化格式：`fulladd u0(.a(a[0]), .b(b[0]), .cin(cin), .s(s[0]), .cout(c1));`',
        '最后一位的 cout 直接连顶层输出。',
      ],
      starter: `module fulladd (
  input  a, b, cin,
  output s, cout
);
  assign s    = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule

module adder4 (
  input  [3:0] a, b,
  input        cin,
  output [3:0] s,
  output       cout
);
  wire c1, c2, c3;

  // TODO: 实例化 4 个 fulladd，串好进位链
  // fulladd u0(.a(a[0]), .b(b[0]), .cin(cin), .s(s[0]), .cout(c1));
  // ...

endmodule`,
      testbench: `module tb;
  reg [3:0] a, b;
  reg cin;
  wire [3:0] s;
  wire cout;
  adder4 dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));

  reg [31:0] pass = 0;
  reg [31:0] i, j;
  reg [4:0] exp;
  initial begin
    for (i = 0; i < 4; i = i + 1) begin
      for (j = 0; j < 4; j = j + 1) begin
        exp = i + j;
        a = i[3:0]; b = j[3:0]; cin = 1'b0; #2;
        if ({cout, s} === exp) pass = pass + 1;
        else $display("FAIL %0d+%0d: cout=%b s=%b", i, j, cout, s);

        exp = i + j + 1;
        cin = 1'b1; #2;
        if ({cout, s} === exp) pass = pass + 1;
        else $display("FAIL %0d+%0d+1: cout=%b s=%b", i, j, cout, s);
      end
    end
    if (pass == 32) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module fulladd (
  input  a, b, cin,
  output s, cout
);
  assign s    = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule

module adder4 (
  input  [3:0] a, b,
  input        cin,
  output [3:0] s,
  output       cout
);
  wire c1, c2, c3;

  fulladd u0(.a(a[0]), .b(b[0]), .cin(cin), .s(s[0]), .cout(c1));
  fulladd u1(.a(a[1]), .b(b[1]), .cin(c1),  .s(s[1]), .cout(c2));
  fulladd u2(.a(a[2]), .b(b[2]), .cin(c2),  .s(s[2]), .cout(c3));
  fulladd u3(.a(a[3]), .b(b[3]), .cin(c3),  .s(s[3]), .cout(cout));
endmodule`,
      explain: [
        { line: 15, text: '声明 3 根中间进位线 c1、c2、c3。' },
        { line: 17, text: '第 0 位全加器，进位写入 c1。' },
        { line: 18, text: '第 1 位的进位输入接 c1，输出 c2。' },
        { line: 20, text: '进位像波浪一样 c1→c2→c3→cout 逐位传递，故称行波进位。' },
      ],
    },
    {
      id: '3',
      title: 'popcount：数一数有几个 1',
      desc: '实现 popcount（population count）：统计 8 位输入中 1 的个数。用一个**函数 + for 循环**完成，输出 4 位（0~8）。',
      hints: [
        '老式函数头：`function [3:0] cnt; input [7:0] v; reg [31:0] i; begin ... end endfunction`',
        '函数内用阻塞赋值 `cnt = ...`，返回值就是函数名。',
        '调用：`assign n = cnt(d);`',
      ],
      starter: `module popcnt8 (
  input  [7:0] d,
  output [3:0] n
);

  // TODO: 写一个函数统计 v 里 1 的个数，然后 assign n = cnt(d);

endmodule`,
      testbench: `module tb;
  reg [7:0] d;
  wire [3:0] n;
  popcnt8 dut(.d(d), .n(n));

  reg [31:0] pass = 0;
  initial begin
    d = 8'b00000000; #2;
    if (n === 4'd0) pass = pass + 1; else $display("FAIL: n=%0d", n);
    d = 8'b11111111; #2;
    if (n === 4'd8) pass = pass + 1; else $display("FAIL: n=%0d", n);
    d = 8'b10101010; #2;
    if (n === 4'd4) pass = pass + 1; else $display("FAIL: n=%0d", n);
    d = 8'b00000001; #2;
    if (n === 4'd1) pass = pass + 1; else $display("FAIL: n=%0d", n);
    d = 8'b10000000; #2;
    if (n === 4'd1) pass = pass + 1; else $display("FAIL: n=%0d", n);
    d = 8'b01111111; #2;
    if (n === 4'd7) pass = pass + 1; else $display("FAIL: n=%0d", n);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module popcnt8 (
  input  [7:0] d,
  output [3:0] n
);

  function [3:0] cnt;
    input [7:0] v;
    reg [31:0] i;
    begin
      cnt = 0;
      for (i = 0; i < 8; i = i + 1)
        if (v[i])
          cnt = cnt + 1;
    end
  endfunction

  assign n = cnt(d);

endmodule`,
      explain: [
        { line: 6, text: '定义函数 `cnt`，返回 4 位（最多 8 个 1）。' },
        { line: 10, text: '函数内先把计数清零。' },
        { line: 11, text: 'for 循环逐位检查，v[i] 为 1 就累加。' },
        { line: 17, text: '像数学函数一样调用 `cnt(d)`；函数综合成纯组合逻辑。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'parameter 和 localparam 的区别是？',
      options: ['parameter 可被实例化覆盖，localparam 是模块私有常量', '两者相同', 'localparam 可覆盖'],
      answer: 0,
      explain: 'parameter 是对外可配置的参数；localparam 常用于派生值，外部不能改。',
    },
    {
      q: '层次化设计中，命名端口连接 `.port(signal)` 的好处是？',
      options: ['不依赖端口顺序、可读性强、不易连错', '能减少连线', '语法更短'],
      answer: 0,
      explain: '命名连接与端口声明顺序无关，复杂模块尤其推荐，位选择也可直接连。',
    },
    {
      q: '行波进位加法器的进位特点是？',
      options: ['进位逐位串行传递，速度受链长限制', '所有位同时进位', '没有进位'],
      answer: 0,
      explain: '每一级等前一级进位稳定，位越多延迟越大；优点是结构简单。',
    },
    {
      q: 'Verilog 函数（function）综合成什么电路？',
      options: ['纯组合逻辑', '时序逻辑', '存储'],
      answer: 0,
      explain: '函数不能有延时和事件控制，在零时间内算出结果，对应组合逻辑。',
    },
  ],
};
