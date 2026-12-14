import type { Chapter } from '../types';

/** 第 12 章 · 状态机 */
export const ch12: Chapter = {
  id: '12',
  title: '状态机',
  subtitle: '用状态 + 转移描述有记忆的行为',
  blocks: [
    { k: 'p', t: '第 11 章的二分频器只有两个状态，0 和 1。在翻转前加一个条件 `t`，就得到练习 1 的 T 触发器。要记住一串输入已经匹配到哪里，可以给每种进度起一个名字，这就是**有限状态机（FSM）**。' },
    { k: 'h2', t: '从空闲到忙碌，再回到空闲' },
    { k: 'p', t: '读状态机要回答三个问题。现在在哪个状态？看到输入后，下一拍去哪里？什么时候输出 1？下面用 `localparam` 给两个状态取名，`IDLE` 表示空闲，`BUSY` 表示忙碌。时钟块存储并更新状态，`assign` 单独算输出。' },
    {
      k: 'code',
      label: '两状态 FSM 骨架',
      code: `module fsm (
  input      clk, rst, go,
  output reg [1:0] state,
  output     done
);
  localparam IDLE = 2'd0, BUSY = 2'd1;

  always @(posedge clk) begin
    if (rst)                       // 1) 复位回初始状态
      state <= IDLE;
    else case (state)              // 2) 次态逻辑
      IDLE: state <= go ? BUSY : IDLE;
      BUSY: state <= IDLE;
      default: state <= IDLE;
    endcase
  end

  assign done = (state == BUSY);   // 3) 输出逻辑
endmodule`,
    },
    { k: 'p', t: '运行时 `t=12` 的 `go=1` 不会立刻改变状态。`t=15` 进入 `BUSY`，`done` 变成 1。`t=25` 无条件回到 `IDLE`。如果 `go` 一直为 1，回到空闲后还会再次启动。' },
    { k: 'h2', t: '把匹配进度写成状态' },
    { k: 'p', t: '练习 2 要检测 `101`。从 `S0` 开始，每读入一位，保留末尾还能用作 `101` 开头的最长一段。' },
    {
      k: 'table', head: ['当前状态', '已匹配', '读到 0', '读到 1', '当前 z'],
      rows: [
        ['S0', '无', 'S0', 'S1', '0'],
        ['S1', '1', 'S2', 'S1', '0'],
        ['S2', '10', 'S0', 'S3', '0'],
        ['S3', '101', 'S2', 'S1', '1'],
      ],
    },
    { k: 'p', t: '输入 `10101`，沿后的状态依次是 `S1 → S2 → S3 → S2 → S3`。第四位到来时，`1010` 末尾的 `10` 可以继续用，所以回到 `S2`。试着在下面逐位输入。' },
    { k: 'lab', id: '12' },
    {
      k: 'h2',
      t: 'Moore 与 Mealy：输出看哪里',
    },
    { k: 'p', t: '练习 2 的 **Moore** 输出只看状态，`z = (state == S3)`，在采到第三位之后变高。练习 3 改为检测 `1011`，沿用同一张转移表，把输出改成 **Mealy** 形式 `z = (state == S3) & x`。已经记住 `101` 时，第四位 `x=1` 一到就能判断，所以测试台在下一个采样沿之前检查。' },
    { k: 'p', t: '再看第 11 章的按钮。要让脉冲保持完整一拍，按下时从 `IDLE` 进 `FIRE`，只在 `FIRE` 输出 1。下一个沿无条件转到 `WAIT`，等松手再回 `IDLE`。这样按住也不会反复启动。' },
  ],
  exercises: [
    {
      id: '1',
      title: 'T 触发器',
      desc: '实现 T 触发器（Toggle Flip-Flop）：`t=1` 时每个时钟沿翻转 `q`；`t=0` 时保持。复位清零。这是最小的状态机——状态只有 0 和 1。',
      hints: ['翻转：`q <= ~q;`，外面套一层 `if (t)`。'],
      starter: `module tff (
  input      clk,
  input      rst,
  input      t,
  output reg q
);

  // TODO: 复位清零；t=1 时每拍翻转，t=0 时保持

endmodule`,
      testbench: `module tb;
  reg clk, rst, t;
  wire q;
  tff dut(.clk(clk), .rst(rst), .t(t), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; t = 0;
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: reset q=%b", q);
    rst = 0;

    t = 0;
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: hold q=%b", q);

    t = 1;
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: toggle q=%b", q);
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: toggle q=%b", q);
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: toggle q=%b", q);

    t = 0;
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: hold q=%b", q);
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: hold q=%b", q);

    if (pass == 7) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module tff (
  input      clk,
  input      rst,
  input      t,
  output reg q
);

  always @(posedge clk) begin
    if (rst)
      q <= 1'b0;
    else if (t)
      q <= ~q;
  end

endmodule`,
      explain: [
        { line: 9, text: '复位清零。' },
        { line: 11, text: 't=1 时翻转 q；t=0 时块内不赋值、自动保持。' },
        { line: 12, text: '这是只有 0/1 两个状态的最小状态机。' },
      ],
    },
    {
      id: '2',
      title: 'Moore 型 101 序列检测器',
      desc: '实现**重叠检测**的 Moore 序列检测器。采到 `101` 最后一位的上升沿后，`z` 立即变成 1 并持续一拍。输入 `10101` 应在第 3、5 个采样沿后各命中一次。',
      hints: [
        '四个状态：S0（空）、S1（见到 1）、S2（见到 10）、S3（见到 101）。',
        '转移：S0: x?S1:S0；S1: x?S1:S2；S2: x?S3:S0；S3: x?S1:S2（重叠！）。',
        'Moore 输出：`assign z = (state == S3);`',
      ],
      starter: `module detect101 (
  input        clk,
  input        rst,
  input        x,
  output reg [1:0] state,
  output       z
);
  localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3;

  // TODO: 状态转移（注意 S3 的重叠处理）
  always @(posedge clk) begin
    if (rst)
      state <= S0;
    else case (state)

    endcase
  end

  // TODO: Moore 输出
  // assign z = ...;
endmodule`,
      testbench: `module tb;
  reg clk, rst, x;
  wire [1:0] state;
  wire z;
  detect101 dut(.clk(clk), .rst(rst), .x(x), .state(state), .z(z));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; x = 0;
    @(posedge clk); #1;
    rst = 0;

    // 输入序列 1 0 1 0 1 0 0
    x = 1; @(posedge clk); #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t1 z=%b", z);

    x = 0; @(posedge clk); #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t2 z=%b", z);

    x = 1; @(posedge clk); #1;
    if (z === 1'b1) pass = pass + 1; else $display("FAIL: t3 z=%b (101 detected)");

    x = 0; @(posedge clk); #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t4 z=%b", z);

    x = 1; @(posedge clk); #1;
    if (z === 1'b1) pass = pass + 1; else $display("FAIL: t5 z=%b (overlap detected)");

    x = 0; @(posedge clk); #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t6 z=%b", z);

    x = 0; @(posedge clk); #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t7 z=%b", z);

    if (pass == 7) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module detect101 (
  input        clk,
  input        rst,
  input        x,
  output reg [1:0] state,
  output       z
);
  localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3;

  always @(posedge clk) begin
    if (rst)
      state <= S0;
    else case (state)
      S0: state <= x ? S1 : S0;
      S1: state <= x ? S1 : S2;
      S2: state <= x ? S3 : S0;
      S3: state <= x ? S1 : S2;
      default: state <= S0;
    endcase
  end

  assign z = (state == S3);
endmodule`,
      explain: [
        { line: 14, text: 'S0：见到 1 进 S1，否则留 S0。' },
        { line: 15, text: 'S1：再见到 1 留在 S1，见到 0 进 S2。' },
        { line: 16, text: 'S2：见到 1 进 S3（凑齐 101），否则回 S0。' },
        { line: 17, text: 'S3：**重叠关键**——见到 0 进 S2（已含「10」），使 10101 能命中两次。' },
        { line: 22, text: '**Moore 输出** z 只取决于状态，进入 S3 的上升沿后 z 就变成 1。' },
      ],
      steps: [
        {
          title: '定义状态',
          text: '用 localparam 定义 S0–S3，分别表示已匹配 空、1、10、101。',
          code: 'localparam S0=2\'d0, S1=2\'d1, S2=2\'d2, S3=2\'d3;',
        },
        {
          title: '写状态转移',
          text: '在 case 中按当前状态和输入 x 决定下一状态；注意 S3 回 S2 以支持重叠。',
        },
        {
          title: '写 Moore 输出',
          text: 'Moore 输出只由状态决定：z = (state == S3)。',
          code: 'assign z = (state == S3);',
        },
      ],
    },
    {
      id: '3',
      title: 'Mealy 型 1011 序列检测器',
      desc: '实现**重叠检测**的 Mealy 检测器：检测 `1011` 时 `z` **当拍**输出 1（状态到 S3 且当前输入 x=1），测试台在下一个采样沿前检查 z。',
      hints: [
        '转移与 101 检测器类似：S0: x?S1:S0；S1: x?S1:S2；S2: x?S3:S0；S3: x?S1:S2。',
        'Mealy 输出：`assign z = (state == S3) & x;`',
      ],
      starter: `module detect1011 (
  input        clk,
  input        rst,
  input        x,
  output reg [1:0] state,
  output       z
);
  localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3;

  // TODO: 状态转移 + Mealy 输出

endmodule`,
      testbench: `module tb;
  reg clk, rst, x;
  wire [1:0] state;
  wire z;
  detect1011 dut(.clk(clk), .rst(rst), .x(x), .state(state), .z(z));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; x = 0;
    @(posedge clk); #1;
    rst = 0;

    // 输入序列 1 0 1 1 0 1 1 0（含重叠的两次 1011）
    x = 1; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t1 z=%b", z);
    @(posedge clk); #1;

    x = 0; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t2 z=%b", z);
    @(posedge clk); #1;

    x = 1; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t3 z=%b", z);
    @(posedge clk); #1;

    x = 1; #1;
    if (z === 1'b1) pass = pass + 1; else $display("FAIL: t4 z=%b (1011 detected)");
    @(posedge clk); #1;

    x = 0; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t5 z=%b", z);
    @(posedge clk); #1;

    x = 1; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t6 z=%b", z);
    @(posedge clk); #1;

    x = 1; #1;
    if (z === 1'b1) pass = pass + 1; else $display("FAIL: t7 z=%b (overlap detected)");
    @(posedge clk); #1;

    x = 0; #1;
    if (z === 1'b0) pass = pass + 1; else $display("FAIL: t8 z=%b", z);
    @(posedge clk); #1;

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module detect1011 (
  input        clk,
  input        rst,
  input        x,
  output reg [1:0] state,
  output       z
);
  localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3;

  always @(posedge clk) begin
    if (rst)
      state <= S0;
    else case (state)
      S0: state <= x ? S1 : S0;
      S1: state <= x ? S1 : S2;
      S2: state <= x ? S3 : S0;
      S3: state <= x ? S1 : S2;
      default: state <= S0;
    endcase
  end

  assign z = (state == S3) & x;
endmodule`,
      explain: [
        { line: 17, text: 'S3 见到 0 回 S2，支持重叠。' },
        { line: 22, text: '**Mealy 输出** z = (state==S3) & x，同时取决于状态和当前输入；检测到 1011 当拍即输出，测试台在下一个采样沿前检查 z。' },
      ],
    },
    {
      id: '4',
      title: '按钮单脉冲发生器',
      desc: '实现防重触发的单脉冲状态机：无论按钮按住多久，`pulse` 只输出**一个时钟宽**的脉冲；松开后再次按下才会输出下一个。状态：IDLE → FIRE（输出脉冲）→ WAIT（等松开）→ IDLE。',
      hints: [
        '三个状态的转移：IDLE 按 btn 进 FIRE；FIRE 无条件进 WAIT；WAIT 里 btn=1 留守、btn=0 回 IDLE。',
        '输出：`assign pulse = (state == FIRE);`',
      ],
      starter: `module oneshot (
  input        clk,
  input        rst,
  input        btn,
  output       pulse
);
  localparam IDLE = 2'd0, FIRE = 2'd1, WAIT = 2'd2;
  reg [1:0] state;

  // TODO: IDLE -> FIRE -> WAIT -> IDLE 状态机

  // TODO: assign pulse = ...

endmodule`,
      testbench: `module tb;
  reg clk, rst, btn;
  wire pulse;
  oneshot dut(.clk(clk), .rst(rst), .btn(btn), .pulse(pulse));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; btn = 0;
    @(posedge clk); #1;
    rst = 0;

    // 按住不放
    btn = 1;
    @(posedge clk); #1;
    if (pulse === 1'b1) pass = pass + 1; else $display("FAIL: t1 pulse=%b", pulse);
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t2 pulse=%b (should be single)", pulse);
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t3 pulse=%b", pulse);
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t4 pulse=%b", pulse);

    // 松开
    btn = 0;
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t5 pulse=%b", pulse);

    // 再按一次，又有且只有一个脉冲
    btn = 1;
    @(posedge clk); #1;
    if (pulse === 1'b1) pass = pass + 1; else $display("FAIL: t6 pulse=%b", pulse);
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t7 pulse=%b", pulse);
    @(posedge clk); #1;
    if (pulse === 1'b0) pass = pass + 1; else $display("FAIL: t8 pulse=%b", pulse);

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module oneshot (
  input        clk,
  input        rst,
  input        btn,
  output       pulse
);
  localparam IDLE = 2'd0, FIRE = 2'd1, WAIT = 2'd2;
  reg [1:0] state;

  always @(posedge clk) begin
    if (rst)
      state <= IDLE;
    else case (state)
      IDLE: state <= btn ? FIRE : IDLE;
      FIRE: state <= WAIT;
      WAIT: state <= btn ? WAIT : IDLE;
      default: state <= IDLE;
    endcase
  end

  assign pulse = (state == FIRE);
endmodule`,
      explain: [
        { line: 14, text: 'IDLE 中按下 btn，进 FIRE。' },
        { line: 15, text: 'FIRE 只停留一拍、无条件进 WAIT，保证脉冲只有一个周期。' },
        { line: 16, text: 'WAIT 中按住不放就留守，松开才回 IDLE，实现防重触发。' },
        { line: 21, text: 'pulse 只在 FIRE 状态输出一个时钟宽。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'Moore 输出和 Mealy 输出的区别是？',
      options: ['Moore 只取决于状态，Mealy 还取决于当前输入', 'Moore 更快', '两者相同'],
      answer: 0,
      explain: 'Moore 输出在进入 S3 的时钟沿后变高。Mealy 的 (state==S3)&x 还会随当前输入改变。',
    },
    {
      q: '101 重叠检测中，S3 见到 0 应转到哪个状态？',
      options: ['S2（已含「10」）', 'S0', 'S1'],
      answer: 0,
      explain: 'S3 后输入 0，新序列已匹配「10」，直接回 S2 才能让 10101 命中两次。',
    },
    {
      q: '为什么 FSM 推荐用 localparam 命名状态？',
      options: ['可读性好、避免裸数字、便于综合枚举', '能省寄存器', '语法要求'],
      answer: 0,
      explain: 'localparam 给状态编码起有意义的名字，是 FSM 的标准写法。',
    },
    {
      q: '单脉冲发生器用 WAIT 状态的目的是？',
      options: ['等待按钮松开，防止按住期间重复触发', '延长脉冲', '等待时钟'],
      answer: 0,
      explain: 'FIRE 后进入 WAIT，只有松开才回 IDLE，保证一次按下只输出一个脉冲。',
    },
  ],
};
