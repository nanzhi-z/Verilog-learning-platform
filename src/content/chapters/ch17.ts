import type { Chapter } from '../types';

/** 第 17 章 · 寄存器堆与优先级 */
export const ch17: Chapter = {
  id: '17',
  title: '寄存器堆与优先级',
  subtitle: '多组寄存器的读写选择，以及"谁先谁后"',
  blocks: [
    { k: 'p', t: '上一章的 ALU 随输入而变。要把某次结果留给后面的运算，就需要寄存器。先回顾第 09 章怎样按顺序存入，再学习怎样按地址取出。' },
    { k: 'h2', t: '串行输入，并行读出' },
    { k: 'p', t: '练习 1 的 SIPO 每次在 `en=1` 的上升沿执行 `q <= {q[6:0], d}`。依次送入 `1、0、0、0、0、0、0、1`，第一位一路移到最高位，得到 `1000_0001`。`en=0` 时暂停，暂停的拍数不算在这 8 次移入内。' },
    { k: 'h2', t: '用地址选中寄存器' },
    {
      k: 'p',
      t: 'CPU 里通用寄存器堆（register file）是"一排小存储器"：写口按地址选一组寄存器写入，读口按地址把某一组**组合地**引出来。',
    },
    {
      k: 'code',
      label: '4×4 位寄存器堆',
      code: `module regfile4 (
  input            clk, rst, we,
  input      [1:0] wa, ra,   // 写地址 / 读地址
  input      [3:0] wd,       // 写数据
  output reg [3:0] rd
);
  reg [3:0] r0, r1, r2, r3;

  always @(posedge clk) begin
    if (rst) begin
      r0 <= 0; r1 <= 0; r2 <= 0; r3 <= 0;
    end else if (we) begin
      case (wa)
        2'd0: r0 <= wd;
        2'd1: r1 <= wd;
        2'd2: r2 <= wd;
        default: r3 <= wd;
      endcase
    end
  end

  always @(*) begin
    case (ra)
      2'd0: rd = r0;
      2'd1: rd = r1;
      2'd2: rd = r2;
      default: rd = r3;
    endcase
  end
endmodule`,
    },
    {
      k: 'p',
      t: '要点：**写是时序**（posedge 采样 `we`+`wa`），**读是组合**（`always @(*)` 里 `case (ra)` 做多路选择器）。一套数据、两种节奏。',
    },
    { k: 'p', t: '运行示例，`t=15` 写入 `r0=5`，`t=25` 写入 `r2=9`。此时 `ra=0`，读到的仍是 5。`t=32` 把 `ra` 改成 2，`rd` 立即变为 9，无需等到 `t=35`。' },
    { k: 'h2', t: '优先编码器：if 的顺序就是优先级' },
    {
      k: 'p',
      t: '中断控制器要回答"多个请求同时来，先响应谁？"——**优先编码器**输出最高优先级请求的编号。组合逻辑里 `if` 链的顺序天然编码了优先级：**写在前面的先匹配，后面的只做"补位"**。',
    },
    { k: 'p', t: '第 05 章用条件选择一路数据。现在用 `if (a[7]) ... else if (a[6]) ...` 从高到低查找，把选中位置的**编号**交给读地址。`a=0` 和 `a=1` 都可能输出编号 0，必须用 `valid` 区分有没有请求。' },
    { k: 'lab', id: '17' },
  ],
  exercises: [
    {
      id: '1',
      title: '8 位串入并出（SIPO）',
      desc: '实现 SIPO 移位寄存器：`en=1` 时每拍把 `d` 移入最低位（左移），8 拍后 `q` 并行保存最近 8 个串行位（先入在高位）。`en=0` 时保持。',
      hints: ['移位就一句：`q <= {q[6:0], d};`', '优先级：rst > en > 保持。'],
      starter: `module sipo8 (
  input        clk, rst, en,
  input        d,
  output reg [7:0] q
);

  // TODO: 复位清零；en 时左移入 d

endmodule`,
      testbench: `module tb;
  reg clk, rst, en, d;
  wire [7:0] q;
  sipo8 dut(.clk(clk), .rst(rst), .en(en), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; en = 0; d = 0;
    @(posedge clk); #1;
    if (q === 8'd0) pass = pass + 1; else $display("FAIL: reset q=%0d", q);
    rst = 0;

    // 串入 1,0,1,1,0,0,1,0
    en = 1;
    d = 1; @(posedge clk); #1;
    d = 0; @(posedge clk); #1;
    d = 1; @(posedge clk); #1;
    d = 1; @(posedge clk); #1;
    d = 0; @(posedge clk); #1;
    d = 0; @(posedge clk); #1;
    d = 1; @(posedge clk); #1;
    d = 0; @(posedge clk); #1;
    if (q === 8'b10110010) pass = pass + 1; else $display("FAIL: q=%08b", q);

    // en=0 冻结
    en = 0; d = 1;
    @(posedge clk); #1;
    if (q === 8'b10110010) pass = pass + 1; else $display("FAIL: freeze q=%08b", q);

    // 继续移 1 位
    en = 1;
    @(posedge clk); #1;
    if (q === 8'b01100101) pass = pass + 1; else $display("FAIL: q=%08b", q);

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module sipo8 (
  input        clk, rst, en,
  input        d,
  output reg [7:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 8'd0;
    else if (en)
      q <= {q[6:0], d};
  end

endmodule`,
      explain: [
        { line: 7, text: '时序块：只有 `clk` 上升沿才动作，其余时间 `q` 保持。' },
        { line: 8, text: '复位优先级最高（同步复位）。' },
        { line: 9, text: '8 位一起清零。' },
        { line: 10, text: '`en=1` 才移位；没有 `else` 分支，所以 `en=0` 时不赋值，`q` 自然保持。' },
        { line: 11, text: '**核心**：整体左移一位，新来的 `d` 补到最低位——所以**先进入的位最终停在高位**。' },
      ],
      expectedWave: '复位后 `q=0000_0000`；`en=1` 连续移入 `1,0,1,1,0,0,1,0`，第 8 拍后 `q=1011_0010`（先入在高位）；`en=0` 的拍 `q` 冻结；再移入 1 位后 `q=0110_0101`。',
    },
    {
      id: '2',
      title: '4×4 位寄存器堆',
      desc: '实现 4 组 4 位寄存器：`we=1` 时写 `wa` 号寄存器（`wd`）；`ra` 组合选择读出某一组到 `rd`。',
      hints: [
        '两个 always：写用 `@(posedge clk)` + `case (wa)`；读用 `@(*)` + `case (ra)`。',
        '复位把 4 个寄存器全部清零。',
      ],
      starter: `module regfile4 (
  input            clk, rst, we,
  input      [1:0] wa, ra,
  input      [3:0] wd,
  output reg [3:0] rd
);
  reg [3:0] r0, r1, r2, r3;

  // TODO: 时序写（case wa）；组合读（case ra）

endmodule`,
      testbench: `module tb;
  reg clk, rst, we;
  reg [1:0] wa, ra;
  reg [3:0] wd;
  wire [3:0] rd;
  regfile4 dut(.clk(clk), .rst(rst), .we(we), .wa(wa), .ra(ra), .wd(wd), .rd(rd));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; we = 0; wa = 0; ra = 0; wd = 0;
    @(posedge clk); #1;
    rst = 0;
    ra = 0; #1;
    if (rd === 4'd0) pass = pass + 1; else $display("FAIL: reset rd=%0d", rd);

    // 写 r0=5
    we = 1; wa = 2'd0; wd = 4'd5;
    @(posedge clk); #1;
    // 写 r2=9
    wa = 2'd2; wd = 4'd9;
    @(posedge clk); #1;
    we = 0;

    ra = 0; #1;
    if (rd === 4'd5) pass = pass + 1; else $display("FAIL: ra0 rd=%0d", rd);
    ra = 1; #1;
    if (rd === 4'd0) pass = pass + 1; else $display("FAIL: ra1 rd=%0d", rd);
    ra = 2; #1;
    if (rd === 4'd9) pass = pass + 1; else $display("FAIL: ra2 rd=%0d", rd);

    // 覆盖写 r0=7
    we = 1; wa = 2'd0; wd = 4'd7;
    @(posedge clk); #1;
    we = 0;
    ra = 0; #1;
    if (rd === 4'd7) pass = pass + 1; else $display("FAIL: overwrite rd=%0d", rd);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module regfile4 (
  input            clk, rst, we,
  input      [1:0] wa, ra,
  input      [3:0] wd,
  output reg [3:0] rd
);
  reg [3:0] r0, r1, r2, r3;

  always @(posedge clk) begin
    if (rst) begin
      r0 <= 4'd0; r1 <= 4'd0; r2 <= 4'd0; r3 <= 4'd0;
    end else if (we) begin
      case (wa)
        2'd0: r0 <= wd;
        2'd1: r1 <= wd;
        2'd2: r2 <= wd;
        default: r3 <= wd;
      endcase
    end
  end

  always @(*) begin
    case (ra)
      2'd0: rd = r0;
      2'd1: rd = r1;
      2'd2: rd = r2;
      default: rd = r3;
    endcase
  end
endmodule`,
      explain: [
        { line: 9, text: '**时序写口**：复位清零，we=1 时按写地址 wa 选中一组寄存器写入。' },
        { line: 22, text: '**组合读口**：按读地址 ra 立即把对应寄存器引到 rd，无需时钟。' },
      ],
    },
    {
      id: '3',
      title: '优先编码器',
      desc: '实现 8 位优先编码器：输出**最高位**那个 1 的位置 `pos`；全 0 时 `valid=0`。例如 `a=8\'b1000_0100` 时 `pos=7`。',
      hints: [
        '组合 `always @(*)` 里写 if-else 链，从 `a[7]` 判到 `a[0]`。',
        '最后一支 `else` 处理全 0：`valid=0`（pos 值随意）。',
      ],
      starter: `module prio8 (
  input      [7:0] a,
  output reg [2:0] pos,
  output reg       valid
);

  // TODO: if-else 链，高位优先

endmodule`,
      testbench: `module tb;
  reg [7:0] a;
  wire [2:0] pos;
  wire valid;
  prio8 dut(.a(a), .pos(pos), .valid(valid));

  reg [31:0] pass = 0;
  initial begin
    a = 8'd0;
    #5;
    if (valid == 1'b0) pass = pass + 1; else $display("FAIL: all-zero valid=%b", valid);

    a = 8'h84;
    #5;
    if (pos === 3'd7 && valid == 1'b1) pass = pass + 1; else $display("FAIL: 84 pos=%0d", pos);

    a = 8'h04;
    #5;
    if (pos === 3'd2 && valid == 1'b1) pass = pass + 1; else $display("FAIL: 04 pos=%0d", pos);

    a = 8'hFF;
    #5;
    if (pos === 3'd7) pass = pass + 1; else $display("FAIL: FF pos=%0d", pos);

    a = 8'h01;
    #5;
    if (pos === 3'd0 && valid == 1'b1) pass = pass + 1; else $display("FAIL: 01 pos=%0d", pos);

    a = 8'h20;
    #5;
    if (pos === 3'd5) pass = pass + 1; else $display("FAIL: 20 pos=%0d", pos);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module prio8 (
  input      [7:0] a,
  output reg [2:0] pos,
  output reg       valid
);

  always @(*) begin
    if      (a[7]) begin pos = 3'd7; valid = 1'b1; end
    else if (a[6]) begin pos = 3'd6; valid = 1'b1; end
    else if (a[5]) begin pos = 3'd5; valid = 1'b1; end
    else if (a[4]) begin pos = 3'd4; valid = 1'b1; end
    else if (a[3]) begin pos = 3'd3; valid = 1'b1; end
    else if (a[2]) begin pos = 3'd2; valid = 1'b1; end
    else if (a[1]) begin pos = 3'd1; valid = 1'b1; end
    else if (a[0]) begin pos = 3'd0; valid = 1'b1; end
    else           begin pos = 3'd0; valid = 1'b0; end
  end

endmodule`,
      explain: [
        { line: 8, text: 'if-else 链从上到下判断，**先判到的高位优先**，这正是优先级的来源。' },
        { line: 16, text: '全 0 时没有有效输入，valid 拉低。' },
      ],
      truthTable: {
        caption: '只看最高位的 1',
        head: ['a', 'pos', 'valid', '说明'],
        rows: [
          ['`0000_0000`', '—', '0', '全 0：无有效输入'],
          ['`1000_0100`', '7', '1', '最高位优先'],
          ['`0010_0000`', '5', '1', '只有一个 1'],
          ['`0000_0100`', '2', '1', '只有一个 1'],
          ['`0000_0001`', '0', '1', '与全 0 的区别就在 valid'],
          ['`1111_1111`', '7', '1', '全 1 也只看最高位'],
        ],
      },
    },
  ],
  quiz: [
    {
      q: '寄存器堆的读口为什么用组合 always @(*)？',
      options: ['读地址一变就应立即输出，无需等时钟', '因为读口更快', '为了省寄存器'],
      answer: 0,
      explain: '读操作是把选中寄存器组合引出，写操作才需要时钟边沿。',
    },
    {
      q: 'SIPO 串入并出寄存器的移位写法是？',
      options: ['q <= {q[6:0], d}', 'q <= d', 'q <= {d, q}'],
      answer: 0,
      explain: '整体左移一位，新数据 d 补到最低位。',
    },
    {
      q: '优先编码器实现「高位优先」的关键结构是？',
      options: ['按位从高到低的 if-else 链', 'case 语句', 'for 循环'],
      answer: 0,
      explain: 'if-else 先判断的分支优先级高，从 a[7] 往下排即可。',
    },
    {
      q: '优先编码器输入全 0 时 valid 应为？',
      options: ['0（无有效输入）', '1', '与 pos 相同'],
      answer: 0,
      explain: 'valid 用来区分「有一个 0 号输入」和「根本没有输入」两种情况。',
    },
  ],
};
