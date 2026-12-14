import type { Chapter } from '../types';

/** 第 22 章 · 综合挑战与模块互连 */
export const ch22: Chapter = {
  id: '22',
  title: '综合挑战与模块互连',
  subtitle: '从售货机的出货脉冲到 UART 回声和正交编码器',
  blocks: [
    { k: 'p', t: '上一章的密码锁解锁后一直保持高电平。售货机也会记住进度，但每次只应出一件货，输出应该保持多久？' },
    { k: 'h2', t: '余额与出货脉冲' },
    { k: 'p', t: '`credit` 保存余额。仅在 `coin_valid=1` 时，用旧余额加本次投币。若已有 10 元又投入 10 元，总额 20 元，达到售价 15 元，`dispense` 和 `change` 同时拉高一拍，余额清零。' },
    {
      k: 'note',
      tone: 'warn',
      title: '脉冲输出的套路',
      t: '像 `dispense` 这种"拉高一拍"的信号，写法固定：动作拍 `<= 1`，**其余所有分支 `<= 0`**。漏掉任何一个清零分支，脉冲就变成电平，下游会被触发多次。',
    },
    { k: 'lab', id: '22' },
    { k: 'h2', t: 'UART 回声 · 一条数据线和一个启动信号' },
    { k: 'p', t: '回到第 01 章的 `.端口名(外部信号)`。这次连接第 19 章的收发器。和 `n1`、`n2` 一样，`rdata` 和 `rdone` 都是顶层模块内部的连线。' },
    {
      k: 'code', label: 'echo_top 内部 · 追踪数据与控制信号',
      code: `wire [7:0] rdata;
wire rdone;
uart_rx rx_i (.clk(clk), .rst(rst), .rx(rx),
              .data(rdata), .done(rdone));   // 收到的字节和完成脉冲
uart_tx tx_i (.clk(clk), .rst(rst),
              .data(rdata), .start(rdone),  // 数据原样送回，完成脉冲触发发送
              .txd(txd), .busy(busy));`,
    },
    { k: 'p', t: '例如收到 `A5`，接收器拉高 `rdone`，空闲的发送器在下一个上升沿装入 `rdata=A5`。本题发送器有空接收这个脉冲。如果它仍忙，直接连线会丢掉这个请求，可以用第 18 章的 FIFO 暂存。' },
    { k: 'h2', t: '正交编码器 · 从两路信号判断方向' },
    { k: 'p', t: '先用第 11 章的方法保存上次的 `a`，只在 `a=1` 且旧值为 0 的上升沿计数。此时若 `b=0` 就加一，`b=1` 就减一。按住高电平不会连续计数。' },
    {
      k: 'p',
      t: '完成这三题就走完了工程实践阶段。接下来还有五章实际应用挑战，从信号发生器到数字滤波器。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: '自动售货机',
      desc: '实现 `vending`：可乐 15 元，只收 5 元与 10 元硬币（`coin_valid=1` 拍表示投入面值 `coin`）。余额达到 15：出货 `dispense`（单拍脉冲）、`credit` 清零；恰好 20 时 `change` 同拍找零。不足则累加余额。',
      hints: [
        'coin_valid 拍先判断：`credit + coin >= 5\'d15` 就三件套：`dispense <= 1\'b1; change <= (credit + coin == 5\'d20); credit <= 5\'d0;`。',
        '不足则 `credit <= credit + coin;`。',
        'dispense / change 是单拍脉冲：其余**所有**分支都要把它们清 0。',
      ],
      starter: `module vending (
  input        clk, rst,
  input        coin_valid,
  input  [3:0] coin,
  output reg       dispense,
  output reg       change,
  output reg [4:0] credit
);
  // TODO: coin_valid 拍判断出货或累加；其余拍清脉冲

endmodule`,
      testbench: `module tb;
  reg clk, rst, coin_valid;
  reg [3:0] coin;
  wire dispense, change;
  wire [4:0] credit;

  vending dut(.clk(clk), .rst(rst), .coin_valid(coin_valid), .coin(coin),
              .dispense(dispense), .change(change), .credit(credit));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; coin_valid = 0; coin = 4'd0;
    @(posedge clk); #1;
    rst = 0;

    // 投 5：余额 5
    @(negedge clk); coin_valid = 1; coin = 4'd5;
    @(posedge clk); #1; coin_valid = 0;
    if (credit == 5'd5 && dispense == 1'b0) pass = pass + 1;
    else $display("FAIL: 5 credit=%0d", credit);

    // 投 10：满 15 出货
    @(negedge clk); coin_valid = 1; coin = 4'd10;
    @(posedge clk); #1; coin_valid = 0;
    if (dispense == 1'b1 && credit == 5'd0 && change == 1'b0) pass = pass + 1;
    else $display("FAIL: 15 d=%b c=%0d ch=%b", dispense, credit, change);

    // 下一拍脉冲收回
    @(posedge clk); #1;
    if (dispense == 1'b0) pass = pass + 1;
    else $display("FAIL: pulse d=%b", dispense);

    // 投 10：余额 10
    @(negedge clk); coin_valid = 1; coin = 4'd10;
    @(posedge clk); #1; coin_valid = 0;
    if (credit == 5'd10) pass = pass + 1;
    else $display("FAIL: 10 credit=%0d", credit);

    // 再投 10：满 20 出货 + 找零
    @(negedge clk); coin_valid = 1; coin = 4'd10;
    @(posedge clk); #1; coin_valid = 0;
    if (dispense == 1'b1 && change == 1'b1) pass = pass + 1;
    else $display("FAIL: 20 d=%b ch=%b", dispense, change);

    // 5 + 5 + 5：满 15 出货、无找零
    @(negedge clk); coin_valid = 1; coin = 4'd5;
    @(posedge clk); #1;
    @(negedge clk); coin = 4'd5;
    @(posedge clk); #1;
    @(negedge clk); coin = 4'd5;
    @(posedge clk); #1; coin_valid = 0;
    if (dispense == 1'b1 && change == 1'b0) pass = pass + 1;
    else $display("FAIL: 555 d=%b ch=%b", dispense, change);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module vending (
  input        clk, rst,
  input        coin_valid,
  input  [3:0] coin,
  output reg       dispense,
  output reg       change,
  output reg [4:0] credit
);
  always @(posedge clk) begin
    if (rst) begin
      credit   <= 5'd0;
      dispense <= 1'b0;
      change   <= 1'b0;
    end else if (coin_valid) begin
      if (credit + coin >= 5'd15) begin
        dispense <= 1'b1;
        change   <= (credit + coin == 5'd20);
        credit   <= 5'd0;
      end else begin
        credit   <= credit + coin;
        dispense <= 1'b0;
        change   <= 1'b0;
      end
    end else begin
      dispense <= 1'b0;
      change   <= 1'b0;
    end
  end
endmodule`,
      explain: [
        { line: 15, text: '余额加本次硬币 ≥ 15，满足出货条件。' },
        { line: 16, text: 'dispense 拉高一拍出货。' },
        { line: 17, text: '恰好 20 时 change 拉高找零（多投 5）。' },
        { line: 18, text: '出货后余额清零。' },
        { line: 20, text: '不足则累加余额。' },
        { line: 25, text: '**关键**：无投币拍也要把脉冲清 0，否则变成电平会被触发多次。' },
      ],
      steps: [
        {
          title: '维护余额',
          text: 'credit 寄存器累加硬币面值，出货后清零。',
        },
        {
          title: '判断出货与找零',
          text: '≥15 出货，恰好 20 找零。',
        },
        {
          title: '脉冲清零',
          text: 'dispense/change 动作拍置 1，其余所有分支清 0。',
        },
      ],
    },
    {
      id: '2',
      title: 'UART 回声电路（顶层集成）',
      desc: '用第 01 章的命名端口连接完成**顶层集成**。`uart_rx` 与 `uart_tx` 已原样给出（第 19 章的作品），在 `echo_top` 里例化两者并连线：收到一个字节，原样发回去（`done` 直连 `start`）。',
      hints: [
        '顶层两条内部线：`wire [7:0] rdata; wire rdone;`。',
        '`uart_rx rx_i (.clk(clk), .rst(rst), .rx(rx), .data(rdata), .done(rdone));`',
        '`uart_tx tx_i (.clk(clk), .rst(rst), .start(rdone), .data(rdata), .txd(txd), .busy(busy));`',
      ],
      starter: `// 这两块是你在第 19 章的作品，原封不动搬来了
module uart_tx (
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
endmodule

module uart_rx (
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
endmodule

// TODO: 顶层回声电路
module echo_top (
  input        clk,
  input        rst,
  input        rx,
  output       txd,
  output       busy
);
  wire [7:0] rdata;
  wire rdone;

  // TODO: 例化 uart_rx 和 uart_tx，done 接 start

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg rx;
  wire txd, busy;

  echo_top dut(.clk(clk), .rst(rst), .rx(rx), .txd(txd), .busy(busy));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  reg [7:0] data;
  initial begin
    clk = 0; rst = 1; rx = 1;
    @(posedge clk); #1; rst = 0;

    // 手动在 rx 上打一帧 0x96（起始位 + LSB 先 + 停止位）
    data = 8'h96;
    @(negedge clk); rx = 0;
    repeat (4) @(posedge clk); #1;
    for (i = 0; i < 8; i = i + 1) begin
      rx = data[i];
      repeat (4) @(posedge clk); #1;
    end
    rx = 1;
    repeat (2) @(posedge clk); #1;
    @(negedge txd);                    // 捕获回声的起始位

    repeat (2) @(posedge clk); #1;
    if (txd == 1'b0) pass = pass + 1;
    else $display("FAIL: echo start txd=%b", txd);
    for (i = 0; i < 8; i = i + 1) begin
      repeat (4) @(posedge clk); #1;
      if (txd === data[i]) pass = pass + 1;
      else $display("FAIL: bit %0d txd=%b", i, txd);
    end
    repeat (4) @(posedge clk); #1;
    if (txd == 1'b1) pass = pass + 1;
    else $display("FAIL: echo stop txd=%b", txd);
    repeat (2) @(posedge clk); #1;
    if (busy == 1'b0) pass = pass + 1;
    else $display("FAIL: idle busy=%b", busy);

    if (pass == 11) $display("ALL TESTS PASSED");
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
endmodule

module uart_rx (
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
endmodule

module echo_top (
  input        clk,
  input        rst,
  input        rx,
  output       txd,
  output       busy
);
  wire [7:0] rdata;
  wire rdone;

  uart_rx rx_i (.clk(clk), .rst(rst), .rx(rx), .data(rdata), .done(rdone));
  uart_tx tx_i (.clk(clk), .rst(rst), .start(rdone), .data(rdata), .txd(txd), .busy(busy));

endmodule`,
      explain: [
        { line: 100, text: '两条内部线：接收到的字节 `rdata`，以及接收完成脉冲 `rdone`。' },
        { line: 103, text: '例化接收器：外部 `rx` 进，内部 `rdata` / `rdone` 出。' },
        { line: 104, text: '**核心**：把 `rdone` 直接接到发送器的 `start`——收完即发，一行状态机都不用写；`busy` 直接引到顶层输出。' },
      ],
      expectedWave: '`rx` 上打来一帧 `8\'h96`（起始位 0、LSB 先、停止位 1）；接收器收完给出 `done` 一拍，`txd` 随即出现同样的起始位、8 个数据位与停止位；发完后 `busy` 回 0。',
    },
    {
      id: '3',
      title: '正交编码器计数器',
      desc: '实现 `quad`：检测 `a` 的**上升沿**（本拍 `a==1` 且上一拍为 0），此时若 `b==0` 正转：`cnt+1`、`dir=0`；若 `b==1` 反转：`cnt-1`、`dir=1`。其余拍 `cnt` 保持。',
      hints: [
        '每拍无条件保存上一拍：`a_prev <= a;`（放在 if 外面）。',
        '上升沿条件：`if (a == 1\'b1 && a_prev == 1\'b0)`。',
        'dir 只在计数的拍更新，其余拍保持。',
      ],
      starter: `module quad (
  input      clk, rst,
  input      a, b,
  output reg [3:0] cnt,
  output reg      dir
);
  reg a_prev;

  // TODO: 检测 a 上升沿，按 b 决定加减与方向

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  reg a, b;
  wire [3:0] cnt;
  wire dir;

  quad dut(.clk(clk), .rst(rst), .a(a), .b(b), .cnt(cnt), .dir(dir));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  initial begin
    clk = 0; rst = 1; a = 0; b = 0;
    @(posedge clk); #1;
    rst = 0;
    if (cnt == 4'd0) pass = pass + 1;
    else $display("FAIL: reset cnt=%0d", cnt);

    // 正转 3 步
    for (i = 0; i < 3; i = i + 1) begin
      @(negedge clk); a = 1;
      @(negedge clk); a = 0;
    end
    @(posedge clk); #1;
    if (cnt == 4'd3 && dir == 1'b0) pass = pass + 1;
    else $display("FAIL: fwd cnt=%0d dir=%b", cnt, dir);

    // b=1 后反转 1 步
    @(negedge clk); b = 1; a = 1;
    @(negedge clk); a = 0;
    @(posedge clk); #1;
    if (cnt == 4'd2 && dir == 1'b1) pass = pass + 1;
    else $display("FAIL: rev cnt=%0d dir=%b", cnt, dir);

    if (pass == 3) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module quad (
  input      clk, rst,
  input      a, b,
  output reg [3:0] cnt,
  output reg      dir
);
  reg a_prev;

  always @(posedge clk) begin
    if (rst) begin
      cnt    <= 4'd0;
      dir    <= 1'b0;
      a_prev <= 1'b0;
    end else begin
      if (a == 1'b1 && a_prev == 1'b0) begin
        if (b == 1'b0) begin
          cnt <= cnt + 4'd1;
          dir <= 1'b0;
        end else begin
          cnt <= cnt - 4'd1;
          dir <= 1'b1;
        end
      end
      a_prev <= a;
    end
  end
endmodule`,
      explain: [
        { line: 15, text: 'a 上升沿：本拍 a=1、上一拍 a_prev=0。' },
        { line: 16, text: '上升沿时 b=0 为正转，加计数。' },
        { line: 19, text: 'b=1 为反转，减计数。' },
        { line: 24, text: '**每拍无条件**保存 a，才能在下一拍比较出边沿。' },
      ],
    },
  ],
  quiz: [
    {
      q: '自动售货机里 credit（余额）应该用什么类型？',
      options: ['reg（需要在时钟沿更新/保持）', 'wire', 'integer'],
      answer: 0,
      explain: '余额要在投币时累加、出货后清零并保持，必须是寄存器。',
    },
    {
      q: 'dispense 这类「拉高一拍」的信号，最容易犯的错是？',
      options: ['漏掉其余分支的清零，脉冲变成电平', '位宽不够', '用了阻塞赋值'],
      answer: 0,
      explain: '所有非动作分支都要清 0，否则下游会被触发多次。',
    },
    {
      q: 'UART 回声电路中，rx 的 done 与 tx 的 start 如何连？',
      options: ['直接相连，收完即发', '中间加计数器', '不连'],
      answer: 0,
      explain: 'done 是单拍脉冲，正好作为 start，无需额外状态机，是 IP 复用的典型。',
    },
    {
      q: '正交编码器判断方向的依据是？',
      options: ['A 相上升沿时 B 相的电平', '时钟频率', 'A 相的占空比'],
      answer: 0,
      explain: 'A 上升沿时 B=0 为正转、B=1 为反转，这是正交解码的基本原理。',
    },
  ],
};
