import type { Chapter } from '../types';

/** 第 24 章 · 实际应用挑战：曼彻斯特编码器 */
export const ch24: Chapter = {
  id: '24',
  title: '实际应用挑战：曼彻斯特编码器',
  subtitle: '让每一位数据"自带时钟"',
  blocks: [
    { k: 'p', t: '第 19 章 UART 发送一长串 0 时，线上会连续多个位周期没有跳变。要让接收方能从数据本身找回节拍，可以把每一位分成两半，并保证中间一定有跳变。这就是**曼彻斯特编码**。' },
    { k: 'h2', t: '编码规则：位中间一定有跳变' },
    {
      k: 'p',
      t: '本课程采用 **IEEE 802.3（以太网）约定**：数据 `1` 编码为"低→高"，数据 `0` 编码为"高→低"。注意每一位的中间都有跳变。',
    },
    {
      k: 'code',
      label: '前半位 / 后半位（IEEE 802.3）',
      code: `// 位周期 = 2 个半位时钟
// 数据 1：前半 0、后半 1（低→高）
// 数据 0：前半 1、后半 0（高→低）
// 统一：前半 = ~data，后半 = data`,
    },
    { k: 'p', t: '沿用 UART 的低位先发。输入字节 `0000_0001` 时，先发 1，再发 0，四个半位依次是 `01 | 10`。中间两个 1 相连，说明两位交界处可以没有跳变。' },
    { k: 'lab', id: '24' },
    { k: 'h2', t: '两拍发送一个数据位' },
    { k: 'p', t: '`load` 时装入 `sh=din`。`half=0` 时送出 `~sh[0]`，`half=1` 时送出 `sh[0]`，这时才右移，准备下一位。8 位共用 16 个半位，最后一个半位送出时 `done` 拉高一拍。' },
    { k: 'h2', t: '为什么要这样编码？' },
    { k: 'p', t: '每位中间的跳变可以帮助接收方恢复时钟，例如 10BASE-T。每位的高低电平各占一半，逻辑值 0 和 1 的平均为 0.5；相对于高低电平的中点，平均偏移才是 0。代价是同样的数据量需要两倍的半位节拍。' },
    {
      k: 'note',
      tone: 'warn',
      title: '注意：有两种相反的约定',
      t: 'IEEE 802.3 规定 1=低→高；而 G.E. Thomas 约定正好相反（1=高→低）。对接两个系统时务必先确认用的是哪一种，否则解出的数据全反。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: '曼彻斯特并串编码器',
      desc: '实现曼彻斯特编码器 `manchester`：`clk` 是 2 倍位速率时钟；`load=1` 时装载 8 位 `din` 开始发送。空闲时 `mdata=1`，发送期间按低位先发、IEEE 802.3 编码（1=低→高、0=高→低），`busy` 为 1；8 位发完 `done` 拉高一拍。',
      hints: [
        '用 half 标志：half=0 时 `mdata <= ~sh[0]; half<=1;`，half=1 时 `mdata <= sh[0];` 并右移、half<=0。',
        '右移用 `sh <= {1\'b1, sh[7:1]};`，bitcnt 计 0..7。',
        'done 只在最后一位后半拍拉高，其余拍清 0。',
      ],
      starter: `module manchester (
  input        clk,
  input        rst,
  input        load,
  input  [7:0] din,
  output reg   mdata,
  output reg   busy,
  output reg   done
);
  reg [7:0] sh;
  reg [3:0] bitcnt;
  reg       half;

  // TODO: 空闲 mdata=1；load 后按前半 ~data、后半 data 编码并移位

endmodule`,
      testbench: `module tb;
  reg clk, rst, load;
  reg [7:0] din;
  wire mdata, busy, done;
  manchester dut(.clk(clk), .rst(rst), .load(load), .din(din),
                 .mdata(mdata), .busy(busy), .done(done));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1; load = 0; din = 8'd0;
    repeat (2) @(posedge clk);
    rst = 0;
    @(posedge clk); #1;
    if (mdata === 1'b1 && busy === 1'b0) pass = pass + 1;
    else $display("FAIL: idle mdata=%b busy=%b", mdata, busy);

    din = 8'hA5;
    @(negedge clk); load = 1;
    @(posedge clk); #1; load = 0;   // 识别 load

    for (i = 0; i < 8; i = i + 1) begin
      @(posedge clk); #1;           // 前半位
      if (mdata === ~din[i]) pass = pass + 1;
      else $display("FAIL: bit%0d first mdata=%b exp%b", i, mdata, ~din[i]);
      @(posedge clk); #1;           // 后半位
      if (mdata === din[i]) pass = pass + 1;
      else $display("FAIL: bit%0d second mdata=%b exp%b", i, mdata, din[i]);
    end

    if (done === 1'b1) pass = pass + 1; else $display("FAIL: done=%b", done);
    @(posedge clk); #1;
    if (busy === 1'b0 && mdata === 1'b1) pass = pass + 1;
    else $display("FAIL: back idle busy=%b mdata=%b", busy, mdata);

    if (pass == 19) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module manchester (
  input        clk,
  input        rst,
  input        load,
  input  [7:0] din,
  output reg   mdata,
  output reg   busy,
  output reg   done
);
  reg [7:0] sh;
  reg [3:0] bitcnt;
  reg       half;

  always @(posedge clk) begin
    if (rst) begin
      mdata <= 1'b1; busy <= 1'b0; done <= 1'b0;
      sh <= 8'd0; bitcnt <= 4'd0; half <= 1'b0;
    end else begin
      done <= 1'b0;
      if (!busy) begin
        mdata <= 1'b1;
        if (load) begin
          sh <= din; bitcnt <= 4'd0; half <= 1'b0;
          busy <= 1'b1;
        end
      end else if (!half) begin
        mdata <= ~sh[0];
        half  <= 1'b1;
      end else begin
        mdata <= sh[0];
        if (bitcnt == 4'd7) begin
          busy <= 1'b0; done <= 1'b1;
        end else begin
          sh <= {1'b1, sh[7:1]};
          bitcnt <= bitcnt + 4'd1;
          half <= 1'b0;
        end
      end
    end
  end
endmodule`,
      explain: [
        { line: 21, text: '空闲时 mdata 保持 1，等待 load。' },
        { line: 23, text: 'load 时装载数据、复位 half 与 bitcnt，busy 拉高。' },
        { line: 26, text: '前半位输出 ~data，切到后半。' },
        { line: 28, text: '后半位输出 data。' },
        { line: 30, text: '最后一位后半：busy 拉低、done 一拍。' },
        { line: 32, text: '否则右移、推进 bitcnt，准备下一位。' },
      ],
    },
  ],
  quiz: [
    {
      q: '按 IEEE 802.3 约定，数据 1 的曼彻斯特编码是？',
      options: ['低→高（前半0、后半1）', '高→低', '保持高'],
      answer: 0,
      explain: '前半位输出 ~data=0，后半位输出 data=1。',
    },
    {
      q: '曼彻斯特编码最主要的优点是？',
      options: ['自同步（数据流自带时钟）', '占用带宽更小', '电平更高'],
      answer: 0,
      explain: '位中间必有跳变，接收方据此恢复时钟，无需单独时钟线。',
    },
    {
      q: '相对于高低电平的中点，曼彻斯特编码的直流分量情况是？',
      options: ['无直流分量（每位 0/1 各半）', '直流很大', '取决于数据'],
      answer: 0,
      explain: '每位都由一个 0 和一个 1 组成，相对中点的平均偏移为 0，便于交流耦合。',
    },
    {
      q: '对接两个曼彻斯特系统时为什么要先确认约定？',
      options: ['IEEE 与 G.E. Thomas 两种约定电平相反', '时钟不同', '位宽不同'],
      answer: 0,
      explain: '两种约定对 1 的编码方向相反，不确认会解出全部相反的数据。',
    },
  ],
};
