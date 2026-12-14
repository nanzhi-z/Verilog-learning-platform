import type { Chapter } from '../types';

/** 第 18 章 · FIFO 与数据流 */
export const ch18: Chapter = {
  id: '18',
  title: 'FIFO 与数据流',
  subtitle: '缓冲与节拍：让生产者和消费者速度不同也能合作',
  blocks: [
    { k: 'p', t: '上一章由外部给出读写地址。现在要求先写入的数据先读出，改由电路自己维护两个地址。这就是**先进先出队列（FIFO）**。本章读写共用同一个时钟。' },
    { k: 'h2', t: '先判断能否读写，再移动指针' },
    {
      k: 'p',
      t: 'FIFO 的三件套：**写指针 `wptr`**（写到哪了）、**读指针 `rptr`**（读到哪了）、**计数 `count`**（还剩多少没读）。读写都在指针处转圈，回绕后自然复用同一片存储。',
    },
    { k: 'p', t: '4 个位置用 2 位指针就够了，3 再加 1 自然回到 0。但 `count` 要能表示 0 到 4，需要 3 位。像第 17 章一样，用 `case` 在 `mem0` 到 `mem3` 中选择一格。先判断这次操作能否成功，再更新指针和数量。' },
    {
      k: 'code', label: 'FIFO 内部 · 用沿前状态决定能否读写',
      code: `wire push, pop;
assign full  = (count == 3'd4);
assign empty = (count == 3'd0);
assign push  = we && !full;   // 写成功才推进 wptr
assign pop   = re && !empty;  // 读成功才推进 rptr

always @(posedge clk) begin
  if (rst) count <= 3'd0;
  else case ({push, pop})
    2'b10: count <= count + 3'd1;  // 只写
    2'b01: count <= count - 3'd1;  // 只读
    default: count <= count;       // 都成功或都没发生
  endcase
end`,
    },
    { k: 'p', t: '同时请求读写时，若队列为 `[7, 8]`，写入 9 会读出 7，剩下 `[8, 9]`。若沿前已满，则只读不写；若沿前为空，则只写不读。下面分别在这三种情况下试一次。' },
    { k: 'lab', id: '18' },
    { k: 'h2', t: '数据打包与乒乓缓冲' },
    { k: 'p', t: '**打包器**把第 17 章每次移入的 1 位改成 4 位。每次 `in_valid=1` 时执行 `dout <= {dout[11:0], din}`。依次收 `A、5、C、3`，第 4 次把旧值的低 12 位 `A5C` 和当前输入 `3` 拼成 `A5C3`，同一拍 `done` 变高。' },
    { k: 'p', t: '**乒乓双缓冲**只用一个选择位。先写 A、读 B，即使 A 在变化，读端也能稳定地看 B。收到 `swap` 后交换角色，读端才看见刚写好的 A。' },
  ],
  exercises: [
    {
      id: '1',
      title: '4 深 4 位 FIFO',
      desc: '实现同步 FIFO：`we=1` 且未满时写入 `wdata`；`re=1` 且非空时读出（同步读，接受请求的上升沿后 `rdata` 更新）。`full`/`empty` 指示状态。',
      hints: [
        '存储用 4 个独立寄存器 `mem0..mem3`，`case (wptr)` 选择写入哪个——本课程子集不支持存储器数组。',
        '读也是 `case (rptr)`，读出值存进 `rdata`（同步弹出）。',
        'count 在读写都成功时不变，只写加一，只读减一。',
      ],
      starter: `module fifo4 (
  input        clk, rst,
  input        we, re,
  input  [3:0] wdata,
  output reg [3:0] rdata,
  output       full, empty
);
  reg [3:0] mem0, mem1, mem2, mem3;
  reg [1:0] wptr, rptr;
  reg [2:0] count;

  // TODO: 写 case (wptr) 选择写入；读 case (rptr) 弹出到 rdata
  // TODO: count 加减；full / empty

endmodule`,
      testbench: `module tb;
  reg clk, rst, we, re;
  reg [3:0] wdata;
  wire [3:0] rdata;
  wire full, empty;
  fifo4 dut(.clk(clk), .rst(rst), .we(we), .re(re), .wdata(wdata), .rdata(rdata), .full(full), .empty(empty));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; we = 0; re = 0; wdata = 0;
    @(posedge clk); #1;
    if (empty == 1'b1 && full == 1'b0) pass = pass + 1;
    else $display("FAIL: reset e=%b f=%b", empty, full);
    rst = 0;

    // 写满 1,2,3,4
    we = 1;
    wdata = 4'd1; @(posedge clk); #1;
    wdata = 4'd2; @(posedge clk); #1;
    wdata = 4'd3; @(posedge clk); #1;
    wdata = 4'd4; @(posedge clk); #1;
    we = 0;
    if (full == 1'b1 && empty == 1'b0) pass = pass + 1;
    else $display("FAIL: full f=%b", full);

    // 满了再写应被忽略
    we = 1; wdata = 4'd9;
    @(posedge clk); #1;
    we = 0;
    if (full == 1'b1) pass = pass + 1;
    else $display("FAIL: still full f=%b", full);

    // 读 4 个，顺序 1,2,3,4
    re = 1;
    @(posedge clk); #1;
    if (rdata === 4'd1) pass = pass + 1; else $display("FAIL: r1=%0d", rdata);
    @(posedge clk); #1;
    if (rdata === 4'd2) pass = pass + 1; else $display("FAIL: r2=%0d", rdata);
    @(posedge clk); #1;
    if (rdata === 4'd3) pass = pass + 1; else $display("FAIL: r3=%0d", rdata);
    @(posedge clk); #1;
    re = 0;
    if (rdata === 4'd4) pass = pass + 1; else $display("FAIL: r4=%0d", rdata);
    if (empty == 1'b1) pass = pass + 1;
    else $display("FAIL: empty e=%b", empty);

    // 写 7,8 后同时读写
    we = 1; wdata = 4'd7;
    @(posedge clk); #1;
    wdata = 4'd8;
    @(posedge clk); #1;
    we = 1; re = 1; wdata = 4'd9;
    @(posedge clk); #1;
    we = 0; re = 0;
    if (rdata === 4'd7) pass = pass + 1; else $display("FAIL: sim rw=%0d", rdata);

    re = 1;
    @(posedge clk); #1;
    if (rdata === 4'd8) pass = pass + 1; else $display("FAIL: r8=%0d", rdata);
    @(posedge clk); #1;
    re = 0;
    if (rdata === 4'd9) pass = pass + 1; else $display("FAIL: r9=%0d", rdata);
    if (empty == 1'b1) pass = pass + 1;
    else $display("FAIL: empty2 e=%b", empty);

    if (pass == 12) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module fifo4 (
  input        clk, rst,
  input        we, re,
  input  [3:0] wdata,
  output reg [3:0] rdata,
  output       full, empty
);
  reg [3:0] mem0, mem1, mem2, mem3;
  reg [1:0] wptr, rptr;
  reg [2:0] count;

  assign full  = (count == 3'd4);
  assign empty = (count == 3'd0);

  always @(posedge clk) begin
    if (rst) begin
      wptr <= 0; rptr <= 0; count <= 0; rdata <= 0;
      mem0 <= 0; mem1 <= 0; mem2 <= 0; mem3 <= 0;
    end else begin
      if (we && !full) begin
        case (wptr)
          2'd0: mem0 <= wdata;
          2'd1: mem1 <= wdata;
          2'd2: mem2 <= wdata;
          default: mem3 <= wdata;
        endcase
        wptr <= wptr + 2'd1;
      end
      if (re && !empty) begin
        case (rptr)
          2'd0: rdata <= mem0;
          2'd1: rdata <= mem1;
          2'd2: rdata <= mem2;
          default: rdata <= mem3;
        endcase
        rptr <= rptr + 2'd1;
      end
      if (we && !full && re && !empty) count <= count;
      else if (we && !full) count <= count + 3'd1;
      else if (re && !empty) count <= count - 3'd1;
    end
  end
endmodule`,
      explain: [
        { line: 12, text: 'full/empty 完全由计数 count 决定，不必比较指针。' },
        { line: 20, text: '**写**：未满时按写指针 wptr 选存储单元写入，指针加一。' },
        { line: 29, text: '**读**：非空时按读指针 rptr 选单元送到 rdata（该上升沿后有效），指针加一。' },
        { line: 38, text: '同时读写 count 不变；只写加一、只读减一。' },
      ],
      steps: [
        {
          title: '建存储与指针',
          text: '4 个独立寄存器 + 写指针 wptr、读指针 rptr、计数 count。',
        },
        {
          title: '写逻辑',
          text: 'we 且 !full 时按 wptr 写入并推进指针。',
        },
        {
          title: '读逻辑',
          text: 're 且 !empty 时按 rptr 弹出到 rdata 并推进指针。',
        },
        {
          title: '更新 count 与标志',
          text: '读写同时发生时 count 不变；full = count==4、empty = count==0。',
        },
      ],
    },
    {
      id: '2',
      title: '串行打包器',
      desc: '实现 nibble 打包器：`in_valid` 时收一个 4 位 `din`，收满 4 个后 `done` 拉高一拍，`dout` 输出 16 位结果（**先收的在高位**）。',
      hints: [
        '左移拼接：`dout <= {dout[11:0], din};`',
        'state 计到 3 的那次收数正好是第 4 个：置 done、清零计数。',
        'done 默认每拍清 0，只有完成拍置 1（单拍脉冲）。',
      ],
      starter: `module pack16 (
  input        clk, rst,
  input        in_valid,
  input  [3:0] din,
  output reg [15:0] dout,
  output reg       done
);
  reg [1:0] state;   // 已收 nibble 个数

  // TODO: in_valid 时左移打包；收满 4 个 done 一拍

endmodule`,
      testbench: `module tb;
  reg clk, rst, iv;
  reg [3:0] din;
  wire [15:0] dout;
  wire done;
  pack16 dut(.clk(clk), .rst(rst), .in_valid(iv), .din(din), .dout(dout), .done(done));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; iv = 0; din = 0;
    @(posedge clk); #1;
    rst = 0;

    // 收 A,5,C,3 -> 0xA5C3（先收在高位）
    iv = 1;
    din = 4'hA; @(posedge clk); #1;
    din = 4'h5; @(posedge clk); #1;
    din = 4'hC; @(posedge clk); #1;
    din = 4'h3; @(posedge clk); #1;
    if (done == 1'b1 && dout === 16'hA5C3) pass = pass + 1;
    else $display("FAIL: pack1 done=%b dout=%0d", done, dout);

    iv = 0;
    @(posedge clk); #1;
    if (done == 1'b0) pass = pass + 1; else $display("FAIL: done pulse");

    // 收 F,0,F,0 -> 0xF0F0
    iv = 1;
    din = 4'hF; @(posedge clk); #1;
    din = 4'h0; @(posedge clk); #1;
    din = 4'hF; @(posedge clk); #1;
    din = 4'h0; @(posedge clk); #1;
    if (done == 1'b1 && dout === 16'hF0F0) pass = pass + 1;
    else $display("FAIL: pack2 dout=%0d", dout);

    if (pass == 3) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module pack16 (
  input        clk, rst,
  input        in_valid,
  input  [3:0] din,
  output reg [15:0] dout,
  output reg       done
);
  reg [1:0] state;

  always @(posedge clk) begin
    if (rst) begin
      state <= 2'd0; dout <= 16'd0; done <= 1'b0;
    end else begin
      done <= 1'b0;
      if (in_valid) begin
        dout <= {dout[11:0], din};
        if (state == 2'd3) begin
          state <= 2'd0;
          done  <= 1'b1;
        end else
          state <= state + 2'd1;
      end
    end
  end
endmodule`,
      explain: [
        { line: 8, text: '`state` 记录"已经收了几个 nibble"，2 位正好数 0..3。' },
        { line: 12, text: '复位时三个寄存器一起清零。' },
        { line: 14, text: '**单拍脉冲的套路**：每拍先把 `done` 清 0，只有真正完成的那一拍再置 1。' },
        { line: 15, text: '`in_valid=0` 的拍什么都不做（`done` 已被上一行清 0）。' },
        { line: 16, text: '**核心**：左移 4 位再把新 nibble 拼到最低位——先收的留在高位。' },
        { line: 17, text: '`state==3` 说明这是第 4 个 nibble：收下它就满一帧。' },
        { line: 18, text: '计数回 0，准备下一帧。' },
        { line: 19, text: '完成拍 `done=1`（只维持一拍）。' },
        { line: 21, text: '还没收满：计数加一。' },
      ],
      expectedWave: '依次送入 `A,5,C,3` 四个 nibble：收下第 4 个的那一拍 `done=1`、`dout=16\'hA5C3`；下一拍 `done` 自动回 0；再送 `F,0,F,0` 得到 `dout=16\'hF0F0`。',
    },
    {
      id: '3',
      title: '乒乓双缓冲',
      desc: '实现双缓冲：`we=1` 写**当前写缓冲**；`swap=1` 一拍后读写身份互换（原来的写缓冲变成读缓冲）；`q` 组合输出当前**读缓冲**。',
      hints: [
        '一位 `sel` 记录身份：`sel=0` 时写 buf0、读 buf1；`sel=1` 反过来。',
        '读输出用组合：`assign q = sel ? buf0 : buf1;`',
        'we 和 swap 可以同一拍发生（先写后换）。',
      ],
      starter: `module swap4 (
  input        clk, rst,
  input        we, swap,
  input  [3:0] d,
  output [3:0] q
);
  reg [3:0] buf0, buf1;
  reg       sel;

  // TODO: we 写当前写缓冲；swap 翻转 sel；q 组合读

endmodule`,
      testbench: `module tb;
  reg clk, rst, we, swap;
  reg [3:0] d;
  wire [3:0] q;
  swap4 dut(.clk(clk), .rst(rst), .we(we), .swap(swap), .d(d), .q(q));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1; we = 0; swap = 0; d = 0;
    @(posedge clk); #1;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: reset q=%0d", q);
    rst = 0;

    // 写 buf0=5，读 buf1 仍 0
    we = 1; d = 4'd5;
    @(posedge clk); #1;
    we = 0;
    if (q === 4'd0) pass = pass + 1; else $display("FAIL: before swap q=%0d", q);

    // swap -> 读 buf0=5
    swap = 1;
    @(posedge clk); #1;
    swap = 0;
    if (q === 4'd5) pass = pass + 1; else $display("FAIL: after swap q=%0d", q);

    // 写 buf1=9，读 buf0 仍 5
    we = 1; d = 4'd9;
    @(posedge clk); #1;
    we = 0;
    if (q === 4'd5) pass = pass + 1; else $display("FAIL: stable q=%0d", q);

    // swap -> 读 buf1=9
    swap = 1;
    @(posedge clk); #1;
    swap = 0;
    if (q === 4'd9) pass = pass + 1; else $display("FAIL: swap2 q=%0d", q);

    // 再 swap -> 读 buf0=5（旧数据还在）
    swap = 1;
    @(posedge clk); #1;
    swap = 0;
    if (q === 4'd5) pass = pass + 1; else $display("FAIL: swap3 q=%0d", q);

    if (pass == 6) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module swap4 (
  input        clk, rst,
  input        we, swap,
  input  [3:0] d,
  output [3:0] q
);
  reg [3:0] buf0, buf1;
  reg       sel;

  assign q = sel ? buf0 : buf1;

  always @(posedge clk) begin
    if (rst) begin
      buf0 <= 4'd0; buf1 <= 4'd0; sel <= 1'b0;
    end else begin
      if (we) begin
        if (sel) buf1 <= d;
        else     buf0 <= d;
      end
      if (swap) sel <= ~sel;
    end
  end
endmodule`,
      explain: [
        { line: 10, text: '读端总是引出「非正在写入」的那块缓冲，保证读到完整数据。' },
        { line: 16, text: '写端只写当前缓冲。' },
        { line: 20, text: 'swap 翻转 sel，两块缓冲角色互换，实现无缝乒乓。' },
      ],
    },
  ],
  quiz: [
    {
      q: '同步 FIFO 的 full/empty 最直接由什么决定？',
      options: ['数据计数 count', '指针之差（需额外比较）', '时钟频率'],
      answer: 0,
      explain: '维护 count 后，full = count==深度、empty = count==0，最直观。',
    },
    {
      q: 'FIFO 同一拍成功写入且成功读出时，count 如何变化？',
      options: ['不变', '加一', '减一'],
      answer: 0,
      explain: '进一个、出一个，余量不变；只写加一、只读减一。',
    },
    {
      q: 'FIFO 满时只请求写入、空时只请求读取，应如何处理？',
      options: ['忽略，full/empty 状态保持', '强行读写', '复位'],
      answer: 0,
      explain: '写条件加 !full、读条件加 !empty，避免溢出和下溢。',
    },
    {
      q: '乒乓双缓冲（ping-pong）的核心目的是？',
      options: ['一块写入时另一块稳定可读，避免读到半成品', '节省一半存储', '加快时钟'],
      answer: 0,
      explain: '两块缓冲交替工作，写满一块后切换，读端始终面对完整数据。',
    },
  ],
};
