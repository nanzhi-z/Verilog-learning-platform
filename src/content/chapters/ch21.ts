import type { Chapter } from '../types';

/** 第 21 章 · 综合项目：状态机实战 */
export const ch21: Chapter = {
  id: '21',
  title: '综合项目：状态机实战',
  subtitle: '交通灯、密码锁、秒表——把零件装配成整机',
  blocks: [
    { k: 'p', t: '把第 12 章的状态机和第 15 章的定时方法合起来。每个项目先问一句，改变状态的条件是时间到、按下一个键，还是低位计满？' },
    { k: 'h2', t: '交通灯：状态机的名片' },
    { k: 'p', t: '主路绿灯 MG → 主路黄灯 MY → 支路绿灯 SG → 支路黄灯 SY。绿灯保持 3 拍时，定时器依次显示 `2、1、0`。看到旧值为 0 的下一个上升沿才换灯。' },
    {
      k: 'code',
      label: '状态 + 递减定时器',
      code: `module traffic #(
  parameter T_GREEN = 3,
  parameter T_YELLOW = 2
)(
  input      clk, rst,
  output reg mg, my, mr,   // 主路 绿/黄/红
  output reg sg, sy, sr    // 支路 绿/黄/红
);
  reg [1:0] state;   // 0=MG 1=MY 2=SG 3=SY
  reg [5:0] timer;

  always @(posedge clk) begin
    if (rst) begin
      state <= 2'd0;
      timer <= T_GREEN - 1;
    end else if (timer != 6'd0)
      timer <= timer - 1;
    else begin
      state <= state + 2'd1;   // 2 位自然回绕
      // 这里读到的仍是旧 state，旧绿灯之后是黄灯
      if (state == 2'd0 || state == 2'd2)
        timer <= T_YELLOW - 1;
      else
        timer <= T_GREEN - 1;
    end
  end

  always @(*) begin
    // 默认两路都是红灯，再切换当前通行的一路
    mg = 0; my = 0; mr = 1;
    sg = 0; sy = 0; sr = 1;
    case (state)
      2'd0:    begin mr = 0; mg = 1; end  // 主绿，支红
      2'd1:    begin mr = 0; my = 1; end  // 主黄，支红
      2'd2:    begin sr = 0; sg = 1; end  // 主红，支绿
      default: begin sr = 0; sy = 1; end  // 主红，支黄
    endcase
  end
endmodule`,
    },
    { k: 'p', t: '运行上例，`t=5、15、25` 的 `timer` 依次为 `2、1、0`，到 `t=35` 主路才转黄，装入 `2 − 1 = 1`。练习 1 的默认时长更长，测试台用第 13 章的参数覆盖改成上面的 3 拍和 2 拍。' },
    { k: 'h2', t: '密码锁：状态即进度' },
    { k: 'p', t: '第 12 章检测 `101` 时失配后还会保留能重用的末尾。这次按密码锁的规则，按错就把进度清零，并把 `fail_cnt` 加一。只有 `key_valid=1` 才检查输入，匹配 `5 → 3 → 9 → 7` 后 `unlock` 保持为 1，直到复位。' },
    { k: 'lab', id: '21' },
    { k: 'h2', t: '秒表：BCD 也能级联' },
    { k: 'p', t: '把第 15 章的 `tick` 设成每百分之一秒来一次。显示顺序是 `s_lo.cs_hi cs_lo`，每一位按第 10 章的一位 BCD 规则计数。只有低位从 9 回到 0，才向高一位进位。' },
    {
      k: 'table', head: ['当前秒数', '一个 tick 后', '发生的进位'],
      rows: [
        ['0.09', '0.10', '百分位进到十分位'],
        ['0.99', '1.00', '连续两次进位'],
        ['9.99', '0.00', '三位一起回绕'],
      ],
    },
  ],
  exercises: [
    {
      id: '1',
      title: '十字路口交通灯',
      desc: '实现 `traffic`：主路 `mg/my/mr`、支路 `sg/sy/sr`（绿/黄/红），灯 1=亮。四态循环 MG→MY→SG→SY：绿灯亮 `T_GREEN` 拍、黄灯亮 `T_YELLOW` 拍，参数例化时可覆盖。',
      hints: [
        '换态时用 `case (state + 2\'d1)` 看新态装时长：新态 0 或 2 装 `T_GREEN-1`，其余装 `T_YELLOW-1`。',
        '灯是纯组合：`case (state)` 给六灯赋值，MG 态是 mg=1 且 sr=1，SG 态是 mr=1 且 sg=1。',
        '灯较多时可以用拼接左侧值：`{mg, my, mr, sg, sy, sr} = 6\'b100001;`。',
      ],
      starter: `module traffic #(
  parameter T_GREEN = 60,
  parameter T_YELLOW = 5
)(
  input      clk, rst,
  output reg mg, my, mr,   // 主路 绿/黄/红
  output reg sg, sy, sr    // 支路 绿/黄/红
);
  reg [1:0] state;   // 0=MG 1=MY 2=SG 3=SY
  reg [5:0] timer;

  // TODO: 时序块——rst 复位；timer 减到 0 换态（state + 1 回绕）并重装

  // TODO: 组合块——case (state) 装六个灯

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire mg, my, mr, sg, sy, sr;
  traffic #(.T_GREEN(3), .T_YELLOW(2)) dut(
    .clk(clk), .rst(rst),
    .mg(mg), .my(my), .mr(mr), .sg(sg), .sy(sy), .sr(sr)
  );

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    rst = 0;
    if (mg == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: reset mg=%b sr=%b", mg, sr);

    @(posedge clk); #1;
    if (mg == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: p1 mg=%b sr=%b", mg, sr);

    @(posedge clk); #1;
    if (mg == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: p2 mg=%b sr=%b", mg, sr);

    @(posedge clk); #1;
    if (my == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: my1 my=%b sr=%b", my, sr);

    @(posedge clk); #1;
    if (my == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: my2 my=%b", my);

    @(posedge clk); #1;
    if (sg == 1'b1 && mr == 1'b1) pass = pass + 1;
    else $display("FAIL: sg1 sg=%b mr=%b", sg, mr);

    @(posedge clk); #1;
    if (sg == 1'b1 && mr == 1'b1) pass = pass + 1;
    else $display("FAIL: sg2 sg=%b", sg);

    @(posedge clk); #1;
    if (sg == 1'b1 && mr == 1'b1) pass = pass + 1;
    else $display("FAIL: sg3 sg=%b", sg);

    @(posedge clk); #1;
    if (sy == 1'b1 && mr == 1'b1) pass = pass + 1;
    else $display("FAIL: sy1 sy=%b mr=%b", sy, mr);

    @(posedge clk); #1;
    if (sy == 1'b1 && mr == 1'b1) pass = pass + 1;
    else $display("FAIL: sy2 sy=%b", sy);

    @(posedge clk); #1;
    if (mg == 1'b1 && sr == 1'b1) pass = pass + 1;
    else $display("FAIL: wrap mg=%b sr=%b", mg, sr);

    if (pass == 11) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module traffic #(
  parameter T_GREEN = 60,
  parameter T_YELLOW = 5
)(
  input      clk, rst,
  output reg mg, my, mr,   // 主路 绿/黄/红
  output reg sg, sy, sr    // 支路 绿/黄/红
);
  reg [1:0] state;   // 0=MG 1=MY 2=SG 3=SY
  reg [5:0] timer;

  always @(posedge clk) begin
    if (rst) begin
      state <= 2'd0;
      timer <= T_GREEN - 1;
    end else if (timer != 6'd0) begin
      timer <= timer - 1;
    end else begin
      state <= state + 2'd1;
      case (state + 2'd1)
        2'd0:    timer <= T_GREEN - 1;
        2'd2:    timer <= T_GREEN - 1;
        default: timer <= T_YELLOW - 1;
      endcase
    end
  end

  always @(*) begin
    case (state)
      2'd0:    {mg, my, mr, sg, sy, sr} = 6'b100001;
      2'd1:    {mg, my, mr, sg, sy, sr} = 6'b010001;
      2'd2:    {mg, my, mr, sg, sy, sr} = 6'b001100;
      default: {mg, my, mr, sg, sy, sr} = 6'b001010;
    endcase
  end
endmodule`,
      explain: [
        { line: 15, text: '复位进 MG 态，装载绿灯时长。' },
        { line: 16, text: 'timer 非 0 就每拍递减。' },
        { line: 19, text: '减到 0 换态，2 位宽度下 state+1 自然回绕。' },
        { line: 20, text: '按新状态重装时长：绿态装 T_GREEN−1，黄态装 T_YELLOW−1。' },
        { line: 30, text: 'MG 态：主路绿、支路红（100001）。' },
        { line: 32, text: 'SG 态：主路红、支路绿（001100）。' },
      ],
      steps: [
        {
          title: '画状态图',
          text: 'MG→MY→SG→SY 四态，标出每态时长。',
        },
        {
          title: '写时序定时块',
          text: '复位、timer 递减、减到 0 换态并按新态重装。',
        },
        {
          title: '写组合灯输出',
          text: 'case(state) 给六灯赋值，用拼接左值更紧凑。',
        },
      ],
    },
    {
      id: '2',
      title: '序列密码锁',
      desc: '实现 `lock`：密码是 5→3→9→7。每个 `key_valid=1` 的拍检查 `key`：匹配则推进进度（`state`），失配则进度清零、`fail_cnt` 加一。第 4 位匹配后 `unlock` 置 1 并**保持**——之后无论再按什么都解锁着（直到复位）。',
      hints: [
        'state 是"已匹配位数"0..3，`case (state)` 每支比较 `key` 与密码对应位。',
        '失配统一写法：`state <= 2\'d0; fail_cnt <= fail_cnt + 2\'d1;`。',
        'state 3 匹配 7 时只做 `unlock <= 1\'b1;`（停在 3，可反复匹配）。`key_valid=0` 的拍什么都不做。',
      ],
      starter: `module lock (
  input        clk, rst,
  input        key_valid,
  input  [3:0] key,
  output reg       unlock,
  output reg [1:0] fail_cnt
);
  reg [1:0] state;   // 已匹配的位数：0..3

  // TODO: key_valid 拍 case (state) 匹配推进 / 失配清零计数

endmodule`,
      testbench: `module tb;
  reg clk, rst, key_valid;
  reg [3:0] key;
  wire unlock;
  wire [1:0] fail_cnt;

  lock dut(.clk(clk), .rst(rst), .key_valid(key_valid), .key(key),
           .unlock(unlock), .fail_cnt(fail_cnt));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; key_valid = 0; key = 4'd0;
    @(posedge clk); #1;
    rst = 0;
    if (unlock == 1'b0 && fail_cnt == 2'd0) pass = pass + 1;
    else $display("FAIL: reset u=%b fc=%0d", unlock, fail_cnt);

    // 5 对、9 错（此时期望 3）
    @(negedge clk); key_valid = 1; key = 4'd5;
    @(negedge clk); key = 4'd9;
    @(negedge clk); key_valid = 0;
    @(posedge clk); #1;
    if (fail_cnt == 2'd1 && unlock == 1'b0) pass = pass + 1;
    else $display("FAIL: fc1 fc=%0d", fail_cnt);

    // 3 错（进度已清零，期望 5）
    @(negedge clk); key_valid = 1; key = 4'd3;
    @(negedge clk); key_valid = 0;
    @(posedge clk); #1;
    if (fail_cnt == 2'd2) pass = pass + 1;
    else $display("FAIL: fc2 fc=%0d", fail_cnt);

    // 正确序列 5 3 9 7
    @(negedge clk); key_valid = 1; key = 4'd5;
    @(negedge clk); key = 4'd3;
    @(negedge clk); key = 4'd9;
    @(negedge clk); key = 4'd7;
    @(negedge clk); key_valid = 0;
    @(posedge clk); #1;
    if (unlock == 1'b1) pass = pass + 1;
    else $display("FAIL: unlock u=%b", unlock);

    // 解锁后乱按，unlock 保持
    @(negedge clk); key_valid = 1; key = 4'd5;
    @(negedge clk); key_valid = 0;
    @(posedge clk); #1;
    if (unlock == 1'b1) pass = pass + 1;
    else $display("FAIL: hold u=%b", unlock);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module lock (
  input        clk, rst,
  input        key_valid,
  input  [3:0] key,
  output reg       unlock,
  output reg [1:0] fail_cnt
);
  reg [1:0] state;   // 已匹配的位数：0..3

  always @(posedge clk) begin
    if (rst) begin
      state    <= 2'd0;
      unlock   <= 1'b0;
      fail_cnt <= 2'd0;
    end else if (key_valid) begin
      case (state)
        2'd0: begin
          if (key == 4'd5) state <= 2'd1;
          else begin state <= 2'd0; fail_cnt <= fail_cnt + 2'd1; end
        end
        2'd1: begin
          if (key == 4'd3) state <= 2'd2;
          else begin state <= 2'd0; fail_cnt <= fail_cnt + 2'd1; end
        end
        2'd2: begin
          if (key == 4'd9) state <= 2'd3;
          else begin state <= 2'd0; fail_cnt <= fail_cnt + 2'd1; end
        end
        default: begin
          if (key == 4'd7) unlock <= 1'b1;
          else begin state <= 2'd0; fail_cnt <= fail_cnt + 2'd1; end
        end
      endcase
    end
  end
endmodule`,
      explain: [
        { line: 8, text: '`state` 就是"已匹配几位"——序列检测器最常用的状态编码。' },
        { line: 15, text: '只有 `key_valid=1` 的拍才检查按键；其余拍什么都不做（没有 `else`）。' },
        { line: 16, text: '按当前进度分支：每支只关心"下一位该是什么"。' },
        { line: 18, text: '进度 0：期待 5。' },
        { line: 19, text: '失配：进度清零 + 失败计数加一（三个分支写法完全一样）。' },
        { line: 22, text: '进度 1：期待 3。' },
        { line: 26, text: '进度 2：期待 9。' },
        { line: 30, text: '进度 3：期待 7，匹配就置 `unlock`；这里**没有**把 `state` 归零，停在 3 可以反复匹配。' },
      ],
      expectedWave: '按 `5 → 9`：`state` 先到 1，失配后回 0、`fail_cnt=1`；再按 `3`（此时期待 5）失配，`fail_cnt=2`；按 `5,3,9,7` 后 `unlock=1`；解锁后再按任意键 `unlock` 保持为 1（直到复位）。',
    },
    {
      id: '3',
      title: '百分秒秒表',
      desc: '实现 `stopwatch`：`tick=1` 的每拍百分秒加 1。三级 BCD 级联：`cs_lo`（0.01 秒位）逢 9 进到 `cs_hi`（0.1 秒位），`cs_hi` 逢 9 进到 `s_lo`（个位秒），`s_lo` 到 9 回 0。`tick=0` 时全部保持。',
      hints: [
        '嵌套 if：`cs_lo == 4\'d9` 时本位清零、看 `cs_hi`；否则本位加一。',
        '每级结构相同："逢 9 清零并进位，否则加一"，最内层处理 `s_lo`。',
        '复位清三组；`tick=0` 拍什么都不做。',
      ],
      starter: `module stopwatch (
  input      clk, rst, tick,
  output reg [3:0] cs_lo, cs_hi, s_lo
);
  // TODO: tick=1 拍百分秒 +1，三级 BCD 级联进位

endmodule`,
      testbench: `module tb;
  reg clk, rst, tick;
  wire [3:0] cs_lo, cs_hi, s_lo;
  stopwatch dut(.clk(clk), .rst(rst), .tick(tick),
                .cs_lo(cs_lo), .cs_hi(cs_hi), .s_lo(s_lo));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; tick = 0;
    @(posedge clk); #1;
    rst = 0;
    if (cs_lo == 4'd0 && cs_hi == 4'd0 && s_lo == 4'd0) pass = pass + 1;
    else $display("FAIL: reset cs=%0d%0d s=%0d", cs_hi, cs_lo, s_lo);

    tick = 1;
    repeat (9) @(posedge clk); #1;
    if (cs_lo == 4'd9 && cs_hi == 4'd0 && s_lo == 4'd0) pass = pass + 1;
    else $display("FAIL: 9 cs=%0d%0d", cs_hi, cs_lo);

    @(posedge clk); #1;
    if (cs_lo == 4'd0 && cs_hi == 4'd1) pass = pass + 1;
    else $display("FAIL: 10 cs=%0d%0d", cs_hi, cs_lo);

    repeat (89) @(posedge clk); #1;
    if (cs_lo == 4'd9 && cs_hi == 4'd9 && s_lo == 4'd0) pass = pass + 1;
    else $display("FAIL: 99 cs=%0d%0d", cs_hi, cs_lo);

    @(posedge clk); #1;
    if (cs_lo == 4'd0 && cs_hi == 4'd0 && s_lo == 4'd1) pass = pass + 1;
    else $display("FAIL: 100 s=%0d cs=%0d%0d", s_lo, cs_hi, cs_lo);

    repeat (9) @(posedge clk); #1;
    if (cs_lo == 4'd9 && s_lo == 4'd1) pass = pass + 1;
    else $display("FAIL: 109 cs=%0d%0d s=%0d", cs_hi, cs_lo, s_lo);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module stopwatch (
  input      clk, rst, tick,
  output reg [3:0] cs_lo, cs_hi, s_lo
);
  always @(posedge clk) begin
    if (rst) begin
      cs_lo <= 4'd0; cs_hi <= 4'd0; s_lo <= 4'd0;
    end else if (tick) begin
      if (cs_lo == 4'd9) begin
        cs_lo <= 4'd0;
        if (cs_hi == 4'd9) begin
          cs_hi <= 4'd0;
          if (s_lo == 4'd9) s_lo <= 4'd0;
          else s_lo <= s_lo + 4'd1;
        end else begin
          cs_hi <= cs_hi + 4'd1;
        end
      end else begin
        cs_lo <= cs_lo + 4'd1;
      end
    end
  end
endmodule`,
      explain: [
        { line: 9, text: 'tick=1 才计时，tick=0 全部保持。' },
        { line: 10, text: '百分秒位逢 9 清零。' },
        { line: 12, text: '同时秒个位逢 9 清零，向十位进位。' },
        { line: 14, text: '三级 BCD 嵌套进位，与手算竖式同构。' },
      ],
    },
  ],
  quiz: [
    {
      q: '交通灯把「定时」和「点灯」分开的两块分别是？',
      options: ['时序块管换态时机，组合块管灯输出', '都在一个块', '组合块管定时'],
      answer: 0,
      explain: '「什么时候变」与「变到什么」分开，避免互相污染，是 Moore 机标准结构。',
    },
    {
      q: '交通灯 state 用 2 位，从 SY 执行 state+1 会怎样？',
      options: ['自然回绕到 MG（0）', '停在 SY', '变成 4'],
      answer: 0,
      explain: '2 位宽度下 3+1 截断为 0，无需额外 if 判断。',
    },
    {
      q: '密码锁的 state 记录的是什么？',
      options: ['已匹配密码的位数（进度）', '当前时间', '失败次数'],
      answer: 0,
      explain: 'state 即匹配进度，匹配推进、失配归零。',
    },
    {
      q: '密码锁 unlock 置 1 后为什么能保持？',
      options: ['寄存器在未被赋值时保持原值', '用了锁存器', '时钟停止'],
      answer: 0,
      explain: '之后分支不再给 unlock 赋值，寄存器天然保持，直到复位。',
    },
  ],
};
