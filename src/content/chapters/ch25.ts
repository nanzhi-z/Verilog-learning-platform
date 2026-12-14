import type { Chapter } from '../types';

/** 第 25 章 · 实际应用挑战：CRC 数据校验 */
export const ch25: Chapter = {
  id: '25',
  title: '实际应用挑战：CRC 数据校验',
  subtitle: '用移位和异或逐位计算 CRC-8',
  blocks: [
    { k: 'p', t: '上一章解决了怎样从电平跳变读回数据。如果读回的某一位变了，接收方怎样发现？**循环冗余校验（CRC）**让双方按同一套规则计算校验值。以太网帧、ZIP 文件等都用到了这个思路，各自的参数可以不同。' },
    { k: 'h2', t: '原理：把数据当成多项式做"模 2 除法"' },
    {
      k: 'p',
      t: '把数据位看成一个二进制多项式的系数，用一个约定的"生成多项式"做除法，**减法在模 2 下就是异或（XOR）**。除完得到的余数就是 CRC。它可以用一个移位寄存器（LFSR）逐位高效实现。',
    },
    { k: 'p', t: '回顾第 11 章的 LFSR。这一次反馈还取决于输入数据。练习用初值 `00`、多项式 `x⁸ + x² + x + 1`，省去最高项后，低 8 位的掩码是 `0000_0111`。与上一章的发位顺序不同，这里从字节的最高位开始算。' },
    {
      k: 'code', label: '计算中的一拍 · sh 保存待处理的数据',
      code: `// 先用两个旧的最高位算反馈，再把两个寄存器左移
if (sh[7] ^ crc[7])
  crc <= {crc[6:0], 1'b0} ^ 8'h07;  // 反馈为 1，异或掩码
else
  crc <= {crc[6:0], 1'b0};          // 反馈为 0，只移位
sh <= {sh[6:0], 1'b0};              // 下一位移到最高位`,
    },
    { k: 'lab', id: '25' },
    { k: 'h2', t: '手算一个字节' },
    { k: 'p', t: '`0x41` 写成二进制是 `0100_0001`。第一拍只移位，第二拍输入 1，得到 `07`。第八拍前 `crc=E0`，最高位与输入位都是 1，反馈为 0，所以只左移，得到 `C0`。' },
    {
      k: 'table', head: ['处理拍数', '1', '2', '3', '4', '5', '6', '7', '8'],
      rows: [
        ['输入位', '0', '1', '0', '0', '0', '0', '0', '1'],
        ['沿后 CRC（十六进制）', '00', '07', '0E', '1C', '38', '70', 'E0', 'C0'],
      ],
    },
    { k: 'p', t: '练习在第 8 拍用 `done` 通知结果有效。按本题规则，继续用当前余数处理收到的校验字节 `C0`，最终余数应为 0。非零说明校验失败，零表示未发现错误，仍可能有漏检。' },
  ],
  exercises: [
    {
      id: '1',
      title: 'CRC-8 逐位生成器',
      desc: '实现 `crc8`：`start=1` 时装载 8 位 `data` 并开始计算，初始 `crc=0`；用移位寄存器逐位（MSB first）按 CRC-8（多项式 0x07）计算，8 拍后 `done` 拉高一拍，`crc` 输出校验值。',
      hints: [
        '当前位在 `sh[7]`，每拍 `sh <= {sh[6:0], 1\'b0};`。',
        '反馈 `fb = sh[7] ^ crc[7];`，`crc <= {crc[6:0],1\'b0} ^ (fb ? 8\'h07 : 8\'h00);`',
        'bitcnt 0..7，第 8 拍 busy<=0、done<=1。',
      ],
      starter: `module crc8 (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output reg [7:0] crc,
  output reg       done
);
  reg [7:0] sh;
  reg [3:0] bitcnt;
  reg       busy;

  // TODO: start 后逐位计算 CRC-8，8 拍后 done

endmodule`,
      testbench: `module tb;
  reg clk, rst, start;
  reg [7:0] data;
  wire [7:0] crc;
  wire done;
  crc8 dut(.clk(clk), .rst(rst), .start(start), .data(data),
           .crc(crc), .done(done));

  always #5 clk = ~clk;
  reg [31:0] pass = 0;
  reg [31:0] i;
  reg [7:0] exp;
  initial begin
    clk = 0; rst = 1; start = 0; data = 8'd0;
    repeat (2) @(posedge clk);
    rst = 0;

    for (i = 0; i < 4; i = i + 1) begin
      case (i)
        0: begin data = 8'h00; exp = 8'h00; end
        1: begin data = 8'hff; exp = 8'hf3; end
        2: begin data = 8'hab; exp = 8'h58; end
        3: begin data = 8'h31; exp = 8'h97; end
      endcase
      @(negedge clk); start = 1;
      @(posedge clk); #1; start = 0;   // t0
      repeat (8) @(posedge clk);       // t1..t8
      #1;
      if (done === 1'b1) pass = pass + 1;
      else $display("FAIL: vec%0d done", i);
      if (crc === exp) pass = pass + 1;
      else $display("FAIL: vec%0d crc=%h exp %h", i, crc, exp);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module crc8 (
  input        clk,
  input        rst,
  input        start,
  input  [7:0] data,
  output reg [7:0] crc,
  output reg       done
);
  reg [7:0] sh;
  reg [3:0] bitcnt;
  reg       busy;

  always @(posedge clk) begin
    if (rst) begin
      crc <= 8'd0; done <= 1'b0;
      sh <= 8'd0; bitcnt <= 4'd0; busy <= 1'b0;
    end else begin
      done <= 1'b0;
      if (!busy) begin
        if (start) begin
          sh <= data; bitcnt <= 4'd0;
          crc <= 8'd0; busy <= 1'b1;
        end
      end else begin
        if (sh[7] ^ crc[7])
          crc <= {crc[6:0], 1'b0} ^ 8'h07;
        else
          crc <= {crc[6:0], 1'b0};
        sh <= {sh[6:0], 1'b0};
        if (bitcnt == 4'd7) begin
          busy <= 1'b0; done <= 1'b1;
        end else begin
          bitcnt <= bitcnt + 4'd1;
        end
      end
    end
  end
endmodule`,
      explain: [
        { line: 18, text: 'start 时装载数据、清 CRC 与 bitcnt，开始计算。' },
        { line: 23, text: '反馈位为 1 时，移位后异或生成多项式 0x07。' },
        { line: 25, text: '反馈位为 0 时仅移位。' },
        { line: 27, text: '数据移位寄存器左移，准备下一位。' },
        { line: 28, text: '第 8 拍结束，busy 拉低、done 一拍。' },
      ],
    },
  ],
  quiz: [
    {
      q: 'CRC 计算中的"模 2 减法"等价于？',
      options: ['异或（XOR）', '普通减法', '与（AND）'],
      answer: 0,
      explain: '模 2 下加法和减法都是异或，没有进位/借位。',
    },
    {
      q: 'CRC 最适合用什么硬件结构实现？',
      options: ['移位寄存器（LFSR）+ 异或', '加法器', '乘法器'],
      answer: 0,
      explain: '逐位移位并在反馈位异或生成多项式，是典型的 LFSR。',
    },
    {
      q: '按本题参数，接收方对"数据+CRC"重新计算，正常情况下余数是？',
      options: ['0', '生成多项式', '全 1'],
      answer: 0,
      explain: 'CRC 是这一除法的余数，正确数据整体再除余数为 0。',
    },
    {
      q: '下列哪项使用同步信号定位像素，无需给每行模拟颜色数据附上 CRC？',
      options: ['以太网帧', 'VGA 模拟视频', 'ZIP 文件'],
      answer: 1,
      explain: '以太网帧和 ZIP 采用 CRC 校验数据。下一章的 VGA 用行同步和场同步定位显示区域。',
    },
  ],
};
