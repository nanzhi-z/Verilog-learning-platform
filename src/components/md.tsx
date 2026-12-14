import { useEffect, useState, type ReactNode } from 'react';
import type { Block } from '../content/types';
import { VerilogCode } from './verilogHighlight';
import ExampleRunner from './ExampleRunner';

/** 术语只在正文中可点，防止练习链接和单选按钮里嵌套按钮。 */
const terms = new Map([
  ['硬件描述语言', '用代码描述电路结构与信号行为，Verilog 就是其中一种。'],
  ['module', '模块声明的开始，紧跟模块名和端口列表。'],
  ['实例化', '在一个模块里使用另一个模块，并为它命名和连接端口。'],
  ['与非门', '先做与，再取反。二输入与非门只在两个输入都为 1 时输出 0。'],
  ['或非门', '先做或，再取反。二输入或非门只在两个输入都为 0 时输出 1。'],
  ['异或', '单比特输入相异时输出 1，相同时输出 0。'],
  ['assign', '持续赋值。右侧信号变化时，左侧连线的值随之更新。'],
  ['wire', '线网，表示被模块输出或持续赋值驱动的连接。'],
  ['reg', '能在过程块中赋值的变量。是否实现为寄存器取决于赋值方式。'],
  ['向量', '由多位组成的信号，例如 [7:0] 一共有 8 位。'],
  ['===', '逐位精确比较，包括 x 和 z。只有两边的每一位都相同时才返回 1。'],
  ['数据选择器', '根据选择信号将多路输入中的一路接到输出。'],
  ['case', '将表达式与分支依次匹配，可用 default 处理未覆盖的输入。'],
  ['always', '反复执行的过程块，常用 @ 指定触发它的事件。'],
  ['always 块', '在仿真中反复执行，常用 @ 指定触发它的事件。'],
  ['时钟', '周期性变化的信号。同步电路常在指定的时钟沿更新。'],
  ['上升沿', '从低电平变为高电平的瞬间。'],
  ['下降沿', '从高电平变为低电平的瞬间。'],
  ['D 触发器', '在指定的时钟沿采样 D，并将这个值保存在 Q。'],
  ['posedge', '上升沿。例如时钟从 0 跳变到 1 的时刻。'],
  ['negedge', '下降沿。例如时钟从 1 跳变到 0 的时刻。'],
  ['组合逻辑', '输出取决于当前输入，例如与门、加法器。'],
  ['时序逻辑', '电路能保存状态，输出可以取决于过去的输入。'],
  ['寄存器', '用于保存一位或多位数据，常在时钟沿更新。'],
  ['使能', '允许操作生效的控制信号。例如寄存器的写使能无效时保持原值。'],
  ['回绕', '计数器到达上限后回到起点。例如 4 位无符号计数从 15 回到 0。'],
  ['二分频', '输入每经过两个周期，输出经过一个周期。'],
  ['非阻塞赋值', '先计算右侧表达式，在当前仿真时刻稍后统一更新左侧变量。'],
  ['异步复位', '有效复位信号可以在两个时钟沿之间重置状态。'],
  ['同步复位', '只有在指定时钟沿才检查复位信号。'],
  ['测试平台', '驱动模块输入并观察、检查输出的仿真代码。'],
  ['波形', '横向为仿真时间，每一行表示一个信号随时间的取值。'],
  ['有限状态机', '用有限个状态及其跳转条件描述控制逻辑。'],
  ['Moore 机', '输出仅由当前状态决定。'],
  ['Mealy 机', '输出由当前状态和当前输入共同决定。'],
  ['参数', '在硬件结构展开前确定的常量，例如总线位宽。'],
  ['符号扩展', '拓宽补码数据时，在高位重复原来的符号位以保持数值。'],
  ['脉宽调制', '通过调整周期内高电平所占比例来控制输出。'],
  ['ALU', '按操作码选择加减、按位运算等功能的算术逻辑单元。'],
  ['优先编码器', '多个请求同时有效时，只输出优先级最高的请求编号。'],
  ['FIFO', '先进先出队列，最早写入的数据最先读出。'],
  ['UART', '异步串口。收发双方约定速率，用起始位和停止位标识数据帧。'],
  ['SPI', '使用时钟、数据和片选信号传输数据的同步串行接口。'],
  ['BCD', '分别对十进制的每一位进行二进制编码，例如 25 写成 0010 0101。'],
  ['时序块', '通常在指定边沿更新状态，常用非阻塞赋值。'],
  ['组合块', '根据当前输入和状态计算结果，每条路径都应有明确的输出。'],
  ['正交编码器', '用两路相位相差四分之一周期的信号表示运动，先后顺序反映方向。'],
  ['DDS', '每拍累加相位，再把相位映射为输出波形。'],
  ['曼彻斯特编码', '每个数据位的中点都有一次跳变，跳变方向按约定表示 0 或 1。'],
  ['CRC', '由数据和生成多项式计算校验值，用于检测传输或存储错误。'],
  ['前沿', '显示区结束后先等待一段时间，再发同步脉冲。脉冲之后到下一有效区之间为后沿。'],
  ['FIR', '将最近有限个采样值分别乘以系数并相加。'],
]);

