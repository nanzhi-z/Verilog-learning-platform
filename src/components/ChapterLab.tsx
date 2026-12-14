import { useState } from 'react';
import type { Circuit } from '../content/types';
import GateDiagram from './GateDiagram';
import { evaluateCircuit, type Levels } from './circuitLogic';
import './CircuitLab.css';
import './ChapterLab.css';

const bits = (n: number, width = 4) => n.toString(2).padStart(width, '0');
type Experiment = {
  title: string;
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  // 输入控件依次给出名称、初值和最大值。微实验只演示当前概念，不参与判分。
  inputs?: [string, number, number][];
  result?: (...values: number[]) => string;
};
const experiments: Record<string, Experiment> = {
  '00': {
    title: '与门的两个开关', prompt: 'a = 1、b = 0，输出 y 是多少？',
    options: ['0', '1'], answer: 0, explain: '与门要求两个开关都接通。切换 b 再试一次。',
    inputs: [['a', 1, 1], ['b', 0, 1]], result: (a, b) => 'a & b = ' + (a & b),
  },
  '01': {
    title: '与非门', prompt: '三个输入都是 1，经过与门再取反，结果是多少？',
    options: ['0', '1'], answer: 0, explain: '先把三个输入相与，再翻转结果。试着关掉任意一路。',
    inputs: [['a', 1, 1], ['b', 1, 1], ['c', 1, 1]],
    result: (a,b,c) => 'a & b & c = ' + (a & b & c) + '　y = ' + (1 - (a & b & c)),
  },
  '02': {
    title: '进位从哪里来', prompt: 'a = 1、b = 0、cin = 1，进位来自哪里？',
    options: ['a 和 b 直接产生', '传递低位进位', '无进位'], answer: 1, explain: 'p = a ^ b 为 1 时，cin 可以传到高位。试试把 b 切到 1。',
    inputs: [['a', 1, 1], ['b', 0, 1], ['cin', 1, 1]],
    result: (a,b,c) => 'p = ' + (a ^ b) + '　g = ' + (a & b) + '　cout = ' + ((a+b+c)>>1) + '　s = ' + ((a+b+c)&1),
  },
  '03': {
    title: '拼接两段数据', prompt: '高四位是 1010，低四位是 0101，合起来的十六进制值是？',
    options: ['5A', 'A5', '0F'], answer: 1, explain: '拼接时左边放高位。移动滑块检查每个半字节。',
    inputs: [['高四位', 10, 15], ['低四位', 5, 15]],
    result: (a,b) => bits(a) + '_' + bits(b) + ' = 0x' + (a * 16 + b).toString(16).padStart(2, '0').toUpperCase(),
  },
  '04': {
    title: '按位与和逻辑与', prompt: 'a = 1010、b = 0101，a & b 和 a && b 的结果相同吗？',
    options: ['相同', '不同'], answer: 1, explain: '按位与逐位检查，逻辑与只检查两个数是否均非零。',
    inputs: [['a', 10, 15], ['b', 5, 15]],
    result: (a,b) => bits(a) + ' & ' + bits(b) + ' = ' + bits(a & b) + '　a && b = ' + Number(!!(a && b)),
  },
  '05': {
    title: '选择一路数据', prompt: 'a = 0、b = 1、s = 1。表达式 s ? b : a 选中谁？',
    options: ['a', 'b'], answer: 1, explain: '条件为真选冒号前的 b。改动未选中的输入，看看输出会不会变。',
    inputs: [['a', 0, 1], ['b', 1, 1], ['s', 1, 1]],
    result: (a,b,s) => '选中 ' + (s ? 'b' : 'a') + '　y = ' + (s ? b : a),
  },
  '06': {
    title: '组合逻辑立即响应', prompt: '在 always @(*) 中执行 y = a & b。当 a 保持 1、b 由 0 变为 1 时，y 何时更新？',
    options: ['等下个时钟沿', '本时间步内'], answer: 1, explain: '右侧输入变化会触发组合块，这里无需时钟。',
    inputs: [['a', 1, 1], ['b', 1, 1]], result: (a,b) => 'y = ' + (a & b),
  },
  '07': {
    title: '遗漏 else', prompt: '只写 if (en) y = d，原来的 y 是 1。en 为 0 时，y 会怎样？',
    options: ['保持 1', '变成 0'], answer: 0, explain: '缺少赋值分支会保持旧值。切换使能并比较补上 else 后的结果。',
    inputs: [['旧 y', 1, 1], ['en', 0, 1], ['d', 0, 1]],
    result: (old,en,d) => '无 else → ' + (en ? d : old) + '　补上 else y = 0 → ' + (en ? d : 0),
  },
  '08': {
    title: '阻塞与非阻塞赋值', prompt: '初始 a = 1、b = 0。同一个时钟块按顺序执行 a <= b 和 b <= a，一拍后会怎样？',
    options: ['两个都为 0', '两个都为 1', '交换值'], answer: 2,
    explain: '非阻塞赋值先读取旧值，再一起更新。连走几拍，对照两种写法。',
  },
  reset: {
    title: '两种复位', prompt: 'q 为 1 时，在两个上升沿之间将 rst 拉高。哪一路会立即清零？',
    options: ['同步复位', '异步复位', '两路都清零'], answer: 1,
    explain: '异步复位立即生效，同步复位等上升沿采样。试试在下一拍到来前释放 rst。',
  },
  '09': {
    title: '移位寄存器', prompt: '从 0000 开始，先移入一个 1，再连续移入 0。第几拍最高位为 1？',
    options: ['第 3 拍', '第 4 拍', '第 5 拍'], answer: 1,
    explain: '每拍从最低位移入，原有的位向左移动一格。第一拍也计入。',
  },
  '10': {
    title: '两种回绕', prompt: '当前计数为 9。再加 1 后，十进制计数器的输出是多少？',
    options: ['0000', '1010'], answer: 0, explain: 'BCD 在 9 后归零，普通 4 位二进制计数在 15 后归零。',
    inputs: [['总拍数', 10, 32]], result: n => 'BCD ' + bits(n % 10) + '　模 16 ' + bits(n % 16),
  },
  '11': {
    title: '边沿检测', prompt: '按钮上一拍为 1，这一拍仍为 1。是否检测到新的上升沿？',
    options: ['是', '否'], answer: 1, explain: '只有从 0 切换到 1 才能产生新的脉冲。',
    inputs: [['上次采样 prev', 1, 1], ['当前 btn', 1, 1]], result: (p,b) => 'pe = btn & ~prev = ' + ((1-p) & b),
  },
  '12': {
    title: '重叠检测 101', prompt: '串行送入 10101，允许重叠时会命中几次？',
    options: ['1 次', '2 次', '3 次'], answer: 1,
    explain: '第 3 位既是第一次匹配的结尾，也是第二次的开头。试着逐位输入。',
  },
  '13': {
    title: '参数化计数器', prompt: 'W = 6 的无符号计数器，最大可表示多少？',
    options: ['32', '63', '64'], answer: 1, explain: 'W 位有 2 的 W 次方种编码，从 0 开始。',
    inputs: [['位宽 W', 6, 12]], result: w => w ? '最大值 ' + (2 ** w - 1) + '　周期 ' + (2 ** w) + ' 拍' : '位宽应至少为 1',
  },
  '14': {
    title: '补码符号扩展', prompt: '四位补码 1001 扩成八位，应该补什么？',
    options: ['0000', '1111'], answer: 1, explain: '把原来的符号位复制到新增的每一位，数值保持不变。',
    inputs: [['原始编码', 9, 15]], result: a => bits(a) + ' → ' + (a > 7 ? '1111' : '0000') + '_' + bits(a) + '　补码值 ' + (a > 7 ? a - 16 : a),
  },
  '15': {
    title: 'PWM 占空比', prompt: '相位从 0 数到 7，只有 phase < duty 时点亮。duty = 3 时亮几拍？',
    options: ['2 拍', '3 拍', '4 拍'], answer: 1, explain: '相位 0、1、2 满足条件。拖动滑块，观察 8 拍内的亮灯比例。',
    inputs: [['duty', 3, 7]], result: d => '▰'.repeat(d) + '▱'.repeat(8-d) + '　' + (d * 12.5) + '%',
  },
  '16': {
    title: '进位和溢出', prompt: '8 位加法 127 + 1，哪个标志应置 1？',
    options: ['进位', '有符号溢出', '两个都为 1'], answer: 1, explain: '无符号数 128 可表示，有符号数 128 超过正数范围。试试 255 + 1。',
    inputs: [['a', 127, 255], ['b', 1, 255]], result: (a,b) =>
      'y = ' + bits((a+b) & 255, 8) + '　cout = ' + Number(a+b > 255) + '　v = ' + Number(!!(~(a^b) & (a^(a+b)) & 128)),
  },
  '17': {
    title: '优先级编码', prompt: '请求为 1000_0100，优先响应最高位时选哪个位置？',
    options: ['2', '7'], answer: 1, explain: '从最高位向下找第一个 1。全零时 valid 应为 0。',
    inputs: [['请求', 132, 255]], result: a => bits(a, 8) + '　' + (a ? 'pos = ' + Math.floor(Math.log2(a)) + '　valid = 1' : 'valid = 0'),
  },
  '18': {
    title: '四格 FIFO', prompt: '队列中有两个数据，同一拍读一个又写一个，剩几个？',
    options: ['1 个', '2 个', '3 个'], answer: 1, explain: '队列非满且非空时，可以同时读写。再试试满和空时的操作。',
  },
  '19': {
    title: 'UART 位序', prompt: '发送 0x01，紧跟起始位的第一个数据位是什么？',
    options: ['0', '1'], answer: 1, explain: '低位先发。下方从左到右依次是起始位、8 个数据位和停止位。',
    inputs: [['数据', 1, 255]], result: a => bits(a, 8) + ' → 0 | ' + bits(a, 8).split('').reverse().join('') + ' | 1',
  },
  '20': {
    title: '位选与段选', prompt: '四位数码管低电平选通，an = 1101 时哪一位亮？',
    options: ['d0', 'd1', 'd2'], answer: 1, explain: '右侧最低位对应 d0。将选中位置的那一位置零。',
    inputs: [['选中位', 1, 3]], result: n => 'an = ' + bits(15 ^ (1 << n)) + '　' + [3,2,1,0].map(i => i === n ? '▣' : '□').join(' '),
  },
  '21': {
    title: '密码匹配进度', prompt: '密码是 5397。依次按下 5、9 后，已匹配几位？',
    options: ['0 位', '1 位', '2 位'], answer: 0, explain: '题目要求失配后进度归零。试着继续输入完整密码。',
  },
  '22': {
    title: '自动售货机', prompt: '余额 10 元，再投 10 元，商品 15 元。该输出哪些脉冲？',
    options: ['只出货', '只找零', '出货并找零'], answer: 2, explain: '本例每次收 5 或 10 元，凑满 15 元后清零。',
    inputs: [['已有几个 5 元', 2, 2], ['投 10 元（关为 5 元）', 1, 1]], result: (a,b) => {
      const total = (a+b+1)*5;
      return '余额 ' + (total >= 15 ? 0 : total) + '　出货 ' + Number(total >= 15) + '　找零 ' + Number(total === 20);
    },
  },
  '23': {
    title: 'DDS 相位回绕', prompt: '8 位相位当前为 240，频率控制字为 32。下一拍相位是多少？',
    options: ['16', '255', '272'], answer: 0, explain: '只保留和的低八位，超过 255 就回绕。',
    inputs: [['phase', 240, 255], ['fcw', 32, 255]], result: (a,b) => '下一拍 ' + ((a+b)&255) + '　再下一拍 ' + ((a+2*b)&255),
  },
  '24': {
    title: '曼彻斯特编码', prompt: '按本章约定，数据 1 在位中间怎样跳变？',
    options: ['高到低', '低到高'], answer: 1, explain: '前半位取反，后半位用原值。试着切换相邻两个数据位。',
    inputs: [['第一位', 1, 1], ['第二位', 0, 1]], result: (a,b) => [a,b].map(n => n ? '0 ↗ 1' : '1 ↘ 0').join('　|　'),
  },
  '25': {
    title: 'CRC 反馈', prompt: '当前 CRC 最高位为 1，输入位也是 1。异或反馈位是多少？',
    options: ['0', '1'], answer: 0, explain: '反馈为 1 才与多项式掩码 0x07 异或。',
    inputs: [['CRC', 128, 255], ['输入位', 1, 1]], result: (a,b) => {
      const f = (a >> 7) ^ b;
      return '反馈 ' + f + '　下一拍 CRC = ' + bits(((a << 1) & 255) ^ (f ? 7 : 0), 8);
    },
  },
  '26': {
    title: 'VGA 行扫描', prompt: '第一行扫到 hcnt = 656 时，行同步和有效显示信号各是多少？',
    options: ['hsync = 0，active = 0', 'hsync = 1，active = 1'], answer: 0, explain: '第一行只显示前 640 个像素。行同步在 656 到 751 之间为低。',
    inputs: [['hcnt', 656, 799]], result: h => 'hsync = ' + Number(h < 656 || h >= 752) + '　active = ' + Number(h < 640) + '　rgb = ' + bits(h < 640 ? (h >> 6) & 7 : 0, 3),
  },
  '27': {
    title: '移动平均', prompt: '最近四个样本为 0、0、0、200，四点平均结果是多少？',
    options: ['0', '50', '200'], answer: 1, explain: '四个样本相加再右移两位。试试把总和调成不能被 4 整除的数。',
    inputs: [['x3', 0, 255], ['x2', 0, 255], ['x1', 0, 255], ['din', 200, 255]],
    result: (...xs) => { const sum = xs.reduce((a,b) => a+b, 0); return 'sum = ' + sum + '　dout = ' + (sum >> 2); },
  },
};

