import type { Chapter } from '../types';

/** 第 10 章 · 计数器 */
export const ch10: Chapter = {
  id: '10',
  title: '计数器',
  subtitle: '加一、回绕与装载',
  blocks: [
    { k: 'p', t: '第 09 章把寄存器的旧值移一位再存回去。把移位换成加法，就得到了**计数器**。先用 4 位寄存器，观察它能数到哪里。' },
    { k: 'h2', t: '从 15 再加一会怎样' },
    {
      k: 'code',
      label: '4 位自由计数器',
      code: `module counter (
  input        clk,
  input        rst,
  output reg [3:0] q
);
  always @(posedge clk) begin
    if (rst)
      q <= 4'd0;
    else
      q <= q + 4'd1;   // 数到 1111 后回绕到 0000
  end
endmodule`,
    },
    { k: 'p', t: '算到 `1111` 时，数学上再加一得到 `1_0000`。寄存器只能保存低 4 位，下一拍就变成 `0000`。这叫**回绕**。从 0 到 15 共 16 种状态，所以叫模 16 计数器。' },
    {
      k: 'h2',
      t: '三个常用变体',
    },
    {
      k: 'table', head: ['目标', '在上升沿检查什么', '下一次存入 q 的值'],
      rows: [
        ['模 10（BCD）', 'q == 9', '是则清零，否则加 1'],
        ['可装载', 'load == 1', '是则装入 d，否则继续计数'],
        ['可逆', 'up == 1', '是则加 1，否则减 1'],
      ],
    },
    { k: 'p', t: '一位 BCD 用 4 位二进制表示十进制的 0 到 9。`1001` 加一会变成 `1010`，还没溢出，所以必须在 9 时主动清零。试着比较复位后第 10 拍和第 16 拍。' },
    { k: 'lab', id: '10' },
    {
      k: 'note',
      tone: 'info',
      title: '优先级就是 if 的顺序',
      t: '`if (rst) ... else if (load) ... else ...` 中，写在前的条件优先。设计计数器时先想清楚：复位 > 装载 > 计数，这个顺序几乎总是对的。',
    },
    { k: 'p', t: '如果按住按钮时一直允许加一，计数器就会每拍都加。怎样让它只在刚按下时加一次？下一章会把当前电平与上一次采样比较。' },
  ],
  exercises: [
    {
      id: '1',
      title: '模 16 计数器',
      desc: '实现 4 位计数器：同步复位为 0，其余每个上升沿加一；数到 15 后回绕到 0。',
      hints: ['核心就一句 `q <= q + 1;`，回绕由位宽截断自动完成。'],
      starter: `module cnt16 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  // TODO: 同步复位清零；否则加一

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [3:0] q;
  cnt16 dut(.clk(clk), .rst(rst), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: reset q=%0d", q);
    rst = 0;

    @(posedge clk); #1;
    if (q === 4'd1) pass = pass + 1; else $display("FAIL: q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd2) pass = pass + 1; else $display("FAIL: q=%0d", q);

    // 数到 15：再走 13 拍
    for (i = 0; i < 13; i = i + 1) @(posedge clk);
    #1;
    if (q === 4'd15) pass = pass + 1; else $display("FAIL: q=%0d", q);

    // 回绕
    @(posedge clk); #1;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: wrap q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd1) pass = pass + 1; else $display("FAIL: q=%0d", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module cnt16 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 4'd0;
    else
      q <= q + 1;
  end

endmodule`,
      explain: [
        { line: 8, text: '同步复位清零。' },
        { line: 11, text: '`q <= q + 1`：每拍加一；加法是 4 位，15+1=16 被截断为 0，**自动回绕**。' },
      ],
      steps: [
        {
          title: '复位分支',
          text: 'if (rst) 时 q 清 0。',
          code: 'if (rst)\n  q <= 4\'d0;',
        },
        {
          title: '计数分支',
          text: 'else 时 q 加一，靠位宽截断实现 15→0 回绕。',
          code: 'else\n  q <= q + 1;',
        },
      ],
    },
    {
      id: '2',
      title: '0 到 9 十进制计数器',
      desc: '实现一位 BCD 计数器：从 0 数到 9，然后回到 0 重新开始。9 之后**不能**回绕到 10~15。',
      hints: [
        '加一前先判满：`if (q == 9) q <= 4\'d0; else q <= q + 1;`',
        '`==` 是数值比较，位宽不同不影响。',
      ],
      starter: `module cnt10 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  // TODO: 同步复位；数到 9 回 0，否则加一

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [3:0] q;
  cnt10 dut(.clk(clk), .rst(rst), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    rst = 0;

    for (i = 0; i < 9; i = i + 1) @(posedge clk);
    #1;
    if (q === 4'd9) pass = pass + 1; else $display("FAIL: q=%0d", q);

    @(posedge clk); #1;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: wrap q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd1) pass = pass + 1; else $display("FAIL: q=%0d", q);

    // 第二轮数到 9 再回 0
    for (i = 0; i < 8; i = i + 1) @(posedge clk);
    #1;
    if (q === 4'd9) pass = pass + 1; else $display("FAIL: q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: wrap q=%0d", q);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module cnt10 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 4'd0;
    else if (q == 9)
      q <= 4'd0;
    else
      q <= q + 1;
  end

endmodule`,
      explain: [
        { line: 10, text: '**数到 9 显式回 0**，下一拍直接归零，避免出现 10–15 的非法 BCD 码。' },
        { line: 13, text: '其余情况正常加一。' },
      ],
    },
    {
      id: '3',
      title: '可装载、可逆计数器',
      desc: '实现 4 位多功能计数器：优先级从高到低——同步复位清零；`load=1` 时装载 `d`；否则 `up=1` 加一、`up=0` 减一。',
      hints: [
        '三个 else-if 分支按优先级排：rst → load → 加减。',
        '减一是 `q <= q - 1;`，减到 0 再减自然回绕到 15。',
      ],
      starter: `module cnt_ud (
  input        clk,
  input        rst,
  input        load,
  input        up,
  input  [3:0] d,
  output reg [3:0] q
);

  // TODO: rst > load > up/down，三级优先

endmodule`,
      testbench: `module tb;
  reg clk, rst, load, up;
  reg [3:0] d;
  wire [3:0] q;
  cnt_ud dut(.clk(clk), .rst(rst), .load(load), .up(up), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; load = 0; up = 1; d = 4'd5;
    @(posedge clk); #1;
    rst = 0;

    load = 1;
    @(posedge clk); #1;
    if (q === 4'd5) pass = pass + 1; else $display("FAIL: load q=%0d", q);
    load = 0; up = 1;

    @(posedge clk); #1;
    if (q === 4'd6) pass = pass + 1; else $display("FAIL: up q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd7) pass = pass + 1; else $display("FAIL: up q=%0d", q);

    up = 0;
    @(posedge clk); #1;
    if (q === 4'd6) pass = pass + 1; else $display("FAIL: down q=%0d", q);
    @(posedge clk); #1;
    if (q === 4'd5) pass = pass + 1; else $display("FAIL: down q=%0d", q);

    // 减到 0 以下回绕
    load = 1; d = 4'd0;
    @(posedge clk); #1;
    load = 0;
    @(posedge clk); #1;
    if (q === 4'd15) pass = pass + 1; else $display("FAIL: wrap q=%0d", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module cnt_ud (
  input        clk,
  input        rst,
  input        load,
  input        up,
  input  [3:0] d,
  output reg [3:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 4'd0;
    else if (load)
      q <= d;
    else if (up)
      q <= q + 1;
    else
      q <= q - 1;
  end

endmodule`,
      explain: [
        { line: 11, text: '复位优先级最高。' },
        { line: 13, text: 'load 次之，装载 d。' },
        { line: 15, text: 'up=1 加一。' },
        { line: 18, text: 'up=0 减一；减到 0 再减自然回绕到 15。三个 else-if 按优先级排列。' },
      ],
    },
  ],
  quiz: [
    {
      q: '4 位计数器 15 之后为什么能自动回 0？',
      options: ['4 位加法 15+1=16 被截断为 0', '需要显式判断', '编译器特殊处理'],
      answer: 0,
      explain: '加法按位宽截断，16=10000 只保留低 4 位即 0000。',
    },
    {
      q: 'BCD 计数器为何要在 q==9 时显式回 0？',
      options: ['否则会出现 10–15 非法码', '否则无法计数', '为了复位'],
      answer: 0,
      explain: 'BCD 只允许 0–9，9 之后必须回 0，不能让 4 位自然走到 1010–1111。',
    },
    {
      q: '多功能计数器中复位、装载、加减的优先级正确顺序是？',
      options: ['复位 > 装载 > 加减', '加减 > 装载 > 复位', '装载 > 复位 > 加减'],
      answer: 0,
      explain: '用 if / else if / else 串成优先级链，复位最高。',
    },
    {
      q: '4 位减计数器 0 再减 1 的结果是？',
      options: ['15', '0', '−1'],
      answer: 0,
      explain: '硬件无符号减法 0-1 回绕到 15（1111）。',
    },
  ],
};
