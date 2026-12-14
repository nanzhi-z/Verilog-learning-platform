import type { Chapter } from '../types';

/** 第 26 章 · 实际应用挑战：VGA 显示驱动 */
export const ch26: Chapter = {
  id: '26',
  title: '实际应用挑战：VGA 显示驱动',
  subtitle: '用行/场同步时序"画"出图像',
  blocks: [
    { k: 'p', t: '第 20 章按顺序点亮四位数码管。VGA 也按顺序给出显示数据，但要分别记录一行内的位置 `hcnt` 和当前行号 `vcnt`。想象屏幕上有一支从左到右、从上到下移动的笔，每拍走一个像素位置。' },
    { k: 'h2', t: '关键：消隐（blanking）时序' },
    { k: 'p', t: '一行画完 640 个有效像素后，还要经过前沿、行同步、后沿，才能进入下一行。垂直方向同理。行同步 `hsync` 和场同步 `vsync` 在各自的同步区间拉低，消隐期间颜色输出黑色。' },
    {
      k: 'table',
      head: ['参数', '水平（每行）', '垂直（每场）'],
      rows: [
        ['有效显示区', '640 像素', '480 行'],
        ['前沿 front porch', '16', '10'],
        ['同步脉冲 sync', '96', '2'],
        ['后沿 back porch', '48', '33'],
        ['总数', '800 像素', '525 行'],
      ],
    },
    { k: 'p', t: '从 0 开始编号。行同步的起点是 `640 + 16 = 656`，终点是 `656 + 96 = 752`，不含 752。场同步同理，从 `480 + 10 = 490` 开始，到 492 之前结束。' },
    {
      k: 'code', label: '用比较器判断当前区间',
      code: `always @(*) begin
  hsync  = !(hcnt >= 10'd656 && hcnt < 10'd752);  // 656..751
  vsync  = !(vcnt >= 10'd490 && vcnt < 10'd492);  // 490..491
  active = (hcnt < 10'd640 && vcnt < 10'd480);
  rgb    = active ? hcnt[8:6] : 3'b000;           // 每 64 像素换一种颜色
end`,
    },
    { k: 'lab', id: '26' },
    { k: 'h2', t: '从一行推到一帧' },
    { k: 'p', t: '`hcnt` 数到 799 后清零，同时 `vcnt` 加一。第 524 行结束后两者都回到 0。练习测试台只跑完第一行并检查换行，重点看 `639 → 640`、`655 → 656`、`751 → 752` 和 `799 → 0`。场同步要按上面的行号单独推算。' },
    {
      k: 'note', tone: 'tip',
      title: '为什么时钟频率要计入消隐？',
      t: '一帧共 `800 × 525 = 420000` 拍。每秒正好 60 帧需要 25.2 MHz。用 25.175 MHz 时，帧率约为 59.94 Hz。本题用一个时钟周期代表一个像素位置。',
    },
  ],
  exercises: [
    {
      id: '1',
      title: 'VGA 时序发生器与彩条',
      desc: '实现 `vga_driver`：`clk` 为像素时钟，同步复位。`hcnt` 每拍 0–799 循环；`hcnt==799` 时 `vcnt` 加 1（0–524 循环）。`hsync` 在 656–751 为低、`vsync` 在 490–491 为低；`active` 在 hcnt<640 且 vcnt<480 时为 1；有效区用 `hcnt[8:6]` 输出竖彩条，否则黑。',
      hints: [
        'hcnt 计到 799 回 0，否则加 1；vcnt 只在 hcnt==799 时推进。',
        '同步用组合 always：`hsync = (hcnt>=656 && hcnt<752)?0:1;`',
        '非 active 时 `rgb=000`，否则 `rgb = hcnt[8:6];`',
      ],
      starter: `module vga_driver (
  input        clk,
  input        rst,
  output reg       hsync,
  output reg       vsync,
  output reg [9:0] hcnt,
  output reg [9:0] vcnt,
  output reg       active,
  output reg [2:0] rgb
);

  // TODO: hcnt/vcnt 计数器；组合产生 hsync/vsync/active/rgb

endmodule`,
      testbench: `module tb;
  reg clk, rst;
  wire hsync, vsync, active;
  wire [9:0] hcnt, vcnt;
  wire [2:0] rgb;
  vga_driver dut(.clk(clk), .rst(rst), .hsync(hsync), .vsync(vsync),
                 .hcnt(hcnt), .vcnt(vcnt), .active(active), .rgb(rgb));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  initial begin
    clk = 0; rst = 1;
    repeat (2) @(posedge clk);
    #1;
    if (hcnt === 10'd0 && vcnt === 10'd0) pass = pass + 1;
    else $display("FAIL: reset hcnt=%0d vcnt=%0d", hcnt, vcnt);
    if (active === 1'b1 && hsync === 1'b1 && vsync === 1'b1) pass = pass + 1;
    else $display("FAIL: initial active=%b hsync=%b vsync=%b", active, hsync, vsync);
    if (rgb === 3'b000) pass = pass + 1; else $display("FAIL: rgb0 %b", rgb);
    rst = 0;

    repeat (64) @(posedge clk); #1;
    if (hcnt === 10'd64 && rgb === 3'b001) pass = pass + 1;
    else $display("FAIL: h64 hcnt=%0d rgb=%b", hcnt, rgb);

    repeat (64) @(posedge clk); #1;
    if (hcnt === 10'd128 && rgb === 3'b010) pass = pass + 1;
    else $display("FAIL: h128 hcnt=%0d rgb=%b", hcnt, rgb);

    repeat (528) @(posedge clk); #1;   // hcnt=656
    if (hcnt === 10'd656) begin
      if (hsync === 1'b0) pass = pass + 1; else $display("FAIL: hsync low %b", hsync);
      if (active === 1'b0) pass = pass + 1; else $display("FAIL: active off");
    end

    repeat (96) @(posedge clk); #1;    // hcnt=752
    if (hsync === 1'b1) pass = pass + 1; else $display("FAIL: hsync high %b", hsync);

    repeat (48) @(posedge clk); #1;    // 行末回绕
    if (hcnt === 10'd0 && vcnt === 10'd1) pass = pass + 1;
    else $display("FAIL: wrap hcnt=%0d vcnt=%0d", hcnt, vcnt);

    if (pass == 9) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module vga_driver (
  input        clk,
  input        rst,
  output reg       hsync,
  output reg       vsync,
  output reg [9:0] hcnt,
  output reg [9:0] vcnt,
  output reg       active,
  output reg [2:0] rgb
);

  always @(posedge clk) begin
    if (rst)
      hcnt <= 10'd0;
    else if (hcnt == 10'd799)
      hcnt <= 10'd0;
    else
      hcnt <= hcnt + 10'd1;
  end

  always @(posedge clk) begin
    if (rst)
      vcnt <= 10'd0;
    else if (hcnt == 10'd799) begin
      if (vcnt == 10'd524)
        vcnt <= 10'd0;
      else
        vcnt <= vcnt + 10'd1;
    end
  end

  always @(*) begin
    hsync = (hcnt >= 10'd656 && hcnt < 10'd752) ? 1'b0 : 1'b1;
    vsync = (vcnt >= 10'd490 && vcnt < 10'd492) ? 1'b0 : 1'b1;
    active = (hcnt < 10'd640 && vcnt < 10'd480);
    if (!active)
      rgb = 3'b000;
    else
      rgb = hcnt[8:6];
  end
endmodule`,
      explain: [
        { line: 12, text: '水平计数器 0–799 循环。' },
        { line: 24, text: '垂直计数器只在每行结束时推进，0–524 循环。' },
        { line: 33, text: '行同步在 656–751 为低。' },
        { line: 34, text: '场同步在 490–491 为低。' },
        { line: 35, text: 'active 标记有效显示区。' },
        { line: 37, text: '消隐区必须输出黑，否则回扫时出现杂线。' },
        { line: 39, text: '有效区用 hcnt 高位产生竖彩条。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'VGA 一条水平扫描线由哪些部分组成？',
      options: ['有效显示 + 前沿 + 同步 + 后沿', '只有有效显示', '同步 + 显示'],
      answer: 0,
      explain: '消隐区（前沿/同步/后沿）用于电子束回扫，共 800 像素。',
    },
    {
      q: '640×480@60Hz 一行的总像素数是？',
      options: ['800', '640', '525'],
      answer: 0,
      explain: '640+16+96+48=800；525 是每场总行数。',
    },
    {
      q: '在消隐区（非 active）RGB 应该？',
      options: ['输出黑色（0）', '保持上一像素', '白色'],
      answer: 0,
      explain: '回扫期间不显示，必须为黑，否则屏幕出现杂线。',
    },
    {
      q: 'vcnt（垂直计数）何时加 1？',
      options: ['hcnt 计到 799（一行结束）时', '每拍', 'hsync 时'],
      answer: 0,
      explain: '一行扫完才进入下一行，所以 vcnt 在 hcnt==799 时推进。',
    },
  ],
};