function Combinational({ demo }: { demo: Experiment }) {
  const [inputs, setInputs] = useState(() => demo.inputs!.map(row => row[1]));
  const change = (i: number, v: number) => setInputs(prev => prev.map((n,k) => k === i ? v : n));
  return <>
    <div className="micro-controls">
      {demo.inputs!.map(([name,,max], i) => max === 1 ?
        <button key={name} type="button" aria-pressed={!!inputs[i]} onClick={() => change(i, 1-inputs[i])}>
          {name} = {inputs[i]}
        </button> :
        <label key={name}>{name} = {inputs[i]}
          <input type="range" min={name === '位宽 W' ? 1 : 0} max={max} value={inputs[i]}
            onChange={e => change(i, Number(e.target.value))} />
        </label>
      )}
    </div>
    <output>{demo.result!(...inputs)}</output>
  </>;
}

function Assignment() {
  const [step, setStep] = useState(0);
  return <>
    <div className="micro-controls">
      <button type="button" onClick={() => setStep(step + 1)}>下一个上升沿</button>
      <span>已走 {step} 拍</span>
    </div>
    <output>阻塞　　a = b; b = a;　→　{step ? '00' : '10'}<br />
      非阻塞　a &lt;= b; b &lt;= a;　→　{step % 2 ? '01' : '10'}</output>
  </>;
}

