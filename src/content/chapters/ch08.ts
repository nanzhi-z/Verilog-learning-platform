import type { Chapter } from '../types';

/** 第 08 章 · 时钟与非阻塞赋值 */
export const ch08: Chapter = {
  id: '08',
  title: '时钟与非阻塞赋值',
  subtitle: 'always @(posedge clk) 与 <= 的寄存器语义',
  blocks: [
    { k: 'p', t: '第 07 章漏写分支会意外保留旧值。现在我们需要一个能明确控制更新时间的元件。想象 `d` 在两次采样之间跳变了三次，`q` 应该跟着跳三次吗？' },
    {
      k: 'h2',
      t: '时钟：电路的心跳',
    },
    {
      k: 'p',
      t: '时钟是一根周期性翻转的方波信号。Verilog 里通常这样生成（仅在测试平台中）:',
    },
    {
      k: 'code',
      label: '测试平台里的时钟发生器',
      code: `reg clk = 0;
always #5 clk = ~clk;   // 每 5 个时间单位翻转一次，周期 = 10`,
    },
    {
      k: 'p',
      t: '我们把 0→1 的跳变叫**上升沿（posedge）**，1→0 的跳变叫**下降沿（negedge）**。绝大多数数字芯片在上升沿「干活」——所有寄存器在同一时钟沿统一更新，整块电路像仪仗队一样步调一致，这就是**同步逻辑**。',
    },
    {
      k: 'h2',
      t: 'D 触发器：一位的记忆',
    },
    {
      k: 'p',
      t: '最基本的时序元件是 **D 触发器（DFF）**：在每个时钟上升沿，把输入 `d` 的值「拍」进寄存器 `q`，其余时间 `q` 纹丝不动。一行 Verilog 就能写出它：',
    },
    {
      k: 'code',
      label: 'D 触发器',
      code: `module dff (
  input      clk,   // 时钟
  input      d,     // 数据输入
  output reg q      // 寄存器输出（reg 类型）
);
  always @(posedge clk)
    q <= d;         // 每个上升沿，把 d 装进 q
endmodule`,
    },
    {
      k: 'p',
      t: '两个新面孔：**`always @(posedge clk)`** 表示「每当 clk 上升沿就执行一次里面的语句」；**`<=`** 是**非阻塞赋值**——它不立刻生效，而是在当前时间步结束时统一更新，模拟真实寄存器「整拍更新」的行为。',
    },
    { k: 'p', t: '运行上面的例子。`t=5` 时采到 1，`t=6` 时 `d` 降为 0，`q` 继续保持 1，直到 `t=15` 才采到 0。第一个上升沿前还没写过 `q`，所以波形显示 X。' },
    { k: 'h2', t: '同一拍用旧值计算' },
    { k: 'p', t: '第 06 章的 `=` 让后一句读到新值。若想用两个寄存器交换内容，在同一时钟块里写 `a <= b; b <= a;`。两句都读取沿前的值，等右侧算完再一起更新。' },
    { k: 'lab', id: '08' },
    { k: 'h2', t: '复位发生在什么时候' },
    { k: 'p', t: '复位 `rst` 可以把未知的初值变成确定的 0。这里约定高电平有效。两个版本都优先检查复位，区别在于哪些事件能触发这次检查。' },
    {
      k: 'code', label: '同步与异步复位对照 · 两路输出分别声明为 reg',
      code: `always @(posedge clk)                // 仅在时钟上升沿检查 rst
  if (rst) q_sync <= 1'b0;
  else     q_sync <= d;

always @(posedge clk or posedge rst) // rst 拉高也会触发
  if (rst) q_async <= 1'b0;
  else     q_async <= d;`,
    },
    { k: 'p', t: '在两个上升沿之间拉高再释放 `rst`。同步那一路没有采到高电平，异步那一路已经清零。释放复位本身不会把 `d` 装进寄存器，仍要等时钟沿。' },
    { k: 'lab', id: 'reset' },
    { k: 'h2', t: '从一位采样到两位移入' },
    { k: 'p', t: '练习 3 把 `q` 扩成八位。复用第 03 章的拼接，每拍丢掉旧 `q` 的最高两位，保留低六位，把两位输入 `d` 放到最右边。' },
    {
      k: 'code', label: '同步复位 · 每个上升沿接收两位',
      code: `always @(posedge clk)
  if (rst) q <= 8'b0;
  else     q <= {q[5:0], d}; // 旧低六位移到 [7:2]，新 d 放到 [1:0]`,
    },
    { k: 'p', t: '从 `0000_0000` 开始依次送入 `10`、`01`，两拍后依次得到 `0000_0010`、`0000_1001`。下一章改成每拍移入一位，再跟踪第一位何时到达出口。' },
  ],
  exercises: [
    {
      id: '1',
      title: '你的第一个触发器',
      desc: '补全 D 触发器：每个时钟上升沿把 `d` 装进 `q`。运行测试平台，观察波形中 `q` 如何只在上升沿跟随 `d` 变化。',
      hints: [
        '敏感列表写成 `always @(posedge clk)`。',
        '时序逻辑里用非阻塞赋值 `q <= d;`。',
      ],
      starter: `module dff (
  input      clk,
  input      d,
  output reg q
);

  // TODO: 每个时钟上升沿，把 d 装进 q

endmodule`,
      testbench: `module tb;
  reg clk, d;
  wire q;
  dff dut(.clk(clk), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0;
    d = 1'b1;
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    d = 1'b0;
    #2;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: q changed between edges");
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    d = 1'b1;
    #3;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: q changed between edges");
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module dff (
  input      clk,
  input      d,
  output reg q
);

  always @(posedge clk)
    q <= d;

endmodule`,
      explain: [
        { line: 2, text: '时钟 `clk`。' },
        { line: 3, text: '数据输入 `d`。' },
        { line: 4, text: '输出 `q`，声明为 reg。' },
        { line: 7, text: '敏感列表 `posedge clk`：块只在时钟**上升沿**触发。' },
        { line: 8, text: '**非阻塞赋值** `q <= d`：上升沿把 d 存入 q；两次时钟沿之间 q 保持不变，这就是记忆。' },
      ],
      steps: [
        {
          title: '确定触发时机',
          text: '触发器只在时钟上升沿更新，敏感列表写 `always @(posedge clk)`。',
        },
        {
          title: '用非阻塞赋值更新',
          text: '时序逻辑用 `<=`，在上升沿把 d 装入 q：`q <= d;`。',
          code: 'always @(posedge clk)\n  q <= d;',
        },
      ],
      circuit: {
        nodes: [
          { id: 'd', kind: 'in', x: 0, y: 0 },
          { id: 'clk', kind: 'in', x: 0, y: 2 },
          { id: 'd1', kind: 'dff', x: 1, y: 0, inputs: ['d', 'clk'] },
          { id: 'q', kind: 'out', x: 2, y: 0, inputs: ['d1'] },
        ],
        note: 'D 触发器：D 是数据输入，CLK 端的三角表示边沿触发；上升沿把 D 锁存到 Q。',
      },
    },
    {
      id: '2',
      title: '带异步复位的触发器',
      desc: '给触发器加入**异步复位**。当 `rst` 升为 1，`q` 立即清零，无需等待时钟沿。复位释放后从下一个上升沿恢复采样。',
      hints: [
        '异步复位要同时放进敏感列表：`always @(posedge clk or posedge rst)`。',
        '块内先处理复位：`if (rst) q <= 1\'b0; else q <= d;`。',
      ],
      starter: `module dff_rst (
  input      clk,
  input      rst,   // 异步复位，高有效
  input      d,
  output reg q
);

  // TODO: 异步复位 + 上升沿采样
  // 敏感列表: posedge clk 和 posedge rst 都要写

endmodule`,
      testbench: `module tb;
  reg clk, rst, d;
  wire q;
  dff_rst dut(.clk(clk), .rst(rst), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; d = 1'b1;
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: reset, q=%b", q);

    rst = 0; d = 1'b1;
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    // 异步：时钟沿之间拉高复位，q 应立刻清零
    d = 1'b1;
    #2;
    rst = 1;
    #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: async reset, q=%b", q);

    #3;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: q escaped reset");

    rst = 0; d = 1'b0;
    @(posedge clk); #1;
    if (q === 1'b0) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    d = 1'b1;
    @(posedge clk); #1;
    if (q === 1'b1) pass = pass + 1; else $display("FAIL: after edge, q=%b", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module dff_rst (
  input      clk,
  input      rst,
  input      d,
  output reg q
);

  always @(posedge clk or posedge rst) begin
    if (rst)
      q <= 1'b0;
    else
      q <= d;
  end

endmodule`,
      explain: [
        { line: 8, text: '敏感列表加 `posedge rst`：rst 的上升沿也会触发块，因此复位是**异步**的、不必等时钟。' },
        { line: 9, text: 'rst 为 1 时，q 立刻清零。' },
        { line: 11, text: 'rst 为 0 时，恢复正常触发器、在时钟沿采样 d。' },
      ],
    },
    {
      id: '3',
      title: '移位寄存器：一拍进两位',
      desc: '实现一个 8 位**移位寄存器**：同步复位为 0；每个时钟沿，`q` 整体左移两位，低 2 位用输入 `d` 补上。像传送带一样，每拍送进来两位新数据。',
      hints: [
        '左移两位并补新数据：`q <= {q[5:0], d};`（拼接的高位在左）。',
        '先处理同步复位 `if (rst) q <= 8\'d0; else ...`。',
      ],
      starter: `module shift2 (
  input            clk,
  input            rst,      // 同步复位
  input      [1:0] d,        // 每拍移入两位
  output reg [7:0] q
);

  // TODO: 同步复位清零；否则 q 左移两位，低两位填入 d

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg [1:0] d;
  wire [7:0] q;
  shift2 dut(.clk(clk), .rst(rst), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; d = 2'b00;
    @(posedge clk); #1;
    if (q === 8'h00) pass = pass + 1; else $display("FAIL: reset q=%h", q);
    rst = 0;

    d = 2'b01; @(posedge clk); #1;
    if (q === 8'h01) pass = pass + 1; else $display("FAIL: t1 q=%h", q);

    d = 2'b10; @(posedge clk); #1;
    if (q === 8'h06) pass = pass + 1; else $display("FAIL: t2 q=%h", q);

    d = 2'b11; @(posedge clk); #1;
    if (q === 8'h1B) pass = pass + 1; else $display("FAIL: t3 q=%h", q);

    d = 2'b00; @(posedge clk); #1;
    if (q === 8'h6C) pass = pass + 1; else $display("FAIL: t4 q=%h", q);

    rst = 1;
    @(posedge clk); #1;
    if (q === 8'h00) pass = pass + 1; else $display("FAIL: sync reset q=%h", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module shift2 (
  input            clk,
  input            rst,
  input      [1:0] d,
  output reg [7:0] q
);

  always @(posedge clk) begin
    if (rst)
      q <= 8'd0;
    else
      q <= {q[5:0], d};
  end

endmodule`,
      explain: [
        { line: 9, text: '**同步复位**：只在时钟上升沿才检查 rst、清零。' },
        { line: 12, text: '`{q[5:0], d}`：把原 q 的低 6 位移到高位 [7:2]，低 2 位用新数据 d 补上，整体左移两位。' },
      ],
    },
  ],
  quiz: [
    {
      q: '无复位的上升沿触发器，always 块的敏感列表用什么？',
      options: ['posedge clk（时钟边沿）', '@(*)', '空列表'],
      answer: 0,
      explain: '上升沿触发器用 posedge clk。有异步复位时，还需要写入复位的有效边沿。',
    },
    {
      q: '时序逻辑里为什么用非阻塞赋值 <=？',
      options: ['所有寄存器在同一沿同时更新，避免竞争与顺序依赖', '因为它更快', '语法要求'],
      answer: 0,
      explain: '<= 让块内所有赋值在沿结束时同时生效，右式都用更新前的旧值，符合真实寄存器并行更新。',
    },
    {
      q: '异步复位和同步复位的区别是？',
      options: ['异步复位立即生效、同步复位要等时钟沿', '两者相同', '同步复位更快'],
      answer: 0,
      explain: '异步复位写进敏感列表（posedge rst），拉高即生效；同步复位只在时钟沿检查。',
    },
    {
      q: 'D 触发器在两次时钟沿之间，q 的行为是？',
      options: ['保持不变', '跟随 d 变化', '立刻清零'],
      answer: 0,
      explain: '触发器有记忆，只在上升沿采样 d，其余时间保持，这正是时序逻辑与组合逻辑的区别。',
    },
  ],
};
