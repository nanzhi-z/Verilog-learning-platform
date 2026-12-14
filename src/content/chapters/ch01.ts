import type { Chapter } from '../types';

/** 第 01 章 · 模块与端口 */
export const ch01: Chapter = {
  id: '01',
  title: '模块与端口',
  subtitle: '用同样的与门和非门，接出与非门、或非门和或门',
  blocks: [
    { k: 'p', t: '上一章读过非门，也写过与门 `and2`。现在把它们接起来。读完这一章，你应该能从几行实例化代码写出输出表达式，并判断把非门换个位置会发生什么。' },
    { k: 'h2', t: '同一个与门，两种端口写法' },
    { k: 'p', t: '`module` 后面是模块名，`input` 和 `output` 标明信号流向。比较下面两个版本，端口都是 `a`、`b` 输入，`y` 输出，内部都做 `a & b`。两段任选一段，放在一起会重复定义 `and2`。' },
    {
      k: 'code', label: 'ANSI 写法 · 方向和端口名写在一起',
      code: `module and2 (
  input  a,
  input  b,
  output y
);
  assign y = a & b;  // 两个输入都为 1，y 才为 1
endmodule`,
    },
    {
      k: 'code', label: '非 ANSI 写法 · 先列名字，再声明方向',
      code: `module and2 (a, b, y);
  input  a, b;
  output y;
  assign y = a & b;  // 换了声明位置，逻辑不变
endmodule`,
    },
    { k: 'h2', t: '把非门接在输出端' },
    { k: 'p', t: '第 00 章的非门叫 `inverter`，本章把同样的逻辑命名为 `not1`。门的功能由模块里的 `assign` 决定，名字可以自己取。' },
    {
      k: 'code', label: '练习 1 要用到的非门',
      code: `module not1 (input a, output y);
  assign y = ~a;     // 0 变 1，1 变 0
endmodule`,
    },
    { k: 'p', t: '把与门的结果送进非门，得到**与非门**。两输入时写成 `~(a & b)`，只有两个输入都为 1 才输出 0。练习 2 多一个输入 `c`，同理得到 `~(a & b & c)`。' },
    { k: 'lab', id: '01' },
    { k: 'p', t: '把 `c` 固定为 1，三输入与非门就变成 `~(a & b)`。下面把这个表达式拆成两只门，看看代码如何描述它们之间的连线。' },
    { k: 'h2', t: '实例化 · 用两只门接出与非门' },
    { k: 'p', t: '在一个模块里接入另一个模块，叫**实例化**。读一行实例化代码时，先找模块名和实例名，再看端口接到了哪根线。下面两个示例运行时，测试台都会提供前面定义的 `and2` 和 `not1`。' },
    {
      k: 'code', label: '先与后非 · 中间结果叫 ab',
      code: `module nand_pair (input a, b, output y);
  wire ab;                        // 连接两只门的内部线
  and2 u1 (.a(a), .b(b), .y(ab)); // ab = a & b
  not1 u2 (.a(ab), .y(y));        // y = ~ab = ~(a & b)
endmodule`,
    },
    { k: 'p', t: '看第一行接线，`and2` 指定门的类型，`u1` 是这只门的名字。`.y(ab)` 把它的输出端口 `y` 接到顶层的内部线 `ab`。下一行的 `.a(ab)` 又把这根线接到非门的输入端口 `a`。两行通过同一个 `ab` 连了起来。' },
    { k: 'h2', t: '先非后与为何得到或非门' },
    { k: 'p', t: '现在把输出端的非门拿掉，改为两个输入端各接一只非门。`top` 里两次使用 `not1`，实例名分别为 `u1` 和 `u2`。这两只门各有自己的输入和输出。' },
    { k: 'p', t: '点号后是子模块的端口名，括号内是 `top` 里的信号。例如 `u2` 的 `.a(b)` 把外面的 `b` 接到非门输入 `a`，`.y(n2)` 把非门输出送到内部连线 `n2`。因此 `n2 = ~b`。' },
    {
      k: 'code', label: '命名端口连接 · 先分别取反，再相与',
      code: `module top (a, b, y);
  input  a, b;
  output y;
  wire   n1, n2;  // 两根内部线，分别接收两只非门的输出

  not1 u1 (.a(a),  .y(n1));          // n1 = ~a
  not1 u2 (.a(b),  .y(n2));          // n2 = ~b
  and2 u3 (.a(n1), .b(n2), .y(y));   // y = n1 & n2
  // 代入后 y = (~a) & (~b) = ~(a | b)，即或非门
endmodule`,
    },
    { k: 'p', t: '`wire` 声明内部连线。`u1` 和 `u2` 同时工作，`u3` 用它们的输出。把两根线的表达式代入，得到 `y = (~a) & (~b)`。要使它等于 1，`a` 和 `b` 就必须都为 0。' },
    { k: 'h3', t: '把接线换成一个表达式' },
    { k: 'p', t: '`a | b` 表示或，只要任意一个输入为 1 就输出 1。把或的结果取反，只有两个输入都为 0 时才输出 1。这正好与上面的电路相同。**或非门**的两种写法 `(~a) & (~b)` 和 `~(a | b)` 等价，这条关系叫德摩根定律。' },
    {
      k: 'table', head: ['a', 'b', 'n1 = ~a', 'n2 = ~b', '本例 y（或非）', '与非 ~(a & b)'],
      rows: [
        ['0', '0', '1', '1', '1', '1'],
        ['0', '1', '1', '0', '0', '1'],
        ['1', '0', '0', '1', '0', '1'],
        ['1', '1', '0', '0', '0', '0'],
      ],
    },
    {
      k: 'note', tone: 'info',
      title: '只测 00 和 11 能区分这两种门吗？',
      t: '这两组输入下两种门的输出都相同。改用 `a=0、b=1`，与非门输出 `~(0 & 1) = 1`，本例输出 `1 & 0 = 0`。运行上面的示例，在 `t=4` 看 `dut.n1` 和 `dut.n2`。',
    },
    { k: 'h2', t: '练习 3 · 从或非门得到或门' },
    { k: 'p', t: '用子模块和连线描述电路叫**结构化建模**。练习 3 要求 `a | b`。把刚才 `u3` 的输出改接内部线 `w`，再接一只非门 `u4`，就能消掉最后一次取反。' },
    {
      k: 'code', label: '接在前两只非门之后 · 替换原来的 u3',
      code: `wire w;                          // 把 u3 的输出留给下一只门
and2 u3 (.a(n1), .b(n2), .y(w));  // w = ~(a | b)
not1 u4 (.a(w),  .y(y));          // y = ~w = a | b`,
    },
    { k: 'p', t: '练习 3 把顶层模块命名为 `or2`。参考解答用 `na、nb` 表示这里的 `n1、n2`，接法相同。下面固定一组输入，依次换三种接法，看看哪个非门改变了结果。' },
    { k: 'lab', id: 'nor' },
    { k: 'p', t: '做题时先写出每根内部线的含义，再连端口。下一章的全加器也会用这个方法，把复杂的输出拆成几根有名字的线。' },
  ],
  exercises: [
    {
      id: '1',
      title: '非门',
      desc: '实现一个非门 `not1`：`y` 永远是 `a` 的取反。这是最简单的模块，用来熟悉端口与 `assign`。',
      hints: ['按位取反运算符是 `~`（波浪号）。', '`assign y = ~a;` 一行即可。'],
      starter: `module not1 (
  input  a,
  output y
);

  // TODO: y = a 取反

endmodule`,
      testbench: `module tb;
  reg a;
  wire y;
  not1 dut (.a(a), .y(y));

  reg [31:0] pass = 0;
  initial begin
    a = 0; #10;
    if (y === 1'b1) pass = pass + 1; else $display("FAIL a=0 y=%b", y);
    a = 1; #10;
    if (y === 1'b0) pass = pass + 1; else $display("FAIL a=1 y=%b", y);

    if (pass == 2) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module not1 (
  input  a,
  output y
);

  assign y = ~a;

endmodule`,
      explain: [
        { line: 1, text: '声明模块 `not1`，端口在括号内。' },
        { line: 2, text: '输入端口 `a`。' },
        { line: 3, text: '输出端口 `y`。' },
        { line: 4, text: '端口列表结束。' },
        { line: 6, text: '持续把 `y` 驱动为 `a` 的取反，对应一个非门。' },
        { line: 8, text: '模块结束。' },
      ],
      truthTable: {
        caption: '非门',
        head: ['a', 'y'],
        rows: [
          ['0', '1'],
          ['1', '0'],
        ],
      },
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'n1', kind: 'not', x: 1, y: 0, inputs: ['a'] },
          { id: 'y', kind: 'out', x: 2, y: 0, inputs: ['n1'] },
        ],
        note: '输入经过一个非门（三角形 + 小圆圈），输出是输入的反相。',
      },
    },
    {
      id: '2',
      title: '三输入与非门',
      desc: '实现三输入与非门 `nand3`：`y = ~(a & b & c)`。只有三个输入全为 1 时，输出才为 0。可以把 `c` 固定为 1，先验证两输入的情况。',
      hints: ['先把三个输入与起来，再整体取反。', '`assign y = ~(a & b & c);`'],
      starter: `module nand3 (
  input  a,
  input  b,
  input  c,
  output y
);

  // TODO: y = (a & b & c) 取反

endmodule`,
      testbench: `module tb;
  reg a, b, c;
  wire y;
  nand3 dut (.a(a), .b(b), .c(c), .y(y));

  reg [31:0] i;
  reg [31:0] pass = 0;
  initial begin
    for (i = 0; i < 8; i = i + 1) begin
      a = i[2]; b = i[1]; c = i[0];
      #10;
      if (y === (i == 7 ? 1'b0 : 1'b1)) pass = pass + 1;
      else
        $display("FAIL a=%b b=%b c=%b y=%b", a, b, c, y);
    end

    if (pass == 8) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module nand3 (
  input  a,
  input  b,
  input  c,
  output y
);

  assign y = ~(a & b & c);

endmodule`,
      explain: [
        { line: 1, text: '声明模块 `nand3`。' },
        { line: 2, text: '输入端口 `a`。' },
        { line: 3, text: '输入端口 `b`。' },
        { line: 4, text: '输入端口 `c`。' },
        { line: 5, text: '输出端口 `y`。' },
        { line: 6, text: '端口列表结束。' },
        { line: 8, text: '把 `a`、`b`、`c` 先与起来，再整体取反，对应一个三输入与非门，**只有全为 1 时 y 才为 0**。' },
        { line: 10, text: '模块结束。' },
      ],
      truthTable: {
        caption: '三输入与非门（仅全 1 时输出 0）',
        head: ['a', 'b', 'c', 'y'],
        rows: [
          ['0', '0', '0', '1'],
          ['0', '0', '1', '1'],
          ['0', '1', '0', '1'],
          ['0', '1', '1', '1'],
          ['1', '0', '0', '1'],
          ['1', '0', '1', '1'],
          ['1', '1', '0', '1'],
          ['1', '1', '1', '0'],
        ],
      },
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'b', kind: 'in', x: 0, y: 1 },
          { id: 'c', kind: 'in', x: 0, y: 2 },
          { id: 'g1', kind: 'nand', x: 1, y: 1, inputs: ['a', 'b', 'c'] },
          { id: 'y', kind: 'out', x: 2, y: 1, inputs: ['g1'] },
        ],
        note: '三根输入进入一个与非门（与门 + 输出小圆圈），输出被整体取反。',
      },
    },
    {
      id: '3',
      title: '用积木搭或门',
      desc: '给定 `and2`（与门）和 `not1`（非门）两个模块（已提供，勿改），请**结构化**地搭出或门 `or2`：`y = a | b`。只能用实例化 + wire 连线，不允许写 `assign y = a | b`。',
      hints: [
        '德摩根定律：`a | b = ~(~a & ~b)`。',
        '先把 a、b 分别取反（2 个 not1），再与起来（1 个 and2），最后再取反（1 个 not1）。共用两种模块定义，创建 4 个实例。',
        '内部连线需要先声明 `wire na, nb, w;`。',
      ],
      starter: `module and2 (
  input  a,
  input  b,
  output y
);
  assign y = a & b;
endmodule

module not1 (
  input  a,
  output y
);
  assign y = ~a;
endmodule

module or2 (
  input  a,
  input  b,
  output y
);

  // TODO: 声明需要的 wire，然后实例化 and2 / not1 搭出 y = a | b

endmodule`,
      testbench: `module tb;
  reg a, b;
  wire y;
  or2 dut (.a(a), .b(b), .y(y));

  reg [31:0] i;
  reg [31:0] pass = 0;
  initial begin
    for (i = 0; i < 4; i = i + 1) begin
      a = i[1]; b = i[0];
      #10;
      if (y === (a | b)) pass = pass + 1;
      else $display("FAIL a=%b b=%b y=%b", a, b, y);
    end

    if (pass == 4) $display("ALL TESTS PASSED");
    $finish;
  end
endmodule`,
      solution: `module and2 (
  input  a,
  input  b,
  output y
);
  assign y = a & b;
endmodule

module not1 (
  input  a,
  output y
);
  assign y = ~a;
endmodule

module or2 (
  input  a,
  input  b,
  output y
);

  wire na, nb, w;

  not1 u1 (.a(a), .y(na));
  not1 u2 (.a(b), .y(nb));
  and2 u3 (.a(na), .b(nb), .y(w));
  not1 u4 (.a(w), .y(y));

endmodule`,
      explain: [
        { line: 22, text: '声明 3 根内部连线：`na`、`nb` 是 a、b 的反相，`w` 是正文中三只门搭出的或非结果。' },
        { line: 24, text: '非门 u1 把 a 取反，得到 `na = ~a`。' },
        { line: 25, text: '非门 u2 把 b 取反，得到 `nb = ~b`。' },
        { line: 26, text: '与门 u3 把两个反相信号与起来，得到 `w = (~a) & (~b) = ~(a | b)`，这一步停下就是或非门。' },
        { line: 27, text: '非门 u4 再取反，`y = ~(~a & ~b) = a | b`（德摩根定律）。' },
      ],
      truthTable: {
        caption: '搭出的或门',
        head: ['a', 'b', 'y'],
        rows: [
          ['0', '0', '0'],
          ['0', '1', '1'],
          ['1', '0', '1'],
          ['1', '1', '1'],
        ],
      },
      circuit: {
        nodes: [
          { id: 'a', kind: 'in', x: 0, y: 0 },
          { id: 'b', kind: 'in', x: 0, y: 2 },
          { id: 'u1', kind: 'not', x: 1, y: 0, inputs: ['a'] },
          { id: 'u2', kind: 'not', x: 1, y: 2, inputs: ['b'] },
          { id: 'u3', kind: 'and', x: 2, y: 1, inputs: ['u1', 'u2'] },
          { id: 'u4', kind: 'not', x: 3, y: 1, inputs: ['u3'] },
          { id: 'y', kind: 'out', x: 4, y: 1, inputs: ['u4'] },
        ],
        note: '两路先各自取反 → 与 → 再取反，用与门和非门搭出了或门（德摩根）。',
      },
    },
  ],
  quiz: [
    {
      q: 'ANSI 风格的端口列表，端口方向写在哪里？',
      options: ['写在括号内的端口列表里', '在模块外单独声明', '写在 testbench 里'],
      answer: 0,
      explain: 'ANSI 风格把方向和类型写在 module 端口列表里，是推荐写法。',
    },
    {
      q: '三输入与非门 y = ~(a & b & c)，什么时候输出 0？',
      options: ['任一输入为 0', '三个输入全为 1', '三个输入全为 0'],
      answer: 1,
      explain: '与非门仅在所有输入都为 1 时，与结果为 1、取反后为 0。',
    },
    {
      q: '德摩根定律中，a | b 等价于？',
      options: ['~(~a & ~b)', '~a & ~b', 'a & b'],
      answer: 0,
      explain: 'a | b = ~(~a & ~b)，这正是练习 3 用积木搭或门的依据。',
    },
    {
      q: '模块内部的连接线应该用什么声明？',
      options: ['wire', 'input', 'reg'],
      answer: 0,
      explain: '用 wire 声明内部连线。input 标明输入方向，reg 用于过程赋值。',
    },
    {
      q: '在 `not1 u2 (.a(b), .y(n2));` 中，`n2` 等于什么？',
      options: ['`~a`', '`~b`', '`b`'],
      answer: 1,
      explain: '点号后的 a 是子模块的输入端口，它接到外部的 b。因此非门输出 n2 = ~b。',
    },
    {
      q: '两只非门分别接 a 和 b，再接一只与门。哪组输入能区分这个电路和与非门？',
      options: ['00', '11', '01'],
      answer: 2,
      explain: '输入 01 时，先分别取反再相与得到 0。先相与再取反得到 1。00 和 11 都无法区分它们。',
    },
  ],
};