function ResetDemo() {
  const [rst, setRst] = useState(false);
  const [sync, setSync] = useState(1);
  const [asyncQ, setAsyncQ] = useState(1);
  return <>
    <div className="micro-controls">
      <button type="button" onClick={() => { if (!rst) setAsyncQ(0); setRst(!rst); }} aria-pressed={rst}>
        rst = {Number(rst)}
      </button>
      <button type="button" onClick={() => { setSync(+!rst); setAsyncQ(+!rst); }}>下一个上升沿</button>
      <span>d 固定为 1</span>
    </div>
    <output>同步复位 q = {sync}　异步复位 q = {asyncQ}</output>
  </>;
}

function Sequence({ cid }: { cid: string }) {
  const [input, setInput] = useState('');
  const lock = cid === '21';
  let state = 0, hits = 0;
  for (const n of input) {
    if (lock) {
      if (state < 4) state = '5397'[state] === n ? state + 1 : 0;
    } else {
      state = n === '1' ? (state === 2 ? 3 : 1) : (state === 1 || state === 3 ? 2 : 0);
      if (state === 3) hits++;
    }
  }
  return <>
    <div className="micro-controls">
      {(lock ? ['5','3','9','7'] : ['0','1']).map(n =>
        <button key={n} type="button" onClick={() => setInput(input + n)}>{lock ? '按键 ' : '移入 '}{n}</button>)}
      <button type="button" disabled={!input} onClick={() => setInput(input.slice(0,-1))}>退一拍</button>
    </div>
    <output>输入 {input || '—'}<br />
      {cid === '09' ? 'q = ' + input.padStart(4,'0').slice(-4) :
       lock ? '已匹配 ' + state + ' 位　unlock = ' + Number(state === 4) :
       '状态 S' + state + '　z = ' + Number(state === 3) + '　已命中 ' + hits + ' 次'}
    </output>
  </>;
}

