import type { Chapter } from '../types';

/** 第 07 章 · 条件语句与锁存器陷阱 */
export const ch07: Chapter = {
  id: '07',
  title: '条件语句与锁存器陷阱',
  subtitle: 'if、case 与「不完整的赋值」',
  blocks: [
    {
      k: 'p',
      t: '`if/else` 和 `case` 是行为级建模的主力。但它们在组合 always 块里有一个著名的陷阱：**分支没覆盖到的输入，会让信号保持旧值**——这模拟的是锁存器（latch）行为，而不是你想要的组合逻辑。',
    },
    {
      k: 'h2',
      t: '锁存器是怎么被写出来的',
    },
    {
      k: 'code',
      label: '有 bug 的组合逻辑',
      code: `always @(*) begin
  if (en) y = d;     // en=0 时 y 是多少？——「保持不变」！
end                    // 综合器只能生成锁存器`,
    },
    {
      k: 'code',
      label: '修复：给每个分支都赋值',
      code: `always @(*) begin
  if (en) y = d;
  else    y = 1'b0;  // en=0 也给出明确的值，不依赖旧 y
end`,
    },
    { k: 'p', t: '另一种写法是在块开头先给 `y` 默认值，再用 `if` 覆盖。检查每一路输出，问自己能否只看这次输入就确定它的值。写 `y = y` 仍然需要旧值。' },
    { k: 'lab', id: '07' },
    { k: 'h2', t: '多个请求与一组操作码' },
    { k: 'p', t: '第 05 章优先编码器输出编号。练习 1 要输出四位授权信号，只有获胜者那一位为 1。例如 `req=0110` 时，2 号胜出，`idx=2` 对应 `grant=0100`。' },
    {
      k: 'code',
      label: '带优先级的仲裁器',
      code: `always @(*) begin
  if      (req[3]) grant = 4'b1000;   // 3 号最优先
  else if (req[2]) grant = 4'b0100;
  else if (req[1]) grant = 4'b0010;   // 只给 1 号授权
  else if (req[0]) grant = 4'b0001;
  else             grant = 4'b0000;   // 兜底：谁都不给
end`,
    },
    { k: 'p', t: '练习 2 则把两位 `op` 当成一张表的行号。`00、01、10` 分别选择与、或、异或，`default` 处理剩下的取反操作。这种按操作码选择运算的电路叫**ALU**，第 16 章会把它加宽。' },
    {
      k: 'h2',
      t: '=== 与 !==：逐位比较',
    },
    { k: 'p', t: '第 02 章要检查三态缓冲器是否真的让出了线路。用 `y === 1\'bz` 会得到明确的 0 或 1。普通 `==` 在结果受未知位影响时可能得到 x，不能可靠地检查高阻。' },
    { k: 'h2', t: '练习 3 · 用异或比较相邻位' },
    { k: 'p', t: '从二进制 `0011` 数到 `0100`，三位一起变化。格雷码希望相邻数只变一位。把原数与右移一位的副本异或，`0011 ^ 0001 = 0010`，`0100 ^ 0010 = 0110`，只变了一位。第 14 章会用计数器连续验证它。' },
    { k: 'p', t: '以上练习都可以从当前输入确定结果。如果需要有意记住旧值，应当先规定什么时候采样。下一章用时钟上升沿来做这件事。' },
  ],
  exercises: [
    {
      id: '1',
      title: '优先级仲裁器',
      desc: '实现 4 位仲裁器 `arb`：输入请求 `req`，输出 one-hot 的授权向量 `grant`，`req[3]` 优先级最高，`req[0]` 最低，无请求时 `grant=0`。要求用 `if/else if` 链（体现优先级）。',
      hints: [
        '4 个分支 + 1 个 else 兜底，每个分支给 grant 赋对应的 one-hot 值。',
        '例如 `else if (req[1]) grant = 4\'b0010;`。',
        '别忘了 else `grant = 4\'b0000;`——没有它就是锁存器。',
      ],
      starter: `module arb (
  input  [3:0] req,
  output reg [3:0] grant
);

  always @(*) begin
    // TODO: if/else if 链，按 req[3] > req[2] > req[1] > req[0] 授权
  end

endmodule`,
      testbench: `module tb;
  reg [3:0] req;
  wire [3:0] grant;
  arb dut (.req(req), .grant(grant));

  reg [31:0] pass = 0;
  initial begin
    req = 4'b0000; #10;
    if (grant === 4'b0000) pass = pass + 1; else $display("FAIL 0000 g=%b", grant);
    req = 4'b0001; #10;
    if (grant === 4'b0001) pass = pass + 1; else $display("FAIL 0001 g=%b", grant);
    req = 4'b0010; #10;
    if (grant === 4'b0010) pass = pass + 1; else $display("FAIL 0010 g=%b", grant);
    req = 4'b0011; #10;
    if (grant === 4'b0010) pass = pass + 1; else $display("FAIL 0011 g=%b", grant);
    req = 4'b0100; #10;
    if (grant === 4'b0100) pass = pass + 1; else $display("FAIL 0100 g=%b", grant);
    req = 4'b0110; #10;
    if (grant === 4'b0100) pass = pass + 1; else $display("FAIL 0110 g=%b", grant);
    req = 4'b1000; #10;
    if (grant === 4'b1000) pass = pass + 1; else $display("FAIL 1000 g=%b", grant);
    req = 4'b1111; #10;
    if (grant === 4'b1000) pass = pass + 1; else $display("FAIL 1111 g=%b", grant);
    req = 4'b1010; #10;
    if (grant === 4'b1000) pass = pass + 1; else $display("FAIL 1010 g=%b", grant);

    if (pass == 9) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module arb (
  input  [3:0] req,
  output reg [3:0] grant
);

  always @(*) begin
    if      (req[3]) grant = 4'b1000;
    else if (req[2]) grant = 4'b0100;
    else if (req[1]) grant = 4'b0010;
    else if (req[0]) grant = 4'b0001;
    else             grant = 4'b0000;
  end

endmodule`,
      explain: [
        { line: 7, text: 'if / else if 链天然体现优先级：先判 req[3]，最高。' },
        { line: 10, text: '依次向下，多请求同时到来时只授权最高优先级位。' },
        { line: 11, text: '**最后的 else 必须有**：无请求时 grant=0；缺了它输出在某些组合下保持原值，综合出锁存器。' },
      ],
    },
    {
      id: '2',
      title: '一位 ALU',
      desc: '用 `case` 实现一位 ALU `alu1`：2 位操作码 `op`，`00` → 与，`01` → 或，`10` → 异或，其他 → `~a`。**必须有 default 分支**——想想为什么。',
      hints: [
        '`case (op)` 四条分支，最后一条是 `default: y = ~a;`。',
        '操作数只有 1 位：`a & b`、`a | b`、`a ^ b`。',
      ],
      starter: `module alu1 (
  input  [1:0] op,
  input        a,
  input        b,
  output reg   y
);

  always @(*) begin
    // TODO: case 实现 4 种操作
  end

endmodule`,
      testbench: `module tb;
  reg [1:0] op;
  reg a, b;
  wire y;
  alu1 dut (.op(op), .a(a), .b(b), .y(y));

  reg [31:0] i;
  reg exp;
  reg [31:0] pass = 0;
  initial begin
    a = 1'b1; b = 1'b0;
    for (i = 0; i < 4; i = i + 1) begin
      op = i;
      #10;
      exp = (i == 0) ? (a & b) : (i == 1) ? (a | b) : (i == 2) ? (a ^ b) : (~a);
      if (y === exp) pass = pass + 1;
      else $display("FAIL op=%b y=%b", op, y);
    end

    a = 1'b0; b = 1'b1;
    for (i = 0; i < 4; i = i + 1) begin
      op = i;
      #10;
      exp = (i == 0) ? (a & b) : (i == 1) ? (a | b) : (i == 2) ? (a ^ b) : (~a);
      if (y === exp) pass = pass + 1;
      else $display("FAIL op=%b y=%b", op, y);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module alu1 (
  input  [1:0] op,
  input        a,
  input        b,
  output reg   y
);

  always @(*) begin
    case (op)
      2'd0:    y = a & b;
      2'd1:    y = a | b;
      2'd2:    y = a ^ b;
      default: y = ~a;
    endcase
  end

endmodule`,
      explain: [
        { line: 10, text: 'op=00 与、01 或、02 异或。' },
        { line: 13, text: '**default 必须有**：op=11 时 y=~a；否则该组合下 y 未赋值，综合出锁存器。' },
      ],
    },
    {
      id: '3',
      title: '二进制转格雷码',
      desc: '实现组合的 `bin2gray`：`g = b ^ (b >> 1)`，把 4 位二进制 `b` 转成格雷码 `g`。格雷码相邻两个数只有一位不同，是旋转编码器（第 22 章会用到）的数学基础。',
      hints: ['`assign g = b ^ (b >> 1);`，或者放 always 里也行。', '验证示例：`4\'b0010(2)` → `4\'b0011(3)`，`4\'b0111(7)` → `4\'b0100(4)`。'],
      starter: `module bin2gray (
  input  [3:0] b,
  output [3:0] g
);

  // TODO: g = b 异或 (b 右移 1 位)

endmodule`,
      testbench: `module tb;
  reg [3:0] b;
  wire [3:0] g;
  bin2gray dut (.b(b), .g(g));

  reg [31:0] pass = 0;
  initial begin
    b = 4'd0;  #10;
    if (g === 4'd0)  pass = pass + 1; else $display("FAIL 0  g=%b", g);
    b = 4'd1;  #10;
    if (g === 4'd1)  pass = pass + 1; else $display("FAIL 1  g=%b", g);
    b = 4'd2;  #10;
    if (g === 4'd3)  pass = pass + 1; else $display("FAIL 2  g=%b", g);
    b = 4'd3;  #10;
    if (g === 4'd2)  pass = pass + 1; else $display("FAIL 3  g=%b", g);
    b = 4'd4;  #10;
    if (g === 4'd6)  pass = pass + 1; else $display("FAIL 4  g=%b", g);
    b = 4'd7;  #10;
    if (g === 4'd4)  pass = pass + 1; else $display("FAIL 7  g=%b", g);
    b = 4'd8;  #10;
    if (g === 4'd12) pass = pass + 1; else $display("FAIL 8  g=%b", g);
    b = 4'd15; #10;
    if (g === 4'd8) pass = pass + 1; else $display("FAIL 15 g=%b", g);

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module bin2gray (
  input  [3:0] b,
  output [3:0] g
);

  assign g = b ^ (b >> 1);

endmodule`,
      explain: [
        { line: 2, text: '4 位二进制输入 `b`。' },
        { line: 6, text: '`g = b ^ (b>>1)`：每一位与它前一位异或；得到的格雷码相邻两个数仅一位不同，如 2(0010)→3(0011)。' },
      ],
    },
  ],
  quiz: [
    {
      q: '综合出锁存器的根本原因是？',
      options: ['某些输入组合下输出未被赋值、需保持原值', '用了 always 块', '用了 reg'],
      answer: 0,
      explain: '组合逻辑必须在所有输入组合下都给输出赋值；有遗漏就会产生保持原值的锁存器。',
    },
    {
      q: '避免锁存器的常用做法不包括？',
      options: ['去掉所有 reg 声明', 'if 配 else、case 配 default', '块开头给输出赋默认值'],
      answer: 0,
      explain: 'reg 是过程赋值必需的，不能去掉；补全分支或先赋默认值才是防锁存器的方法。',
    },
    {
      q: 'case 里 default 分支的作用是？',
      options: ['覆盖未列出的输入组合，避免锁存器', '让仿真更快', '语法装饰'],
      answer: 0,
      explain: 'default 兜底所有未列举情况，保证输出在任何组合下都被赋值。',
    },
    {
      q: '格雷码最重要的特性是？',
      options: ['相邻数值仅一位不同', '数值更小', '全是 0 和 1'],
      answer: 0,
      explain: '相邻数仅一位翻转，可消除多位同时变化的毛刺，广泛用于旋转编码器和异步 FIFO 指针。',
    },
  ],
};
