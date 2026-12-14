import type { Chapter } from '../types';

/** 第 15 章 · 时序进阶 */
export const ch15: Chapter = {
  id: '15',
  title: '时序进阶',
  subtitle: '脉冲发生器、PWM 与呼吸灯',
  blocks: [
    { k: 'p', t: '第 10 章比较 `q == 9` 来决定何时清零。如果把比较结果引出来，就能告诉别的模块“时间到了”。下面用同一个计数器思路控制脉冲间隔和灯亮的时长。' },
    {
      k: 'h2',
      t: '周期脉冲发生器',
    },
    {
      k: 'p',
      t: '慢速外设不需要每个时钟拍都干活——每 N 拍发一个**单拍使能脉冲 tick**，就像给秒表打点。结构 = 模 N 计数器 + 比较归零：数到 N-1 时发脉冲并清零。参数 N 让「每秒一次」还是「每毫秒一次」只改一个数字。',
    },
    { k: 'p', t: '以 `N=4` 为例。复位后 `cnt=0`，随后四个沿的计数是 `1 → 2 → 3 → 0`。第四个沿看见旧值 3，同时写入 `cnt=0` 和 `tick=1`，第五个沿再把 `tick` 清零。' },
    {
      k: 'h2',
      t: 'PWM：用「开关时间」模拟亮度',
    },
    {
      k: 'p',
      t: '**脉宽调制（PWM）**是控制 LED 亮度、电机转速的标准手法：以固定周期开关，**高电平时间占比（占空比 duty）决定输出能量**。相位计数器 `phase` 循环扫一圈，`phase < duty` 时输出 1——duty 越大，亮的时间越长。',
    },
    {
      k: 'code',
      label: 'PWM 核心',
      code: `// phase 循环 0..7；duty=6 → 75% 的时间输出高
assign pwm = (phase < duty);`,
    },
    { k: 'p', t: '3 位 `duty` 的范围是 0 到 7。即使取最大值，`phase=7` 时仍然灭，所以最高占空比为 7/8。如果需要常亮，还要能表示阈值 8，或另设常亮信号。' },
    { k: 'lab', id: '15' },
    {
      k: 'h2',
      t: '呼吸灯：三角波扫占空比',
    },
    { k: 'p', t: '练习 3 只生成亮度值 `level`。用第 10 章的可逆计数器，加一个方向位 `dir`，到顶后往下数，到底后往上数。3 位时依次经过 `0、1、…、6、7、6、…、1、0`。把慢速变化的 `level` 接到练习 2 的 `duty`，就能控制呼吸灯的明暗。' },
    {
      k: 'note',
      tone: 'tip',
      title: '本章练习的测试平台更长',
      t: '时序电路需要拍很多拍才能看出周期行为，测试平台会比前面的长——但检查逻辑完全一样：数拍子、看输出。波形视图在这里特别有用，跑完记得看看 tick 的节拍、pwm 的占空比、level 的三角波。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: '周期脉冲发生器',
      desc: '实现参数化脉冲发生器 `pulsegen #(parameter N = 4)`：每 N 个时钟周期产生一个**单拍宽**的 `tick`（高电平一拍）。`tick` 用寄存器输出。',
      hints: [
        '结构：`cnt` 计数到 N-1 时 `tick <= 1; cnt <= 0;` 否则 `tick <= 0; cnt <= cnt + 1;`',
        '比较用数值等：`cnt == N - 1`。',
      ],
      starter: `module pulsegen #(
  parameter N = 4
) (
  input      clk,
  input      rst,
  output reg tick
);
  reg [7:0] cnt;

  // TODO: 数到 N-1 发一个单拍 tick，同时清零计数

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire tick;
  pulsegen #(.N(3)) dut(.clk(clk), .rst(rst), .tick(tick));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  reg [31:0] hits;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    rst = 0;

    // 前 4 拍逐拍检查：0, 0, 1, 0
    @(posedge clk); #1;
    if (tick === 1'b0) pass = pass + 1; else $display("FAIL: t1 tick=%b", tick);
    @(posedge clk); #1;
    if (tick === 1'b0) pass = pass + 1; else $display("FAIL: t2 tick=%b", tick);
    @(posedge clk); #1;
    if (tick === 1'b1) pass = pass + 1; else $display("FAIL: t3 tick=%b", tick);
    @(posedge clk); #1;
    if (tick === 1'b0) pass = pass + 1; else $display("FAIL: t4 tick=%b", tick);

    // 再数 14 拍（共 18 拍），tick 总数应为 6（第 3,6,9,12,15,18 拍）
    hits = 0;
    for (i = 5; i <= 18; i = i + 1) begin
      @(posedge clk); #1;
      if (tick === 1'b1) hits = hits + 1;
    end
    if (hits == 5) pass = pass + 1;
    else $display("FAIL: hits=%0d in 14 ticks", hits);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module pulsegen #(
  parameter N = 4
) (
  input      clk,
  input      rst,
  output reg tick
);
  reg [7:0] cnt;

  always @(posedge clk) begin
    if (rst) begin
      cnt  <= 8'd0;
      tick <= 1'b0;
    end else if (cnt == N - 1) begin
      cnt  <= 8'd0;
      tick <= 1'b1;
    end else begin
      cnt  <= cnt + 1;
      tick <= 1'b0;
    end
  end

endmodule`,
      explain: [
        { line: 14, text: '计数到 N−1 时，清零计数并把 tick 拉高。' },
        { line: 16, text: 'tick 只高这一拍，下一拍进入 else 被拉低。' },
        { line: 18, text: '其余拍计数加一，于是每 N 拍产生一个单拍脉冲。' },
      ],
    },
    {
      id: '2',
      title: 'PWM 调光器',
      desc: '实现 3 位 PWM：`phase` 计数器循环 0→7；输出 `pwm = (phase < duty)`。测试平台会统计每种 `duty` 下 8 拍里高电平的拍数。',
      hints: [
        'phase 循环：`phase <= (phase == 3\'d7) ? 3\'d0 : phase + 1;`',
        '输出是纯组合：`assign pwm = (phase < duty);`',
      ],
      starter: `module pwm (
  input      clk,
  input      rst,
  input  [2:0] duty,
  output     pwm
);
  reg [2:0] phase;

  // TODO: phase 循环 0..7；组合输出 pwm

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg [2:0] duty;
  wire pwm;
  pwm dut(.clk(clk), .rst(rst), .duty(duty), .pwm(pwm));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  reg [31:0] hits;
  initial begin
    clk = 0; rst = 1; duty = 3'd4;
    @(posedge clk); #1;
    rst = 0;

    // duty=4：8 拍里 4 拍高
    hits = 0;
    for (i = 0; i < 8; i = i + 1) begin
      @(posedge clk); #1;
      if (pwm === 1'b1) hits = hits + 1;
    end
    if (hits == 4) pass = pass + 1;
    else $display("FAIL: duty=4 hits=%0d", hits);

    // duty=0：全灭
    duty = 3'd0;
    hits = 0;
    for (i = 0; i < 8; i = i + 1) begin
      @(posedge clk); #1;
      if (pwm === 1'b1) hits = hits + 1;
    end
    if (hits == 0) pass = pass + 1;
    else $display("FAIL: duty=0 hits=%0d", hits);

    // duty=7：8 拍里 7 拍高
    duty = 3'd7;
    hits = 0;
    for (i = 0; i < 8; i = i + 1) begin
      @(posedge clk); #1;
      if (pwm === 1'b1) hits = hits + 1;
    end
    if (hits == 7) pass = pass + 1;
    else $display("FAIL: duty=7 hits=%0d", hits);

    if (pass == 3) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module pwm (
  input      clk,
  input      rst,
  input  [2:0] duty,
  output     pwm
);
  reg [2:0] phase;

  always @(posedge clk) begin
    if (rst)
      phase <= 3'd0;
    else if (phase == 3'd7)
      phase <= 3'd0;
    else
      phase <= phase + 1;
  end

  assign pwm = (phase < duty);

endmodule`,
      explain: [
        { line: 12, text: 'phase 数到 7 后回 0，循环扫一个周期。' },
        { line: 18, text: '`phase < duty` 时输出高：duty 越大高电平拍数越多，占空比 = duty/8，决定平均能量（亮度/转速）。' },
      ],
    },
    {
      id: '3',
      title: '呼吸灯（三角波亮度）',
      desc: '实现参数化三角波发生器 `breathe #(parameter PHASE_W = 3)`：`level` 从 0 数到最大值 2^PHASE_W−1，再数回 0，循环往复。`dir=1` 表示正在上升。',
      hints: [
        '上升时：到顶（`level == MAX`）则转下降，否则 +1。',
        '下降时：到底（`level == 0`）则转上升，否则 −1。',
        '`localparam MAX = (1 << PHASE_W) - 1;`（数值比较，位宽不同没关系）。',
      ],
      starter: `module breathe #(
  parameter PHASE_W = 3
) (
  input               clk,
  input               rst,
  output reg [PHASE_W-1:0] level
);
  localparam MAX = (1 << PHASE_W) - 1;
  reg dir;   // 1 = 上升, 0 = 下降

  // TODO: 到顶转向、到底转向；否则按 dir 加减

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [2:0] level;
  breathe #(.PHASE_W(3)) dut(.clk(clk), .rst(rst), .level(level));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (level === 3'd0) pass = pass + 1; else $display("FAIL: reset level=%0d", level);
    rst = 0;

    // 上升 1→7
    for (i = 0; i < 7; i = i + 1) begin
      @(posedge clk); #1;
      if (level === 1 + i[2:0]) pass = pass + 1;
      else $display("FAIL: up i=%0d level=%0d", i, level);
    end

    // 下降 6→0
    for (i = 0; i < 7; i = i + 1) begin
      @(posedge clk); #1;
      if (level === 6 - i[2:0]) pass = pass + 1;
      else $display("FAIL: down i=%0d level=%0d", i, level);
    end

    // 再次上升
    @(posedge clk); #1;
    if (level === 3'd1) pass = pass + 1;
    else $display("FAIL: rise again level=%0d", level);

    if (pass == 16) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module breathe #(
  parameter PHASE_W = 3
) (
  input               clk,
  input               rst,
  output reg [PHASE_W-1:0] level
);
  localparam MAX = (1 << PHASE_W) - 1;
  reg dir;   // 1 = 上升, 0 = 下降

  always @(posedge clk) begin
    if (rst) begin
      level <= 0;
      dir   <= 1'b1;
    end else if (dir) begin
      if (level == MAX) begin
        level <= level - 1;
        dir   <= 1'b0;
      end else
        level <= level + 1;
    end else begin
      if (level == 0) begin
        level <= level + 1;
        dir   <= 1'b1;
      end else
        level <= level - 1;
    end
  end

endmodule`,
      explain: [
        { line: 16, text: '上升过程中到顶（MAX）：减一并把 dir 翻为下降。' },
        { line: 20, text: '未到顶则继续加一。' },
        { line: 22, text: '下降过程中到底（0）：加一并翻回上升。' },
        { line: 26, text: '未到底则继续减一；level 形成三角波，驱动 PWM 即得到呼吸效果。' },
      ],
    },
  ],
  quiz: [
    {
      q: '周期脉冲发生器的 tick 高电平持续多久？',
      options: ['一个时钟周期', 'N 个周期', '一直保持'],
      answer: 0,
      explain: '数到 N−1 当拍拉高，下一拍拉低，是单拍使能脉冲。',
    },
    {
      q: 'PWM 中占空比由什么决定？',
      options: ['duty（高电平时间占比）', '时钟频率', 'phase 位宽'],
      answer: 0,
      explain: 'phase < duty 时输出高，duty/周期 即占空比，决定平均输出。',
    },
    {
      q: '呼吸灯的 level 波形是？',
      options: ['先增后减的三角波', '方波', '恒定值'],
      answer: 0,
      explain: '到顶转下降、到底转上升，level 三角波扫过 PWM 占空比。',
    },
    {
      q: '为何常用单拍 tick 脉冲而非每拍都使能慢速外设？',
      options: ['让外设在更低的有效速率工作，且保持与主时钟同步', '省代码', '为了复位'],
      answer: 0,
      explain: 'tick 是时钟的整数分频，外设检测到 tick 才动作，既降速又保持同步设计。',
    },
  ],
};