function Term({ word, note }: { word: string; note: string }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <button className="lesson-term" aria-expanded={opened} title={note}
        onClick={() => setOpened(!opened)} onKeyDown={(e) => { if (e.key === 'Escape') setOpened(false); }}>
        {word}
      </button>
      {opened && <span className="lesson-definition">（{note}）</span>}
    </>
  );
}

export function InlineMD({ t, glossary = false }: { t: string; glossary?: boolean }): ReactNode {
  const re = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    if (m.index > last) out.push(t.slice(last, m.index));
    const tok = m[0];
    const word = tok.startsWith('`') ? tok.slice(1, -1) : tok.slice(2, -2);
    const note = glossary && terms.get(word.split('（', 1)[0]);
    const body = note ? <Term word={word} note={note} /> : word;
    if (tok.startsWith('`')) {
      out.push(
        <code key={k++} className="inline-code">
          {body}
        </code>
      );
    } else {
      out.push(<strong key={k++}>{word.includes('`') ? <InlineMD t={word} glossary={glossary} /> : body}</strong>);
    }
    last = m.index + tok.length;
  }
  if (last < t.length) out.push(t.slice(last));
  return <>{out}</>;
}

function Dots() {
  return (
    <span className="dots" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

function CopyCode({ code }: { code: string }) {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(''), 2200);
    return () => window.clearTimeout(id);
  }, [message]);
  return (
    <button className="copy-example" aria-live="polite" onClick={async (event) => {
      const pre = event.currentTarget.closest('.codeblock')?.querySelector('pre');
      try {
        await navigator.clipboard.writeText(code);
        setMessage('已复制');
      } catch {
        if (pre) window.getSelection()?.selectAllChildren(pre);
        setMessage('请手动复制');
      }
    }}>
      {message || '复制代码'}
    </button>
  );
}

/** render one course content block */
export function BlockView({ block, id }: { block: Exclude<Block, {k:'lab'}>; id?: string }): ReactNode {
  switch (block.k) {
    case 'p':
      return (
        <p className="read-p">
          <InlineMD t={block.t} glossary />
        </p>
      );
    case 'h2':
      return (
        <h2 className="read-h2" id={id}>
          {block.t}
        </h2>
      );
    case 'h3':
      return <h3 className="read-h3">{block.t}</h3>;
    case 'code':
      return (
        <>
          <div className="codeblock">
            <div className="codeblock-bar">
              <Dots />
              {block.label && <span className="codeblock-label">{block.label}</span>}
              <CopyCode code={block.code} />
            </div>
            <VerilogCode code={block.code} />
          </div>
          <ExampleRunner code={block.code} />
        </>
      );
    case 'ul':
      return (
        <ul className="read-ul">
          {block.items.map((it, i) => (
            <li key={i}>
              <InlineMD t={it} glossary />
            </li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol className="read-ol">
          {block.items.map((it, i) => (
            <li key={i}>
              <InlineMD t={it} glossary />
            </li>
          ))}
        </ol>
      );
    case 'note':
      return (
        <div className={`note note-${block.tone}`}>
          <div className="note-title"><InlineMD t={block.title} /></div>
          <p>
            <InlineMD t={block.t} glossary />
          </p>
        </div>
      );
    case 'table':
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <InlineMD t={c} glossary />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
}
