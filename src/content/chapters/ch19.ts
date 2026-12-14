import type { Chapter } from '../types';

/** 第 19 章 · UART 与 SPI */
export const ch19: Chapter = {
  id: '19',
  title: 'UART 与 SPI',
  subtitle: '比较两种串行接口的发位顺序与采样时刻',
  blocks: [
    { k: 'p', t: '第 18 章把几段数据拼成了一个字。现在反过来，把一个字节从一根数据线上逐位送出，再拼回原值。收发双方必须约定两件事，先送哪一位，以及在哪一刻采样。' },
    { k: 'h2', t: 'UART：没有时钟线，靠节奏对齐' },
    {
      k: 'ul',
      items: [
        '本章一帧由**起始位 0**、8 个数据位和**停止位 1**组成。最低位（LSB）先发，空闲时线保持 1。',
        '没有时钟线，双方约定波特率。本课程约定 **OVER=4**：一个位持续 4 个 clk。',
        '从起始位开始计时，4 拍后第一个数据位开始，8 拍后结束。接收方在第 6 拍附近采样，之后每隔 4 拍采一位。',
      ],
    },
    { k: 'p', t: '发送时先装入 `sh=data`。从起始位切到第一个数据位时保留 `sh[0]`，发送完这一位才右移。否则 `0x01` 中唯一的 1 还没送出就被移走了。' },
    {
      k: 'code', label: '发送器时钟块片段 · 已在发送且 tick 数到 3',
      code: `tick <= 2'd0;                      // 每位持续 4 拍
if (state == 4'd10)
  state <= 4'd0;                   // 停止位结束，回空闲
else begin
  state <= state + 4'd1;
  // 旧 state=1 是起始位，2..9 输出 sh[0]
  if (state >= 4'd2 && state < 4'd9)
    sh <= {1'b1, sh[7:1]};         // 送完第 0..6 位，准备下一位
end`,
    },
    { k: 'lab', id: '19' },
    { k: 'p', t: '接收时用 `sh <= {rx, sh[7:1]}`。第一个数据位先放到最高位，再被后面的七位依次推到最低位。第八位采完后取出 `sh`，等停止位采到 1 才发出 `done`。' },
    { k: 'h2', t: 'SPI：有时钟线，边沿即语义' },
    {
      k: 'ul',
      items: [
        '主机拉低 **CS** 开始传输，翻转 **SCLK** 打拍子；**模式 0** 在上升沿采样、下降沿换数据。',
        '本课程约定 **HALF=2**：SCLK 每 2 个 clk 翻转一次（一个位 4 拍）。',
        '本题最高位（MSB）先发，用 `sdo <= data[7];` 装载第一位，之后每个下降沿移出下一位。',
      ],
    },
    { k: 'p', t: '同样发送 `0x01`，本章 UART 的八个数据位按时间排成 `10000000`，本章 SPI 则是 `00000001`。SPI 有独立的时钟线，接收方可以直接在指定边沿读数据。' },
  ],
  exercises: [
    {
      id: '1',
      title: 'UART 发送器',
      desc: '实现 `uart_tx`（每位 4 个 clk，即 OVER=4）：`start=1` 时装载 `data` 开始发送一帧——起始位 0、8 个数据位（**LSB 先**）、停止位 1。`txd` 空闲为 1，`busy` 发送期间为 1。',
      hints: [
        'state 编号：0=idle、1=起始位、2..9=数据位、10=停止位；tick 计到 3 换位。',
        '`txd` 组合输出：state 0/10 时为 1，state 1 时为 0，否则 `sh[0]`。',
        '在 state 2..8 的最后一拍右移 `sh <= {1\'b1, sh[7:1]};`（低位先出，高位补 1）。',
      ],
      starter: `module uart_tx (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output       txd,
  output       busy
);
  reg [3:0] state;   // 0=idle 1=start 2..9=data 10=stop
  reg [1:0] tick;
  reg [7:0] sh;

  // TODO: assign txd / busy；状态机装载-发送-回 idle

endmodule`,
      testbench: `module tb;
  reg clk, rst, start;
  reg [7:0] data;
  wire txd, busy;
  uart_tx dut(.clk(clk), .rst(rst), .start(start), .data(data), .txd(txd), .busy(busy));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1; start = 0; data = 8'h00;
    @(posedge clk); #1; rst = 0;

    if (busy == 1'b0 && txd == 1'b1) pass = pass + 1;
    else $display("FAIL: idle busy=%b txd=%b", busy, txd);

    data = 8'hA5; start = 1;
    @(negedge txd);
    start = 0;
    #1;
    if (busy == 1'b1) pass = pass + 1; else $display("FAIL: busy=%b", busy);

    repeat (2) @(posedge clk); #1;
    if (txd == 1'b0) pass = pass + 1; else $display("FAIL: start bit txd=%b", txd);

    for (i = 0; i < 8; i = i + 1) begin
      repeat (4) @(posedge clk); #1;
      if (txd === data[i]) pass = pass + 1;
      else $display("FAIL: bit %0d txd=%b", i, txd);
    end

    repeat (4) @(posedge clk); #1;
    if (txd == 1'b1) pass = pass + 1; else $display("FAIL: stop bit txd=%b", txd);
    repeat (2) @(posedge clk); #1;
    if (busy == 1'b0) pass = pass + 1; else $display("FAIL: after stop busy=%b", busy);

    if (pass == 13) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module uart_tx (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output       txd,
  output       busy
);
  reg [3:0] state;   // 0=idle 1=start 2..9=data 10=stop
  reg [1:0] tick;
  reg [7:0] sh;

  assign txd  = (state == 4'd0 || state == 4'd10) ? 1'b1 :
                (state == 4'd1) ? 1'b0 : sh[0];
  assign busy = (state != 4'd0);

  always @(posedge clk) begin
    if (rst) begin
      state <= 4'd0; tick <= 2'd0; sh <= 8'hFF;
    end else if (state == 4'd0) begin
      if (start) begin
        sh <= data; state <= 4'd1; tick <= 2'd0;
      end
    end else if (tick == 2'd3) begin
      tick <= 2'd0;
      if (state == 4'd10)
        state <= 4'd0;
      else begin
        if (state >= 4'd2 && state < 4'd9)
          sh <= {1'b1, sh[7:1]};
        state <= state + 4'd1;
      end
    end else
      tick <= tick + 2'd1;
  end
endmodule`,
      explain: [
        { line: 13, text: 'txd 组合输出：idle/停止位为 1，起始位为 0，数据位输出 sh[0]。' },
        { line: 15, text: 'busy：非 idle 即忙。' },
        { line: 22, text: 'start 时装载 data 到移位寄存器、进入起始位。' },
        { line: 24, text: 'tick 每 4 拍（OVER=4）走一个位。' },
        { line: 30, text: '数据位右移，**LSB 先出**，高位补 1。' },
        { line: 27, text: '停止位结束后回 idle。' },
      ],
      steps: [
        {
          title: '定义状态与位计数',
          text: 'state 0=idle、1=start、2..9=data、10=stop；tick 计 0..3。',
        },
        {
          title: '写 txd 组合输出',
          text: '按状态输出 1/0/数据位，busy = state != 0。',
        },
        {
          title: '写状态机',
          text: 'idle 等 start 装载；每 4 拍推进一位，数据位右移；stop 后回 idle。',
        },
      ],
    },
    {
      id: '2',
      title: 'UART 接收器（环回测试）',
      desc: '实现 `uart_rx`（OVER=4）：空闲时检测到 `rx=0` 进入接收，在**位中点**采样，8 位收齐、停止位正确时 `done` 拉高一拍、`data` 给出结果（LSB 先收）。测试台内置了上一题的发送器做环回。',
      hints: [
        'state：0=idle、1=sync（先等 2 拍，再进入 data 计时）、2=data、3=stop。',
        'data 态在 `tick == 2` 采样：`sh <= {rx, sh[7:1]};`（右移入高位，最先收到的位最终落在最低位）。',
        'bitcnt 记已收位数，第 8 位收完（tick==3 且 bitcnt==7）把 sh 存进 data，转 stop。',
        'stop 态 `tick == 2` 时若 rx 为 1 则 done 一拍；`done` 默认每拍清 0。',
      ],
      starter: `module uart_rx (
  input        clk,
  input        rst,
  input        rx,
  output reg [7:0] data,
  output reg       done
);
  reg [2:0] state;   // 0=idle 1=sync 2=data 3=stop
  reg [1:0] tick;
  reg [3:0] bitcnt;
  reg [7:0] sh;

  // TODO: idle 检测起始位；sync 等 2 拍；data 位中点采样 + 计数；
  // TODO: stop 校验后 done 一拍

endmodule`,
      testbench: `// 测试台自带一个标准发送器做环回
module uart_tx (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output       txd,
  output       busy
);
  reg [3:0] state;
  reg [1:0] tick;
  reg [7:0] sh;

  assign txd  = (state == 4'd0 || state == 4'd10) ? 1'b1 :
                (state == 4'd1) ? 1'b0 : sh[0];
  assign busy = (state != 4'd0);

  always @(posedge clk) begin
    if (rst) begin
      state <= 4'd0; tick <= 2'd0; sh <= 8'hFF;
    end else if (state == 4'd0) begin
      if (start) begin
        sh <= data; state <= 4'd1; tick <= 2'd0;
      end
    end else if (tick == 2'd3) begin
      tick <= 2'd0;
      if (state == 4'd10)
        state <= 4'd0;
      else begin
        if (state >= 4'd2 && state < 4'd9)
          sh <= {1'b1, sh[7:1]};
        state <= state + 4'd1;
      end
    end else
      tick <= tick + 2'd1;
  end
endmodule

module tb;
  reg clk, rst, start;
  reg [7:0] txdata;
  wire txd, busy;
  wire [7:0] rxdata;
  wire done;

  uart_tx tx(.clk(clk), .rst(rst), .start(start), .data(txdata), .txd(txd), .busy(busy));
  uart_rx dut(.clk(clk), .rst(rst), .rx(txd), .data(rxdata), .done(done));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; start = 0; txdata = 8'h00;
    @(posedge clk); #1; rst = 0;

    txdata = 8'hA5; start = 1;
    @(posedge clk); #1;
    @(posedge clk); #1; start = 0;
    @(posedge done); #1;
    if (rxdata === 8'hA5) pass = pass + 1;
    else $display("FAIL: A5 got=%0d", rxdata);

    start = 1; txdata = 8'h3C;
    @(posedge clk); #1;
    @(posedge clk); #1;
    @(posedge clk); #1; start = 0;
    @(posedge done); #1;
    if (rxdata === 8'h3C) pass = pass + 1;
    else $display("FAIL: 3C got=%0d", rxdata);

    if (pass == 2) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module uart_rx (
  input        clk,
  input        rst,
  input        rx,
  output reg [7:0] data,
  output reg       done
);
  reg [2:0] state;   // 0=idle 1=sync 2=data 3=stop
  reg [1:0] tick;
  reg [3:0] bitcnt;
  reg [7:0] sh;

  always @(posedge clk) begin
    if (rst) begin
      state <= 3'd0; tick <= 2'd0; bitcnt <= 4'd0;
      sh <= 8'd0; data <= 8'd0; done <= 1'b0;
    end else begin
      done <= 1'b0;
      case (state)
        3'd0:
          if (rx == 1'b0) begin
            state <= 3'd1; tick <= 2'd0;
          end
        3'd1: begin
          if (tick == 2'd1) begin
            state <= 3'd2; tick <= 2'd0; bitcnt <= 4'd0;
          end else
            tick <= tick + 2'd1;
        end
        3'd2: begin
          if (tick == 2'd2)
            sh <= {rx, sh[7:1]};
          if (tick == 2'd3) begin
            tick <= 2'd0;
            if (bitcnt == 4'd7) begin
              data <= sh;
              state <= 3'd3;
            end else
              bitcnt <= bitcnt + 4'd1;
          end else
            tick <= tick + 2'd1;
        end
        default: begin
          if (tick == 2'd2)
            done <= (rx == 1'b1);
          if (tick == 2'd3)
            state <= 3'd0;
          else
            tick <= tick + 2'd1;
        end
      endcase
    end
  end
endmodule`,
      explain: [
        { line: 8, text: '四个状态：空闲 → 同步 → 收数据 → 校验停止位。' },
        { line: 9, text: '`tick` 是位内计数 0..3：一个位持续 4 拍（OVER=4）。' },
        { line: 10, text: '`bitcnt` 记已经收了几位（0..7）。' },
        { line: 11, text: '`sh` 是接收移位寄存器，收满 8 位后一次性交给 `data`。' },
        { line: 18, text: '`done` 默认每拍清 0——单拍脉冲的固定套路。' },
        { line: 21, text: '空闲态看到 `rx=0`（起始位下降沿）就开始接收。' },
        { line: 25, text: '同步态再等 2 拍：随后进入 data 态，等到 tick==2 才采第一个数据位。' },
        { line: 31, text: '**位中点采样**：`tick==2` 时读 `rx`，错开半位抗抖动。' },
        { line: 32, text: '右移入高位：最先收到的位一路被推到最低位，正好对应 LSB 先收。' },
        { line: 35, text: '`bitcnt==7` 且这一位结束，说明 8 位收齐了。' },
        { line: 36, text: '把移位寄存器整体存进 `data`。' },
        { line: 37, text: '进入停止位校验。' },
        { line: 44, text: '停止位同样在中点检查。' },
        { line: 45, text: '停止位为 1 才算一帧有效，`done` 拉高一拍；为 0 则这一帧被丢弃。' },
        { line: 47, text: '一个位结束后回到空闲，等下一个起始位。' },
      ],
      expectedWave: '`rx` 出现起始位后，接收器经过同步态后在 data 态的 tick==2 采第一位，之后每 4 拍采一位；8 位收齐且停止位为 1 的那一拍 `done=1`、`data` 给出收到的字节（发 `8\'hA5` 收到 `8\'hA5`）；`done` 只维持一拍。',
    },
    {
      id: '3',
      title: 'SPI 主发送器（模式 0）',
      desc: '实现 `spi_tx`（HALF=2，SCLK 每 2 拍翻转）：`start=1` 时拉低 `cs`、装载数据 **MSB 先**发。8 个上升沿发完，拉回 `cs`。模式 0：下降沿换数据、上升沿采样。',
      hints: [
        '装载：`sh <= data; sdo <= data[7]; cs <= 0;`',
        '`cnt` 计 HALF 拍翻转 sclk；**sclk 下降沿**（sclk 当前是 1）时移出下一位：`sh <= {sh[6:0], 1\'b0}; sdo <= sh[6];`',
        '发完 8 位（bitcnt==7 后再遇下降沿）拉高 cs 结束。',
      ],
      starter: `module spi_tx (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output reg   cs,
  output reg   sclk,
  output reg   sdo,
  output       busy
);
  reg [1:0] cnt;
  reg [2:0] bitcnt;
  reg [7:0] sh;

  // TODO: idle 装载；发送中每 HALF 拍翻转 sclk；下降沿移位/结束

endmodule`,
      testbench: `module tb;
  reg clk, rst, start;
  reg [7:0] data;
  wire cs, sclk, sdo, busy;
  spi_tx dut(.clk(clk), .rst(rst), .start(start), .data(data), .cs(cs), .sclk(sclk), .sdo(sdo), .busy(busy));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1; start = 0; data = 8'h00;
    @(posedge clk); #1; rst = 0;

    if (cs == 1'b1 && sclk == 1'b0 && busy == 1'b0) pass = pass + 1;
    else $display("FAIL: idle cs=%b sclk=%b", cs, sclk);

    data = 8'hB7; start = 1;
    @(negedge cs);
    start = 0;

    for (i = 0; i < 8; i = i + 1) begin
      @(posedge sclk);
      if (sdo === data[7-i]) pass = pass + 1;
      else $display("FAIL: bit %0d sdo=%b", i, sdo);
    end
    @(posedge cs); #1;
    if (busy == 1'b0) pass = pass + 1; else $display("FAIL: after busy=%b", busy);

    if (pass == 10) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module spi_tx (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output reg   cs,
  output reg   sclk,
  output reg   sdo,
  output       busy
);
  reg [1:0] cnt;
  reg [2:0] bitcnt;
  reg [7:0] sh;

  assign busy = (cs == 1'b0);

  always @(posedge clk) begin
    if (rst) begin
      cs <= 1'b1; sclk <= 1'b0; sdo <= 1'b0;
      cnt <= 2'd0; bitcnt <= 3'd0; sh <= 8'd0;
    end else if (cs) begin
      if (start) begin
        sh <= data; sdo <= data[7];
        cs <= 1'b0; sclk <= 1'b0; cnt <= 2'd0; bitcnt <= 3'd0;
      end
    end else begin
      if (cnt == 2'd1) begin
        cnt <= 2'd0;
        sclk <= ~sclk;
        if (sclk) begin
          if (bitcnt == 3'd7)
            cs <= 1'b1;
          else begin
            sh <= {sh[6:0], 1'b0};
            sdo <= sh[6];
            bitcnt <= bitcnt + 3'd1;
          end
        end
      end else
        cnt <= cnt + 2'd1;
    end
  end
endmodule`,
      explain: [
        { line: 15, text: 'busy：cs 拉低即忙。' },
        { line: 23, text: 'start 时装载数据，sdo 先放最高位，cs 拉低。' },
        { line: 29, text: '每 HALF=2 拍翻转一次 sclk。' },
        { line: 30, text: 'sclk 当前为 1 时翻转即下降沿，模式 0 在下降沿换数据。' },
        { line: 34, text: '左移、输出下一位，**MSB 先**。' },
        { line: 32, text: '发完 8 位拉高 cs，结束传输。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'UART 一帧的位顺序是？',
      options: ['起始位0 + 8 数据位(LSB先) + 停止位1', '8 数据位 + 时钟', '停止位 + 起始位'],
      answer: 0,
      explain: 'UART 空闲为 1，起始位拉低，数据低位先发，最后停止位回到 1。',
    },
    {
      q: 'UART 没有时钟线，收发双方靠什么对齐？',
      options: ['约定波特率，接收机在位中点采样', '靠 CS 信号', '靠数据线编号'],
      answer: 0,
      explain: '每位固定 OVER 个 clk，检测起始位后错开半位、在中点采样最抗抖动。',
    },
    {
      q: 'SPI 模式 0 中，数据在哪个边沿改变、哪个边沿采样？',
      options: ['下降沿改变、上升沿采样', '上升沿改变、下降沿采样', '都在上升沿'],
      answer: 0,
      explain: '模式 0：CPOL=0、CPHA=0，下降沿换好数据，上升沿稳定采样。',
    },
    {
      q: 'SPI 与 UART 的一个关键区别是？',
      options: ['SPI 有独立时钟线 SCLK 且用 CS 片选，UART 没有时钟线', 'SPI 是并行的', 'UART 更快'],
      answer: 0,
      explain: 'SPI 四根线（CS/SCLK/MOSI/MISO），靠时钟同步；UART 靠约定波特率。',
    },
  ],
};
