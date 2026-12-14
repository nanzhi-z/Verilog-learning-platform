import type { Chapter } from '../types';

/** 第 27 章 · 实际应用挑战：FIR 数字滤波器 */
export const ch27: Chapter = {
  id: '27',
  title: '实际应用挑战：FIR 数字滤波器',
  subtitle: '用延迟线和乘加做数字信号处理',
  blocks: [
    { k: 'p', t: '前一章每拍生成一个像素，这一章每拍接收一个采样值。假如传感器读数突然从 100 跳到 200，希望输出逐步过渡，可以对最近四次读数求平均。' },
    { k: 'h2', t: '怎样让电路记住最近四次读数' },
    { k: 'p', t: '第 09 章的移位寄存器每次移一位，这里每次移入一个 8 位数。当前输入 `din` 加上三个寄存器 `x1、x2、x3` 里的旧值，就是所需的四个样本。每个参与运算的采样位置叫一个**抽头**。' },
    { k: 'p', t: '把当前和过去有限个输入分别乘上系数再相加，就是**有限脉冲响应（FIR）滤波器**。本题的四个系数全是 1/4，可以先相加，再右移两位。' },
    { k: 'h2', t: '先确定和的位宽' },
    { k: 'p', t: '四个无符号 8 位数最大相加得到 `4 × 255 = 1020`，要留 10 位。沿用第 16 章的方法，先在每个输入的高位补两个 0。' },
    {
      k: 'code', label: 'fir4 内部 · 同一组样本同时得到和与平均值',
      code: `wire [9:0] acc;
assign acc = {2'b0, din} + {2'b0, x1}
           + {2'b0, x2}  + {2'b0, x3};

always @(posedge clk) begin
  if (rst) begin
    x1 <= 0; x2 <= 0; x3 <= 0;
    sum <= 0; dout <= 0;
  end else begin
    x1 <= din; x2 <= x1; x3 <= x2; // 给下一拍准备历史样本
    sum  <= acc;                    // 本拍的和
    dout <= acc[9:2];               // 本拍的平均值，舍去小数
  end
end`,
    },
    {
      k: 'note', tone: 'tip',
      title: '为什么不写 dout <= sum[9:2]？',
      t: '第 08 章讲过，非阻塞赋值读取沿前的值。此时 `sum` 还是上一拍的和。让两个输出都读 `acc`，波形中的和与平均值才对应同一组样本。',
    },
    { k: 'lab', id: '27' },
    { k: 'h2', t: '沿着波形检查结果' },
    {
      k: 'table', head: ['复位后的拍数', '样本（从旧到新）', 'sum', 'dout'],
      rows: [
        ['1', '0、0、0、100', '100', '25'],
        ['4', '100、100、100、100', '400', '100'],
        ['5', '100、100、100、200', '500', '125'],
        ['8', '200、200、200、200', '800', '200'],
      ],
    },
    { k: 'p', t: '第 5 拍开始输入 200，直到第 8 拍，原来的四个 100 才全部移出。这解释了为什么平均值变化更平缓，也解释了它的延迟。' },
    { k: 'p', t: '如果只输入一次 200，前后全是 0，输出会连续四拍为 50，然后回到 0。这就是“有限脉冲响应”。固定的有限个系数对有界输入求和，输出也有界。与还会用过去输出参与计算的 IIR 不同，这里没有输出反馈。像本例这样选用左右对称的系数，还能得到线性相位。' },
    { k: 'p', t: '回到第 01 章的读线方法。那时沿着 `a、b → n1、n2 → y` 推出或非门。这里沿着 `din、x1、x2、x3 → acc → dout` 推出移动平均。遇到寄存器时，再标清每个值来自哪一拍。' },
  ],
  exercises: [
    {
      id: '1',
      title: '4 抽头移动平均 FIR',
      desc: '实现 `fir4`：同步复位。用寄存器 `x1/x2/x3` 保存过去 3 个样本（每拍 `x1<=din; x2<=x1; x3<=x2;`）。`sum` 输出最近 4 个样本之和，`dout` 输出其右移 2 位（除以 4）的平均值。',
      hints: [
        '延迟线：`x1 <= din; x2 <= x1; x3 <= x2;`',
        '用显式 assign：`wire [9:0] acc; assign acc = {2\'d0,din} + {2\'d0,x1} + {2\'d0,x2} + {2\'d0,x3};`',
        '`sum <= acc; dout <= acc[9:2];`（acc[9:2] 即除以 4）',
      ],
      starter: `module fir4 (
  input        clk,
  input        rst,
  input  [7:0] din,
  output reg [9:0] sum,
  output reg [7:0] dout
);
  reg [7:0] x1, x2, x3;

  // 提示：先把每个样本扩展到 10 位再相加（用显式 assign）
  // wire [9:0] acc;
  // assign acc = {2'd0, din} + {2'd0, x1} + ...;

  // TODO: 延迟线；sum <= acc；dout <= acc[9:2]

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg [7:0] din;
  wire [9:0] sum;
  wire [7:0] dout;
  fir4 dut(.clk(clk), .rst(rst), .din(din), .sum(sum), .dout(dout));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  reg [9:0] esum;
  reg [7:0] eavg;
  initial begin
    clk = 0; rst = 1; din = 8'd0;
    repeat (2) @(posedge clk);
    #1;
    if (sum === 10'd0 && dout === 8'd0) pass = pass + 1;
    else $display("FAIL: reset sum=%0d dout=%0d", sum, dout);
    rst = 0;

    for (i = 0; i < 8; i = i + 1) begin
      if (i < 4) din = 8'd100; else din = 8'd200;
      @(posedge clk); #1;
      case (i)
        0: begin esum = 10'd100; eavg = 8'd25;  end
        1: begin esum = 10'd200; eavg = 8'd50;  end
        2: begin esum = 10'd300; eavg = 8'd75;  end
        3: begin esum = 10'd400; eavg = 8'd100; end
        4: begin esum = 10'd500; eavg = 8'd125; end
        5: begin esum = 10'd600; eavg = 8'd150; end
        6: begin esum = 10'd700; eavg = 8'd175; end
        7: begin esum = 10'd800; eavg = 8'd200; end
      endcase
      if (sum === esum) pass = pass + 1;
      else $display("FAIL: n%0d sum=%0d exp %0d", i, sum, esum);
      if (dout === eavg) pass = pass + 1;
      else $display("FAIL: n%0d avg=%0d exp %0d", i, dout, eavg);
    end

    if (pass == 17) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module fir4 (
  input        clk,
  input        rst,
  input  [7:0] din,
  output reg [9:0] sum,
  output reg [7:0] dout
);
  reg [7:0] x1, x2, x3;

  // 显式把每个 8 位样本扩展到 10 位，避免加法按 8 位截断
  wire [9:0] acc;
  assign acc = {2'd0, din} + {2'd0, x1}
             + {2'd0, x2}  + {2'd0, x3};

  always @(posedge clk) begin
    if (rst) begin
      x1 <= 8'd0; x2 <= 8'd0; x3 <= 8'd0;
      sum <= 10'd0; dout <= 8'd0;
    end else begin
      x1 <= din;
      x2 <= x1;
      x3 <= x2;
      sum  <= acc;
      dout <= acc[9:2];   // 除以 4
    end
  end
endmodule`,
      explain: [
        { line: 13, text: '显式扩展到 10 位再相加，避免 4 个 8 位和被截断。' },
        { line: 18, text: '复位清空延迟线与输出。' },
        { line: 22, text: '延迟线：x1 存上一个样本，x2/x3 依次更旧。' },
        { line: 26, text: 'sum 输出最近 4 个样本之和。' },
        { line: 27, text: '取 acc[9:2] 即除以 4，得到移动平均。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'FIR 滤波器的输出由什么构成？',
      options: ['当前和过去样本的加权求和', '仅当前样本', '过去输出的反馈'],
      answer: 0,
      explain: 'y[n]=Σ h[i]·x[n−i]，只含输入的延迟项，不含输出反馈。',
    },
    {
      q: '4 抽头移动平均 FIR 的系数是？',
      options: ['全部 1/4', '全部 1', '1,2,3,4'],
      answer: 0,
      explain: '等系数即平均，对应除以 4（右移 2 位）。',
    },
    {
      q: '在 FPGA 上实现 FIR 延迟线通常用？',
      options: ['移位寄存器（寄存器级联）', 'RAM 数组', '计数器'],
      answer: 0,
      explain: '样本逐拍后移，形成抽头延迟线；本章用 x1/x2/x3 级联。',
    },
    {
      q: '相比 IIR，FIR 的突出优点是？',
      options: ['有界输入下稳定、可设计为线性相位', '乘法器一定更少', '延迟一定更小'],
      answer: 0,
      explain: '有限项加权和保证有界输入得到有界输出，系数对称时可实现线性相位。',
    },
    {
      q: '若一直输入 200，复位后的第几拍平均值首次达到 200？',
      options: ['第 4 拍', '第 1 拍', '第 5 拍'],
      answer: 0,
      explain: '前三拍仍有复位留下的 0，第四拍窗口内才全是 200。',
    },
  ],
};
