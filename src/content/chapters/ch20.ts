import type { Chapter } from '../types';

/** 第 20 章 · 数码管与 BCD */
export const ch20: Chapter = {
  id: '20',
  title: '数码管与 BCD',
  subtitle: '让人看懂的显示：扫描、译码与十进制修正',
  blocks: [
    { k: 'p', t: '第 19 章在一根线上分时发送不同的位。四位数码管也可以共用七根段线，每次只选一位显示，再快速轮换。先弄清怎样点亮一个数字。' },
    { k: 'h2', t: '段选决定显示什么' },
    { k: 'p', t: '七段从顶部的 `a` 开始，顺时针依次是右上 `b`、右下 `c`、底部 `d`、左下 `e`、左上 `f`，中间横段是 `g`。本课不使用小数点。' },
    {
      k: 'p',
      t: '`seg7` 是纯组合译码：4 位数字 → 7 段亮暗。本课程约定 `seg = {a,b,c,d,e,f,g}`（a 是最高位），**亮为 1**（共阴接法）。',
    },
    { k: 'p', t: '数字 1 只亮 `b、c`，从高位到低位写成 `0110000`，即十六进制 `30`。数字 8 全亮，编码为 `1111111`。练习 1 把这张对应表写成模块 `seg7dec`。' },
    { k: 'h2', t: '位选决定点亮哪一位' },
    { k: 'p', t: '练习 2 把相同的译码表写成第 13 章学过的函数 `seg7`。计数器 `cnt` 每拍加一，取其中连续两位轮流选管。`LOG2=0` 时看最低两位，每拍换一次，`LOG2=2` 时每 4 拍换一次。' },
    {
      k: 'code',
      label: '扫描的原理（4 只管）',
      code: `// 取计数器的两位选管；an 低有效（选中那位为 0）
always @(*) begin
  case (cnt[LOG2+1:LOG2])
    2'd0: begin an = 4'b1110; seg = seg7(d0); end
    2'd1: begin an = 4'b1101; seg = seg7(d1); end
    2'd2: begin an = 4'b1011; seg = seg7(d2); end
    default: begin an = 4'b0111; seg = seg7(d3); end
  endcase
end`,
    },
    { k: 'p', t: '两种信号的有效电平不同。`an` 某位为 0 才选中它，`seg` 某位为 1 才点亮对应的段。比如 `d1=1` 且选中它时，`an=1101`，`seg=0110000`。' },
    { k: 'lab', id: '20' },
    { k: 'h2', t: 'BCD：二进制里的十进制' },
    { k: 'p', t: '第 10 章用 4 位存一个十进制数字。两位 BCD 数字相加时，两个输入各为 0 到 9，和最大为 18。和第 16 章一样，先把输入扩成 5 位再加，保留进位。和达到 10 时加 6 修正。' },
    {
      k: 'note',
      tone: 'info',
      title: '为什么是 +6',
      t: '4 位二进制到 16 才进位，十进制到 10 就要进位，差 6。`7+5=12`（十六进制 C），`12+6=18=1_0010`——进位 1、本位 2，正是十进制的 12。',
    },
    { k: 'p', t: '再试 `9 + 9 = 18`。如果只看低 4 位，就是 `0010`，会误以为无需进位。用完整的 5 位判断，修正后 `18 + 6 = 1_1000`，正好表示十位 1、个位 8。' },
  ],
  exercises: [
    {
      id: '1',
      title: '七段译码器',
      desc: '实现组合译码器 `seg7dec`：输入 4 位 `d`，输出 `seg = {a,b,c,d,e,f,g}`（a 为最高位，亮为 1）。数字 0-9 的编码按标准字形，其余值显示"全灭以外的安全值"（返回 9 的编码即可）。',
      hints: [
        '编码表：0=7\'h7E、1=7\'h30、2=7\'h6D、3=7\'h79、4=7\'h33、5=7\'h5B、6=7\'h5F、7=7\'h70、8=7\'h7F、9=7\'h7B。',
        '`always @(*)` + `case (d)`，`default` 兜 9。',
      ],
      starter: `module seg7dec (
  input      [3:0] d,
  output reg [6:0] seg
);

  // TODO: case (d) 按标准字形译码

endmodule`,
      testbench: `module tb;
  reg [3:0] d;
  wire [6:0] seg;
  seg7dec dut(.d(d), .seg(seg));

  reg [6:0] exp;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    for (i = 0; i < 10; i = i + 1) begin
      d = i[3:0];
      #5;
      case (i)
        0: exp = 7'h7E;
        1: exp = 7'h30;
        2: exp = 7'h6D;
        3: exp = 7'h79;
        4: exp = 7'h33;
        5: exp = 7'h5B;
        6: exp = 7'h5F;
        7: exp = 7'h70;
        8: exp = 7'h7F;
        default: exp = 7'h7B;
      endcase
      if (seg === exp) pass = pass + 1;
      else $display("FAIL: d=%0d seg=%0d exp=%0d", d, seg, exp);
    end
    if (pass == 10) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module seg7dec (
  input      [3:0] d,
  output reg [6:0] seg
);

  always @(*) begin
    case (d)
      4'd0: seg = 7'h7E;
      4'd1: seg = 7'h30;
      4'd2: seg = 7'h6D;
      4'd3: seg = 7'h79;
      4'd4: seg = 7'h33;
      4'd5: seg = 7'h5B;
      4'd6: seg = 7'h5F;
      4'd7: seg = 7'h70;
      4'd8: seg = 7'h7F;
      default: seg = 7'h7B;
    endcase
  end
endmodule`,
      explain: [
        { line: 8, text: '数字 0 点亮 a–f 段、熄灭 g 段（7E）。' },
        { line: 9, text: '数字 1 只亮 b、c 两段（30）。' },
        { line: 16, text: '数字 8 七段全亮（7F）。' },
        { line: 17, text: 'default 兜住数字 9 及非法值。' },
      ],
      truthTable: {
        caption: 'seg = {a,b,c,d,e,f,g}，亮为 1',
        head: ['d', 'seg', '点亮的段'],
        rows: [
          ['`0`', '`7E`', 'a b c d e f'],
          ['`1`', '`30`', 'b c'],
          ['`2`', '`6D`', 'a b d e g'],
          ['`3`', '`79`', 'a b c d g'],
          ['`4`', '`33`', 'b c f g'],
          ['`5`', '`5B`', 'a c d f g'],
          ['`6`', '`5F`', 'a c d e f g'],
          ['`7`', '`70`', 'a b c'],
          ['`8`', '`7F`', 'a b c d e f g'],
          ['`9`', '`7B`', 'a b c d f g'],
        ],
      },
    },
    {
      id: '2',
      title: '4 位扫描显示',
      desc: '实现扫描显示：计数器 `cnt` 一直加一，取 `cnt` 的选管位段轮流点亮 4 只管（`an` 低有效：选 d0 时 an=1110、d1 时 1101、d2 时 1011、d3 时 0111），`seg` 输出对应数字的译码。参数 `LOG2` 是"每 2^LOG2 拍换一只管"。',
      hints: [
        '三个部件：cnt 时钟分频（`cnt <= cnt + 1`）、组合 `case (cnt[LOG2+1:LOG2])` 选 an+seg、function `seg7` 译码。',
        'function 写在 module 里：`function [6:0] seg7(input [3:0] d); ... endfunction`，编码同上一题。',
        '选管序列 0→1→2→3 循环；复位 cnt 清 0。',
      ],
      starter: `module scan4 #(
  parameter LOG2 = 2
) (
  input            clk,
  input            rst,
  input      [3:0] d0, d1, d2, d3,
  output reg  [3:0] an,
  output reg  [6:0] seg
);
  reg [31:0] cnt;

  // TODO: function seg7；cnt 计数；组合 case 选 an / seg

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg [3:0] d0, d1, d2, d3;
  wire [3:0] an;
  wire [6:0] seg;
  scan4 #(.LOG2(0)) dut(.clk(clk), .rst(rst), .d0(d0), .d1(d1), .d2(d2), .d3(d3), .an(an), .seg(seg));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; d0 = 4'd1; d1 = 4'd2; d2 = 4'd4; d3 = 4'd8;
    @(posedge clk); #1;
    rst = 0;

    if (an === 4'b1110 && seg === 7'h30) pass = pass + 1;
    else $display("FAIL: t0 an=%b seg=%0d", an, seg);

    @(posedge clk); #1;
    if (an === 4'b1101 && seg === 7'h6D) pass = pass + 1;
    else $display("FAIL: t1 an=%b seg=%0d", an, seg);

    @(posedge clk); #1;
    if (an === 4'b1011 && seg === 7'h33) pass = pass + 1;
    else $display("FAIL: t2 an=%b seg=%0d", an, seg);

    @(posedge clk); #1;
    if (an === 4'b0111 && seg === 7'h7F) pass = pass + 1;
    else $display("FAIL: t3 an=%b seg=%0d", an, seg);

    @(posedge clk); #1;
    if (an === 4'b1110 && seg === 7'h30) pass = pass + 1;
    else $display("FAIL: wrap an=%b seg=%0d", an, seg);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module scan4 #(
  parameter LOG2 = 2
) (
  input            clk,
  input            rst,
  input      [3:0] d0, d1, d2, d3,
  output reg  [3:0] an,
  output reg  [6:0] seg
);
  reg [31:0] cnt;

  function [6:0] seg7(input [3:0] d);
    case (d)
      4'd0: seg7 = 7'h7E;
      4'd1: seg7 = 7'h30;
      4'd2: seg7 = 7'h6D;
      4'd3: seg7 = 7'h79;
      4'd4: seg7 = 7'h33;
      4'd5: seg7 = 7'h5B;
      4'd6: seg7 = 7'h5F;
      4'd7: seg7 = 7'h70;
      4'd8: seg7 = 7'h7F;
      default: seg7 = 7'h7B;
    endcase
  endfunction

  always @(posedge clk) begin
    if (rst) cnt <= 32'd0;
    else cnt <= cnt + 32'd1;
  end

  always @(*) begin
    case (cnt[LOG2+1:LOG2])
      2'd0: begin an = 4'b1110; seg = seg7(d0); end
      2'd1: begin an = 4'b1101; seg = seg7(d1); end
      2'd2: begin an = 4'b1011; seg = seg7(d2); end
      default: begin an = 4'b0111; seg = seg7(d3); end
    endcase
  end
endmodule`,
      explain: [
        { line: 2, text: '`LOG2` 决定换管节奏：每 2^LOG2 拍换一只管。' },
        { line: 10, text: '`cnt` 是不停自增的计数器，用它的中间两位做选管信号。' },
        { line: 12, text: '`seg7` 是纯组合译码函数：4 位数字 → 7 段亮暗。' },
        { line: 23, text: '`default` 兜住 9~15（统一显示 9 的字形）。' },
        { line: 28, text: '复位时计数清零，从 d0 开始扫。' },
        { line: 29, text: '否则每拍加一——扫描靠的就是这个"一直数"。' },
        { line: 33, text: '**核心**：取 `cnt[LOG2+1:LOG2]` 两位做选管，`LOG2` 越大每只管停留越久。' },
        { line: 34, text: '选 d0：`an=1110`（低有效，只有第 0 只管被点亮）。' },
        { line: 37, text: '`default` 对应 d3，同时兜住 2 位宽度的其余取值。' },
      ],
      truthTable: {
        caption: '选管位段与输出',
        head: ['cnt[LOG2+1:LOG2]', 'an', 'seg'],
        rows: [
          ['`0`', '`1110`', '`seg7(d0)`'],
          ['`1`', '`1101`', '`seg7(d1)`'],
          ['`2`', '`1011`', '`seg7(d2)`'],
          ['`3`', '`0111`', '`seg7(d3)`'],
        ],
      },
      expectedWave: '`LOG2=0` 时每拍换一只管：`an` 依次为 `1110 → 1101 → 1011 → 0111 → 1110 …`，`seg` 同步给出 `d0..d3` 的译码（`d0=1` 时 `seg=7\'h30`，`d3=8` 时 `seg=7\'h7F`）。',
    },
    {
      id: '3',
      title: 'BCD 加法器',
      desc: '实现一位 BCD 加法器：`a + b` 是十进制加法。和大于 9 时本位减 10（即加 6 修正）并 `cout=1`。',
      hints: [
        '先按普通二进制加到 5 位中间量：`assign raw = {1\'b0, a} + {1\'b0, b};`（显式零扩展，防止 4 位截断）。',
        '`raw > 9` 时：`s = raw[3:0] + 6`（截断后正好是减 10 的结果）、`cout = 1`；否则原样、`cout = 0`。',
      ],
      starter: `module bcd_add (
  input  [3:0] a, b,
  output reg [3:0] s,
  output reg      cout
);
  wire [4:0] raw;

  // TODO: raw 二进制和；raw > 9 时 +6 修正并进位

endmodule`,
      testbench: `module tb;
  reg [3:0] a, b;
  wire [3:0] s;
  wire cout;
  bcd_add dut(.a(a), .b(b), .s(s), .cout(cout));

  reg [31:0] pass = 0;
  initial begin
    a = 4'd3; b = 4'd5;
    #5;
    if (s === 4'd8 && cout == 1'b0) pass = pass + 1;
    else $display("FAIL: 3+5 s=%0d c=%b", s, cout);

    a = 4'd7; b = 4'd5;
    #5;
    if (s === 4'd2 && cout == 1'b1) pass = pass + 1;
    else $display("FAIL: 7+5 s=%0d c=%b", s, cout);

    a = 4'd9; b = 4'd9;
    #5;
    if (s === 4'd8 && cout == 1'b1) pass = pass + 1;
    else $display("FAIL: 9+9 s=%0d c=%b", s, cout);

    a = 4'd0; b = 4'd0;
    #5;
    if (s === 4'd0 && cout == 1'b0) pass = pass + 1;
    else $display("FAIL: 0+0 s=%0d c=%b", s, cout);

    a = 4'd2; b = 4'd8;
    #5;
    if (s === 4'd0 && cout == 1'b1) pass = pass + 1;
    else $display("FAIL: 2+8 s=%0d c=%b", s, cout);

    if (pass == 5) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module bcd_add (
  input  [3:0] a, b,
  output reg [3:0] s,
  output reg      cout
);
  wire [4:0] raw;

  assign raw = {1'b0, a} + {1'b0, b};

  always @(*) begin
    if (raw > 5'd9) begin
      s = raw[3:0] + 4'd6;
      cout = 1'b1;
    end else begin
      s = raw[3:0];
      cout = 1'b0;
    end
  end
endmodule`,
      explain: [
        { line: 8, text: '先求 5 位二进制和（拓宽一位容纳进位）。' },
        { line: 11, text: '和为 10~15 或本身有进位，十进制需要修正。' },
        { line: 12, text: '**加 6**：把 16 进位差的 6 补回来，本位即正确十进制数字。' },
        { line: 13, text: '同时置十进制进位 cout=1。' },
      ],
    },
  ],
  quiz: [
    {
      q: '多位数码管「同时」显示不同数字，靠的是？',
      options: ['快速扫描，利用视觉暂留', '每位配 8 根线', '更高时钟'],
      answer: 0,
      explain: '每拍只点亮一只管并快速轮换，看起来就同时亮，且省引脚。',
    },
    {
      q: '本课程约定 seg = {a,b,c,d,e,f,g}，数字 8 的编码是？',
      options: ['7\'h7F（七段全亮）', '7\'h7E', '7\'h30'],
      answer: 0,
      explain: '8 字形七段全部点亮，g 段也亮，故为 7F。',
    },
    {
      q: 'BCD 加法中，和超过 9 时为什么要加 6？',
      options: ['二进制 16 才进位、十进制 10 就进位，差 6', '为了凑整', '让数码管更亮'],
      answer: 0,
      explain: '加 6 后产生正确进位，本位留下十进制数字，如 7+5=12。',
    },
    {
      q: 'BCD 用几位二进制表示一个十进制位？',
      options: ['4 位（0000–1001）', '8 位', '2 位'],
      answer: 0,
      explain: '每个十进制位用 4 位二进制单独表示，1010–1111 为非法码。',
    },
  ],
};
