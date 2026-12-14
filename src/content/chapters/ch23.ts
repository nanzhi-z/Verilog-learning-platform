import type { Chapter } from '../types';

/** 第 23 章 · 实际应用挑战：DDS 任意波形发生器 */
export const ch23: Chapter = {
  id: '23',
  title: '实际应用挑战：DDS 任意波形发生器',
  subtitle: '用累加步长控制频率，用相位决定幅度',
  blocks: [
    { k: 'p', t: '第 15 章的 PWM 每拍把相位加一。把步长改成可调的 `fcw`，再用相位确定每个时刻的输出值，就能生成不同频率和形状的波形。这是**直接数字频率合成（DDS）**的基本思路。' },
    { k: 'h2', t: '相位累加器每拍走几格' },
    { k: 'p', t: '8 位相位一圈共 256 个位置，每拍前进 `fcw` 格，超出范围像第 10 章的计数器一样回绕。若 `fcw=32`，依次经过 `0、32、64、96、128、160、192、224`，第 8 拍回到 0。' },
    {
      k: 'code',
      label: '相位累加器',
      code: `reg [7:0] phase;
always @(posedge clk) begin
  if (rst) phase <= 8'd0;
  else     phase <= phase + fcw;   // 溢出靠 8 位宽度自然回绕
end`,
    },
    { k: 'p', t: '在这个例子里，相位每秒绕圈数是时钟频率的 1/8。推广到 N 位，相位每秒前进 `fcw × fclk / 2^N` 圈。试着从 240 出发，看看多出的那部分落在哪里。' },
    { k: 'lab', id: '23' },
    { k: 'p', t: '把 `fcw` 增加 1，每秒就多走 `fclk / 2^N` 圈。这是频率调节的最小步长。时钟不变时，位宽每增加一位，步长就减半。' },
    { k: 'h2', t: '相位如何变成波形' },
    {
      k: 'p',
      t: '相位是一个 0→255 循环的"指针"。把它映射成不同波形：**锯齿波**直接用相位；**方波**看相位最高位；**三角波**前半段递增、后半段递减（用最高位判断方向，对其余位做乘 2/取反）。',
    },
    {
      k: 'code',
      label: '三种波形的组合映射',
      code: `always @(*) begin
  case (sel)
    2'd0: wave = phase;                                   // 锯齿
    2'd1: wave = phase[7] ? 8'd255 : 8'd0;                 // 方波
    2'd2: wave = phase[7] ? (8'd254 - {phase[6:0],1'b0})  // 三角（下降）
                       : {phase[6:0], 1'b0};             // 三角（上升）
    default: wave = phase;  // 其余选择也有确定的输出
  endcase
end`,
    },
    { k: 'p', t: '固定 `phase=128`（`1000_0000`），锯齿输出 128，方波看最高位输出 255，三角波下降段从 254 开始。练习 1 负责每拍更新相位，练习 2 负责把该相位转成幅度。' },
    { k: 'h2', t: '从数字幅度到实际波形' },
    { k: 'p', t: '函数发生器还可以把相位作为地址，从预先计算好的正弦表中读出幅度，再经数模转换器（DAC）输出。本章只计算三种波形的数字幅度。' },
  ],
  exercises: [
    {
      id: '1',
      title: '相位累加器',
      desc: '实现 DDS 的相位累加器 `phase_acc`：8 位相位 `phase`，同步复位；每个时钟沿把频率控制字 `fcw` 加到相位上，溢出靠位宽自然回绕。',
      hints: [
        '模块头：`module phase_acc (input clk, rst, input [7:0] fcw, output reg [7:0] phase);`',
        '复位清零，否则 `phase <= phase + fcw;`',
      ],
      starter: `module phase_acc (
  input        clk,
  input        rst,
  input  [7:0] fcw,
  output reg [7:0] phase
);

  // TODO: 同步复位；否则 phase 累加 fcw

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg [7:0] fcw;
  wire [7:0] phase;
  phase_acc dut(.clk(clk), .rst(rst), .fcw(fcw), .phase(phase));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1; fcw = 8'd16;
    @(posedge clk); #1;
    if (phase === 8'd0) pass = pass + 1; else $display("FAIL: reset %0d", phase);
    rst = 0;

    @(posedge clk); #1;
    if (phase === 8'd16) pass = pass + 1; else $display("FAIL: 16 %0d", phase);
    @(posedge clk); #1;
    if (phase === 8'd32) pass = pass + 1; else $display("FAIL: 32 %0d", phase);
    @(posedge clk); #1;
    if (phase === 8'd48) pass = pass + 1; else $display("FAIL: 48 %0d", phase);

    // 大步进测试溢出回绕
    fcw = 8'd200;
    for (i = 0; i < 3; i = i + 1) @(posedge clk);
    #1;
    if (phase === 8'd136) pass = pass + 1; else $display("FAIL: wrap %0d (exp 136)", phase);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module phase_acc (
  input        clk,
  input        rst,
  input  [7:0] fcw,
  output reg [7:0] phase
);

  always @(posedge clk) begin
    if (rst)
      phase <= 8'd0;
    else
      phase <= phase + fcw;
  end

endmodule`,
      explain: [
        { line: 9, text: '同步复位清零。' },
        { line: 11, text: '每拍累加 fcw，超过 255 靠 8 位宽度截断回绕，这就是"绕圈的相位指针"。' },
      ],
    },
    {
      id: '2',
      title: '波形映射器：锯齿/方波/三角',
      desc: '实现组合波形映射器 `wave_gen`：输入相位 `phase` 和波形选择 `sel`（00 锯齿、01 方波、10 三角），输出 8 位 `wave`。',
      hints: [
        '锯齿：`wave = phase;`；方波：`wave = phase[7] ? 255 : 0;`',
        '三角：`phase[7] ? (254 - {phase[6:0],1\'b0}) : {phase[6:0],1\'b0};`',
      ],
      starter: `module wave_gen (
  input  [7:0] phase,
  input  [1:0] sel,
  output reg [7:0] wave
);

  // TODO: case (sel) 输出锯齿 / 方波 / 三角

endmodule`,
      testbench: `module tb;
  reg [7:0] phase;
  reg [1:0] sel;
  wire [7:0] wave;
  wave_gen dut(.phase(phase), .sel(sel), .wave(wave));

  reg [31:0] pass = 0;
  initial begin
    // 锯齿波
    sel = 2'd0;
    phase = 8'd0;   #1; if (wave === 8'd0)   pass = pass + 1; else $display("FAIL: saw0 %0d", wave);
    phase = 8'd120; #1; if (wave === 8'd120) pass = pass + 1; else $display("FAIL: saw120 %0d", wave);

    // 方波
    sel = 2'd1;
    phase = 8'd64;  #1; if (wave === 8'd0)   pass = pass + 1; else $display("FAIL: sq0 %0d", wave);
    phase = 8'd200; #1; if (wave === 8'd255) pass = pass + 1; else $display("FAIL: sq1 %0d", wave);

    // 三角波
    sel = 2'd2;
    phase = 8'd0;   #1; if (wave === 8'd0)   pass = pass + 1; else $display("FAIL: tri0 %0d", wave);
    phase = 8'd64;  #1; if (wave === 8'd128) pass = pass + 1; else $display("FAIL: tri128 %0d", wave);
    phase = 8'd127; #1; if (wave === 8'd254) pass = pass + 1; else $display("FAIL: tri254 %0d", wave);
    phase = 8'd128; #1; if (wave === 8'd254) pass = pass + 1; else $display("FAIL: tri254b %0d", wave);
    phase = 8'd255; #1; if (wave === 8'd0)   pass = pass + 1; else $display("FAIL: tri0b %0d", wave);

    if (pass == 9) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module wave_gen (
  input  [7:0] phase,
  input  [1:0] sel,
  output reg [7:0] wave
);

  always @(*) begin
    case (sel)
      2'd0: wave = phase;
      2'd1: wave = phase[7] ? 8'd255 : 8'd0;
      2'd2: wave = phase[7] ? (8'd254 - {phase[6:0], 1'b0})
                           : {phase[6:0], 1'b0};
      default: wave = phase;
    endcase
  end

endmodule`,
      explain: [
        { line: 8, text: '锯齿波直接用相位。' },
        { line: 9, text: '方波：相位最高位为 1 输出满幅，否则为 0。' },
        { line: 10, text: '三角波：最高位为 0 时乘 2 上升，为 1 时从 254 减，形成对称三角。' },
      ],
    },
  ],
  quiz: [
    {
      q: '固定时钟频率和位宽，调哪个量能改变 DDS 相位每秒绕圈的次数？',
      options: ['频率控制字 fcw（fout = fcw·fclk/2^N）', '相位的位宽', '波形选择'],
      answer: 0,
      explain: '每拍前进 fcw 格，波形选择只改变相位到幅度的对应关系。',
    },
    {
      q: '相位累加器如何实现"绕圈"？',
      options: ['靠 N 位加法的溢出截断，无需额外判断', '用 if 判断归零', '用状态机'],
      answer: 0,
      explain: '相加后只保留低 N 位。例如 8 位相位从 240 前进 32 格，回绕到 16。',
    },
    {
      q: '提高相位累加器位宽 N 的直接好处是？',
      options: ['频率分辨率更细（fclk/2^N）', '输出更亮', '时钟更快'],
      answer: 0,
      explain: 'N 越大，fcw 最小变化对应的频率步进越小，频率越精确。',
    },
    {
      q: '真实 DDS 输出正弦波通常需要？',
      options: ['相位查找表 ROM（+ DAC）', '更多加法器', '更高时钟'],
      answer: 0,
      explain: '正弦值预存在 ROM 中，相位高位作地址查表；本课程用可计算波形替代。',
    },
  ],
};
