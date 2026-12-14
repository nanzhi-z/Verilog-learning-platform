/** Short, deterministic inputs for complete modules in the reading chapters. */
interface Plan {
  inputs: string;
  outputs: string;
  body: string;
  idea: string;
  support?: string;
}

const count = 'rst = 1; #8 rst = 0; #174;';
const binaryPairs = 'a = 0; b = 0; #4 b = 1; #4 a = 1; b = 0; #4 b = 1; #4;';
const basicGates = 'module not1(input a, output y); assign y = ~a; endmodule\n' +
  'module and2(input a, b, output y); assign y = a & b; endmodule';
const plans: Record<string, Plan> = {
  inverter: {
    inputs: 'a', outputs: 'y',
    body: 'a = 0; #4 a = 1; #4 a = 0; #4;',
    idea: '把 ~a 换成 a，观察 y 与 a 的关系。',
  },
  not1: {
    inputs: 'a', outputs: 'y', body: 'a = 0; #4 a = 1; #4;',
    idea: '输入从 0 变到 1 时，观察非门的输出。稍后会用两只这样的门。',
  },
  and2: {
    inputs: 'a, b', outputs: 'y', body: binaryPairs,
    idea: '四组输入依次为 00、01、10、11。对比两种端口写法，检查 y 是在哪一组变成 1 的。',
  },
  fulladd: {
    inputs: 'a, b, cin', outputs: 's, cout',
    body: 'a = 1; b = 0; cin = 0; #4 cin = 1; #4 b = 1; #4 cin = 0; #4;',
    idea: 't=4 和 t=12 都有进位。看 dut.p 和 dut.g，区分哪一次来自 cin。',
  },
  tribuf: {
    inputs: 'en, a', outputs: 'y',
    body: 'a = 0; en = 0; #4 en = 1; #4 a = 1; #4 en = 0; #4;',
    idea: '比较 t=4 的低电平和 t=12 的高阻。波形中的 0 与 Z 分别表示什么？',
  },
  mux21: {
    inputs: 's, a, b', outputs: 'y',
    body: 'a = 0; b = 1; s = 0; #4 s = 1; #4 a = 1; b = 0; #4 s = 0; #4;',
    idea: '交换三目运算符中的 a 和 b，再观察 s 为 1 时选中了谁。',
  },
  mux21b: {
    inputs: 's, a, b', outputs: 'y',
    body: 'a = 0; b = 1; s = 0; #4 s = 1; #4 a = 1; b = 0; #4 s = 0; #4;',
    idea: '这里的输入顺序和第 05 章相同。检查 if/else 版本是否也在 s=1 时选中 b。',
  },
  nand_pair: {
    inputs: 'a, b', outputs: 'y', body: binaryPairs, support: basicGates,
    idea: 't=4 时 a=0、b=1，先看 dut.ab，再看 y。下一个示例使用相同的输入顺序。',
  },
  top: {
    inputs: 'a, b', outputs: 'y', body: binaryPairs, support: basicGates,
    idea: 't=4 时 a=0、b=1，核对 dut.n1=1、dut.n2=0、y=0。测试台已提供 not1 和 and2。',
  },
  andw: {
    inputs: '[7:0] a, b', outputs: '[7:0] y',
    body: "a = 8'hF0; b = 8'h3C; #5 a = 8'h0F; #5 b = 8'hA5; #5;",
    idea: '运行模块定义，采用默认 8 位宽。把 & 改成 |，对比每一位的输出。',
  },
  mux8: {
    inputs: '[2:0] sel; reg [7:0] d', outputs: 'y',
    body: "d = 8'b10110010; sel = 0; repeat (7) begin #4 sel = sel + 1; end #4;",
    idea: '展开 d，检查 sel 从 0 走到 7 时 y 依次选中了哪一位。',
  },
  dff: {
    inputs: 'clk, d', outputs: 'q',
    body: 'd = 1; #6 d = 0; #12 d = 1; #14;',
    idea: 'd 在 t=6 下降。把 posedge 换成 negedge，预测 q 何时改变。',
  },
  reg8: {
    inputs: 'clk, en; reg [7:0] d', outputs: '[7:0] q',
    body: "en = 1; d = 8'hA5; #8 en = 0; d = 8'h3C; #20 en = 1; #14;",
    idea: 'en 变低后 d 已经改变，q 会在哪一拍更新？',
  },
  counter: {
    inputs: 'clk, rst', outputs: '[3:0] q', body: count,
    idea: '把总线切到十进制，观察计数值从 15 回到 0。',
  },
  cnt: {
    inputs: 'clk, rst', outputs: '[7:0] q', body: count,
    idea: '运行模块定义，采用默认 8 位宽。把每拍加 1 改为加 2。',
  },
  edge_detect: {
    inputs: 'clk, btn', outputs: 'pe, prev',
    body: 'btn = 0; #10 btn = 1; #20 btn = 0; #10 btn = 1; #12;',
    idea: '比较 btn、prev 和 pe，找出 pe 拉高和恢复的时刻。',
  },
  fsm: {
    inputs: 'clk, rst, go', outputs: '[1:0] state; wire done',
    body: 'rst = 1; go = 0; #8 rst = 0; #4 go = 1; #10 go = 0; #10 go = 1; #30;',
    idea: '分别给 go 一个短脉冲和一段持续高电平，比较 done 的变化。',
  },
  adder4: {
    inputs: '[3:0] a, b; reg cin', outputs: '[3:0] s; wire cout',
    body: 'cin = 0; a = 7; b = 8; #5 cin = 1; #5 a = 3; #5 b = 4; #5;',
    support: 'module fulladd(input a, b, cin, output s, cout);\n' +
      '  assign s = a ^ b ^ cin;\n  assign cout = (a & b) | ((a ^ b) & cin);\nendmodule',
    idea: '测试台提供 fulladd。观察 cin 使 7 + 8 发生进位时 c1、c2、c3 的值。',
  },
  alu: {
    inputs: '[1:0] op; reg [3:0] a, b', outputs: '[3:0] y',
    body: 'a = 9; b = 7; op = 0; #5 op = 1; #5 op = 2; #5 op = 3; #5;',
    idea: '输入固定为 9 和 7。逐次切换 op，观察四种运算的结果。',
  },
  traffic: {
    inputs: 'clk, rst', outputs: 'mg, my, mr, sg, sy, sr',
    body: 'rst = 1; #8 rst = 0; #110;',
    idea: '绿灯 3 拍、黄灯 2 拍。观察 timer 为 0 的下一个沿，哪盏灯亮起。',
  },
  regfile4: {
    inputs: 'clk, rst, we; reg [1:0] wa, ra; reg [3:0] wd', outputs: '[3:0] rd',
    body: 'rst = 1; we = 0; wa = 0; ra = 0; wd = 0;\n' +
      '    #8 rst = 0; we = 1; wd = 5; #10 wa = 2; wd = 9;\n' +
      '    #10 we = 0; #4 ra = 2; #10 ra = 1; #10 ra = 0; #10;',
    idea: '先写入 0 号和 2 号寄存器，再切换 ra 观察 rd。留意读操作是否需要时钟沿。',
  },
};

export function examplePlan(block: string) {
  const match = block.match(/^\s*(module\s+(\w+)\b[\s\S]*?\bendmodule\b)/);
  if (!match || /\bTODO\b/.test(match[1]) || !Object.prototype.hasOwnProperty.call(plans, match[2])) return null;
  const [, code, name] = match;
  const plan = plans[name];
  const { inputs, outputs, support, body, idea } = plan;
  const ports: string[] = (inputs + ', ' + outputs)
    .replace(/\[\d+:\d+\]|;\s*(?:reg|wire)\b/g, '')
    .match(/\w+/g) ?? [];
  const clock = ports.includes('clk');
  const testbench = [
    support, 'module demo;',
    '  reg ' + inputs + ';', '  wire ' + outputs + ';',
    '  ' + name + ' dut(' + ports.map(p => '.' + p + '(' + p + ')').join(', ') + ');',
    clock && '  always #5 clk = ~clk;',
    '  initial begin', clock && '    clk = 0;',
    '    ' + body, '    $finish;', '  end', 'endmodule',
  ].filter(Boolean).join('\n');
  return { code, name, idea, testbench };
}

export const demoOptions = { top: 'demo', maxTime: 1000, maxChanges: 12000, budget: 100000, compactWave: true };