function Queue() {
  const [items, setItems] = useState([1, 2]);
  const [next, setNext] = useState(3);
  const [last, setLast] = useState('—');
  function tick(write: boolean, read: boolean) {
    const q = items.slice();
    const consumed = read && items.length ? q.shift() : null;
    setLast(String(consumed ?? '—'));
    if (write && items.length < 4) {
      q.push(next);
      setNext((next + 1) & 15);
    }
    setItems(q);
  }
  return <>
    <div className="micro-controls">
      <button type="button" onClick={() => tick(true,false)}>写入 {next}</button>
      <button type="button" onClick={() => tick(false,true)}>读取</button>
      <button type="button" onClick={() => tick(true,true)}>同时读写</button>
    </div>
    <output>队首 → {[0,1,2,3].map(i => '[' + (items[i] ?? '·') + ']').join(' ')}　本拍读到 {last}</output>
  </>;
}

function LabBody({ id }: { id: string }) {
  const demo = experiments[id];
  const [guess, setGuess] = useState<number | null>(null);
  return (
    <>
      <div className="micro-head"><strong>{demo.title}</strong>
        {guess !== null && <button type="button" onClick={() => setGuess(null)}>重来</button>}
      </div>
      <div>{demo.prompt}</div>
      {guess === null ? <div className="micro-controls">
        {demo.options.map((item,i) => <button type="button" key={i} onClick={() => setGuess(i)}>{item}</button>)}
      </div> :
      <>
        <div className="micro-answer" role="status">
          <strong>{guess === demo.answer ? '猜对了。' : '正确答案是“' + demo.options[demo.answer] + '”。'}</strong>
          {demo.explain}
        </div>
        {demo.inputs ? <Combinational demo={demo} /> :
          id === '08' ? <Assignment /> : id === 'reset' ? <ResetDemo /> :
          id === '18' ? <Queue /> : <Sequence cid={id} />}
      </>}
    </>
  );
}

