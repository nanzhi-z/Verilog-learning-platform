import { useState } from 'react';
import type { Circuit } from '../content/types';
import type { Bit } from '../sim';
import './PinDiagram.css';

interface Props {
  circuit: Circuit;
  read: (pin: string) => Bit | undefined;
  cursor?: number;
  toggle?: (pin: string) => void;
}

function InputBranch({ name, bit, toggle }: { name: string; bit?: Bit; toggle?: Props['toggle'] }) {
  const clock = name === 'clk';
  return <g className="pin-branch" data-value={bit}>
    {clock ? <>
      <path className="pin-trace" d="M123 0H184" />
      <rect className="pin-source" x="24" y="-23" width="99" height="46" rx="6" />
      <path d="M38 9h10v-18h16V9h16v-18h16V9h13" />
      <text x="74" y="44">时钟源</text>
    </> : <>
      <path d="M18 -11h28 M32 -11V0H66" />
      <text x="32" y="-20">VCCIO</text>
      <path className="pin-trace" d="M95 0H184 M132 0V10" />
      <path d="M132 10h-6v20h12V10h-6 M132 30V39m-11 0h22m-19 5h16m-13 5h10" />
      <text x="160" y="30">下拉</text>
      <circle className="pin-junction" cx="132" cy="0" r="3" />
      <g className={toggle ? 'pin-switch' : undefined} role={toggle ? 'button' : undefined}
        tabIndex={toggle ? 0 : undefined} aria-label={toggle ? '切换开关 '+name : undefined}
        aria-pressed={toggle ? bit === 1 : undefined} onClick={toggle && (()=>toggle(name))}
        onKeyDown={e=>{
          if (toggle && (e.key==='Enter' || e.key===' ')) { e.preventDefault(); toggle(name); }
        }}>
        <rect className="pin-hit" x="53" y="-29" width="55" height="64" rx="5" />
        <path className="pin-trace" d={bit === 1 ? 'M66 0H95' : bit === 0 ? 'M66 0L91 -18' : 'M66 0L90 -8'} />
        <circle className="pin-junction" cx="66" cy="0" r="3" />
        <circle className="pin-junction" cx="95" cy="0" r="3" />
        <text x="80" y="24">开关</text>
      </g>
    </>}
    <text className="pin-level" x="194" y="5" textAnchor="start">{name} {bit ?? '—'}</text>
  </g>;
}

function OutputBranch({ name, bit }: { name: string; bit?: Bit }) {
  return <g className="pin-branch" data-value={bit}>
    <text className="pin-level" x="312" y="5" textAnchor="end">{name} {bit ?? '—'}</text>
    <path className="pin-trace" d="M322 0H350v-6h32V6h-32V0 M382 0H418V15" />
    <text x="366" y="-17">限流</text>
    <circle className="pin-light" cx="418" cy="23" r="17" />
    <path d="M408 15h20l-10 16z M408 31h20 M418 31v8m-11 0h22m-19 5h16m-13 5h10" />
    <path d="M431 18l10 -10h-5m5 0v5 M437 25l10 -10h-5m5 0v5" />
    <text x="467" y="37">LED</text>
  </g>;
}

export function PinDiagram({ circuit, read, toggle }: Props) {
  const pins = (kind: 'in'|'out') => circuit.nodes.filter(n=>n.kind===kind).map(n=>n.id);
  const inputs = pins('in'), outputs = pins('out');
  const rows = Math.max(inputs.length, outputs.length);
  const label = (names: string[]) => names.map(name=>name+'='+ (read(name) ?? '—')).join('，');
  return <div className="pin-scroll">
    <svg viewBox={'0 0 504 '+(rows*100+32)} role={toggle?'group':'img'}
      aria-label={'FPGA 接线示意，输入 '+label(inputs)+'，输出 '+label(outputs)}>
      <rect className="pin-source" x="184" y="8" width="138" height={rows*100+14} rx="10" />
      <text x="253" y="33" className="pin-chip">FPGA</text>
      {inputs.map((name,i) => <g key={name} transform={'translate(0 '+(64+i*100)+')'}>
        <InputBranch name={name} bit={read(name)} toggle={toggle} />
      </g>)}
      {outputs.map((name,i) => <g key={name} transform={'translate(0 '+(64+i*100+(rows-outputs.length)*50)+')'}>
        <OutputBranch name={name} bit={read(name)} />
      </g>)}
    </svg>
  </div>;
}

export default function PinReference(props: Props) {
  const [open,setOpen] = useState(false);
  return <details className="pin-reference" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{props.toggle ? '实物接线参照 · 试拨开关' : '仿真接线图 · 游标 A · t='+props.cursor}</summary>
    {open && <>
      <PinDiagram {...props} />
      <p>{props.toggle ? '图中开关与上方参考电路同步。' : '引脚读数来自当前波形。'}
        开关闭合为 1，输出为 1 时 LED 亮，橙色表示未知或高阻。实际管脚、电平和 LED 极性请查板卡原理图。</p>
    </>}
  </details>;
}
