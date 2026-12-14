import type { Chapter } from '../types';

/** 第 09 章 · 寄存器与移位 */
export const ch09: Chapter = {
  id: '09',
  title: '寄存器与移位',
  subtitle: '使能、串行移位与环形计数器',
  blocks: [
    {
      k: 'p',
      t: '触发器是砖块，**寄存器（register）**是一排砖砌成的墙。一个 N 位寄存器就是 N 个触发器共享同一个时钟——在 Verilog 里一个 `reg [N-1:0]` 加一个 always 块就描述完了。',
    },
    {
      k: 'h2',
      t: '使能：让寄存器「选择性工作」',
    },
    {
      k: 'p',
      t: '很多电路里寄存器不是每拍都更新的，而是受一个**使能（enable）**信号控制。写法非常直白：',
    },
    {
      k: 'code',
      label: '带使能的 8 位寄存器',
      code: `module reg8 (
  input            clk,
  input            en,       // 写使能
  input      [7:0] d,
  output reg [7:0] q
);
  always @(posedge clk)
    if (en)
      q <= d;    // en=1 才更新；否则 q 保持
endmodule`,
    },
    { k: 'p', t: '同样缺少 `else`，为什么这里可以？第 07 章组合块要求随时给出结果，这里已经指定了上升沿，`en=0` 时禁止写入，触发器继续保存上一次采样值。若还需同步复位，通常先判断 `rst`，再判断 `en`。' },
    {
      k: 'h2',
      t: '移位寄存器：串行世界的传送带',
    },
    {
      k: 'p',
      t: '把 `q <= {q[2:0], din}` 写进时钟块，就得到一个**串入串出（SISO）移位寄存器**：数据一位一位从右边进队，老数据往左挪。N 位寄存器要拍满 N 拍，最先进入的位才会从最高位 `q[N-1]` 走到队首——这是串行通信的基础。',
    },
    {
      k: 'code', label: '从 0000 出发 · 依次送入 1、0、0、0',
      code: `// 每个上升沿使用旧 q 的低三位
// 0000 → 0001 → 0010 → 0100 → 1000
assign dout = q[3];  // 从第一次采入算起，第 4 个沿后看到 1`,
    },
    { k: 'lab', id: '09' },
    { k: 'h2', t: '把移出的一位接回来' },
    { k: 'p', t: '普通移位寄存器从 `din` 接收新位。把它改成 `q <= {q[2:0], q[3]};`，原来的最高位就回到最低位。以 `0001` 复位，四拍后回到 `0001`。若从 `0000` 开始，转多少次都还是零。' },
    { k: 'p', t: '这四个状态用亮灯的位置表示计数。下一章保持四位宽度，改用二进制加一，看看能走过多少个不同状态。' },
  ],
  exercises: [
    {
      id: '1',
      title: '带使能的 8 位寄存器',
      desc: '实现带写使能的 8 位寄存器：`en=1` 时上升沿装载 `d`；`en=0` 时保持不变。',
      hints: [
        '结构就是 `if (en) q <= d;`——else 分支什么都不写即保持。',
        '别忘了复位优先级更高：`if (rst) ... else if (en) ...`。',
      ],
      starter: `module reg8 (
  input            clk,
  input            rst,
  input            en,
  input      [7:0] d,
  output reg [7:0] q
);

  // TODO: 同步复位；en=1 时装载 d，否则保持

endmodule`,
      testbench: `module tb;
  reg clk, rst, en;
  reg [7:0] d;
  wire [7:0] q;
  reg8 dut(.clk(clk), .rst(rst), .en(en), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; en = 0; d = 8'h00;
    @(posedge clk); #1;
    rst = 0;

    en = 1; d = 8'hA5;
    @(posedge clk); #1;
    if (q === 8'hA5) pass = pass + 1; else $display("FAIL: load q=%h", q);

    en = 0; d = 8'h3C;
    @(posedge clk); #1;
    @(posedge clk); #1;
    if (q === 8'hA5) pass = pass + 1; else $display("FAIL: should hold, q=%h", q);

    en = 1;
    @(posedge clk); #1;
    if (q === 8'h3C) pass = pass + 1; else $display("FAIL: load q=%h", q);

    en = 0; d = 8'hFF;
    @(posedge clk); #1;
    if (q === 8'h3C) pass = pass + 1; else $display("FAIL: should hold, q=%h", q);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module reg8 (
  input            clk,
  input            rst,
  input            en,
  input      [7:0] d,
  output reg [7:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 8'd0;
    else if (en)
      q <= d;
  end

endmodule`,
      explain: [
        { line: 10, text: '复位优先级最高，先判断。' },
        { line: 12, text: 'en=1 时上升沿装载 d。' },
        { line: 13, text: 'en=0 时块内什么都不写，触发器**自动保持**原值，无需显式 else。' },
      ],
    },
    {
      id: '2',
      title: '串入串出：4 拍延迟线',
      desc: '实现 4 位 SISO 移位寄存器：每拍 `q` 左移一位，`din` 进入最低位。输出 `dout = q[3]`——最先送入的那一位要经过 4 拍才到达 `dout`。',
      hints: [
        '移位：`q <= {q[2:0], din};`。',
        '`dout` 是组合输出，用 `assign dout = q[3];`（q 是 reg，可以被 assign 读）。',
      ],
      starter: `module siso (
  input        clk,
  input        rst,
  input        din,
  output reg [3:0] q,
  output       dout
);

  assign dout = q[3];

  // TODO: 同步复位清零；否则 q 左移一位，din 进入最低位

endmodule`,
      testbench: `module tb;
  reg clk, rst, din;
  wire [3:0] q;
  wire dout;
  siso dut(.clk(clk), .rst(rst), .din(din), .q(q), .dout(dout));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; din = 0;
    @(posedge clk); #1;
    rst = 0;

    // 送入序列 1,0,1,1
    din = 1; @(posedge clk); #1;
    if (q === 4'b0001) pass = pass + 1; else $display("FAIL: t1 q=%b", q);
    din = 0; @(posedge clk); #1;
    if (q === 4'b0010) pass = pass + 1; else $display("FAIL: t2 q=%b", q);
    din = 1; @(posedge clk); #1;
    if (q === 4'b0101) pass = pass + 1; else $display("FAIL: t3 q=%b", q);
    din = 1; @(posedge clk); #1;
    if (q === 4'b1011) pass = pass + 1; else $display("FAIL: t4 q=%b", q);

    // 第 1 位送入的 1 现在到达 q[3]
    if (dout === 1'b1) pass = pass + 1; else $display("FAIL: dout=%b", dout);

    din = 0; @(posedge clk); #1;
    // 第 2 位（0）到达队首
    if (dout === 1'b0) pass = pass + 1; else $display("FAIL: dout=%b", dout);
    if (q === 4'b0110) pass = pass + 1; else $display("FAIL: t5 q=%b", q);

    if (pass == 7) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module siso (
  input        clk,
  input        rst,
  input        din,
  output reg [3:0] q,
  output       dout
);

  assign dout = q[3];

  always @(posedge clk) begin
    if (rst)
      q <= 4'd0;
    else
      q <= {q[2:0], din};
  end

endmodule`,
      explain: [
        { line: 9, text: '`assign dout = q[3]`：组合读出最高位，reg 可以被 assign 读取。' },
        { line: 15, text: '`{q[2:0], din}`：q 左移一位，din 进入最低位；数据像传送带，4 拍后才到达 q[3] 输出。' },
      ],
    },
    {
      id: '3',
      title: '环形计数器',
      desc: '实现 4 位环形计数器：复位后 `q = 0001`；此后每个时钟沿，那个唯一的 1 循环左移：0001 → 0010 → 0100 → 1000 → 0001 → …',
      hints: [
        '循环左移 = 把最高位接到最低位：`q <= {q[2:0], q[3]};`。',
        '复位值是 `4\'b0001`，不是 0。',
      ],
      starter: `module ring4 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  // TODO: 复位到 0001；每个上升沿让唯一的 1 循环左移

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [3:0] q;
  ring4 dut(.clk(clk), .rst(rst), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (q === 4'b0001) pass = pass + 1; else $display("FAIL: reset q=%b", q);
    rst = 0;

    @(posedge clk); #1;
    if (q === 4'b0010) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b0100) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b1000) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b0001) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b0010) pass = pass + 1; else $display("FAIL: q=%b", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module ring4 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 4'b0001;
    else
      q <= {q[2:0], q[3]};
  end

endmodule`,
      explain: [
        { line: 9, text: '复位值是 `4\'b0001`（不是 0），预置一个 1。' },
        { line: 11, text: '`{q[2:0], q[3]}`：循环左移，把移出的最高位 q[3] 接回最低位，使唯一的 1 循环流动。' },
      ],
    },
  ],
  quiz: [
    {
      q: '带使能寄存器 en=0 时，如何让 q 保持？',
      options: ['块内不写赋值即可，触发器自动保持', '写 q <= q', '写 q = 0'],
      answer: 0,
      explain: '时钟沿未给 reg 赋新值时，它自然保持原值，这是寄存器的基本行为。',
    },
    {
      q: 'SISO 移位寄存器中，一位数据从 din 到 q[3] 需几拍？',
      options: ['4 拍', '1 拍', '2 拍'],
      answer: 0,
      explain: '每拍移动一位，4 位寄存器需 4 拍，可做延迟线。',
    },
    {
      q: '环形计数器循环左移的关键写法是？',
      options: ['{q[2:0], q[3]}', '{q[3], q[2:0]}', '{q, 1}'],
      answer: 0,
      explain: '把最高位 q[3] 放到拼接末尾（最低位），实现首尾相接。',
    },
    {
      q: '寄存器的复位和使能，通常谁优先级更高？',
      options: ['复位', '使能', '同级'],
      answer: 0,
      explain: '复位优先：先 if(rst)，再 else if(en)，保证复位随时能把寄存器清回已知状态。',
    },
  ],
};