const inputs: Circuit['nodes'] = [
  { id:'a', kind:'in', x:0, y:0 },
  { id:'b', kind:'in', x:0, y:2 },
];
const inverted: Circuit['nodes'] = [
  ...inputs,
  { id:'n1', kind:'not', x:1, y:0, inputs:['a'] },
  { id:'n2', kind:'not', x:1, y:2, inputs:['b'] },
  { id:'w', kind:'and', x:2, y:1, inputs:['n1','n2'] },
];
const gateExamples: (Circuit & { title: string })[] = [
  { title: '与非 · 先与后非', nodes: [
    ...inputs,
    { id:'ab', kind:'and', x:1, y:1, inputs:['a','b'] },
    { id:'u2', kind:'not', x:2, y:1, inputs:['ab'] },
    { id:'y', kind:'out', x:3, y:1, inputs:['u2'] },
  ] },
  { title: '或非 · 先非后与', nodes: [
    ...inverted,
    { id:'y', kind:'out', x:3, y:1, inputs:['w'] },
  ] },
  { title: '或 · 多接一只非门', nodes: [
    ...inverted,
    { id:'u4', kind:'not', x:3, y:1, inputs:['w'] },
    { id:'y', kind:'out', x:4, y:1, inputs:['u4'] },
  ] },
];

const compareGates = {
  title: '同一组输入，比较与非门、或非门和或门',
  text: '选一组输入，再切换下方的电路图。哪两组输入能区分与非门和或非门？',
};

export function experimentSummary(id: string) {
  if (id === 'nor') return compareGates;
  const demo = experiments[id];
  return { title: demo.title, text: demo.prompt };
}

export function GateComparison({ initial = 1 }: { initial?: number }) {
  const [row, setRow] = useState(initial);
  const [active, setActive] = useState(1);
  const pins: Levels = { a: row & 2 ? 1 : 0, b: row & 1 ? 1 : 0 };
  const readings = gateExamples.map(c => evaluateCircuit(c, pins));
  const [nand, nor, or] = readings;
  return <section className="micro-lab gate-comparison" aria-label={compareGates.title}>
    <div className="micro-intro">随堂微实验 · 对照接线</div>
    <div className="micro-head"><strong>{compareGates.title}</strong></div>
    <div>{compareGates.text}</div>
    <div className="micro-controls" role="group" aria-label="选择输入 a 和 b">
      {[0,1,2,3].map(n=><button key={n} type="button" aria-pressed={n===row}
        onClick={()=>setRow(n)}>a={n>>1}　b={n&1}</button>)}
    </div>
    <div className="micro-controls" role="group" aria-label="切换电路图">
      {gateExamples.map(({title}, i) => <button key={title} type="button" aria-pressed={active===i}
        onClick={()=>setActive(i)}>{title}</button>)}
    </div>
    <div className="lab-diagram">
      <GateDiagram key={active} circuit={gateExamples[active]} levels={readings[active]}
        toggle={pin=>setRow(prev=>prev^(pin==='a'?2:1))}/>
    </div>
    <output aria-live="polite">
      <span aria-current={active===0}>与非　y = ~(a &amp; b) = {nand.y}</span>
      <span aria-current={active===1}>或非　y = n1 &amp; n2 = {nor.n1} &amp; {nor.n2} = {nor.y}</span>
      <span aria-current={active===2}>或门　y = ~w = {or.y}（w = {or.w}）</span>
    </output>
  </section>;
}

export default function ChapterLab({ cid }: { cid: string }) {
  if (cid === 'nor') return <GateComparison />;
  if (!experiments[cid]) return null;
  return (
    <section className="micro-lab" aria-label="随堂微实验">
      <div className="micro-intro">随堂微实验 · 先猜再试</div>
      <LabBody id={cid} key={cid} />
    </section>
  );
}
