import type { Chapter } from '../types';

/** 第 11 章 · 边沿、分频与伪随机 */
export const ch11: Chapter = {
  id: '11',
  title: '边沿、分频与伪随机',
  subtitle: '上一拍的记忆 + 异或反馈',
  blocks: [
    { k: 'p', t: '计数器记住“已经数了几次”。如果只想知道“这次按下之前按钮是什么值”，一个 1 位寄存器就够了。' },
    {
      k: 'h2',
      t: '边沿检测：按钮按下的一瞬间',
    },
    {
      k: 'p',
      t: '按钮 `btn` 是电平信号，按住多久就是 1 多久。但很多场合（比如 +1 计数）我们只想在**按下的那一瞬间**响应一次。技巧：用寄存器保存上一拍的值，和当前值组合比较：',
    },
    {
      k: 'code',
      label: '上升沿检测器',
      code: `module edge_detect (
  input      clk,
  input      btn,
  output     pe,      // 当前为 1 且最近采样为 0
  output reg prev     // 上一拍的 btn
);
  always @(posedge clk)
    prev <= btn;             // 沿到来时采样 btn

  assign pe = btn & ~prev;   // 现在是 1，上一拍是 0 → 刚跳变
endmodule`,
    },
    { k: 'p', t: '运行上例。`t=5` 采到 0，`t=10` 按下按钮，`btn=1` 而 `prev=0`，所以 `pe=1`。到 `t=15`，寄存器采到 1，`pe` 就回到 0。按住不放也不会重复触发。' },
    {
      k: 'note', tone: 'tip',
      title: '这段脉冲有多宽？',
      t: '上例只高了 5 个时间单位，时钟周期是 10。它从按下开始，到下一次采样或提前松开为止。第 12 章会让输出由状态寄存器控制，产生完整一拍的脉冲。本例假设按钮信号理想且已消抖。',
    },
    { k: 'lab', id: '11' },
    {
      k: 'h2',
      t: '分频：把时钟变慢一半',
    },
    { k: 'p', t: '看第 10 章计数器的最低位，每加一就翻转一次。单独实现这位，只要复位到 0，之后每个上升沿做 `q <= ~q`。走两拍是 `0 → 1 → 0`，所以输出频率是时钟的一半。' },
    { k: 'h2', t: 'LFSR 怎样生成伪随机序列' },
    { k: 'p', t: '回到第 09 章的移位寄存器。这次把最高位和最低位异或的结果送回输入，就得到**线性反馈移位寄存器（LFSR）**。' },
    {
      k: 'code', label: '练习 3 的时钟块片段',
      code: `if (rst) q <= 4'b0001;                  // 用非零值启动
else     q <= {q[2:0], q[3] ^ q[0]};  // 旧低三位左移，反馈填最低位`,
    },
    { k: 'p', t: '从 `0001` 出发，先算 `0 ^ 1 = 1`，再拼接成 `0011`。接着是 `0111 → 1111 → 1110`。这个反馈方式每 15 拍重复一次，相同的种子会产生相同的序列。' },
    {
      k: 'note',
      tone: 'warn',
      title: '为什么周期是 2ⁿ-1 不是 2ⁿ',
      t: '全 0 状态是 LFSR 的「黑洞」：反馈异或出 0，永远出不去。所以 4 位 LFSR 的最大周期是 15，种子千万不能选 0000。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: '按钮上升沿检测',
      desc: '实现上升沿检测器：`pe` 在 `btn` 从 0 变 1 后变高，直到下一次上升沿采到 1 或按钮提前松开，其余时间（包括按住不放期间）为 0。',
      hints: [
        '时序部分只有一句：`prev <= btn;`。',
        '组合部分：`assign pe = btn & ~prev;`。',
      ],
      starter: `module edge_detect (
  input      clk,
  input      btn,
  output     pe,
  output reg prev
);

  // TODO: 1) 每拍记录 prev
  //       2) 组合输出 pe = 当前为 1 且上一拍为 0

endmodule`,
      testbench: `module tb;
  reg clk, btn;
  wire pe, prev;
  edge_detect dut(.clk(clk), .btn(btn), .pe(pe), .prev(prev));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; btn = 0;
    @(posedge clk); #1;   // prev 采样到 0

    btn = 1;
    #1;                   // 组合 settle，还没到时钟沿
    if (pe === 1'b1) pass = pass + 1; else $display("FAIL: pe=%b right after press", pe);

    @(posedge clk); #1;   // prev 更新为 1
    if (pe === 1'b0) pass = pass + 1; else $display("FAIL: pe=%b one clk later", pe);

    // 按住不放：不再有脉冲
    @(posedge clk); #1;
    if (pe === 1'b0) pass = pass + 1; else $display("FAIL: still high while held");
    @(posedge clk); #1;
    if (pe === 1'b0) pass = pass + 1; else $display("FAIL: still high while held");

    // 松开
    btn = 0;
    #1;
    if (pe === 1'b0) pass = pass + 1; else $display("FAIL: pe=%b on release", pe);
    @(posedge clk); #1;
    if (pe === 1'b0) pass = pass + 1; else $display("FAIL: pe=%b after release", pe);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module edge_detect (
  input      clk,
  input      btn,
  output     pe,
  output reg prev
);

  always @(posedge clk)
    prev <= btn;

  assign pe = btn & ~prev;

endmodule`,
      explain: [
        { line: 9, text: '每拍把当前 btn 记录到 prev，延迟一拍。' },
        { line: 11, text: '`pe = btn & ~prev`：当前为 1、上一拍为 0，即**上升沿**；下一拍 prev 变 1 后 pe 自动拉低，脉宽取决于输入变化的时刻。' },
      ],
      steps: [
        {
          title: '打一拍记录旧值',
          text: '用寄存器 prev 每拍保存 btn。',
          code: 'always @(posedge clk)\n  prev <= btn;',
        },
        {
          title: '组合比较新旧值',
          text: '当前为 1 且旧值为 0 即上升沿。',
          code: 'assign pe = btn & ~prev;',
        },
      ],
    },
    {
      id: '2',
      title: '二分频器',
      desc: '实现二分频：`clk2` 是时钟频率的一半——寄存器每拍翻转即可。复位后从 0 开始。',
      hints: ['翻转就是取自己：`q <= ~q;`，输出直接引出 `clk2`。'],
      starter: `module div2 (
  input      clk,
  input      rst,
  output reg clk2
);

  // TODO: 同步复位为 0；每个上升沿翻转 clk2

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire clk2;
  div2 dut(.clk(clk), .rst(rst), .clk2(clk2));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (clk2 === 1'b0) pass = pass + 1; else $display("FAIL: reset clk2=%b", clk2);
    rst = 0;

    @(posedge clk); #1;
    if (clk2 === 1'b1) pass = pass + 1; else $display("FAIL: clk2=%b", clk2);
    @(posedge clk); #1;
    if (clk2 === 1'b0) pass = pass + 1; else $display("FAIL: clk2=%b", clk2);
    @(posedge clk); #1;
    if (clk2 === 1'b1) pass = pass + 1; else $display("FAIL: clk2=%b", clk2);
    @(posedge clk); #1;
    if (clk2 === 1'b0) pass = pass + 1; else $display("FAIL: clk2=%b", clk2);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module div2 (
  input      clk,
  input      rst,
  output reg clk2
);

  always @(posedge clk) begin
    if (rst)
      clk2 <= 1'b0;
    else
      clk2 <= ~clk2;
  end

endmodule`,
      explain: [
        { line: 11, text: '每拍把自己取反 `clk2 <= ~clk2`：一个完整周期需要两个时钟沿，故输出频率是输入的一半（二分频）。' },
      ],
    },
    {
      id: '3',
      title: '4 位 LFSR 伪随机序列',
      desc: '实现最大长度 LFSR：同步复位到种子 `0001`；每个时钟沿，最高位与最低位异或后移入最低位：`q <= {q[2:0], q[3] ^ q[0]}`。序列周期应为 15（遍历所有非零状态）。',
      hints: [
        '反馈位：`q[3] ^ q[0]`（对应多项式 x⁴+x+1 的两个非零项）。',
        '拼接移位：`q <= {q[2:0], q[3] ^ q[0]};`',
      ],
      starter: `module lfsr4 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  // TODO: 复位到 4'b0001；每个上升沿
  //   q <= {q[2:0], q[3] ^ q[0]};

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire [3:0] q;
  lfsr4 dut(.clk(clk), .rst(rst), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1;
    @(posedge clk); #1;
    if (q === 4'b0001) pass = pass + 1; else $display("FAIL: seed q=%b", q);
    rst = 0;

    @(posedge clk); #1;
    if (q === 4'b0011) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b0111) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b1111) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b1110) pass = pass + 1; else $display("FAIL: q=%b", q);
    @(posedge clk); #1;
    if (q === 4'b1101) pass = pass + 1; else $display("FAIL: q=%b", q);

    // 中间 9 拍不检查
    for (i = 0; i < 9; i = i + 1) @(posedge clk);
    #1;
    if (q === 4'b1000) pass = pass + 1; else $display("FAIL: q=%b", q);

    // 第 15 拍回到种子
    @(posedge clk); #1;
    if (q === 4'b0001) pass = pass + 1; else $display("FAIL: period, q=%b", q);

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module lfsr4 (
  input        clk,
  input        rst,
  output reg [3:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 4'b0001;
    else
      q <= {q[2:0], q[3] ^ q[0]};
  end

endmodule`,
      explain: [
        { line: 9, text: '复位到非零种子 `0001`；LFSR 不能从全 0 启动（全 0 会一直锁在全 0）。' },
        { line: 11, text: '反馈位 `q[3] ^ q[0]`移入最低位，序列遍历 15 个非零状态后回到种子。' },
      ],
    },
  ],
  quiz: [
    {
      q: '上升沿检测 pe = btn & ~prev 的核心思路是？',
      options: ['把 btn 打一拍，再比较当前与上一拍', '直接对 btn 取反', '计数 btn'],
      answer: 0,
      explain: 'prev 延迟一拍，当前为 1、旧值为 0 即跳变，按住时不会重复触发。',
    },
    {
      q: '二分频器每拍做什么？',
      options: ['翻转自己 q <= ~q', '加一', '保持'],
      answer: 0,
      explain: '翻转使周期翻倍，频率减半。',
    },
    {
      q: 'LFSR 为什么不能用全 0 作为种子？',
      options: ['全 0 反馈仍是 0，会永远锁在全 0', '硬件不允许', '会报错'],
      answer: 0,
      explain: '全 0 时异或反馈为 0，无法进入其他状态，所以必须用非零种子。',
    },
    {
      q: '4 位最大长度 LFSR 的周期是？',
      options: ['15', '16', '4'],
      answer: 0,
      explain: 'n 位最大长度 LFSR 遍历 2^n−1 个非零状态，4 位即 15。',
    },
  ],
};
